# İçerik Felsefesi + Performans Optimizasyonu (big-changes blok 2-3)

> **Kaynak:** `docs/decisions/efendim-revizyon-notu-blok-2-3.md` — Efendim'in 5 bloklu revizyon
> notunun **blok 2 (tasarım/içerik felsefesi)** ve **blok 3 (performans)**
> bölümleri. Ham not Efendim'in kalemiyle yazılmıştı; bu dosya onu uygulanabilir
> faz/madde yapısına çevirir. **Otorite hâlâ `efendim-revizyon-notu-blok-2-3.md`** — çelişki
> olursa o kazanır.
>
> **Blok 1 (Journey)** ✅ uygulandı → `archive/planlar/big-changes-journey-blogu-uygulandi.md`
> **Blok 4-5 (Mobil)** ✅ karara döküldü → `docs/decisions/karar-mobil-uygulama-stratejisi.md`
> + `05-mobil-v1-teknik-plan.md`
>
> **Uygulama BAŞLAMADI.** Faz sırası project rules §1.7'ye göre kuruldu: önce ölç,
> sonra en yüksek etkili tek adımı at, sonra katmanla.

---

## Kalıcı ilke (her iki blokta ortak)

Efendim'in cümlesi: *"Kullanıcı uygulamaya metin okumak için değil, kendi müzik
verisini keşfetmek için geliyor."*

- Veriyi **yorumlamak** değil, **estetik ve anlaşılır biçimde sunmak**.
- Daha az metin · daha güçlü tipografi · daha iyi görsel hiyerarşi · daha
  kaliteli veri görselleştirmesi.
- Sistem kullanıcının kişiliği/hayatı/duyguları hakkında **algoritmik yorum
  üretmez** — odak doğrulanabilir müzik verisi.
- Her tasarım kararı şu süzgeçten geçer: basit · hızlı · anlaşılır · premium ·
  gereksiz karmaşıklıktan uzak.

> Bu ilkenin Recap/Journey'deki uygulaması blok 1'de tamamlandı (algoritmik
> anlatı kaldırma). Blok 2, aynı ilkeyi **uygulamanın geri kalanına** taşır.

---

## FAZ İ1 — 🔴 Sanatçı görseli yanlış eşleşme (KRİTİK BUG, en öncelikli)

Efendim'in tespiti — *"özellikle sanatçı profil deneyimi açısından kritik"*:

- Kenan Doğulu profilinde sanatçı görseli doğru görünmüyor.
- **Currents** sanatçısında **Tame Impala**'nın görseli kullanılıyor.
- Bazı sanatçılar doğru, bazıları yanlış → sistematik bir eşleştirme hatası.

**Bu bir bug, tasarım işi değil — bu yüzden bloğun en başında.**

- [ ] Görselin hangi kaynaktan çekildiğini **ölç** (Spotify API mi, cache mi,
      `catalog-images` bucket mı) — varsayma, canlı sorgula (project rules §1.5).
- [ ] Eşleştirme mantığını incele: sanatçı adı ile mi eşleşiyor, ID ile mi?
      "Currents" bir albüm adı — muhtemelen **ad-bazlı eşleşme** kök neden.
- [ ] Cache mekanizmasını kontrol et (`src/lib/images/catalog-cache.ts`,
      migration 0084) — yanlış görsel cache'e yazıldıysa temizlik de gerekir.
- [ ] Kök neden bulunduktan sonra düzelt + hatalı cache kayıtlarını temizle.

**Not:** Cache'e yanlış yazılmış görseller, kod düzelse bile kalıcı olarak
yanlış kalır — düzeltme mutlaka cache temizliğini içermeli.

---

## FAZ İ2 — Kimlik açıklama kartları redesign

Efendim: kalıcı kimlik sayfasının **genel yapısı başarılı, korunacak**. Sorun
yalnız açıklama kartlarında (kimliğin anlamı, kelimelerin açıklamaları vb.):

| Şu an | Olması gereken |
|---|---|
| Kartlar fazla büyük | Daha ince, daha zarif |
| Metinler oldukça küçük | Daha güçlü tipografi |
| Boşluklar dengesiz | Daha dengeli boşluk |

