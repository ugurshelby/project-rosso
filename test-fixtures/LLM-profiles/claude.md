# Claude — Test Profilleri

## Örtüşme Haritası

| Çift | Senaryo | Beklenen |
|---|---|---|
| U1 ↔ U2 | Çok ortak şarkı + tür | Yüksek |
| U2 ↔ U3 | Ortak tür (indie/alt), farklı şarkı | Orta |
| U1 ↔ U4 | Sadece nadir sanatçı: Slowdive | Nadir ortak sinyali |
| U5 ↔ hepsi | Türk pop/arabesk — hiç ortak yok | Düşük (kontrol) |
| U3 ↔ U4 | Kısmi tür (electronic) | Orta-düşük |

---

## U1 — Kerem

```json
{
  "username": "keremcadence",
  "display_name": "Kerem",
  "bio": "Gece yarısı gitar riffleri ve uzun sürüşler.",
  "birth_date": "1999-04-12",
  "gender": "male",
  "gender_pref": ["female"],
  "is_discoverable": true,
  "city": "Ankara", "country": "TR",
  "university": "ODTÜ", "occupation": "Yazılım Geliştirici",
  "profile_interests": ["automotive", "vinyl", "gaming", "concerts"],
  "profile_prompts": [
    {"q": "Beni en iyi anlatan şarkı", "a": "Slowdive — Alison. Sebep sorma."},
    {"q": "Konser alanında beni nerede bulursun?", "a": "En arkada, hoparlöre yaslanmış."}
  ],
  "listening_identity": "alternative rock / shoegaze ağırlıklı, indie serpiştirilmiş",
  "behavior": {"shuffle_rate": 0.15, "completion_rate": 0.92, "skip_rate": 0.08, "night_owl": true, "peak_hours": [23,0,1,2]},
  "play_events_target": 640,
  "date_span": "2024-09-01 → 2026-07-01",
  "top_tracks": [
    {"key": "alison|slowdive", "genres": ["shoegaze","dream pop"], "plays": 47},
    {"key": "there there|radiohead", "genres": ["alternative rock","art rock"], "plays": 41},
    {"key": "my iron lung|radiohead", "genres": ["alternative rock"], "plays": 33},
    {"key": "black|pearl jam", "genres": ["grunge","rock"], "plays": 29},
    {"key": "when the sun hits|slowdive", "genres": ["shoegaze"], "plays": 26},
    {"key": "1979|the smashing pumpkins", "genres": ["alternative rock"], "plays": 24},
    {"key": "sober to death|car seat headrest", "genres": ["indie rock"], "plays": 21},
    {"key": "everlong|foo fighters", "genres": ["alternative rock"], "plays": 19}
  ],
  "platform_mix": {"spotify": 0.85, "youtube_music": 0.15}
}
```

---

## U2 — Selin

```json
{
  "username": "selinwaves",
  "display_name": "Selin",
  "bio": "Playlist'im ruh halimden hızlı değişiyor.",
  "birth_date": "2001-08-30",
  "gender": "female",
  "gender_pref": ["male", "female"],
  "is_discoverable": true,
  "city": "İstanbul", "country": "TR",
  "university": "Boğaziçi", "occupation": "Grafik Tasarımcı",
  "profile_interests": ["film","photography","concerts","vinyl"],
  "profile_prompts": [
    {"q": "En çok tekrar ettiğim şarkı", "a": "There There. Yıllardır aynı."},
    {"q": "İlk konserim", "a": "13 yaşında, ailemden habersiz."}
  ],
  "listening_identity": "alternative rock + indie rock, U1 ile bilinçli yüksek örtüşme",
  "behavior": {"shuffle_rate": 0.35, "completion_rate": 0.81, "skip_rate": 0.19, "night_owl": false, "peak_hours": [18,19,20,21]},
  "play_events_target": 580,
  "date_span": "2024-11-01 → 2026-07-01",
  "top_tracks": [
    {"key": "there there|radiohead", "genres": ["alternative rock","art rock"], "plays": 44, "shared_with": "U1"},
    {"key": "my iron lung|radiohead", "genres": ["alternative rock"], "plays": 30, "shared_with": "U1"},
    {"key": "1979|the smashing pumpkins", "genres": ["alternative rock"], "plays": 28, "shared_with": "U1"},
    {"key": "sober to death|car seat headrest", "genres": ["indie rock"], "plays": 25, "shared_with": "U1"},
    {"key": "everlong|foo fighters", "genres": ["alternative rock"], "plays": 22, "shared_with": "U1"},
    {"key": "motion sickness|phoebe bridgers", "genres": ["indie folk","indie rock"], "plays": 31},
    {"key": "ceilings|lizzy mcalpine", "genres": ["indie folk"], "plays": 27},
    {"key": "chinatown|bleachers", "genres": ["indie pop"], "plays": 18}
  ],
  "platform_mix": {"spotify": 1.0}
}
```

