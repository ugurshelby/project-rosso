# Context Menu & Dokunma Menüsü — Tasarım Tekniği

> **Kaynak:** Instagram ilham envanteri (2026-08-05) · **Öncelik:** Orta  
> **Mevcut:** `src/components/social/report-block-menu.tsx`  
> **Katman:** Dashboard · Sosyal · Playlist

---

## İlke

Bağlam menüsü basit `position: absolute` liste değil; **viewport çarpışması**, klavye ve mobil parity içeren bir sistemdir.

---

## Masaüstü (fine pointer)

1. **Collision:** Floating UI / Radix — menü viewport dışına taşmaz; eksen flip (üst/alt, sol/sağ).
2. **Gruplama:** Standart aksiyonlar üstte; **destructive** (Sil, Engelle) altta, ayrı bölüm + `--color-error`.
3. **Alt menü:** Safe triangle (köşegen fare hareketinde kapanmayı önler) — yalnızca alt menülü durumda.
4. **Klavye:** ↑↓ gezinme · → alt menü · ← geri · Esc tek seviye kapat · typeahead (D → Duplicate).

---

## Mobil (coarse pointer)

| Tetikleyici | Yüzey |
|---|---|
| Sağ tık | Kullanılmaz |
| Long-press (≥500ms) | Bottom sheet veya action sheet |
| ⋯ düğmesi | Aynı aksiyon seti — her zaman görünür |

Desktop menü listesi ile mobil sheet **aynı aksiyon kaynağından** (`actions: MenuAction[]`) türetilir.

---

## Rosso uygulama adayları

| Ekran | Aksiyonlar |
|---|---|
| Profil (`ReportBlockMenu`) | Şikâyet · Engelle — refactor hedefi |
| Playlist satırı | Taşı · Düzenle · Sil |
| Mesaj balonu | Yanıtla · Kopyala · Sil |
| Recap paylaşım | Dışa aktar · Kopyala link |

---

## DO / DON'T

| DO | DON'T |
|---|---|
| Tek `MenuAction[]` kaynağı | Desktop/mobile ayrı copy listeleri |
| Destructive en altta | Sil ve Düzenle aynı grupta |
| Mobilde bottom sheet | 320px'te sağ tık menüsü sığdırmaya çalışmak |

---

## Teknik tercih

Önerilen: **@floating-ui/react** veya Radix Context Menu — collision + focus trap hazır. Safe triangle için Floating UI `safePolygon` middleware.

---

## Denetim

- [ ] Menü 320px'te tam görünür mü?
- [ ] Esc yalnız aktif seviyeyi kapatıyor mu?
- [ ] Mobilde long-press veya ⋯ ile aynı aksiyonlar mı?