- [ ] Mevcut kart bileşenlerini kodda bul, ölçüleri çıkar (varsayma).
- [ ] `rosso-frontend` skill + `docs/design/` ile uyumlu yeni tasarım.
- [ ] Kart yapısı korunur, yalnız oran/tipografi/boşluk revize edilir.

⚠ **Kapsam sınırı:** Bu madde açıklama **metinlerini kaldırmıyor** — kimlik
sayfası bunları taşımaya devam ediyor, yalnız görsel sunumu düzeliyor.
(Blok 1'deki "anlatı kaldırma" Recap/Journey'e özgüydü.)

---

## FAZ P1 — 🔴 Performans: ÖNCE ÖLÇ (kod yazma yok)

Efendim: *"Varsayım üzerinden değil, ölçüm yapılarak hangi işlemlerin en fazla
zaman aldığı belirlenmelidir. Amaç yalnızca optimizasyon yapmak değil, önce
darboğazı doğru tespit etmektir."* — project rules §1.5 ile birebir aynı.

**Somut şikâyet (Ana Sayfa "Dinlemelerim" zaman filtresi):**

| Geçiş | Ölçülen süre |
|---|---|
| Aylık → Haftalık | ~5 sn |
| Haftalık → Yıllık | ~3-4 sn |

- [ ] Filtre geçişini canlıda ölç — süre nerede geçiyor: ağ mı, DB sorgusu mu,
      render mı? (Chrome DevTools MCP — **Efendim'in açık izniyle**.)
- [ ] Şu soruları veriyle cevapla:
      · Her filtre değişiminde tüm veri yeniden mi hesaplanıyor?
      · Aynı sorgular tekrar tekrar mı çalışıyor?
      · Hesaplanmış sonuçlar yeniden kullanılabilir mi?
      · Gereksiz API isteği var mı?
- [ ] Ölçüm sonucunu Efendim'e sun → **ondan sonra** optimizasyon fazı planlanır.

**Bu faz bitmeden P2'ye geçilmez.** Ölçmeden optimize etmek, bu projede daha
önce bedel ödetmiş bir hata (bkz. project rules §1.5 tablosu).

---

## FAZ P2 — Önbellekleme + yükleme stratejisi (P1'in bulgusuna göre)

> İçerik P1'in ölçümüne göre netleşir; şimdiden kod yazılmaz. Efendim'in
> çerçevesi:

- [ ] **Cache stratejisi:** hangi veri cache'lenir, hangisi her seferinde
      hesaplanır, ne kadar geçerli, ne zaman yenilenir.
- [ ] **Yükleme önceliği:** ilk ekranda mutlaka hazır olmalı / arka planda
      yüklenebilir / ihtiyaç anında yüklenir — üç kovaya ayır.
- [ ] **Lazy + progressive:** lazy loading, progressive loading, incremental
      rendering, prefetching, background fetching — her ekran için uygun olan.
- [ ] **Algılanan performans:** skeleton, placeholder, kademeli içerik gösterimi.
      *"Kullanıcı beklediğini hissetmek yerine içeriğin kademeli olarak
      hazırlandığını görmelidir."*
- [ ] **Render/kod:** gereksiz render, gereksiz API çağrısı, gereksiz state
      güncellemesi, büyük liste performansı.

⚠ **Değişmez kural:** *"Mevcut davranış bozulmadan performans artırılmalıdır."*
Sıfır regresyon — project rules ana kuralı.

**Not:** B2 gece oturumunda (2026-07-18/19) frontend hız turu zaten yapıldı
(kod bölme, Suspense streaming, CoverArt batch, font bütçesi, styled-components
sökümü). P2 planlanırken **önce o turun ne kapsadığı okunmalı** — tekrar iş
çıkarmamak için: `archive/planlar/rosso-tamamlanan-fazlar-ozeti.md`.

---

## Verification

- FAZ İ1: kök neden canlı sorguyla doğrulanır; düzeltme sonrası **birden fazla
  sanatçıda** (Kenan Doğulu, Currents, çalıştığı bilinen 2-3 sanatçı) kontrol.
- FAZ İ2: `npm run type-check`/`lint`/`test`/`build` + görsel karşılaştırma.
- FAZ P1: çıktı bir **ölçüm raporu**, kod değil.
- FAZ P2: her adımdan sonra sıfır regresyon doğrulaması.
