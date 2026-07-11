# Cursor Görevi — Playlist Detay Sayfası (Spotify UI Kit esinli)

> Kaynak: Spotify iOS UI Kit 2024 (Figma, Community). Efendim onayladı (2026-07-10).
> Bu görev **saf görünüm** işidir — veri/RPC değişmez. Referans görseller bu klasörde:
> `playlist-ekrani.png`, `album-ekrani.png`.

## ⛔ SINIR
- **Sadece** şu dosyalara dokun:
  - `src/components/playlists/playlist-detail-hero.tsx` (+ CSS modülü)
  - `src/components/playlists/track-table.tsx` (+ CSS modülü)
  - `src/components/playlists/playlist-detail.module.css`
- `src/app/(dashboard)/playlists/[id]/page.tsx` **veri sorgusuna DOKUNMA** — yalnız
  gerekiyorsa mevcut prop'ları yeni bileşenlere geçir.
- `worker/`, `supabase/`, `src/lib/`, `src/app/api/` → **YASAK**.
- Yeni veri gerektiren hiçbir şey ekleme (öneri kartları HARİÇ — o ayrı, backend'de,
  bkz. aşağıda "Kapsam dışı").

## İlke: Kopyalama, çıkar
Spotify'ın rengini/fontunu (yeşil #1ed760, Circular Std) **ALMA**. Rosso'nun kendi
palet token'larını kullan (`--color-*`, aktif palete göre değişir). Alınan şey
**düzen ve hiyerarşi disiplini**, marka değil.

---

## Spotify'dan çıkarılan tasarım dersleri (gerçek token'larıyla)

Figma değişkenlerinden okundu:
- Metin **iki kademe**, üçüncü yok: `text-primary #fff` (parlak) + `text-secondary
  #b3b3b3` (sönük). → Rosso karşılığı: `--color-text-primary` + `--color-text-secondary`.
- **Tek** marka vurgusu, yalnız birincil eylemde: `surface-product #1ed760`.
  → Rosso karşılığı: `--color-accent` (palete göre; Yeşil Tereyağı'nda #ffefb3).
- Zemin düz `#121212`, **gölge yok, kart-içinde-kart yok**.

---

## GÖREV 1 — Hero'yu "kapağa gömülü başlık"a çevir
Referans: `playlist-ekrani.png` üst bölüm.
- Kapak görseli tam genişlik; **alt kenarı zemine gradient ile erisin** (ayrı başlık
  bloğu değil, başlık kapağın alt-sol üstüne binsin).
- Başlığın altına **tek satır bağlam**: bizde `description` varsa o; yoksa
  "`{track_count} şarkı · {platform}`". Spotify'daki "Made for X" satırının karşılığı.
- Dikey yer kazancı hedef: mevcut hero'dan **daha kısa** olmalı (mobilde ölç).

## GÖREV 2 — Aksiyon şeridi + tek vurgulu birincil eylem
Referans: `playlist-ekrani.png` ikon sırası.
- İkincil eylemler (senkron aç/kapa, `⋯`) **sola**, sönük/çizgili.
- **Birincil eylem** (bizde: senkron/taşı — hangisi bağlamsalsa) sağda, **dolu accent
  renkli yuvarlak buton**, tek başına. Squint-test'te ilk o görünmeli.
- Not: Bizde otomatik "çal" yok; birincil eylem senkron toggle veya "Spotify'da aç"
  olabilir — mevcut `SyncToggle`/`PlaylistDetailHero` prop'larıyla çöz.

## GÖREV 3 — Şarkı listesini iki-kademeye sadeleştir
Referans: `playlist-ekrani.png` liste. Dosya: `track-table.tsx`.
- Her satır: küçük kapak + **şarkı adı (primary)** + **sanatçı (secondary)** + sağda `⋯`.
- Tür/süre/ISRC gibi **üçüncü kademe bilgiyi satırdan çıkar** (gerekirse `⋯` menüsüne).
- Amaç: "az bilgi = okunur liste". Satır yüksekliği ve dokunma hedefi ≥ 44px.

---

## Kapsam DIŞI (bunu Cursor YAPMAZ — Claude backend'de yapacak)
**Bento "benzer playlist / sevebileceğin şarkılar" öneri kartları.** Bu görsel olarak
`album-ekrani.png`'deki "You might also like" grid'ine benzeyecek AMA arkasında yeni
bir RPC (playlist DNA'sına göre öneri) var. Backend spec'inde ayrı FAZ. Cursor bu
bölümü **eklemez**; Claude RPC'yi kurunca UI'ı da o aşamada yapılır.

## Teslim
- `npm run type-check` temiz · `npm run lint` yeni hata yok · `npm run build` geçer.
- Mobilde (390px) yatay scroll YOK.
- Sınır kontrolü: `git status --short worker/ supabase/ src/lib/ src/app/api/ | grep '^ M'` → boş.
