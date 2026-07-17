# Öneri — Fiyatlandırma, Yardım, Blog Sayfaları (Gece Analizi, 2026-07-15/16)

> Öneri listesi, karar değil. Kod değişikliği yapılmadı.

---

## Genel gözlem

Üç sayfayı (`/pricing`, `/help`, `/blog`) inceledim. Blog sayfası zaten
felsefeyle uyumlu bir tonda ("Geçmişini keşfet") — bunu örnek almak iyi bir
başlangıç noktası. Pricing ve Help sayfalarında iki küçük ama tekrarlayan
sorun var.

## 1. Fiyatlandırma sayfası (`/pricing`)

### Sorun A — "Analitik" kelimesi

Sayfanın açıklamasında ve içeriğinde iki kez "Analitik" kelimesi geçiyor:
*"Analitik ve kimlik ücretsiz kalacak..."* Bu, bugünkü ürün dili kuralının
("analiz/analysis" kelimesi mümkün olduğunca görünmez olsun) tam işaret
ettiği türden bir kelime — kullanıcıya "bu bir analiz aracı" hissi veriyor,
oysa istenen "seni anlatan" hissi.

Öneri: "Analitik" yerine "Zevkini/kimliğini gösteren" gibi bir ifade,
ya da doğrudan "Recap ve müzik kimliğin" gibi somut isimlerle değiştirmek.

### Sorun B — Ana buton yine "taşıma" diyor

Her iki plan kartında da buton metni: *"Müziğini taşımaya başla"*. Bu,
landing sayfasındaki aynı gerilimin burada da tekrarı — pricing sayfasına
gelen kullanıcı muhtemelen zaten "ne alıyorum" merakıyla geliyor, burada da
taşıma öne çıkıyor.

Öneri: Landing için önerdiğim değişiklikle tutarlı bir buton metni
(örn. "Ücretsiz başla" — sayfanın en altında zaten bu ifade kullanılıyor,
üstteki butonlarla tutarlı hale getirilebilir).

## 2. Yardım sayfası (`/help`)

Bu sayfa zaten pratik ve sade — soru-cevap formatı, jargon yok, iyi durumda.
Küçük bir gözlem:

- Destek e-postası `destek@rosso.app` kod içinde "TODO: gerçek destek
  e-postası" notuyla işaretli — yani bu gerçek bir e-posta adresi değil,
  yer tutucu. Bu teknik bir konu, ürün dili değil, ama bilginize: bu sayfa
  canlıya çıkmadan önce gerçek bir destek adresi gerekecek.

## 3. Blog sayfası (`/blog`)

Bu sayfa örnek alınabilir — kapanış cümlesi zaten *"Geçmişini keşfet"*
diyor, taşıma odaklı değil. Herhangi bir değişiklik önermiyorum, yalnızca
not ediyorum: diğer sayfalar buraya benzemeli, burası diğerlerine değil.

## Genel bir örüntü

Üç sayfada da gördüğüm asıl örüntü şu: **CTA (harekete geçirme) butonları
hâlâ "taşıma" merkezli**, ama sayfa içerikleri (özellikle Recap/kimlik
anlatımı) zaten kısmen yeni dile geçmiş durumda. Yani metin genel olarak
iyi yönde ilerliyor, ama butonlar geride kalmış — bu, tek bir yerde
(muhtemelen paylaşılan bir buton bileşeni ya da metin listesi) düzeltilebilecek
küçük ama etkili bir iş olabilir.

## Sıradaki adım (öneri)

Sitede "Müziğini taşımaya başla" ifadesinin kaç farklı yerde tekrarlandığını
saymak ve hepsini tek bir kararla (yeni bir ana CTA cümlesiyle) değiştirmek
tutarlılığı artırır. Bu, küçük ve düşük riskli bir iş.
