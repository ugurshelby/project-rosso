# Bildirim Severity → Surface — Tasarım Tekniği

> **Kaynak:** Instagram ilham envanteri (2026-08-05) · **Öncelik:** Yüksek  
> **Kod:** `src/components/ui/toast.tsx` · `src/components/ui/banner.tsx`  
> **Katman:** Dashboard (birincil); Landing/Auth (banner + toast)

---

## İlke: şiddet, yüzeyi belirler

Kullanıcıyı her mesaj için modal ile kesmek yorgunluk yaratır; kritik uyarıyı toast'ta göstermek kaçırılır.

| Severity | Yüzey | Süre / davranış | Rosso örneği |
|---|---|---|---|
| **Düşük** | **Toast** | 4–5s auto-dismiss; hover/focus'ta duraklar | "Panoya kopyalandı", "Ayar kaydedildi" |
| **Orta** | **Banner** | Manuel dismiss veya çözülene kadar | Spotify cezası, eşitleme gecikmesi, alfa duyurusu |
| **Yüksek** | **Modal** | Bloklayıcı; explicit onay | Hesap sil, playlist sil, kayıpsız çıkış uyarısı |
| **Pasif** | **Badge** | Nav ikonunda sayaç/nokta | Okunmamış mesaj, bekleyen taşıma |

---

## Toast kuralları

- Eşzamanlı **en fazla 3** toast; fazlası kuyruğa alınır veya en eskisi kaldırılır.
- `success` / `info` → `role="status"` · `error` → `role="alert"`
- Hover veya klavye odağında auto-dismiss **duraklar**.
- Modal **asla** pasif bilgi için kullanılmaz.

```tsx
toast('success', 'Kişisel bilgilerin kaydedildi.')
toast('error', 'Kaydedilemedi — tekrar dene.')
banner('info', 'Spotify geçici olarak yavaş — birkaç dakika sonra dene.')
```

---

## Banner kuralları

- Konum: dashboard içeriğinin üstü, `position: sticky` veya layout bandı.
- Tek aktif banner tercih edilir; ikinci orta-severity mesaj toast'a düşer.
- Dismiss düğmesi ≥44px; `aria-live="polite"`.

---

## Yasak eşleşmeler

| Yanlış | Doğru |
|---|---|
| "Silindi" toast + hemen geri alınamaz | Toast + undo aksiyonu veya modal onay |
| Spotify 429 toast 2sn | Banner: ne kadar süre + neden |
| Her form hatası modal | Inline alan altı + `role="alert"` |

---

## Kod haritası

| API | Dosya |
|---|---|
| `useToast()` | `toast.tsx` |
| `useBanner()` | `banner.tsx` |
| `ErrorCard` | Kritik form hatası — toast değil, alan altı |

---

## Denetim

- [ ] Yeni bildirim tetikleyicisi severity tablosuna uyuyor mu?
- [ ] Toast stack ≤3 mü?
- [ ] Error toast `role="alert"` mi?
