"""recap_runner — period türetme + build_recap çağrısı + idempotent/izolasyon."""
from datetime import date

from app.pipeline import recap_runner as runner
from app.pipeline.recap_runner import (
    RecapPeriod,
    derive_periods,
    month_label,
    select_periods_to_build,
)


# ─── month_label ──────────────────────────────────────────────────────────────

def test_month_label_turkce():
    assert month_label(2026, 5) == "Mayıs 2026"
    assert month_label(2025, 1) == "Ocak 2025"
    assert month_label(2025, 12) == "Aralık 2025"


# ─── derive_periods ───────────────────────────────────────────────────────────

def test_derive_tek_ay():
    # İlk dinleme = bugünle aynı ay → 1 aylık (live) + 1 yıllık (live)
    periods = derive_periods(date(2026, 6, 10), date(2026, 6, 20))
    months = [p for p in periods if p.period_type == "month"]
    years = [p for p in periods if p.period_type == "year"]
    assert len(months) == 1
    assert len(years) == 1
    assert months[0].status == "live"
    assert years[0].status == "live"
    assert months[0].period_label == "Haziran 2026"


def test_derive_gecmis_frozen_guncel_live():
    # Ocak 2025 → Haziran 2026 arası
    periods = derive_periods(date(2025, 1, 5), date(2026, 6, 15))
    months = [p for p in periods if p.period_type == "month"]
    years = [p for p in periods if p.period_type == "year"]
    # 2025: 12 ay, 2026: 6 ay = 18 aylık
    assert len(months) == 18
    # 2025 + 2026 = 2 yıllık
    assert len(years) == 2
    # Güncel dönem (Haziran 2026 + 2026) live, gerisi frozen
    haziran_2026 = next(p for p in months if p.period_label == "Haziran 2026")
    assert haziran_2026.status == "live"
    ocak_2025 = next(p for p in months if p.period_label == "Ocak 2025")
    assert ocak_2025.status == "frozen"
    yil_2025 = next(p for p in years if p.period_label == "2025")
    assert yil_2025.status == "frozen"
    yil_2026 = next(p for p in years if p.period_label == "2026")
    assert yil_2026.status == "live"


def test_derive_ay_sonu_dogru():
    periods = derive_periods(date(2024, 2, 1), date(2024, 2, 28))
    subat = next(p for p in periods if p.period_type == "month")
    assert subat.period_start == date(2024, 2, 1)
    assert subat.period_end == date(2024, 2, 29)  # 2024 artık yıl


def test_derive_yil_gecisi():
    periods = derive_periods(date(2025, 11, 1), date(2026, 1, 15))
    labels = [p.period_label for p in periods if p.period_type == "month"]
    assert labels == ["Kasım 2025", "Aralık 2025", "Ocak 2026"]


# ─── select_periods_to_build (idempotent) ─────────────────────────────────────

def test_select_live_her_zaman_frozen_yoksa():
    all_p = derive_periods(date(2025, 1, 1), date(2026, 6, 15))
    existing = set()  # hiç recap yok
    selected = select_periods_to_build(all_p, existing)
    assert len(selected) == len(all_p)  # hepsi üretilir


def test_select_mevcut_frozen_atlanir():
    all_p = derive_periods(date(2025, 1, 1), date(2026, 6, 15))
    # Ocak 2025 frozen zaten var → atlanmalı
    existing = {("month", "Ocak 2025"), ("year", "2025")}
    selected = select_periods_to_build(all_p, existing)
    labels = {(p.period_type, p.period_label) for p in selected}
    assert ("month", "Ocak 2025") not in labels
    assert ("year", "2025") not in labels
    # live dönemler her zaman içeride
    assert ("month", "Haziran 2026") in labels
    assert ("year", "2026") in labels


def test_select_live_frozen_olsa_bile_uretilir():
    # live dönem existing_frozen'da olamaz (frozen değil) → her zaman üretilir
    all_p = derive_periods(date(2026, 6, 1), date(2026, 6, 15))
    selected = select_periods_to_build(all_p, {("month", "Haziran 2026")})
    # Haziran 2026 status=live olduğu için existing frozen eşleşmesi onu etkilemez
    assert any(p.period_label == "Haziran 2026" and p.status == "live" for p in selected)


