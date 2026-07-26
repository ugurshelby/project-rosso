# UI Terim Sözlüğü — Rosso (★ CANLI KURAL)

> **Bu dosya bağlayıcıdır:** arayüzde yeni metin yazarken veya düzeltirken bu
> tabloya UY. Aynı kavram her yerde aynı kelimeyle anılmalı.
> 2026-07-19'da `superpowers/reports/ui-sozluk.md`'den buraya taşındı (canlı
> kural olduğu için arşive değil `reference/`'a).
>
> Kaynak tarih: 2026-07-10 · Faz 4 (erişilebilirlik & tutarlılık)
> Ton otoritesi: [`../vision/kimlik-ve-ilkeler.md`](../vision/kimlik-ve-ilkeler.md) ·
> [`../vision/konumlandirma-ve-narratif.md`](../vision/konumlandirma-ve-narratif.md)
> Teşhis kaynağı: [`ui-metin-envanteri.md`](ui-metin-envanteri.md)

Bu sözlük, arayüzde aynı kavramın **tek kelimeyle** anılmasını sağlar. Yeni metin yazarken veya düzeltirken bu tabloya uy.

---

## 1. Birincil terimler (kanonik)

| Kavram | Kanonik ifade | Kullanım | Kaçınılacak |
|---|---|---|---|
| Playlist | **çalma listesi** | Nav, başlık, buton, yardım | "Playlist" (yalnızca kod/API adında) |
| Playlists (nav) | **Çalma listeleri** | Sidebar, sayfa başlığı | "Playlist'ler" |
| Recap | **Recap** | Ürün özelliği adı — değişmez | "Özet", "Wrapped" (karşılaştırmada OK) |
| Taste | **Taste** (nav) / **dinleme profili** (açıklama) | Nav kısa; sayfa içi açıklamada uzun form | "Taste profili" tekrarı |
| Migrate | **taşıma** / **playlist taşıma** | `/migrate`, landing | "migrate", "migration" |
| Sync | **eşitleme** | Ayarlar, otomasyon | "sync", "senkronizasyon" (gerekmedikçe) |
| Export (Spotify ZIP) | **dinleme geçmişi yükleme** | Ayarlar → Export | "export", "import" |
| Import (genel) | **yükleme** / **içe aktarma** | Dosya bağlamında | "import job" |
| Dashboard | **Ana Sayfa** | Nav | "Dashboard" |
| Discover | **Keşif** | Nav, sayfa | "Discover" |
| Profile (kendi) | **Profil** | Nav | — |
| Public profile | **profil kartı** / **@kullanıcı adı** | Sosyal bağlam | "public profile" |
| Platform bağlantısı | **platform bağlantısı** / **bağla** | Ayarlar | "connect", "OAuth" |
| Listening history | **dinleme geçmişi** | Export, taste, help | "streaming history", "event" |
| Play count | **X kez** | Recap, listeler | "stream", "play" |
| Duration | **dk** / **saat** | Metrikler | ham ms kullanıcıya gösterilmez |
| Empty state | **Henüz … yok** + ne yapmalı | Tüm boş durumlar | "Veri yok", "No data" |
| Error (genel) | Ne oldu + ne yapmalı (3 parça) | Hata kartları | "Bir hata oluştu" |
| Free tier | **Free** (plan adı) / **ücretsiz katman** | Pricing | "FREE", "₺0 forever" |
| Pro tier | **Pro** (plan adı) | Pricing | "Premium", "Elite" |
| Alpha | **Alfa** | Pricing, landing | "BETA", "LIVE" |

---

## 2. Hitap ve ton

| Kural | Örnek |
|---|---|
| Samimi **sen** dili | "Bağlantını kaldırırsan…" |
| Kesme işareti doğru | Spotify'a, Rosso'nun, Ayarlar'dan |
| Sayılar TR formatı | `12.847` (binlik nokta) |
| Tarih | `10 Temmuz 2026` |
| Marka adları İngilizce kalır | Spotify, Apple Music, YouTube Music, Rosso |
| Kıyas yok | "top %", "sıralama", "leaderboard" kullanılmaz |
| Lehine çerçeveleme | "Henüz yeterli geçmiş yok" ✓ · "Verin eksik" ✗ |

---

## 3. Erişilebilirlik kuralları

| Öğe | Kural | Örnek |
|---|---|---|
| İkon-only buton | `aria-label` zorunlu | `aria-label="Sil"` |
| Dekoratif ikon | `aria-hidden` | Lucide ikonlar buton içinde |
| Anlamlı görsel | `alt` = içerik tanımı | `alt="Nowadays — çalma listesi kapağı"` |
| Dekoratif görsel (yanında metin var) | `alt=""` + parent `aria-label` | Playlist kartı linki |
| Form alanı | `<label htmlFor>` veya WaveInput label | E-posta, Şifre |
| Sekme grubu | `role="tablist"` + `aria-selected` | Recap top list |
| Yükleme | `role="status"` veya metin | "Giriş yapılıyor…" |
| Hata | `role="alert"` | ErrorCard |
| Nav | `aria-label` + `aria-current="page"` | Bottom nav, marketing nav |

### WaveInput (login/register)

- `label` prop görsel etiket; `htmlFor` + `id` ile input'a bağlı (Faz 4 düzeltmesi).
- Form düzeyinde `aria-label="Giriş formu"` mevcut.

### Bilinçli boş `alt` (dekoratif)

- Playlist kartı: Link `aria-label={playlist.name}`; kapak dekoratif (`alt=""`).
- Marquee şeritleri: `aria-hidden="true"` — asıl liste okunur.

### Düzeltilen `alt` örnekleri (Faz 4)

- Recap top list: şarkı/sanatçı adı
- Taste loyal artists: sanatçı adı
- Discover/messages avatar: kullanıcı adı

---

## 4. Sayfa bazlı terim tercihleri

| Sayfa | Tercih edilen terimler |
|---|---|
| `/` landing | taşıma, dinleme profili, Recap, güvenle bağla |
| `/pricing` | Alfa, Free/Pro, analitik ücretsiz, taşıma Pro'da |
| `/help` | SSS, platform özellikleri matrisi |
| `/settings/export` | dinleme geçmişi ZIP, işleniyor, dinleme kaydı |
| `/playlists` | çalma listesi, şarkı sayısı, son güncelleme |
| `/migrate` | taşıma, eşleşme, hedef platform |
| `/discover` | keşif, uyum, bugün 5 eşleşme |
| `/recap` | dönem, en çok dinlenen, paylaş |

---

## 5. İngilizce sızıntısı — yasak liste (UI)

`Loading…` · `Submit` · `Error` · `No data` · `Sync` (kullanıcı metninde) ·
`Export`/`Import` (başlıkta) · `event` (kullanıcı metninde) · `API` · `cron` ·
`not_realtime` · `VAULT ACCESS` · cookie banner İngilizce

---

## 6. Yapısal erişilebilirlik (spec dışı — rapor)

| Madde | Neden |
|---|---|
| Hamburger label → input üzerinde (mevcut) | Çalışıyor; görsel label htmlFor yok |
| Tüm CoverArt bileşenlerinde zorunlu alt prop | Tip değişikliği `src/lib` dışı bileşen — gelecek iş |
| Admin sayfaları İngilizce export terimleri | İç kullanım, düşük öncelik |

---

## 7. İlişkili dosyalar

| Dosya | Rol |
|---|---|
| `docs/reference/ui-metin-envanteri.md` | Faz 1 teşhis |
| `docs/reference/ui-referans-analizi.md` | Faz 3 özet |
| `docs/design/references/ui-referans-ekran-spec.md` | Referans otoritesi |
| `archive/oturum-notlari/faz2-uygulama-ozeti.md` | Faz 2 metin düzeltmeleri |

---

*Son güncelleme: 2026-07-10 — Faz 4 teslimi.*
