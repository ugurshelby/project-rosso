"""ytmusic_liked — 'Beğenilen Videolar' fetch + MÜZİK FİLTRESİ testleri.

Canlı ölçüm (2026-07-12): beğenilen 1.695 videonun yalnızca %8,4'ü müzikti.
`LL` playlist'i tüm YouTube'u kapsıyor — F1 videoları, vlog'lar, araba
incelemeleri `liked_songs_events`'e ŞARKI diye yazılıyordu.
"""
from app.services.ytmusic_liked import fetch_liked_videos, filter_music_video_ids


class _Resp:
    def __init__(self, payload, ok=True):
        self._payload = payload
        self._ok = ok

    def raise_for_status(self):
        if not self._ok:
            raise RuntimeError("HTTP hata")

    def json(self):
        return self._payload


def _channels_payload():
    return {"items": [{"contentDetails": {"relatedPlaylists": {"likes": "LL123"}}}]}


def _item(vid: str):
    return {
        "snippet": {
            "resourceId": {"videoId": vid},
            "title": f"Title {vid}",
            "videoOwnerChannelTitle": "Channel",
            "publishedAt": "2026-01-01T00:00:00Z",
        }
    }


class _Http:
    """categories: video_id -> categoryId. Listede olmayan video = SİLİNMİŞ."""

    def __init__(self, video_ids, categories):
        self.video_ids = video_ids
        self.categories = categories
        self.calls: list[str] = []

    def get(self, url, headers=None, params=None):
        self.calls.append(url)
        if "channels" in url:
            return _Resp(_channels_payload())
        if "playlistItems" in url:
            return _Resp({"items": [_item(v) for v in self.video_ids], "nextPageToken": None})
        if "videos" in url:
            ids = (params or {}).get("id", "").split(",")
            return _Resp({
                "items": [
                    {"id": v, "snippet": {"categoryId": self.categories[v]}}
                    for v in ids
                    if v in self.categories  # yoksa = silinmiş, dönmez
                ]
            })
        raise AssertionError(f"beklenmeyen url: {url}")


def test_muzik_olmayanlar_elenir():
    """F1 videosu (17=Spor) ve vlog (22) beğenilse bile ŞARKI sayılmamalı."""
    http = _Http(
        ["muzik1", "f1video", "vlog", "muzik2"],
        {"muzik1": "10", "f1video": "17", "vlog": "22", "muzik2": "10"},
    )

    result = fetch_liked_videos("token", http)

    assert [r["video_id"] for r in result] == ["muzik1", "muzik2"]


def test_silinmis_videolar_elenir():
    """videos.list silinmiş videoyu HİÇ döndürmez → kayda geçmemeli."""
    http = _Http(
        ["muzik1", "silinmis"],
        {"muzik1": "10"},  # 'silinmis' kasten yok
    )

    result = fetch_liked_videos("token", http)

    assert [r["video_id"] for r in result] == ["muzik1"]


def test_hic_muzik_yoksa_bos_doner():
    http = _Http(["f1", "vlog"], {"f1": "17", "vlog": "22"})
    assert fetch_liked_videos("token", http) == []


def test_playlist_id_cozulur_sonra_items_cekilir():
    http = _Http(["muzik1"], {"muzik1": "10"})

    result = fetch_liked_videos("token", http)

    assert len(result) == 1
    assert result[0]["video_id"] == "muzik1"
    assert any("channels" in c for c in http.calls)
    assert any("playlistItems" in c for c in http.calls)
    assert any("videos" in c for c in http.calls)


def test_playlist_yoksa_bos_doner():
    class _Empty:
        def get(self, url, headers=None, params=None):
            return _Resp({"items": []})

    assert fetch_liked_videos("token", _Empty()) == []


def test_pagination_takip_edilir():
    """50'den fazla beğeni varsa nextPageToken izlenmeli; filtre yine uygulanır."""
    cats = {f"v{i}": ("10" if i % 2 == 0 else "17") for i in range(51)}

    class _Paged:
        def get(self, url, headers=None, params=None):
            if "channels" in url:
                return _Resp(_channels_payload())
            if "playlistItems" in url:
                if not (params or {}).get("pageToken"):
                    return _Resp({
                        "items": [_item(f"v{i}") for i in range(50)],
                        "nextPageToken": "page2",
                    })
                return _Resp({"items": [_item("v50")], "nextPageToken": None})
            ids = (params or {}).get("id", "").split(",")
            return _Resp({
                "items": [{"id": v, "snippet": {"categoryId": cats[v]}} for v in ids if v in cats]
            })

    result = fetch_liked_videos("token", _Paged())

    # 51 videodan yalnız çift indeksliler müzik (0,2,...,50) = 26 adet
    assert len(result) == 26
    assert all(int(r["video_id"][1:]) % 2 == 0 for r in result)


def test_videos_list_50lik_batchlere_bolunur():
    """videos.list tek çağrıda en fazla 50 id kabul eder."""
    ids = [f"v{i}" for i in range(120)]
    batch_sizes: list[int] = []

    class _Batched:
        def get(self, url, headers=None, params=None):
            ids_param = (params or {}).get("id", "")
            batch_sizes.append(len(ids_param.split(",")))
            return _Resp({
                "items": [{"id": v, "snippet": {"categoryId": "10"}} for v in ids_param.split(",")]
            })

    music = filter_music_video_ids(ids, "token", _Batched())

    assert batch_sizes == [50, 50, 20]
    assert len(music) == 120


def test_videos_list_hatasinda_batch_atlanir_muzik_sayilmaz():
    """Hatayı 'hepsi müzik' saymak, temizlemeye çalıştığımız kirliliği geri getirir.

    Eksik veri, yanlış veriden iyidir — sonraki tur tekrar dener.
    """
    class _Failing:
        def get(self, url, headers=None, params=None):
            return _Resp({}, ok=False)

    assert filter_music_video_ids(["v1", "v2"], "token", _Failing()) == set()
