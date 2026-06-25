"""Export işleme job'u — ZIP → play_events.

Saf helper'lar (test-edilebilir) + I/O orkestrasyon. Bellek-dostu:
büyük StreamingHistory JSON'ları ijson ile akış halinde okunur
(YT-critical §3: tek seferde JSON.parse Edge'i patlatır).
"""
from __future__ import annotations

import io
import logging
import zipfile
from typing import Any, Iterable, Iterator

from app.parser.spotify_export import (
    deduplicate,
    is_valid_play,
    normalize_event,
    sort_events_chronologically,
    strip_sensitive,
)

logger = logging.getLogger("rosso.worker.export")

# httpx/httpcore her Supabase isteğinde INFO log basar → terminal spam.
# Sadece WARNING ve üzeri göster.
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)


# ─────────────────────────── saf helper'lar ───────────────────────────

def classify_zip_entry(name: str) -> str:
    """ZIP içindeki dosyayı tipine göre sınıflandır.

    Önce dosya adına göre hızlı karar verilir (bilinen Spotify formatları).
    .json uzantılı ama adı tanınmayan dosyalar "unknown_json" döner —
    içerik taraması _iter_streaming_events'te yapılır.
    """
    base = name.rsplit("/", 1)[-1]

    # Spotify'ın bilinen isimlendirme formatları
    if base.startswith("StreamingHistory_") or base.startswith("Streaming_History_"):
        return "streaming"

    if base.startswith("Playlist") and base.endswith(".json"):
        return "playlist"

    if base == "YourLibrary.json":
        return "library"

    if base == "identity.json":
        return "identity"  # işlenmez, silinir (güvenlik)

    # Adı tanınmayan .json → içerik taramasına bırak
    if base.endswith(".json"):
        return "unknown_json"

    return "ignore"


# Bir JSON dosyasının Spotify streaming history olduğunu doğrulayan alan seti.
# Bu alanların tamamı olmak zorunda değil — herhangi biri yeterliyse streaming sayılır.
_STREAMING_SIGNAL_KEYS = frozenset({
    "ts", "ms_played", "master_metadata_track_name",
    "spotify_track_uri", "reason_start", "reason_end",
})


def _looks_like_streaming_json(first_item: dict[str, Any]) -> bool:
    """İlk JSON objesinin streaming history formatında olup olmadığını kontrol et."""
    return bool(_STREAMING_SIGNAL_KEYS & first_item.keys())


def chunked(items: Iterable[Any], size: int) -> Iterator[list[Any]]:
    """Listeyi `size` boyutlu parçalara böl."""
    batch: list[Any] = []
    for item in items:
        batch.append(item)
        if len(batch) >= size:
            yield batch
            batch = []
    if batch:
        yield batch


def build_play_event_rows(
    raw_events: Iterable[dict[str, Any]], *, user_id: str
) -> list[dict[str, Any]]:
    """Ham streaming event'leri play_events satırlarına dönüştür.

    Filtre (research): geçersiz play'leri ele, dedup, ip_addr çıkar,
    normalize et, user_id ekle. track_id eşleştirme ayrıca yapılır.
    """
    cleaned = [strip_sensitive(e) for e in raw_events]
    valid = [e for e in cleaned if is_valid_play(e)]
    deduped = deduplicate(valid)
    ordered = sort_events_chronologically(deduped)
    rows = []
    for e in ordered:
        row = normalize_event(e, source="spotify_export")
        row["user_id"] = user_id
        rows.append(row)
    return rows


# ─────────────────────────── I/O orkestrasyon ───────────────────────────