# ─── run_recap_refresh (fake client) ──────────────────────────────────────────

class _FakeClient:
    """play_events + recaps sorguları; build_recap rpc çağrılarını izler."""

    def __init__(self, user_ids, first_plays, existing_frozen=None, fail_users=None):
        self._user_ids = user_ids
        self._first_plays = first_plays  # {uid: "YYYY-MM-DD"}
        self._existing = existing_frozen or {}  # {uid: [(ptype, plabel), ...]}
        self._fail = set(fail_users or [])
        self.build_calls: list[dict] = []

    def table(self, name):
        return _Table(self, name)

    def rpc(self, fn, params):
        assert fn == "build_recap"
        client = self
        uid = params["p_user_id"]

        class _Exec:
            def execute(self):
                if uid in client._fail:
                    raise RuntimeError("boom")
                client.build_calls.append(params)
                class _R:
                    data = None
                return _R()
        return _Exec()


class _Table:
    def __init__(self, client, name):
        self.c = client
        self.name = name
        self._uid = None
        self._status = None

    def select(self, *a, **k):
        return self

    def eq(self, col, val):
        if col == "user_id":
            self._uid = val
        elif col == "status":
            self._status = val
        return self

    def order(self, *a, **k):
        return self

    def limit(self, *a, **k):
        return self

    def execute(self):
        c = self.c
        table = self.name
        uid = self._uid
        status = self._status

        class _R:
            pass

        r = _R()
        if table == "play_events" and uid is None:
            r.data = [{"user_id": u} for u in c._user_ids]
        elif table == "play_events":
            fp = c._first_plays.get(uid)
            r.data = [{"played_at": f"{fp}T00:00:00+00:00"}] if fp else []
        elif table == "recaps":
            pairs = c._existing.get(uid, [])
            r.data = [{"period_type": pt, "period_label": pl} for pt, pl in pairs]
        else:
            r.data = []
        return r


def test_run_bos_kullanici():
    result = runner.run_recap_refresh(_FakeClient([], {}))
    assert result["outcome"] == "empty"
    assert result["recaps_built"] == 0


def test_run_tek_kullanici_uretir():
    client = _FakeClient(["u1"], {"u1": "2026-06-01"})
    result = runner.run_recap_refresh(client, today=date(2026, 6, 15))
    assert result["outcome"] == "success"
    assert result["users_processed"] == 1
    # Haziran 2026 (live month) + 2026 (live year) = 2 çağrı
    assert result["recaps_built"] == 2
    labels = {c["p_period_label"] for c in client.build_calls}
    assert labels == {"Haziran 2026", "2026"}


def test_run_idempotent_frozen_atlar():
    client = _FakeClient(
        ["u1"], {"u1": "2025-01-01"},
        existing_frozen={"u1": [("month", "Ocak 2025"), ("year", "2025")]},
    )
    result = runner.run_recap_refresh(client, today=date(2025, 3, 15))
    built_labels = [(c["p_period_type"], c["p_period_label"]) for c in client.build_calls]
    # Ocak 2025 + 2025(year) frozen zaten var → atlanır; ama Mart 2025 live üretilir
    assert ("month", "Ocak 2025") not in built_labels
    assert ("month", "Mart 2025") in built_labels  # live
    assert ("year", "2025") in built_labels  # live year (mevcut frozen ama artık live)


def test_run_izolasyon_bir_kullanici_patlar():
    client = _FakeClient(
        ["u1", "u2"], {"u1": "2026-06-01", "u2": "2026-06-01"},
        fail_users=["u1"],
    )
    result = runner.run_recap_refresh(client, today=date(2026, 6, 15))
    assert result["outcome"] == "partial"
    assert result["errors"] == 1
    assert result["users_processed"] == 1  # u2 başarılı