---

## U3 — Deniz

```json
{
  "username": "denizmodular",
  "display_name": "Deniz",
  "bio": "4/4 kick ve kahve.",
  "birth_date": "1997-01-22",
  "gender": "non-binary",
  "gender_pref": ["male", "female", "non-binary"],
  "is_discoverable": true,
  "city": "İzmir", "country": "TR",
  "university": "Ege Üniversitesi", "occupation": "Ses Mühendisi",
  "profile_interests": ["djing","synths","coffee","festivals"],
  "profile_prompts": [
    {"q": "Sabah 4'te ne dinlerim?", "a": "Hâlâ aynı set, henüz bitmedi."}
  ],
  "listening_identity": "electronic/techno ağırlıklı, kenarında indie electronic (U2 ile tür köprüsü)",
  "behavior": {"shuffle_rate": 0.05, "completion_rate": 0.96, "skip_rate": 0.04, "night_owl": true, "peak_hours": [1,2,3,4]},
  "play_events_target": 710,
  "date_span": "2024-06-01 → 2026-07-01",
  "top_tracks": [
    {"key": "opus|eric prydz", "genres": ["progressive house","electronic"], "plays": 52},
    {"key": "windowlicker|aphex twin", "genres": ["idm","electronic"], "plays": 38},
    {"key": "avril 14th|aphex twin", "genres": ["ambient","electronic"], "plays": 35},
    {"key": "midnight city|m83", "genres": ["indie electronic","synth-pop"], "plays": 30},
    {"key": "genesis|justice", "genres": ["electronic","french house"], "plays": 27},
    {"key": "innerbloom|rüfüs du sol", "genres": ["indie electronic","house"], "plays": 24},
    {"key": "motion sickness|phoebe bridgers", "genres": ["indie folk","indie rock"], "plays": 9, "shared_with": "U2"}
  ],
  "platform_mix": {"spotify": 0.6, "apple_music": 0.4}
}
```

---

## U4 — Mert

```json
{
  "username": "mert808",
  "display_name": "Mert",
  "bio": "Bas yoksa şarkı yok.",
  "birth_date": "2003-11-05",
  "gender": "male",
  "gender_pref": ["female", "non-binary"],
  "is_discoverable": true,
  "city": "Bursa", "country": "TR",
  "university": "Uludağ Üniversitesi", "occupation": "Öğrenci",
  "profile_interests": ["basketball","sneakers","producing","gaming"],
  "profile_prompts": [
    {"q": "Guilty pleasure", "a": "Bir shoegaze albümü var, kimseye söylemem."}
  ],
  "listening_identity": "hip-hop ağırlıklı; tek nadir kesişim: Slowdive (U1 ile nadir ortak sinyali)",
  "behavior": {"shuffle_rate": 0.72, "completion_rate": 0.58, "skip_rate": 0.42, "night_owl": false, "peak_hours": [14,15,16,17]},
  "play_events_target": 890,
  "date_span": "2025-01-01 → 2026-07-01",
  "top_tracks": [
    {"key": "sicko mode|travis scott", "genres": ["hip hop","trap"], "plays": 61},
    {"key": "dna.|kendrick lamar", "genres": ["hip hop","conscious hip hop"], "plays": 49},
    {"key": "runaway|kanye west", "genres": ["hip hop"], "plays": 40},
    {"key": "nights|frank ocean", "genres": ["r&b","alternative r&b"], "plays": 36},
    {"key": "hotel lobby|quavo", "genres": ["trap"], "plays": 25},
    {"key": "one more time|daft punk", "genres": ["electronic","french house"], "plays": 14},
    {"key": "alison|slowdive", "genres": ["shoegaze","dream pop"], "plays": 11, "shared_with": "U1", "note": "NADİR ORTAK — kritik test sinyali"}
  ],
  "platform_mix": {"spotify": 0.5, "youtube_music": 0.5}
}
```

