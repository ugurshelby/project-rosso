"""YT Music FastAPI router — TS tarafından HTTP ile çağrılır.

Güvenlik (Fable 5 denetimi 2026-07-04): tüm /yt/* endpoint'leri paylaşılan
gizli anahtarla korunur. Next.js her istekte X-Worker-Secret header'ı gönderir;
eşleşmezse 401. WORKER_SHARED_SECRET env'i tanımlı DEĞİLSE (yalnızca yerel dev)
kontrol atlanır — production'da mutlaka tanımlı olmalı.
"""
from __future__ import annotations

import hmac
import os
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel

from app.db import get_client
from app.services import ytmusic as yt_svc
from app.services import ytmusic_official as yt_official


def require_worker_secret(x_worker_secret: str | None = Header(default=None)) -> None:
    """Paylaşılan gizli anahtarı sabit-zamanlı karşılaştırır.

    WORKER_SHARED_SECRET tanımlıysa: header eşleşmeli, yoksa 401.
    Tanımlı değilse (yerel dev): kontrol atlanır — production'da env zorunlu.
    """
    expected = os.environ.get("WORKER_SHARED_SECRET", "")
    if not expected:
        return  # yerel dev: secret yok → kontrol yok
    if not x_worker_secret or not hmac.compare_digest(x_worker_secret, expected):
        raise HTTPException(status_code=401, detail="unauthorized")


router = APIRouter(prefix="/yt", tags=["ytmusic"], dependencies=[Depends(require_worker_secret)])


class OAuthBody(BaseModel):
    oauth_token: dict[str, Any]


class SearchBody(BaseModel):
    oauth_token: dict[str, Any]
    title: str
    artist: str
    duration_ms: int | None = None


class PlaylistCreateBody(BaseModel):
    oauth_token: dict[str, Any]
    title: str
    description: str = ""


class PlaylistItemsBody(BaseModel):
    oauth_token: dict[str, Any]
    playlist_id: str
    video_ids: list[str]


class PlaylistTracksBody(BaseModel):
    oauth_token: dict[str, Any]
    playlist_id: str


class DevicePollBody(BaseModel):
    device_code: str


class OfficialSearchBody(BaseModel):
    access_token: str
    title: str
    artist: str


class OfficialPlaylistCreateBody(BaseModel):
    access_token: str
    title: str
    description: str = ""


class OfficialPlaylistAddItemBody(BaseModel):
    access_token: str
    playlist_id: str
    video_id: str


@router.post("/playlists")
def list_playlists(body: OAuthBody) -> dict[str, Any]:
    data = yt_svc.get_playlists(body.oauth_token)
    return {"data": data}


@router.post("/search")
def search_song(body: SearchBody) -> dict[str, Any]:
    result = yt_svc.search_song(
        body.oauth_token, body.title, body.artist, body.duration_ms
    )
    return {"data": result}


@router.post("/playlists/create")
def create_playlist(body: PlaylistCreateBody) -> dict[str, Any]:
    playlist_id = yt_svc.create_playlist(body.oauth_token, body.title, body.description)
    return {"playlistId": playlist_id}


@router.post("/playlists/add-items")
def add_items(body: PlaylistItemsBody) -> dict[str, Any]:
    success = yt_svc.add_playlist_items(body.oauth_token, body.playlist_id, body.video_ids)
    return {"success": success}


@router.post("/playlists/remove-items")
def remove_items(body: PlaylistItemsBody) -> dict[str, Any]:
    success = yt_svc.remove_playlist_items(body.oauth_token, body.playlist_id, body.video_ids)
    return {"success": success}


@router.post("/playlists/tracks")
def get_tracks(body: PlaylistTracksBody) -> dict[str, Any]:
    tracks = yt_svc.get_all_playlist_tracks(body.oauth_token, body.playlist_id)
    return {"data": tracks}


@router.post("/history")
def get_history(body: OAuthBody) -> dict[str, Any]:
    data = yt_svc.get_history(body.oauth_token)
    return {"data": data}


@router.post("/library")
def get_library(body: OAuthBody) -> dict[str, Any]:
    data = yt_svc.get_library_songs(body.oauth_token)
    return {"data": data}


@router.post("/oauth/device/start")
def device_start() -> dict[str, Any]:
    return yt_svc.start_device_auth()


@router.post("/oauth/device/poll")
def device_poll(body: DevicePollBody) -> dict[str, Any]:
    return yt_svc.poll_device_auth(body.device_code)


@router.post("/official/search")
def search_official(body: OfficialSearchBody) -> dict[str, Any]:
    """Resmi YouTube Data API v3 search.list — ytmusicapi'nin kırık iç API'sinin yerine."""
    try:
        result = yt_official.search_video_official(
            get_client(), body.access_token, body.title, body.artist
        )
        return {"data": result}
    except yt_official.YtQuotaExceededError as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from exc


@router.post("/official/playlists/create")
def create_playlist_official(body: OfficialPlaylistCreateBody) -> dict[str, Any]:
    try:
        playlist_id = yt_official.create_playlist_official(
            body.access_token, body.title, body.description
        )
        return {"playlistId": playlist_id}
    except yt_official.YtMaxPlaylistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.post("/official/playlists/add-item")
def add_playlist_item_official(body: OfficialPlaylistAddItemBody) -> dict[str, Any]:
    try:
        status = yt_official.add_playlist_item_official(
            body.access_token, body.playlist_id, body.video_id
        )
        return {"status": status}
    except yt_official.YtPlaylistFullError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
