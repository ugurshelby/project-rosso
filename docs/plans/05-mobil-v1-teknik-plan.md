# Mobil V1 — kalan işler

> **Otorite kararı:** [`../decisions/karar-mobil-uygulama-stratejisi.md`](../decisions/karar-mobil-uygulama-stratejisi.md)
> **Vizyon + tam teknik gerekçe:** [`../reference/efendim-mobil-vizyonu.md`](../reference/efendim-mobil-vizyonu.md)
>
> **CANLI:** `apps/mobile` (Expo SDK 54), 5 sekme (Ana/Zevkin/Recap/Sosyal/Profil),
> gerçek RPC'ler, mesaj gönderme, story-deck, dinleme geçmişi ekranı, React Query
> cache (`staleTime`/`gcTime` ayarlı). Metro bundle sıfır hata.
>
> **Bu dosyada yalnız AÇIK iş kalır** (Belge Yaşam Döngüsü — `docs/README.md`).
> Stack/mimari gerekçeleri (Expo seçimi, monorepo, ayrı UI katmanı, dark-first,
> 5 sekme kuralı) yukarıdaki iki referans belgede — burada tekrarlanmaz.

---

## 🔴 M8 — APK build (Efendim'e bağlı, tek adım)

- [ ] `eas login` + `eas build -p android --profile preview` → indirilebilir .apk.
      Yol tarifi: [`../../apps/mobile/APK-NASIL-ALINIR.md`](../../apps/mobile/APK-NASIL-ALINIR.md)
      ⚠ Agent login TETİKLEYEMEZ (non-interactive) — komutu Efendim çalıştırır.
      Build linki formatı: `expo.dev/accounts/ugurshelby/projects/rosso-mobile/builds/<ID>`

---

## ✅ V1 ekranları — TAMAMLANDI (2026-08-06 ölçümü)

Bu bölüm "Playlist ve Ayarlar ekranları YOK" diyordu — **2026-07-29 ölçümüydü,
bayatlamış**. Bugün `apps/mobile/src/screens/` sayıldı: **16 ekran** var.

- [x] **Çalma Listeleri** — `PlaylistsScreen.tsx` + `PlaylistDetailScreen.tsx`
- [x] **Ayarlar** — `SettingsScreen.tsx` (Profil sekmesi altında yığın)

⚠ Ders: plan maddesi "yok" diyorsa **karar anında yeniden say** — bu iki ekran
plan güncellenmeden yazılmıştı ve madde bir haftadır yanlış duruyordu.

---

## 🟡 M7 — Offline deneyim (yarım)

React Query cache **var** (bellekte), ama:
- [ ] 🔴 **Kalıcı cache — EFENDİM'İN ONAYI GEREKİYOR** (agent tek başına yapmaz)
      `AsyncStorage` + `persistQueryClient` kullanılmıyor; uygulama kapanınca
      cache uçuyor, yeniden açılışta her şey ağdan geliyor.

      ⚠ **Neden durdum (2026-08-06):** iki yeni bağımlılık gerekiyor —
      `@react-native-async-storage/async-storage` ve
      `@tanstack/react-query-persist-client`. İkisi de kurulu DEĞİL (ölçüldü).
      project rules §5 `package.json` değişikliğini ve bağımlılık eklemeyi
      **"dur ve sor"** listesine koyuyor. Gece oturumunda tek başıma
      eklemedim.

      Onay gelirse iş küçük: iki paket + `App.tsx`'te `PersistQueryClientProvider`
      sarmalaması + `maxAge` ayarı. ⚠ Token'lar `expo-secure-store`'da kalmalı,
      AsyncStorage'a **asla** yazılmamalı (düz metin — mobil kırmızı çizgisi).
- [ ] **Offline görünüm doğrulanmadı** — "bağlantı kopunca çökmez, cache'ten
      gösterir" kriteri canlı cihazda hiç test edilmedi (§1.5: ölçülmeden "var" denmez).
      APK elde edilince fiziksel cihazda uçak modu testi.

---

## 🟡 Kalan içerik işi (ana plandan buraya taşındı)

- [x] **Recap story-deck — kalan kartlar mobilde** *(2026-08-06)*.
      3 kart eklendi: **ses manzarası** (24 saatlik sütun grafiği + zirve saat) ·
      **keşif** (o dönem ilk tanışılanlar) · **zirve gün** (en yoğun tek gün).
      Mobil artık 5 değil **8 kart** gösteriyor.

      ⚠ **Kök neden veri değil, sözleşmeydi:** `recaps.payload` canlıda **12
      alan** taşıyor (ölçüldü), mobil okuyucusu yalnız 5'ini alıyordu. Yani
      kartlar "yazılmamış" değildi — `queries.ts`'e üç alan eklemek yetti.
      Plan "sonraki katmanda" diyerek işi olduğundan büyük göstermiş.

      Kalan `matrix`/`placard`: payload'da **yok** (12 alan sayıldı), yani web'e
      özgü türetilmiş kartlar. Mobile taşınması ayrı bir iş.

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
