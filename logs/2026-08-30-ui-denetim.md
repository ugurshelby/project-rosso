# Rosso UI Denetim — 2026-08-30
**İncelenen commit(ler):** `9a62b82`
**Kapsam:** web + mobil

## Özet
🟢 5 düzeltildi · 🟡 0 açık · 🔴 2 raporlandı

## 🟢 Düzeltilenler
| Bulgu | Dosya | Ne yaptım |
|---|---|---|
| Mobil girişte form paneli temel kural tarafından yeniden `100svh` yapılıyor; sayfa 932px ekranda 1259px'e uzuyor ve “Giriş yap” ilk ekranın dışında kalıyordu. | `src/app/(auth)/auth.module.css` | Mobil kuralı temel `.rightPanel` kuralının arkasına taşıdım. Yerel karede sayfa 932px'e indi; hikâye, alanlar ve ana eylem tek ekrana sığdı. |
| Yeni basma geri bildirimi eklenen Recap ilerleme çizgileri 3px, Journey yıl düğmeleri 36px; rapor ve otomasyon seçimleri de 44px dokunma sınırının altındaydı. | `src/components/recap/recap-deck.module.css` · `src/components/journey/journey-chapter-rail.module.css` · `src/app/(dashboard)/messages/[id]/chat.module.css` · `src/app/(dashboard)/playlists/create/automations.module.css` · `src/app/onboarding/onboarding.module.css` | İnce çizgi ve yıl düğmelerinin görünüşünü değiştirmeden isabet alanını 44px'e çıkardım; küçük seçim düğmelerine 44px alt sınır koydum. |
| Bazı yeni `:active` ölçekleri `transition-property` içinde değildi; basma ve bırakma aniden sıçrıyordu. | Journey, Recap, sohbet, otomasyon ve onboarding stilleri | İlgili geçişlere yalnız `transform` ekledim; 100ms basma dili artık iki yönde de tutarlı. |
| Giriş hikâye şeridindeki “analiz et” sistem dili ürünün hafıza anlatısıyla çelişiyordu. | `src/app/(auth)/login/page.tsx` | “taşı, hatırla, paylaş” olarak değiştirdim. |
| Takip denetiminde hareket azaltma açıkken navigasyon basma ölçeği ve sosyal sekme yayı sürüyor; dekoratif hover dokunmatikte yapışabiliyor, bazı basma süreleri 80ms'e düşüyordu. | `src/components/nav/nav.module.css` · `src/app/(dashboard)/social/social-client.tsx` · dokunulan auth/Journey/Recap/seçim stilleri | Hareket azaltmada tüm basma ölçeklerini ve sosyal yayı kapattım; hover'ları fare yeteneğiyle sınırladım, basma ritmini 100ms'e eşitledim ve Recap çizgisini basınca küçülen fizik diline aldım. |

## 🟡 Sarı (plan + durum)
| Bulgu | Plan | Durum |
|---|---|---|
| Açık sarı bulgu yok. | — | — |

## 🔴 Kırmızı (dokunulmadı)
| Bulgu | Etki | Öneri |
|---|---|---|
| Yeni `SPRING_UI` `{ bounce: 0, duration: 0.35 }` kullanıyor; bağlayıcı üç tasarım belgesi ise `{ stiffness: 380, damping: 34 }` değerini değiştirilemez Rosso hareket imzası sayıyor. | Dashboard, sosyal, Journey ve Recap'teki 12 kullanım aynı committe farklı bir fizik tarifine geçti; hareket dili ile yazılı anayasa artık aynı şeyi söylemiyor. | Efendim tek reçeteyi seçsin; ardından ya merkezi belirteç ya da üç bağlayıcı belge tek turda hizalansın. |
| Değişmeyen landing bölümünde “Aynı veri modeli … tek ekosistem” metni hâlâ kullanıcıya sistem diliyle konuşuyor. | Merak ve hatırlama anlatısı, özellik listesi/jargon tonuna düşüyor. | Landing metnini ayrı ürün dili turunda, somut bir anı/değişim cümlesiyle yeniden kur. |

## Değişmeyen ama doğrulanan yüzeyler
- `/` ✓ Canlı masaüstü + mobil kare; çerez kararı sonrası tarayıcı etkileşimi; yatay taşma yok.
- `/login` ✓ Canlı masaüstü + mobil kare; yanlış giriş hata durumu görünür ve anlaşılır. Mobil form düzeltmesi yerelde tekrar kareyle doğrulandı.
- `/dashboard`, `/taste`, `/journey`, `/recap`, `/playlists`, `/settings` ⚠ Bu çalıştırmada `ROSSO_EMAIL` / `ROSSO_PASSWORD` bulunmadığı için kimlikli canlı kare alınamadı; oturumsuz yönlendirme akışı otomatik test kapsamındadır.
- Mobil Home, Taste, Journey, Recap, Playlists ve Login rotaları ✓ Kod haritasında mevcut; mobil tür denetimi ve 236 test geçti.

## Doğrulama
- `build` ✓ · `test` 748/748 ✓ · `lint` 0 hata ✓ · `type-check` ✓
- Public responsive düzen: 13/13 ✓ (4 sağlayıcı testi, özellik bayrağı kapalı olduğu için atlandı).
- Expo Doctor: 17/18; `expo` ve `expo-constants` yalnız yama sürümünde geride. Bu commit mobil bağımlılık değiştirmediği için kapsam dışı bırakıldı.

## Sonraki denetim odağı
- Kimlikli tarayıcı oturumuyla korumalı web rotalarında hareket ritmi ve 44px isabet alanlarını gerçek etkileşimle doğrulamak.
