"""playlist_reco_pkg_runner — aday süzgeci, tavan, izolasyon (paket #7).

⚠ EN KRİTİK TEST: `test_tavan_asilirsa_kalanlar_ertesi_geceye_kalir`.
Her paket ~6 sn. Tavan olmasaydı kullanıcı sayısı artınca cron saatlerce
koşar ve Railway'de birikirdi.

⚠ İKİNCİ KRİTİK: `test_aday_listesi_DB_tarafinda_suzuluyor`. Süzgeç
(`last_viewed_at` son 30 gün + test profili dışlama) DB'de yapılıyor;
runner'a taşınsaydı project rules §4.3'ün ~1000 satır kırpma tuzağına düşerdi.
"""
from datetime import datetime, timedelta, timezone

from app.pipeline import playlist_reco_pkg_runner as runner


def _iso(hours_ago: float) -> str:
    return (datetime.now(timezone.utc) - timedelta(hours=hours_ago)).isoformat()


class _FakeClient:
    """`playlist_reco_candidates` (user, playlist) çifti döner.

    pkg_ages:  {(user, playlist): saat} — paketin yaşı; yoksa paket hiç yok.
    empty_set: {(user, playlist)} — RPC False döner (öneri yok).
    fail_set:  {(user, playlist)} — RPC patlar (izolasyon).
    """

    def __init__(self, candidates, pkg_ages=None, empty_set=None, fail_set=None):
        self._candidates = candidates
        self._pkg_ages = pkg_ages or {}
        self._empty = set(empty_set or [])
        self._fail = set(fail_set or [])
        self.built: list[tuple[str, str]] = []
        self.rpc_names: list[str] = []
        self.tables: list[str] = []

    def rpc(self, fn, params):
        client = self
        self.rpc_names.append(fn)
        if fn == "playlist_reco_candidates":
            class _E:
                def execute(self):
                    class _R:
                        data = [
                            {"user_id": u, "playlist_id": p}
                            for u, p in client._candidates
                        ]
                    return _R()
            return _E()

        assert fn == "build_playlist_reco_pkg", f"beklenmeyen RPC: {fn}"
        key = (params["p_user_id"], params["p_playlist_id"])

        class _E:
            def execute(self):
                if key in client._fail:
                    raise RuntimeError("boom")
                client.built.append(key)
                class _R:
                    data = False if key in client._empty else True
                return _R()
        return _E()

    def table(self, name):
        self.tables.append(name)
        assert name == "playlist_reco_pkg"
        client = self

        class _Q:
            def __init__(self):
                self._uid = None
                self._pid = None

            def select(self, *a, **k):
                return self

            def eq(self, col, val):
                if col == "user_id":
                    self._uid = val
                elif col == "playlist_id":
                    self._pid = val
                return self

            def gte(self, *a, **k):
                return self

            def limit(self, *a, **k):
                return self

            def execute(self):
                age = client._pkg_ages.get((self._uid, self._pid))
                fresh = age is not None and age < runner.STALE_AFTER_HOURS

                class _R:
                    data = [{"generated_at": _iso(age or 0)}] if fresh else []
                return _R()

        return _Q()


def test_aday_yoksa_empty_doner():
    result = runner.run_playlist_reco_pkg(_FakeClient([]))
    assert result["outcome"] == "empty"
    assert result["packages_written"] == 0


def test_aday_listesi_DB_tarafinda_suzuluyor():
    """⚠ `last_viewed_at` süzgeci ve test-profili dışlaması DB'de (0173).

    Runner'a taşınsaydı §4.3'ün ~1000 satır kırpma tuzağına düşerdi.
    """
    client = _FakeClient([("u1", "p1")])
    runner.run_playlist_reco_pkg(client)

    assert "playlist_reco_candidates" in client.rpc_names
    # Kullanıcı listesi RPC'si KULLANILMAMALI — anahtar user × playlist.
    assert "recap_real_user_ids" not in client.rpc_names


def test_paketi_olmayan_playlist_uretilir():
    client = _FakeClient([("u1", "p1"), ("u1", "p2")])
    result = runner.run_playlist_reco_pkg(client)

    assert client.built == [("u1", "p1"), ("u1", "p2")]
    assert result["packages_written"] == 2
    assert result["outcome"] == "success"


def test_dogru_rpc_ve_tablo_kullaniliyor():
    """⚠ Yedi paket runner'ı benzer — yanlış ad sessiz hata."""
    client = _FakeClient([("u1", "p1")])
    runner.run_playlist_reco_pkg(client)

    assert "build_playlist_reco_pkg" in client.rpc_names
    assert "build_mood_pkg" not in client.rpc_names
    assert "build_user_stats_pkg" not in client.rpc_names
    assert client.tables == ["playlist_reco_pkg"]