def _iter_streaming_events(zf: zipfile.ZipFile) -> Iterator[dict[str, Any]]:
    """Tüm streaming history JSON dosyalarındaki event'leri akış halinde ver.

    Dosya adı tanınmayan .json dosyalar için içerik taraması yapılır:
    ilk öğe Spotify streaming formatındaysa (bilinen alanlar varsa) işlenir,
    değilse atlanır. Bu sayede ZIP alt klasör adı veya dosya adı farklı
    olsa bile veri kaybolmaz; bozuk/farklı format dosyalar sessizce atlanır.
    """
    import ijson  # geç import — test ortamı ijson gerektirmesin

    for name in zf.namelist():
        entry_type = classify_zip_entry(name)

        if entry_type == "ignore" or entry_type in ("playlist", "library", "identity"):
            continue

        if entry_type == "streaming":
            # Adı bilinen format — doğrudan işle
            with zf.open(name) as fp:
                try:
                    for event in ijson.items(fp, "item"):
                        yield event
                except Exception:
                    logger.warning("Streaming dosyası okunamadı, atlanıyor: %s", name)
            continue

        if entry_type == "unknown_json":
            # Adı bilinmiyor — ilk öğeyi okuyup içerik doğrula
            with zf.open(name) as fp:
                try:
                    parser = ijson.items(fp, "item")
                    first = next(parser, None)
                    if first is None or not _looks_like_streaming_json(first):
                        logger.debug("Streaming formatı değil, atlanıyor: %s", name)
                        continue
                    logger.info("İçerik taramasıyla streaming tespit edildi: %s", name)
                    yield first
                    for event in parser:
                        yield event
                except Exception:
                    logger.warning("Unknown JSON dosyası okunamadı, atlanıyor: %s", name)


def _normalize_ts(ts: str) -> str:
    """Timestamp'i karşılaştırılabilir ISO formata normalize et.

    DB → "2025-01-15 20:30:00+00", ZIP → "2025-01-15T20:30:00Z" gibi farklı
    formatlar gelebilir. İkisi de UTC datetime'a parse edilip aynı stringe
    dönüştürülür → set karşılaştırması doğru çalışır.
    """
    from datetime import datetime, timezone
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone(timezone.utc).isoformat()
    except Exception:  # noqa: BLE001
        return ts  # parse edilemezse orijinali kullan


def _get_existing_fingerprints(
    client: Any, user_id: str, period_start: str, period_end: str
) -> set[tuple[str, str]]:
    """ZIP'in tarih aralığındaki mevcut (played_at, spotify_track_uri) çiftlerini döndür.

    Smart dedup: sadece aynı dönem aralığındaki duplicate'ler atlanır.
    Farklı yıl/dönem arşivleri birbirini etkilemez.

    Supabase varsayılan limiti 1000 — tüm event'leri almak için sayfalama gerekli.
    Timestamp'ler normalize edilir: DB ve ZIP format farkı karşılaştırmayı bozmasın.
    """
    try:
        fingerprints: set[tuple[str, str]] = set()
        page_size = 1000
        offset = 0
        while True:
            res = (
                client.table("play_events")
                .select("played_at, spotify_track_uri")
                .eq("user_id", user_id)
                .gte("played_at", period_start)
                .lte("played_at", period_end)
                .range(offset, offset + page_size - 1)
                .execute()
            )
            rows = res.data or []
            for r in rows:
                fingerprints.add((_normalize_ts(r["played_at"]), r.get("spotify_track_uri", "")))
            if len(rows) < page_size:
                break
            offset += page_size
        return fingerprints
    except Exception:  # noqa: BLE001
        logger.warning("Mevcut fingerprint'ler alınamadı; tüm event'ler işlenecek")
        return set()


