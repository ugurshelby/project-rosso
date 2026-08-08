# Neumorphism — Rosso Uygulama Rehberi

> ## ⛔ Bu stil Rosso'da YASAKTIR
>
> `rosso-kimligi/rosso-design-system.md` §1.5 açıkça belirtir:
> **"Neumorphism KULLANILMAZ (spec açıkça yasaklıyor)."**
>
> Bu dosya stili *uygulamak* için değil, **neden yasaklandığını bilmek** ve
> yanlışlıkla üretilmesini önlemek için tutulur.

---

## Stil nedir?

Neumorphism ("yeni skeuomorfizm"), öğeleri zeminle **aynı renkte** tutup
yalnızca çift gölge (açık + koyu) ile kabartma/oyma hissi verir.

```css
/* Tipik neumorphic buton — Rosso'da KULLANMA */
.neumorphic {
  background: #e0e5ec;              /* zeminle AYNI renk */
  box-shadow:
    9px 9px 16px rgba(163,177,198,0.6),   /* koyu gölge */
    -9px -9px 16px rgba(255,255,255,0.5); /* açık ışık */
  border-radius: 16px;
  border: none;                     /* kenarlık yok — sorun burada */
}
```

---

## Neden Rosso'da yasak — 4 gerekçe

1. **Kontrast çöküyor.** Öğe zeminle aynı renkte olduğu için buton/kart
   kenarları WCAG kontrast eşiğini geçemez. Rosso'da erişilebilirlik
   *"pazarlık konusu değil"*.
2. **Dark-first ile uyumsuz.** Neumorphism açık, orta-gri zeminlerde çalışır.
   Karanlık zeminde açık gölge kirli bir leke olur.
3. **Etkileşim belirsizliği.** Kabartma mı basılı mı, tıklanır mı okunamaz.
   Kullanıcı deneme yanılmaya zorlanır.
4. **Tarih.** 2020 trendi; bugün "zamanında kalmış" sinyali veriyor. Rosso
   "AI slop / generic template" hissinden kaçınır.

---

## Bunun yerine ne kullanılır

| İhtiyaç | Rosso karşılığı |
|---|---|
| Yumuşak derinlik | **Liquid Glass** → `stiller/glassmorphism.md` |
| Dokunsal basılma hissi | `transform: scale(0.98)` + gölge azalması |
| Yükseltilmiş yüzey | Daha açık zemin + hairline kenarlık (`dark-mode-first.md`) |
| Kabartma vurgu | `inset 0 1px 0 rgba(255,255,255,0.10)` rim light |

---

## Denetim kuralı

`rosso-frontend` müfettişi şunu arar:
- Zeminle **aynı renkte** öğe + çift yönlü `box-shadow` → **neumorphism ihlali**
- Kenarlıksız, kontrastsız tıklanabilir yüzey → aynı ihlal

Bulunursa Liquid Glass veya elevated-yüzey desenine çevrilir.
