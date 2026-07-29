# Mobil V1 — kalan işler

> **Otorite kararı:** [`../decisions/karar-mobil-uygulama-stratejisi.md`](../decisions/karar-mobil-uygulama-stratejisi.md)
> **Vizyon + tam teknik gerekçe:** [`../reference/efendim-mobil-vizyonu.md`](../reference/efendim-mobil-vizyonu.md)
>
> **CANLI:** `apps/mobile` (Expo SDK 54), 5 sekme (Ana/Zevkin/Recap/Sosyal/Profil),
> gerçek RPC'ler, mesaj gönderme, story-deck, dinleme geçmişi ekranı, React Query
> cache (`staleTime`/`gcTime` ayarlı). Metro bundle sıfır hata.
>
> **Bu dosyada yalnız AÇIK iş kalır** (Belge Yaşam Döngüsü, project rules §4.5).
> Stack/mimari gerekçeleri (Expo seçimi, monorepo, ayrı UI katmanı, dark-first,
> 5 sekme kuralı) yukarıdaki iki referans belgede — burada tekrarlanmaz.

---

## 🔴 M8 — APK build (Efendim'e bağlı, tek adım)

- [ ] `eas login` + `eas build -p android --profile preview` → indirilebilir .apk.
      Yol tarifi: [`../../apps/mobile/APK-NASIL-ALINIR.md`](../../apps/mobile/APK-NASIL-ALINIR.md)
      ⚠ Agent login TETİKLEYEMEZ (non-interactive) — komutu Efendim çalıştırır.
      Build linki formatı: `expo.dev/accounts/ugurshelby/projects/rosso-mobile/builds/<ID>`

---

## 🟡 V1 kapsamında olup HENÜZ YAZILMAMIŞ ekranlar (2026-07-29 ölçüldü)

Plan "web'deki tüm ana sayfalar V1'de" diyordu; ekran dosyaları sayıldı, **ikisi yok**:

- [ ] **Çalma Listeleri ekranı** — `apps/mobile/src/screens/` altında playlist
      ekranı YOK (web'de `/playlists` canlı). Hangi sekmenin altına gireceği
      tasarım kararı (5 sekme sınırı aşılamaz — muhtemelen Ana Sayfa yığını).
- [ ] **Ayarlar ekranı** — mobilde YOK. Hesap/platform bağlantısı/çıkış akışı
      web'de var, mobilde yok. Profil sekmesi altına yığın olarak eklenebilir.

> Not: Bu iki ekran olmadan da APK alınabilir — M8'i bloklamazlar. Ama "V1 = web'in
> tüm ana sayfaları" kabul kriteri (bkz. aşağı) bunlar olmadan karşılanmıyor.

---

## 🟡 M7 — Offline deneyim (yarım)

React Query cache **var** (bellekte), ama:
- [ ] **Kalıcı cache yok** — `AsyncStorage` + `persistQueryClient` kullanılmıyor.
      Uygulama kapanınca cache uçuyor → yeniden açılışta her şey ağdan geliyor.
- [ ] **Offline görünüm doğrulanmadı** — "bağlantı kopunca çökmez, cache'ten
      gösterir" kriteri canlı cihazda hiç test edilmedi (§1.5: ölçülmeden "var" denmez).
      APK elde edilince fiziksel cihazda uçak modu testi.

---

## 🟡 Kalan içerik işi (ana plandan buraya taşındı)

- [ ] **Recap story-deck — kalan kartlar mobilde.** Web'de 10 kart canlı; mobil
      `RecapStoryScreen` soundscape/discovery/matrix/placard kartlarını taşımıyor.

---

## ✅ Başarı kriterleri — V1 kabul (kalanlar işaretsiz)

- [ ] Android APK olarak test edilebilir *(M8)*
- [ ] Web'deki tüm temel sayfaları içerir *(Playlist + Ayarlar eksik)*
- [ ] Temel offline deneyim sunar *(kalıcı cache yok, test edilmedi)*
- [x] Aynı backend altyapısını kullanır (Supabase + mevcut RPC'ler)
- [x] Platforma özel ayrı UI katmanı (React Native, web bileşeni sarmalanmadı)
- [x] Güçlü cache sistemi (React Query, `staleTime`/`gcTime`) — *kalıcılık hariç*
- [x] Bottom Navigation 5 sekmeyi geçmez (Ana/Zevkin/Recap/Sosyal/Profil)
- [x] Dark-First tema (`theme/tokens.ts`)
- [x] Yalnızca native driver animasyonları
- [x] 1:1 görsel oranı kuralı (story-deck)