def test_tavan_asilirsa_kalanlar_ertesi_geceye_kalir():
    """⚠ EN KRİTİK: her paket ~6 sn; tavan olmasa cron saatlerce koşar."""
    fazla = runner.MAX_PACKAGES_PER_RUN + 7
    client = _FakeClient([("u1", f"p{i}") for i in range(fazla)])
    result = runner.run_playlist_reco_pkg(client)

    assert len(client.built) == runner.MAX_PACKAGES_PER_RUN
    assert result["capped"] == 7
    assert result["packages_written"] == runner.MAX_PACKAGES_PER_RUN


def test_tavan_altinda_capped_sifir():
    client = _FakeClient([("u1", "p1"), ("u1", "p2")])
    result = runner.run_playlist_reco_pkg(client)
    assert result["capped"] == 0


def test_taze_paket_atlanir():
    """20 saatlik eşiğin bekçisi — bozulursa cron her koşumda ~6 sn x N harcar."""
    client = _FakeClient([("u1", "p1")], pkg_ages={("u1", "p1"): 5})
    result = runner.run_playlist_reco_pkg(client)

    assert client.built == []
    assert result["skipped"] == 1
    assert result["outcome"] == "empty"


def test_bayat_paket_yeniden_uretilir():
    client = _FakeClient([("u1", "p1")], pkg_ages={("u1", "p1"): 25})
    result = runner.run_playlist_reco_pkg(client)

    assert client.built == [("u1", "p1")]
    assert result["packages_written"] == 1


def test_esikte_duran_paket_taze_sayilir():
    client = _FakeClient([("u1", "p1")], pkg_ages={("u1", "p1"): 19})
    result = runner.run_playlist_reco_pkg(client)
    assert client.built == []
    assert result["skipped"] == 1


def test_oneri_yoksa_hata_degil_empty():
    """⚠ RPC False = 'oneri yok / sahiplik tutmadi', HATA DEĞİL."""
    client = _FakeClient([("u1", "p1")], empty_set=[("u1", "p1")])
    result = runner.run_playlist_reco_pkg(client)

    assert result["errors"] == 0
    assert result["empty"] == 1
    assert result["packages_written"] == 0
    assert result["outcome"] == "empty"


def test_bir_playlistin_hatasi_digerlerini_durdurmaz():
    client = _FakeClient(
        [("u1", "p1"), ("u1", "p2"), ("u1", "p3")],
        fail_set=[("u1", "p2")],
    )
    result = runner.run_playlist_reco_pkg(client)

    assert set(client.built) == {("u1", "p1"), ("u1", "p3")}
    assert result["outcome"] == "partial"
    assert result["errors"] == 1
    assert result["packages_written"] == 2


def test_hepsi_patlarsa_error():
    client = _FakeClient(
        [("u1", "p1"), ("u1", "p2")],
        fail_set=[("u1", "p1"), ("u1", "p2")],
    )
    result = runner.run_playlist_reco_pkg(client)

    assert result["outcome"] == "error"
    assert result["errors"] == 2


def test_force_tazelik_kontrolunu_atlar():
    client = _FakeClient([("u1", "p1")], pkg_ages={("u1", "p1"): 1})
    result = runner.run_playlist_reco_pkg(client, force=True)

    assert client.built == [("u1", "p1")]
    assert result["skipped"] == 0


def test_farkli_kullanicilarin_playlistleri_birlikte_islenir():
    client = _FakeClient([("u1", "p1"), ("u2", "p2")])
    result = runner.run_playlist_reco_pkg(client)

    assert set(client.built) == {("u1", "p1"), ("u2", "p2")}
    assert result["packages_written"] == 2


def test_tazelik_kontrolu_patlarsa_uretilir():
    class _BrokenTable(_FakeClient):
        def table(self, name):
            class _Q:
                def select(self, *a, **k): return self
                def eq(self, *a, **k): return self
                def gte(self, *a, **k): return self
                def limit(self, *a, **k): return self
                def execute(self): raise RuntimeError("tablo yok")
            return _Q()

    client = _BrokenTable([("u1", "p1")])
    runner.run_playlist_reco_pkg(client)

    assert client.built == [("u1", "p1")]


def test_aday_sorgusu_patlarsa_error():
    class _BrokenRpc(_FakeClient):
        def rpc(self, fn, params):
            raise RuntimeError("aday listesi yok")

    result = runner.run_playlist_reco_pkg(_BrokenRpc([("u1", "p1")]))

    assert result["outcome"] == "error"
    assert result["packages_written"] == 0


def test_eksik_alanli_aday_atlanir():
    """Aday satırında user_id/playlist_id yoksa sessizce atlanmalı."""
    class _PartialClient(_FakeClient):
        def rpc(self, fn, params):
            self.rpc_names.append(fn)
            if fn == "playlist_reco_candidates":
                class _E:
                    def execute(self):
                        class _R:
                            data = [
                                {"user_id": "u1", "playlist_id": "p1"},
                                {"user_id": None, "playlist_id": "p2"},
                                {"user_id": "u3", "playlist_id": None},
                            ]
                        return _R()
                return _E()
            return super().rpc(fn, params)

    client = _PartialClient([])
    result = runner.run_playlist_reco_pkg(client)

    assert client.built == [("u1", "p1")]
    assert result["packages_written"] == 1
