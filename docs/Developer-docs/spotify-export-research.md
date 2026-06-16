# Spotify Export Pipeline — Araştırma Notları

> **Kaynak:** Notebook LM — Spotify Extended Streaming History dokümantasyonu  
> **Tarih:** Haziran 2025  
> **Amaç:** Faz 3 (Export Pipeline) için mimari kararları desteklemek

---

## 1. StreamingHistory Dosya Bölünme Kriteri

**Notebook LM Cevabı:** Belgeler bu konuda teknik bir kriter belirtmiyor.  
Sadece "hesabınızın tüm ömrü boyunca olan dinleme geçmişini içerir" diyor.

**Gerçek Veriden Gözlem (kendi export'umuzdan):**
- `StreamingHistory_Audio_0.json`, `_1.json`, `_2.json` şeklinde numaralandırılıyor
- `StreamingHistory_Video_2023.json` gibi yıl içeren isimler de var
- Aynı dosyada Mayıs 2023, Ağustos 2023, Ekim 2023 kayıtları bir arada

**Mimari Karar:**
```
Dosya adındaki yıl veya numara ÖNEMLİ DEĞİL.
Tüm StreamingHistory_*.json dosyaları birleştirilir,
sonra ts alanına göre kronolojik sıralanır.
Dosya adına güvenme — ts'e güven.
```

---

## 2. ms_played = 0 Durumu

**Notebook LM Cevabı:** Belgeler sadece "milisaniye cinsinden çalma süresi" diyor.
0 değerinin sebepleri veya nasıl işlenmesi gerektiği belirtilmemiş.

**Gerçek Veriden Gözlem:**
```json
{ "ms_played": 0, "master_metadata_track_name": null }  → boş kayıt
{ "ms_played": 622, "skipped": true }                   → anında skip
{ "ms_played": 4265, "skipped": true }                  → kısa dinleme
```

**Mimari Karar:**
```python
MIN_MS_PLAYED = 5000  # 5 saniye

# ms_played = 0 → kesinlikle at (hiç çalmamış)
# ms_played < 5000 → at (anlamsız sinyal)
# ms_played >= 5000 + skipped = true → SAKLA
#   Sebep: "En çok skip ettiğin şarkılar" istatistiği için gerekli
#   play_events'e skipped=true ile yazılır, analytics'te filtrelenir
```

---

## 3. reason_start ve reason_end Değerleri

**Notebook LM Cevabı:** Sadece örnekler var — "trackdone", "endplay".
Tam değer listesi veya "unknown" ne zaman geldiği belirtilmemiş.

**Gerçek Veriden Gözlem:**
```
reason_start: "unknown"    → çoğu kayıtta bu geliyor
reason_end:   "endplay"    → normal bitiş
reason_end:   "fwdbtn"     → skip butonu (muhtemelen)
```

**Mimari Karar:**
```
reason_start ve reason_end veritabanında TEXT olarak saklanır.
Enum tanımlanmaz — bilinmeyen değerler kaybolmasın.
İstatistikte kullanım: reason_end = 'fwdbtn' → skip sinyali
(skipped alanıyla birlikte kullanılabilir, tek başına güvenilmez)
```

---

## 4. Duplicate Kayıtlar (aynı ts + uri)

**Notebook LM Cevabı:** ts'in "parçanın ne zaman durduğunu" gösterdiği belirtilmiş.
Aynı ts + uri çiftinin neden tekrar gelebileceği açıklanmamış.

**Gerçek Veriden Gözlem:**
```json
{ "ts": "2023-08-27T08:52:41Z", "spotify_track_uri": "spotify:track:0C8m...", "ms_played": 6744 }
{ "ts": "2023-08-27T08:52:41Z", "spotify_track_uri": "spotify:track:2gN4...", "ms_played": 0 }
```
Aynı timestamp'te farklı URI'ler var — bu duplicate değil, farklı kayıt.

**Mimari Karar:**
```python
# Duplicate key: (ts, spotify_track_uri OR spotify_episode_uri)
# Aynı ts + AYNI uri = duplicate → at
# Aynı ts + FARKLI uri = farklı kayıt → sakla

dedup_key = (raw['ts'], raw.get('spotify_track_uri') or raw.get('spotify_episode_uri'))
```

---

## 5. Audiobook Alanları

**Notebook LM Cevabı:** Belgelerde sadece müzik ve podcast alanları açıklanmış.
audiobook_title, audiobook_uri, audiobook_chapter_uri gibi alanlar dokümanda yok.

**Gerçek Veriden Gözlem:**
```json
"audiobook_title": null,
"audiobook_uri": null,
"audiobook_chapter_uri": null,
"audiobook_chapter_title": null
```
Alanlar mevcut ama null geliyor (bu hesapta audiobook yok).

**Mimari Karar:**
```python
# Bu alanlar yeni export formatına eklendi
# Eski export formatında hiç yoktu (migration riski)
# classify_event() önce audiobook_title'a bakmalı

def classify_event(raw: dict) -> str:
    if raw.get("audiobook_title"):      return "audiobook"
    elif raw.get("episode_name"):       return "podcast"
    elif raw.get("master_metadata_track_name"): return "music"
    else:                               return "unknown"

# audiobook alanları veritabanında saklanır ama
# analytics'te şimdilik kullanılmaz (kapsam dışı)
```

---

## 6. incognito_mode ve Analytics

**Notebook LM Cevabı:** "Gizli Oturum sırasında dinlenip dinlenmediğini gösterir."
Wrapped'ın bu kayıtları sayıp saymadığı belirtilmemiş.

**Mimari Karar:**
```sql
-- incognito eventler veritabanında saklanır (veri kaybı olmasın)
-- Analytics sorgularında varsayılan olarak filtrelenir
-- Kullanıcı tercihle açabilir: "Gizli dinlemeleri de say"

WHERE incognito_mode = false  -- varsayılan filtre
-- veya
WHERE incognito_mode = false OR incognito_mode IS NULL
```

**UX Notu:** Settings'te toggle: "Gizli oturum dinlemelerini istatistiklere dahil et"

---

## 7. platform Alanı

**Notebook LM Cevabı:** Sadece "Android OS" ve "Google Chromecast" örnek verilmiş.
Tam liste yok.

**Gerçek Veriden Gözlem:**
```
"platform": "android"   → tüm kayıtlarda bu geldi
```

**Muhtemel Değerler (inference):**
```
android, ios, web_player, desktop (Windows/Mac), 
cast (Chromecast), tv (Smart TV), speaker (Connect)
```

**Mimari Karar:**
```
platform alanı TEXT olarak saklanır, enum değil.
Bilinmeyen değerler kaybolmasın.
İleride "Hangi cihazdan dinliyorsun?" grafiği için kullanılabilir.
```

---

## Özet — Pipeline Mimari Kararları

| Sorun | Karar |
|---|---|
| Dosya bölünme kriteri | ts'e göre sırala, dosya adına bakma |
| ms_played = 0 | At |
| ms_played < 5000 | At |
| skipped = true | Sakla, analytics'te filtrele |
| Duplicate | ts + uri çifti key, aynıysa at |
| Audiobook alanları | classify_event'e ekle, DB'ye yaz |
| incognito_mode | DB'ye yaz, analytics'te varsayılan filtrele |
| reason_start/end | TEXT sakla, enum tanımlama |
| platform | TEXT sakla, enum tanımlama |
| ip_addr | ASLA veritabanına yazma |