def _check_idempotency(client: Any, job_id: str, stale_timeout_min: int) -> str | None:
    """Job'un mevcut durumunu kontrol et; işleme devam edilmeli mi karar ver.

    Dönüş:
    - "proceed"  → yeni/stale job, işlemeye devam et
    - "skip"     → taze processing (başkası işliyor) veya zaten completed/failed → atla
    """
    from datetime import datetime, timezone

    try:
        res = (
            client.table("export_jobs")
            .select("status, updated_at, started_at")
            .eq("id", job_id)
            .limit(1)
            .execute()
        )
        rows = res.data or []
        if not rows:
            logger.warning("Job bulunamadı: %s — atlanıyor", job_id)
            return "skip"

        job = rows[0]
        status = job.get("status")

        # Zaten tamamlanmış veya başarısız → tekrar işleme
        if status in ("completed", "failed"):
            logger.warning("Job zaten %s durumunda: %s — atlanıyor", status, job_id)
            return "skip"

        # processing → stale mi kontrol et
        if status == "processing":
            updated_raw = job.get("updated_at") or job.get("started_at")
            if updated_raw:
                updated_at = datetime.fromisoformat(updated_raw.replace("Z", "+00:00"))
                age_min = (datetime.now(timezone.utc) - updated_at).total_seconds() / 60
                if age_min < stale_timeout_min:
                    logger.warning(
                        "Job zaten aktif işleniyor (%.1f dk, limit %d dk): %s — atlanıyor",
                        age_min, stale_timeout_min, job_id,
                    )
                    return "skip"
                logger.warning(
                    "Stale job tespit edildi (%.1f dk > %d dk): %s — sıfırlanıyor",
                    age_min, stale_timeout_min, job_id,
                )
            # stale → devam et (aşağıda processing'e alınacak)

        return "proceed"
    except Exception:  # noqa: BLE001
        logger.warning("İdempotency kontrol hatası (job=%s); ihtiyatla devam ediliyor", job_id)
        return "proceed"


def _update_heartbeat(client: Any, job_id: str) -> None:
    """Uzun batch'lerde stale tespitini önlemek için updated_at damgasını yenile."""
    from datetime import datetime, timezone
    try:
        client.table("export_jobs").update(
            {"updated_at": datetime.now(timezone.utc).isoformat()}
        ).eq("id", job_id).execute()
    except Exception:  # noqa: BLE001
        logger.warning("Heartbeat güncellemesi başarısız (job=%s)", job_id)


