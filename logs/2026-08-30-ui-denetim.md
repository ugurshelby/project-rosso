# Rosso UI Denetim — 2026-08-30
**İncelenen commit(ler):** `1d240827bae5be87cf9262d4a93d5a4c4dd80eac`
**Kapsam:** web + mobil

## Özet
🟢 3 düzeltildi · 🟡 0 açık · 🔴 0 raporlandı

Son push; Dashboard, Recap & Journey ve Landing katmanlarının kurallarıyla
karşılaştırıldı. Yeni renk, yazı tipi veya katman sızıntısı görülmedi. Değişen
yaylar yalnız `transform`/`opacity` kullanıyor; yeni kullanıcı metni olmadığı
için dil süzgecinde yeni jargon bulunmadı.

## 🟢 Düzeltilenler
| Bulgu | Dosya | Ne yaptım |
|---|---|---|
| Yıllık ve aylık arşiv kartlarının hareket azaltma kuralı, kartların `:hover`/`:active` kurallarından önce kaldığı için CSS sıralamasında eziliyordu. Hareket azaltma açıkken kartlar yine 1–2 piksel yükseliyordu. | `src/app/(dashboard)/recap/recap.module.css` | Kuralı kart etkileşimlerinden sonraya taşıdım. Ölçüm: önce `translateY(-2px/-1px)`, sonra `transform: none`. Normal kipte yükselme ve `%99` basma geri bildirimi korunuyor. |
| Ana sayfadaki çerez bildirimi, hareket azaltma açıkken de aşağıdan kayarak geliyordu. | `src/components/marketing/cookies-banner.tsx` | Bildirimin giriş hareketine `prefers-reduced-motion` karşılığı ekledim. Ölçüm: üretimde `animation-name: slideUp`, düzeltilen yerelde `animation-name: none`. |
| Recap arşiv kartlarının dekoratif `:hover` yükselmesi ve kapak parlaması dokunmatik cihazlarda yapışık kalabiliyordu. | `src/app/(dashboard)/recap/recap.module.css` | Dekoratif hover kurallarını gerçek fare yeteneğiyle sınırladım. Ölçüm: mobil dokunuş sonrası `transform: none`, kapak opaklığı `%30/%22`; masaüstü farede `-2px/-1px` ve `%42/%34` korunuyor. |

## 🟡 Sarı (plan + durum)
| Bulgu | Plan | Durum |
|---|---|---|
| Bulgu yok. | — | Kapalı |

## 🔴 Kırmızı (dokunulmadı)
| Bulgu | Etki | Öneri |
|---|---|---|
| Bulgu yok. | — | — |

## Değişmeyen ama doğrulanan yüzeyler
- `/` ✓ Üretimde masaüstü + mobil toplam 11 kare; yatay taşma ve konsol hatası
  yok. Çerez seçimi çalışıyor; “Ücretsiz başla” çağrısı `/register` sayfasına
  gidiyor. Düzeltme sonrası yerel kareler yeniden alındı.
- `/dashboard`, `/taste`, `/journey`, `/recap`, `/playlists`, `/settings`:
  masaüstü + mobil üretim smoke isteği temiz; yatay taşma yok ve kimliksiz
  ziyaretçi doğru biçimde `/login?next=…` kapısına gidiyor.
- `/recap`, `/recap/[period]`, `/profile`, `/u/[username]`: değişen bileşenlerin
  katman, yay ve hareket azaltma sözleşmeleri kodda doğrulandı. Bu ortamda
  `ROSSO_EMAIL` / `ROSSO_PASSWORD` bulunmadığı için kimlikli içerik karesi
  alınamadı; bu nedenle görsel içeriğe ilişkin ölçülmemiş bir başarı iddiası
  yok.
- Mobil Home, Taste, Journey, Recap, Playlists ve Login kod rotaları değişmedi.
  Tür kontrolü ve 236 mobil test geçti; Android üretim paketi 1.654 modülle
  başarıyla oluşturuldu. Gerçek cihaz görsel turu bu koşuda yapılmadı.

## Doğrulama
- `build` ✓
- `type-check` ✓
- `test` ✓ — 88 dosya, 748 test
- `lint` ✓ — 0 hata; kapsam dışı mevcut 61 uyarı
- Tarayıcı kontrolleri: 19 geçti, 4 atlandı; kaldırılmış `/migrate` rotasını
  hâlâ bekleyen kapsam dışı eski kontrol başarısız.
- Mobil: tür kontrolü ✓ · 236 test ✓ · Android dışa aktarma ✓. Expo denetimi
  17/18; depodaki `expo` ve `expo-constants` sürümleri beklenen yama
  sürümünden bir geride. Bu denetimde bağımlılık değiştirilmedi.

## Sonraki denetim odağı
Kimlikli oturum bilgisi sağlanan ilk turda `/recap` arşiv kartlarının ve
`/recap/[period]` kapak–plaket geçişlerinin gerçek içerikle masaüstü + mobil
karelerini tamamla.
