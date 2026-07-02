"""ytmusic_liked — resmi YouTube Data API v3 ile 'Beğenilen Videolar' fetch testleri."""
from app.services.ytmusic_liked import fetch_liked_videos


class _Resp:
    def __init__(self, payload):
        self._payload = payload
    def raise_for_status(self): pass
    def json(self):
        return self._payload


def test_fetch_liked_videos_resolves_playlist_id_then_items():
    calls = []
    class _Http:
        def get(self, url, headers=None, params=None):
            calls.append(url)
            if "channels" in url:
                return _Resp({
                    "items": [{"contentDetails": {"relatedPlaylists": {"likes": "LL123"}}}],
                })
            return _Resp({
                "items": [{
                    "snippet": {
                        "resourceId": {"videoId": "vid1"},
                        "title": "Song Title",
                        "videoOwnerChannelTitle": "Artist Channel",
                        "publishedAt": "2026-01-01T00:00:00Z",
                    }
                }],
                "nextPageToken": None,
            })

    result = fetch_liked_videos("token", _Http())
    assert len(result) == 1
    assert result[0]["video_id"] == "vid1"
    assert any("channels" in c for c in calls)
    assert any("playlistItems" in c for c in calls)


def test_fetch_liked_videos_no_playlist_returns_empty():
    class _Http:
        def get(self, url, headers=None, params=None):
            return _Resp({"items": []})
    result = fetch_liked_videos("token", _Http())
    assert result == []


def test_fetch_liked_videos_pagination():
    """50'den fazla beğeni varsa nextPageToken takip edilmeli."""
    calls = []
    class _Http:
        def get(self, url, headers=None, params=None):
            calls.append((url, dict(params or {})))
            if "channels" in url:
                return _Resp({
                    "items": [{"contentDetails": {"relatedPlaylists": {"likes": "LL123"}}}],
                })
            page_token = (params or {}).get("pageToken")
            if not page_token:
                return _Resp({
                    "items": [{"snippet": {"resourceId": {"videoId": f"v{i}"},
                                            "title": "T", "videoOwnerChannelTitle": "C",
                                            "publishedAt": "2026-01-01T00:00:00Z"}}
                               for i in range(50)],
                    "nextPageToken": "page2",
                })
            return _Resp({
                "items": [{"snippet": {"resourceId": {"videoId": "v50"},
                                        "title": "T", "videoOwnerChannelTitle": "C",
                                        "publishedAt": "2026-01-01T00:00:00Z"}}],
                "nextPageToken": None,
            })

    result = fetch_liked_videos("token", _Http())
    assert len(result) == 51
