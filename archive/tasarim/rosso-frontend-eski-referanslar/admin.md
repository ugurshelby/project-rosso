# Rosso — Admin Katmanı (operasyon)

> **Kapsam:** `apps/admin` — **ayrı servis**. Ürünün (rosso web app) parçası değildir.
> **Amaç:** İşlevsel operasyon paneli. Ritüel/anlatı/premium his DEĞİL; **hız, netlik,
> okunabilirlik, sıfır karışıklık**.
> **Kaynak:** `rosso-design-system.md` §1.5 (admin satırı) + `apps/admin/src/app/admin-theme.css`.
> **Yeni yazım notu:** Bu dosya, design-system.md'nin 760 satırından *taşınmadı*; admin'in
> yazılı tasarım otoritesi yoktu, bu yüzden §1.5 + tema dosyasından türetildi.

## Kimlik (kanonik ayrışma — §1.5)

Admin, üründen **bilinçli olarak** ayrışır. Tek soru: *"Yanlışlıkla üründe miyim?"*
karışıklığı **sıfır** olmalı.

- **Tipografi imzası:** Sans + mono eyebrow. Anlatı serifi (**Fraunces**) **YOK**.
- **Renk kimliği:** Ops-teal accent + mavi-tonlu **soğuk** charcoal + gerçek semantik renkler.

## Kesin yasaklar (ürün sızıntısı = bug)

- **Ürün amber'i (`#F59E0B`) admin'de HİÇ kullanılmaz.** Ters yönde de: ops-teal üründe kullanılmaz (§1.5 kural 2).
- **Fraunces / anlatı serifi yok.**
- **Ritüelistik/kutlama motion, "premium halo", sıcak charcoal yok.** Admin nötr ve soğuktur.

## Token kaynağı (`admin-theme.css` — kanonik, `.admin-root`)

```css
--admin-bg:        #0b0d0f;   /* mavi-tonlu soğuk charcoal */
--admin-surface:   #14181b;
--admin-border:    #262c31;
--admin-text:      #e4e9ec;
--admin-text-dim:  #8b949c;
--admin-accent:    #56b6c2;   /* ops-teal — ürün amber'inden bilinçli ayrışır */
--admin-ok:        #3fbf7f;   /* gerçek semantik yeşil */
--admin-warn:      #d9a441;   /* gerçek semantik sarı */
--admin-err:       #e06c5f;   /* gerçek semantik kırmızı */
```

> **Semantik renk dersi (tema yorumundan):** Eski admin teması tamamen monokromdu —
> ok/warn/err üçü de gri tonuydu ve durumlar **birbirinden ayırt edilemiyordu**. Bu bir
> **erişilebilirlik ihlaliydi** (renk+ikon+metin üçlüsünün renk ayağı yoktu; bkz.
> `shared-foundations.md` §7). Admin'de durumlar **gerçek** semantik renklerle ayrışır.

## Ortak taban (admin'de de geçerli olanlar)

Aşağıdakiler katman-üstüdür ve admin de bunlara uyar (bkz. `shared-foundations.md`):

- **8pt ızgara** ve `box-sizing: border-box` (§4.1) — `admin-theme.css` global `box-sizing: border-box` ile başlar.
- **Erişilebilirlik** (§7): kontrast, 44px dokunmatik hedef, görünür focus, durum = renk+ikon+metin.
- **60:30:10 disiplini** (§2.1) — palet farklı, oran disiplini aynı.
- **Saf siyah/beyaz yok** (§2, §5): admin zemini de charcoal (`#0b0d0f`), metin off-white (`#e4e9ec`).

> Son söz: `rosso-design-system.md` §1.5 + `apps/admin/src/app/admin-theme.css` (kod = kanonik).
