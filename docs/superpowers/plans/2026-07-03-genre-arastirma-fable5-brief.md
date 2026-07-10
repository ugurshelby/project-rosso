# Genre Enrichment Sistemi — Fable 5 Araştırma Brief'i (2026-07-03)

## Görev

Rosso'nun track genre (tür) enrichment sistemi track-merkezli çalışıyor ve
%42 oranında kalıcı başarısızlık (`lookup_failed`) veriyor. Kök nedenler
kısmen tespit edildi (aşağıda). Görevin: **manuel testlerle en iyi arama
formatını her platform için netleştirmek, ve artist-merkezli yeni bir
worker akışı tasarlamak.** Kod değişikliği yapma — sadece araştır, test et,
tasarım öner. Sonnet 5/Opus bulgularını gerçek koda geçirecek.

## Mevcut mimari (worker/app/)

- `pipeline/genre_runner.py` — ana enrichment cron'u, track-merkezli
- `services/deezer_genre.py`, `lastfm_genre.py`, `musicbrainz_genre.py` —
  3 platform kaynağı
- `services/artist_profile.py` — sanatçı DNA profili (cache, 30 gün TTL)
- `services/genre_normalize.py` — skor birleştirme, `SOURCE_WEIGHTS`,
  `are_related()` (tür akrabalığı)
- `pipeline/genre_backfill.py` — YAZILMIŞ AMA DEVREDE DEĞİL, sadece
  `db_tracks` kaynağını güvenilir sayıyor

## Şimdiye kadar doğrulanmış kök nedenler

**1. Track-seviyesi kesin-eşleşme sorgusu Türkçe büyük harflerde kırılıyor**
   (İ, Ş, Ğ, Ü, Ö, Ç). Deezer `artist:"X" track:"Y"` ve MusicBrainz
   `artist:"X" AND recording:"Y"` — ikisi de 8/8 test track'inde SIFIR
   sonuç verdi. Deezer'ın prefix'siz düz arama (`"artist title"`) 5/8
   buldu ama sonuç doğrulaması (gerçek sanatçı mı) şart — bir testte
   yanlış track döndü.

**2. Last.fm `track.getTopTags` çoğu zaman gerçekten boş (hata değil)** —
   Last.fm şarkıyı biliyor ama etiketlememiş. `track.search` (bulanık
   arama) 4/8'inde doğru başlığı buluyor ama KENDİSİ tag vermiyor — iki
   aşamalı kullanım gerekebilir (search ile doğrula → o başlıkla tekrar
   tag sorgusu dene).

**3. MusicBrainz düz sorgu güvenilmez** — milyonlarca alakasız sonuç,
   yanlış sanatçılar dönüyor. Bu 8 örnekte MB track-seviyesinde işe
   yaramadı.

**4. Artist-seviyesi bilgi zaten var ama track'lere hiç yansımıyor** —
   730 `lookup_failed` sanatçının 315'inde (%43) `artists` tablosunda
   GEÇERLİ bir profil zaten var (çoğunlukla `lastfm_artist` kaynaklı,
   net ve tek tür). Ama `genre_runner._build_from_artist_base()` sadece
   `{"deezer_artist", "db_tracks", "musicbrainz_artist"}` kaynaklarını
   güvenilir sayıyor, `lastfm_artist`'i bilerek dışlıyor (isim çakışması
   riski gerekçesiyle) — bu yüzden var olan doğru bilgi kullanılmıyor.

**5. Last.fm isim çakışması riski GERÇEK ama tespit edilebilir** —
   "Manifest" test edildi: `getTopTags` çelişkili türler döndü
   (`Drum and bass` + `death metal` + `Turkish Pop` bir arada — muhtemelen
   birden fazla "Manifest" grubunun tag'leri karışmış). Ama `getInfo`'nun
   `similar` alanı HER ZAMAN doğru bağlamı gösterdi (Manifest için
   `['Hepsi','Aleyna Tilki','Atiye']` — doğru, Türk pop). Aynı desen
   "Azer Bülbül"de de var (arabesk+black metal karışık ama similar doğru).
   Temiz sanatçılarda (Ati242, Şehinşah) hem tag'ler hem similar tutarlı.

## Efendim'in onayladığı yön (bu noktadan devam)

- Guven kriteri: **tag tutarlılığı** (dönen tag'ler `are_related()` ile
  karşılıklı akraba mı, yoksa birbirine zıt türler mi var) + **DB'de
  zaten N+ track'i olan sanatçılarda ekstra güven puanı**. İkisi birlikte.
- Sistem **artist-merkezli** olmalı: önce sanatçı profili sağlamca kurulur
  (birden fazla deneme ile, ilk sonuç bile olsa doğrulama şart), SONRA o
  sanatçının TÜM track'leri (dolu + lookup_failed) taranır — dolu
  olmayanlara zenginleştirilmiş artist genre'sı otomatik atanır.
- **Geri kontrol mekanizması şart**: sanatçı profili sonradan netleşirse
  (veya ilk kurulduğunda), o sanatçının eski `lookup_failed` track'leri
  otomatik güncellenmeli — şu anki sistemde track kalıcı kilitleniyor,
  sanatçı bulunsa bile.
- Az track'i olan/tek şarkısı dinlenen sanatçılarda başarısızlık kabul
  edilebilir (başka kullanıcı gelince zamanla düzelir) — bunun için özel
  bir çözüm aranmıyor.

## Senden istenenler

1. Daha fazla artist+track örneğiyle (bu brief'teki 8'den fazla, farklı
   dil/karakter setlerinden — Türkçe, İngilizce, karışık) 3 platformda
   paralel/hızlı test yap, her platform için en güvenilir "sorgu formatı
   + doğrulama adımı" kombinasyonunu netleştir.
2. Last.fm güven kriterini (tag tutarlılığı + track sayısı eşiği) somut
   sayılarla (eşik değerleri) öner — kaç track'ten sonra güven yeterli
   sayılsın, tag tutarsızlığı nasıl ölçülsün (are_related ile kaç %
   uyumsuzluk kabul edilir).
3. Artist-merkezli yeni worker akışının somut tasarımını (adım adım,
   hangi tabloya ne yazılır, backfill/geri-kontrol nasıl tetiklenir) yaz.
4. Bulguları `docs/superpowers/plans/` altına yeni bir belge olarak
   kaydet (bu dosyayı ELLEME, yeni dosya aç) — Sonnet 5/Opus bunu okuyup
   uygulama planına geçecek.

## Kısıtlar

- Kod değişikliği yapma, sadece test/araştırma/tasarım.
- DB'ye yazma yapma (okuma serbest, `mcp__supabase__execute_sql` ile).
- Gerçek API'lere (Deezer, Last.fm, MusicBrainz) canlı istek atman
  gerekiyor — rate limit'lere dikkat et (MusicBrainz ~1 req/sn).
- Last.fm API key: `.env.local` içinde `LAST_FM_API_KEY`.
