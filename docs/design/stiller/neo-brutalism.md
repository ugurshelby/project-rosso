# Neo-Brutalism — Rosso Uygulama Rehberi

> **Ne zaman:** Rosso'da **şu an kullanılmıyor.** Bu dosya, Efendim "burayı
> neo-brutalist yap" derse stili tam gücüyle uygulayabilmek için hazır.
> **Aday kullanım:** Landing'de dikkat çeken bir kampanya bölümü · "beta"
> rozeti · oyunlaştırma öğeleri.
> ⚠ **Brutalist'ten farkı:** Brutalizm ham ve ciddidir; neo-brutalizm **neşeli,
> renkli ve bilinçli olarak "ucuz-şık"tır.**

---

## Özü — 4 karar

1. **Sert offset gölge.** Blur yok — gölge kaymış bir kopya gibi durur.
2. **Kalın siyah kenarlık.** 2-3px, tam siyah, her öğede.
3. **Doygun, çarpışan renkler.** Pastel değil; sarı/pembe/cyan gibi.
4. **Sıfır zarafet — bilinçli olarak.** Bu stil kendini ciddiye almaz.

---

## Somut değerler

| Parametre | Değer |
|---|---|
| Kenarlık | `2px` … `3px solid #000` |
| Offset gölge | `4px 4px 0 0 #000` (blur **0**) · tam güçte `6px 6px` |
| Yarıçap | `0` … `4px` |
| Renk | Doygun; zemin açık, öğeler renkli |
| Hover | Gölge küçülür + öğe kayar: `translate(2px,2px)` + `2px 2px 0` |
| Tipografi | Kalın grotesk (700-900), bazen mono |

---

## CSS

```css
.neoBrutal {
  background: #FFD84D;
  border: 3px solid #000;
  border-radius: 4px;
  box-shadow: 6px 6px 0 0 #000;     /* blur YOK */
  padding: var(--space-4) var(--space-5);
  font-weight: 800;
  color: #000;
  transition: transform 120ms ease-out, box-shadow 120ms ease-out;
}

.neoBrutal:hover {
  transform: translate(3px, 3px);
  box-shadow: 3px 3px 0 0 #000;      /* basılmış hissi */
}
.neoBrutal:active {
  transform: translate(6px, 6px);
  box-shadow: 0 0 0 0 #000;
}

@media (prefers-reduced-motion: reduce) {
  .neoBrutal { transition: none; }
  .neoBrutal:hover, .neoBrutal:active { transform: none; }
}
```

---

## Varyasyonlar

**Hafif:** Yalnız `2px` kenarlık + `3px 3px 0` gölge, nötr renk. "Kartın sert
bir versiyonu" hissi.

**Orta:** Kalın kenarlık + renkli zemin + basılma etkileşimi.

**Tam güç:**
- 3px siyah kenarlık, `6px 6px 0` gölge
- Çarpışan renkler (sarı zemin + pembe buton + cyan vurgu)
- Eğik (rotate 1-2deg) yerleşim
- Kalın 900 tipografi, bazen uppercase
- Dekoratif sticker/rozet öğeleri

---

## DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| Blur'suz sert gölge | Yumuşak `box-shadow` |
| Tam siyah kenarlık | Gri/soluk kenarlık |
| Basılma etkileşimi | Statik hover |
| Doygun renk | Pastel tonlar |
| Bir bölümle sınırla | Tüm siteyi bu stile çevir |

---

## Rosso'da uygulama (⚠ dikkat)

- **Rosso dark-first ve premium bir üründür** — neo-brutalizm doğal olarak
  açık zeminli ve "ucuz-şık"tır. İkisi **çatışır**.
- Kullanılacaksa: **tek bir bölümle sınırlı**, bilinçli bir kontrast öğesi
  olarak (örn. landing'de "beta'ya katıl" bloğu).
- Rosso paletiyle uyarlanmış hâli: siyah kenarlık yerine
  `--color-text-primary` kenarlık, zemin `--color-accent`.
- **Recap'teki `.tag` bileşeni** bu ailenin uzak akrabası (sert köşe + yüksek
  kontrast) ama tam neo-brutalist değil.