def process_export(message: dict[str, Any]) -> None:
    """pgmq mesajını işle: ZIP indir → parse → match → batch insert.

    message: {"jobId": str, "userId": str, "path": str}
    """
    from datetime import datetime, timezone

    from app.config import get_settings
    from app.db import get_client
    from app.matching.matcher import match_track
    from app.matching.repo import SupabaseTrackRepo

    settings = get_settings()
    client = get_client()
    job_id = message["jobId"]
    user_id = message["userId"]
    path = message["path"]

    import os as _os
    import httpx
    from app.services.spotify_batch import get_tracks_by_ids
    from app.services.spotify_lookup import upsert_track
    from app.matching.matcher import _spotify_id_from_uri

    stale_timeout_min = int(_os.environ.get("STALE_JOB_TIMEOUT_MIN", "15"))

    # ── İdempotency guard (G.1) ───────────────────────────────────────────────
    decision = _check_idempotency(client, job_id, stale_timeout_min)
    if decision == "skip":
        return
    # ─────────────────────────────────────────────────────────────────────────

    logger.info("Export işleniyor: job=%s", job_id)
    client.table("export_jobs").update(
        {"status": "processing", "started_at": datetime.now(timezone.utc).isoformat()}
    ).eq("id", job_id).execute()

    # HTTP client try dışında tanımla → finally'de her zaman erişilebilir (G.3)
    _http = httpx.Client(
        limits=httpx.Limits(max_connections=10, max_keepalive_connections=5),
        timeout=httpx.Timeout(10.0),
    )
    _spotify_enabled = bool(settings.spotify_client_id and settings.spotify_client_secret)
    if not _spotify_enabled:
        logger.warning(
            "SPOTIFY_CLIENT_ID/SECRET yapılandırılmamış — "
            "lookup yapılamaz, bilinmeyen track'ler track_id=None kalır"
        )
    try:
        # ZIP'i Storage'dan indir
        blob = client.storage.from_(settings.export_bucket).download(path)
        zf = zipfile.ZipFile(io.BytesIO(blob))

        repo = SupabaseTrackRepo(client)

        all_rows = build_play_event_rows(
            _iter_streaming_events(zf), user_id=user_id
        )
        total_in_zip = len(all_rows)

        # ZIP'teki tüm event'lerin tarih aralığını hesapla
        _played_dates = [r["played_at"] for r in all_rows if r.get("played_at")]
        _period_start = min(_played_dates) if _played_dates else None
        _period_end   = max(_played_dates) if _played_dates else None
        if _period_start:
            client.table("export_jobs").update({
                "period_start": _period_start,
                "period_end": _period_end,
            }).eq("id", job_id).execute()

        # Smart deduplication: sadece ZIP'in kendi tarih aralığındaki duplicate'leri atla.
        # Farklı yıl/dönem arşivleri birbirini etkilemez — her dönem bağımsız işlenir.
        if _period_start and _period_end:
            existing = _get_existing_fingerprints(client, user_id, _period_start, _period_end)
            if existing:
                logger.info(
                    "Smart dedup aktif: %s–%s aralığında %d mevcut event var",
                    _period_start, _period_end, len(existing),
                )
                rows = [
                    r for r in all_rows
                    if (_normalize_ts(r["played_at"]), r.get("spotify_track_uri", "")) not in existing
                ]
                skipped_old = total_in_zip - len(rows)
                logger.info(
                    "Smart dedup: ZIP'te %d event, %d yeni, %d duplicate atlandı",
                    total_in_zip, len(rows), skipped_old,
                )
            else:
                rows = all_rows
                skipped_old = 0
        else:
            rows = all_rows
            skipped_old = 0

        total = len(rows)
        processed = matched = skipped = errors = 0

        # tracks tablosu boşsa matching tamamen atla — boş tabloya 113k sorgu = EAGAIN.
        # tracks dolmaya başlayınca (Spotify enrichment sonrası) otomatik devreye girer.
        try:
            _tracks_count_res = client.table("tracks").select("id", count="exact").limit(1).execute()
            skip_matching = (_tracks_count_res.count or 0) == 0
            if skip_matching:
                logger.info("tracks tablosu boş — matching atlanıyor, track_id=None kalacak")
        except Exception:  # noqa: BLE001
            skip_matching = True
            logger.warning("tracks count sorgusu başarısız — matching atlanıyor")

        # ZIP'te hiç yeni event yoksa: dedup tamamlandı olarak işaretle ve çık
        if total == 0:
            _cleanup_storage(client, settings.export_bucket, path)
            _dedup_update: dict[str, Any] = {
                "status": "completed",
                "total_events": total_in_zip,
                "processed_events": 0,
                "skipped_events": skipped_old,
                "completed_at": datetime.now(timezone.utc).isoformat(),
                "error_message": f"Tüm {total_in_zip} event zaten mevcut (smart dedup — yeni event yok).",
            }
            if _period_start:
                _dedup_update["period_start"] = _period_start
                _dedup_update["period_end"] = _period_end
            client.table("export_jobs").update(_dedup_update).eq("id", job_id).execute()
            logger.info(
                "Export tamamlandı (dedup): job=%s — ZIP'teki %d event zaten kayıtlı, yeni event yok.",
                job_id, total_in_zip,
            )
            return

        for batch in chunked(rows, settings.batch_size):
            # Yalnızca yerel katalog eşleştirmesi. tracks tablosu doluysa çalışır.
            # tracks boşken skip_matching=True → her row için track_id=None, sıfır DB sorgusu.
            for row in batch:
                if skip_matching:
                    row["track_id"] = None
                else:
                    result = match_track(
                        {
                            "spotify_track_uri": row.get("spotify_track_uri"),
                            "raw_track_name": row.get("raw_track_name"),
                            "raw_artist_name": row.get("raw_artist_name"),
                        },
                        repo,
                    )
                    row["track_id"] = result.track_id if result.track_id else None
                    if result.track_id:
                        matched += 1
                if row.get("skipped"):
                    skipped += 1

            try:
                # upsert with ignore: DB'deki unique index (migration 0014) ile
                # çakışan satırlar sessizce atlanır — fingerprint seti eksik kalsa bile
                # duplicate yazılmaz.
                client.table("play_events").upsert(
                    batch,
                    on_conflict="user_id,played_at,spotify_track_uri",
                    ignore_duplicates=True,
                ).execute()
            except Exception as batch_exc:  # noqa: BLE001 — bir batch hatası tüm işi çökertmez
                err_str = str(batch_exc)
                if "ConnectionTerminated" in err_str or "RemoteProtocolError" in err_str:
                    # HTTP/2 stream limiti doldu — client'ı yenile ve aynı batch'i tekrar dene
                    logger.warning(
                        "ConnectionTerminated: client yenileniyor ve batch tekrar deneniyor (job=%s, processed=%d)",
                        job_id, processed,
                    )
                    try:
                        from app.db import get_client as _get_client
                        import app.db as _db_module
                        _db_module.get_client.cache_clear()  # type: ignore[attr-defined]
                        client = _get_client()
                        client.table("play_events").upsert(
                            batch,
                            on_conflict="user_id,played_at,spotify_track_uri",
                            ignore_duplicates=True,
                        ).execute()
                        logger.info("Batch yeniden deneme başarılı (job=%s)", job_id)
                    except Exception:
                        errors += len(batch)
                        logger.exception("Batch yeniden deneme başarısız (job=%s); devam", job_id)
                else:
                    errors += len(batch)
                    logger.exception("Batch insert hatası (job=%s); devam", job_id)

            processed += len(batch)

            # export_jobs güncelleme + heartbeat: her 5000 event'te bir yap.
            # Her batch'te yapmak HTTP/2 stream limitini (20k) tüketiyor → ConnectionTerminated.
            if processed % 5000 == 0 or processed == total:
                try:
                    from datetime import datetime, timezone
                    client.table("export_jobs").update(
                        {
                            "total_events": total_in_zip,
                            "processed_events": processed,
                            "matched_events": matched,
                            "skipped_events": skipped + skipped_old,
                            "error_count": errors,
                            "updated_at": datetime.now(timezone.utc).isoformat(),
                        }
                    ).eq("id", job_id).execute()
                except Exception:  # noqa: BLE001
                    logger.warning("export_jobs progress güncellemesi başarısız (job=%s)", job_id)

            if processed % 5000 == 0 or processed == total:
                logger.info(
                    "%d/%d işlendi (eşleşti: %d, hata: %d)",
                    processed, total, matched, errors,
                )

        # ── Track metadata enrichment ─────────────────────────────────────────
        # Adım 1: Spotify'dan ISRC + temel metadata çek (title, artists, duration_ms).
        #   tracks tablosunu doldurmak için Spotify hâlâ primary kaynak çünkü
        #   play_events'te spotify_track_uri var → ID zaten biliniyor, /search yok.
        #   NOT: /tracks?ids= Dev Mode'da 403; tekil /tracks/{id} kullanılır.
        #
        # Adım 2: Genre enrichment — Deezer→MusicBrainz→Last.fm (Spotify kota bağımsız).
        #   tracks.genres alanı bu adımda doldurulur. Spotify bu adımda kullanılmaz.
        #
        # Spotify başarısız/kota biterse: play_events yazıldı, track_id=NULL kalır;
        # event silinmez (project rules §3). Sonraki ZIP yüklemesinde backfill devam eder.

        if _spotify_enabled:
            unique_ids: list[str] = []
            seen: set[str] = set()
            for r in rows:
                sid = _spotify_id_from_uri(r.get("spotify_track_uri"))
                if sid and sid not in seen:
                    seen.add(sid)
                    unique_ids.append(sid)

            if unique_ids:
                logger.info("Spotify: %d eşsiz track çekiliyor (tekil /tracks/{id})", len(unique_ids))
                fetched = get_tracks_by_ids(
                    unique_ids,
                    settings.spotify_client_id,
                    settings.spotify_client_secret,
                    _http,
                )
                for meta in fetched.values():
                    upsert_track(meta, client)

                # Set-based backfill: play_events.track_id'leri yeni track'lere bağla
                try:
                    res = client.rpc(
                        "backfill_play_events_track_ids", {"p_user_id": user_id}
                    ).execute()
                    backfilled = res.data if isinstance(res.data, int) else 0
                    matched += backfilled or 0
                    logger.info("Backfill: %s event track'e bağlandı", backfilled)
                except Exception:  # noqa: BLE001
                    logger.warning("Backfill RPC başarısız (job=%s)", job_id)
        else:
            logger.info("Spotify devre dışı — track metadata atlandı, genre enrichment yine çalışır")

        # ── Genre enrichment: Deezer primary, MusicBrainz + Last.fm fallback ───
        # Spotify kotasından bağımsız çalışır. tracks tablosundaki ISRC'li ama
        # genre'siz kayıtları zenginleştirir. API key yok = Deezer tek katman.
        try:
            from app.services.deezer_enrichment import run_genre_enrichment_batch
            genre_stats = run_genre_enrichment_batch(
                client,
                _http,
                lastfm_api_key=settings.lastfm_api_key,
                batch_limit=500,
            )
            logger.info(
                "Genre enrichment: %d işlendi, %d zenginleşti, %d başarısız",
                genre_stats["processed"], genre_stats["enriched"], genre_stats["failed"],
            )
        except Exception:  # noqa: BLE001
            logger.warning("Genre enrichment başarısız — işleme devam ediyor (job=%s)", job_id)

        # İşlenen ZIP'i Storage'dan sil (ham kişisel veri tutulmaz)
        _cleanup_storage(client, settings.export_bucket, path)

        _final_update: dict[str, Any] = {
            "status": "completed",
            "completed_at": datetime.now(timezone.utc).isoformat(),
            "total_events": total_in_zip,
            "matched_events": matched,  # batch backfill sonrası nihai eşleşme sayısı
            "skipped_events": skipped + skipped_old,
        }
        if _period_start:
            _final_update["period_start"] = _period_start
            _final_update["period_end"] = _period_end
        client.table("export_jobs").update(_final_update).eq("id", job_id).execute()
        logger.info(
            "Export tamamlandı: job=%s — ZIP'te %d event, %d yeni işlendi, %d eski atlandı",
            job_id, total_in_zip, processed, skipped_old,
        )

        # Export tamamlandı → metadata enrichment kuyruğuna tetikleme mesajı bırak
        try:
            from app.queue import send_metadata_message
            send_metadata_message({"trigger": "export_complete", "job_id": job_id})
            logger.info("Metadata enrichment kuyruğa alındı (job=%s)", job_id)
        except Exception:  # noqa: BLE001
            logger.warning("Metadata enrichment kuyruğa alınamadı (devam ediliyor)")

    except Exception as exc:  # noqa: BLE001
        logger.exception("Export başarısız: job=%s", job_id)

        try:
            from app.services.logger import log_event
            log_event(
                operation="process_export",
                severity="critical",
                user_id=user_id,
                error_code="EXPORT_PROCESS_FAILED",
                error_message=str(exc)[:2000],
                related_id=job_id,
            )
        except Exception:  # noqa: BLE001
            pass  # logger failure must not mask original exception

        client.table("export_jobs").update(
            {"status": "failed", "error_message": str(exc)[:500]}
        ).eq("id", job_id).execute()
        raise

    finally:
        try:
            _http.close()
        except Exception:  # noqa: BLE001
            pass


def _cleanup_storage(client: Any, bucket: str, path: str) -> None:
    """İşlenen ZIP'i Storage'dan sil (ham kişisel veri tutulmaz)."""
    try:
        client.storage.from_(bucket).remove([path])
    except Exception:  # noqa: BLE001
        logger.warning("Storage temizliği başarısız: %s", path)