---

## U5 — Ayşe (Kontrol Grubu)

```json
{
  "username": "aysenostalji",
  "display_name": "Ayşe",
  "bio": "Yeni şarkı yok, eski şarkı çok.",
  "birth_date": "1994-06-18",
  "gender": "female",
  "gender_pref": ["male"],
  "is_discoverable": true,
  "city": "Adana", "country": "TR",
  "university": "Çukurova Üniversitesi", "occupation": "Öğretmen",
  "profile_interests": ["cooking","travel","reading"],
  "profile_prompts": [
    {"q": "Araba yolculuğunda ilk şarkı", "a": "Hep aynısı, 20 yıldır."}
  ],
  "listening_identity": "Türk pop / arabesk / klasik Türk müziği — DİĞER 4 PROFİLLE SIFIR ÖRTÜŞME",
  "behavior": {"shuffle_rate": 0.20, "completion_rate": 0.89, "skip_rate": 0.11, "night_owl": false, "peak_hours": [8,9,19,20]},
  "play_events_target": 520,
  "date_span": "2024-08-01 → 2026-07-01",
  "top_tracks": [
    {"key": "şımarık|tarkan", "genres": ["turkish pop"], "plays": 43},
    {"key": "aşk|sezen aksu", "genres": ["turkish pop"], "plays": 38},
    {"key": "gülpembe|barış manço", "genres": ["anatolian rock","turkish folk"], "plays": 34},
    {"key": "seni yazdım|müslüm gürses", "genres": ["arabesk"], "plays": 29},
    {"key": "islak islak|hakan taşıyan", "genres": ["arabesk"], "plays": 22},
    {"key": "unutamadım|sertab erener", "genres": ["turkish pop"], "plays": 20}
  ],
  "platform_mix": {"spotify": 0.7, "youtube_music": 0.3}
}
```

---

## Cinsiyet Filtresi Doğrulama Matrisi

| | U1 (m→f) | U2 (f→m,f) | U3 (nb→hepsi) | U4 (m→f,nb) | U5 (f→m) |
|---|---|---|---|---|---|
| **U1** | — | ✅ çift yönlü | ❌ (U1 nb istemiyor) | ❌ (ikisi de m) | ✅ çift yönlü |
| **U2** | ✅ | — | ✅ çift yönlü | ✅ çift yönlü | ❌ (ikisi de f) |
| **U3** | ❌ | ✅ | — | ✅ çift yönlü | ❌ (U5 nb istemiyor) |
| **U4** | ❌ | ✅ | ✅ | — | ✅ çift yönlü |
| **U5** | ✅ | ❌ | ❌ | ✅ | — |

> **Not:** U1↔U2 hem cinsiyet filtresinden geçiyor hem de yüksek skor üretmeli — motorun "happy path"i. U1↔U4 skor olarak yüksek nadir-ortak sinyali taşısa da cinsiyet filtresi tarafından elenmeli; bu, filtrenin skordan önce çalıştığını doğrulayan test.

`play_events` üretiminde: `ms_played` alanını `completion_rate` etrafında normal dağılımla, `played_at` değerlerini `peak_hours` yoğunluklu üret; `skipped=true` olanlarda `reason_end="fwdbtn"`, tam dinlemelerde `reason_end="trackdone"` kullan.
