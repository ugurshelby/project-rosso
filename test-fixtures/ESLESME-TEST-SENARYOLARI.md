# Eşleşme Motoru — Efendim İçin Canlı Test Senaryoları

> **✅ ÜÇ-KULVAR SİSTEMİ CANLI (2026-07-13, öğleden sonra):** `build_match_batch`
> ve `get_match_slots` artık Şu An / Değişmeyenler / Nadir Ortak kulvarlarını AYRI
> hesaplayıp birleşik havuzdan top-5 seçiyor (migration 0079-0082). Üçü de aynı
> min-max normalizasyonla adil yarışıyor (ilk versiyonda `rare` sistematik olarak
> kazanıyordu, düzeltildi — bkz. §"Üç-Kulvar Sonrası" bölümü altta). Sert filtreler
> (yaş/şehir/ilgi alanı, `user_match_filters` tablosu) de canlı, SQL ile test edildi.
> Aşağıdaki eski senaryolar (Senaryo 1-6) hâlâ geçerli test kullanıcıları içeriyor
> ama skorlar üç-kulvar ÖNCESİ sistemle üretilmişti — güncel sayılar için altdaki
> bölüme bakın.

> **Güncelleme (2026-07-13, öğle):** Eski 10 test profili (maya_rock, deniz_indie,
> selin_pop, ece_rnb, zeynep_house, kaan_metal, emre_indie, can_pop, mert_soul,
> arda_jazz) tamamen silindi — bu dokümanda artık yalnız kalan 30 profil (yeni
> gender/isim düzeltmesinden geçmiş) kullanılıyor. Klasör yapısı da değişti:
> `docs/test-users/kadin/ad-soyad/` ve `docs/test-users/erkek/ad-soyad/`.
>
> **Nasıl kullanılır:** Her profilin şifresi `RossoTest!2026`, e-postası
> `<username>@rosso-test.local` (örn. `deniz_ozkan@rosso-test.local`).
>
> **Önce yapılması gereken:** Aşağıdaki skorlar **2026-07-12** tarihli eski bir
> `match_daily_slots` batch'inden — o zamanki `gender` verisi hâlâ karışık dildeydi
> (bu sabah düzeltildi). Test etmeden önce **admin panelden `build_match_batch`'i
> yeniden tetikleyin** (`/admin/jobs` veya günlük cron'un çalışmasını bekleyin) —
> gender düzeltmesi sonrası sayılar değişebilir, özellikle önceden görünmeyen
> aday havuzları artık açılmış olabilir.

---

## Senaryo 1 — Güçlü örtüşme (rock kümesi, hâlâ geçerli)

**Kullanıcı:** `deniz_ozkan` (Deniz Özkan, kadın, kadın arıyor, Bursa)
**Beklenen:** En üstte `irem_bulut` (İrem Bulut, skor ~0.53, ortak: Soundgarden/
White Stripes/Nirvana). Liste rock kümesinden (irem_bulut, sude_aydin, nazli_kara,
nisa_erol, elif_sahin) — bu 6 kişi kasıtlı olarak birbirine yakın rock zevkiyle
tasarlandı, hepsi birbirinin ilk 5'inde çıkmalı.

**Ne kontrol edin:** Skor sıralaması tutarlı mı, `shared_rare` listesi mantıklı
sanatçı isimleri mi gösteriyor.

## Senaryo 2 — Güçlü örtüşme (pop/mainstream kümesi)

**Kullanıcı:** `burak_yilmaz` (Burak Yılmaz, erkek, erkek dışı arıyor — `gender_pref=[]`, herkesi görür)
**Beklenen:** En üstte `mert_aksoy` (Mert Aksoy, skor ~0.50, ortak: Eric Prydz/
Miley Cyrus/Marshmello), hemen ardından `hakan_sen` (~0.50). Bu grup (burak_yilmaz,
mert_aksoy, hakan_sen, cem_akgul, baris_gunes, ufuk_dogan) mainstream pop/elektronik
kümesi — hepsi birbirine yakın skorlarla çıkmalı.

**Ne kontrol edin:** Skorlar birbirine yakın olduğunda (0.44-0.50 arası) UI'ın
farkı nasıl gösterdiği — çok baskın bir hero yok, "dengeli bir grup" hissi vermeli.

## Senaryo 3 — Karşılıklılık testi

**Kullanıcı çifti:** `deniz_ozkan` ↔ `irem_bulut` (Senaryo 1'in en güçlü ikilisi).
**Beklenen:** `irem_bulut` hesabından bakınca da `deniz_ozkan` ilk sırada, aynı
skorla çıkmalı (simetri: `pair_match_score(a,b)` = `pair_match_score(b,a)`).

**Ne kontrol edin:** İki kullanıcı da birbirini "en iyi eşleşme" olarak görüyor mu
— eşleşme isteği gönderme/kabul etme akışını test etmek için ideal bir çift.

## Senaryo 4 — Zayıf/dürüst düşük skor (kontrol grubu)

**Kullanıcı:** `alp_cetin` (Alp Çetin, erkek, kadın arıyor, İstanbul)
**Beklenen:** En yüksek skor bile düşük (~0.30, `selin_arslan` ile), geri kalanlar
0.13-0.15 aralığında — sistem zorla yüksek skor üretmiyor.

**Ne kontrol edin:** UI düşük skorlu eşleşmeleri nasıl sunuyor — abartılı bir
"harika eşleşme!" mesajı vermemeli.

## Senaryo 5 — Non-binary profillerin eşleşme davranışı

**Kullanıcı:** `aylin_demir`, `eren_kilic`, `koray_unal`, `onur_celik`, `serkan_ipek`,
`yasin_aktas` (hepsi non-binary, `gender_pref=[]` — "herkesi göster" modunda).
**Beklenen:** Bu 6 kişi geniş bir aday havuzundan (cinsiyet filtresi olmadığı için)
eşleşme alır — filtre onları hiçbir gruba kilitlemiyor. Örn. `aylin_demir` erkek
mainstream kümesinden adaylar görüyor (hakan_sen, cem_akgul, burak_yilmaz vb.)
çünkü kendi tercihi boş, ama **karşı tarafın** tercihi de aylin_demir'in gender'ını
(`non-binary`) kapsamalı — `sp.gender_pref = '{}' OR v_gender = ANY(sp.gender_pref)`
kuralı gereği, karşı taraf da boş tercihliyse veya `non-binary`'i seçtiyse eşleşir.

**Ne kontrol edin:** Bu 6 kişinin gerçekten geniş bir havuzdan eşleşme aldığını,
boş kalmadığını doğrulayın — `gender_pref=[]` olan hiç kimsenin "0 eşleşme" alması
beklenmez.

## Senaryo 6 — Elle deneyebileceğiniz sosyal aksiyonlar

1. **`deniz_ozkan` → `irem_bulut`'a eşleşme isteği gönder, `irem_bulut` hesabından
   kabul et** (Senaryo 3'ün karşılıklı en-yüksek-skor çifti — "ideal eşleşme" akışı)
2. **`burak_yilmaz` → `mert_aksoy`'a yorum/mesaj at**, sonra `mert_aksoy` tarafından
   cevap ver (mainstream kümesindeki en güçlü bağ)
3. **`alp_cetin` → düşük skorlu bir adayı pas geç (`match_passes`)**, sonra günlük
   batch'i yeniden üret — pas geçilen kişi bir daha çıkmamalı, `build_match_batch`
   içindeki `NOT EXISTS (... match_passes ...)` filtresini doğrular.
4. **`nazli_kara` → `sude_aydin`'i engelle (`blocks`)**, sonra iki tarafın da
   birbirini göremediğini doğrulayın (`are_blocked` guard'ı) — ikisi de rock
   kümesinde, normalde birbirini görürlerdi.
5. **`aylin_demir` bir profil yorumu bırak, sonra `follows` ile birini takip et**
   — sosyal modülün eşleşme dışındaki kısmını da uçtan uca dener.

## Notlar

- Tüm bu skorlar **mevcut** (üç-kulvar planı uygulanmadan önceki) sistemle üretildi,
  ayrıca eski `match_daily_slots` verisi gender düzeltmesinden önce hesaplanmış —
  yeniden tetiklenince değişebilir. Üç-kulvar planı uygulandıktan sonra aynı
  kullanıcılarla tekrar bakmak iyi bir kıyaslama noktası olur.
- `now_overlap`'in çoğu satırda `0` çıkması normal — "Şu An" şeridi son dönem
  dinlemeye dayanıyor, sentetik veri tüm zaman aralığına yayılmış olabilir; bir
  bug değil.
- Her profilin artık `profile_photos` tablosunda 2 fotoğrafı var (bu sabah
  `docs/test-users/profile-pictures/` havuzundan atandı) — UI'da avatar/galeri
  görünümünü de bu profillerle test edebilirsiniz.

---

## Üç-Kulvar Sonrası — Gerçek Sonuçlar (2026-07-13, öğleden sonra)

30 test kullanıcısı için `build_match_batch` üç-kulvar sistemiyle yeniden
çalıştırıldı. Kulvar dağılımı: **`now`: 50, `rare`: 31, `evergreen`: 0** (30
kullanıcının toplam eşleşme slotları). `evergreen`'in hiç çıkmaması test
verisinin bir özelliği — tüm kullanıcılarda `evergreen_overlap` ham skoru 0,
muhtemelen sentetik veri üretiminde "değişmeyen çekirdek zevk" ayrımı
modellenmemiş (bir sonraki test-veri turunda düzeltilebilir, kod tarafında
sorun yok).

### Senaryo 1 (güncellenmiş) — `deniz_ozkan` ↔ `irem_bulut`

Artık **`now` kulvarından** hero olarak çıkıyor: `now_score=1.000` (havuzdaki en
yüksek "şu an" örtüşmesi), `rare_score=0.161`. `raw_score=1.000` — bu, min-max
normalizasyonu sonrası dedup kuralının (`GREATEST`) beklendiği gibi çalıştığını
gösteriyor.

İkinci sıradaki `nazli_kara` da hâlâ `now` kulvarından (`now_score=0.924`), ama
`deniz_ozkan`'ın listesinde `nisa_erol` **`rare` kulvarından** hero olarak
çıkıyor (`rare_score=1.000`, `now_score=0`) — aynı kullanıcının 5 eşleşmesi
içinde iki farklı kulvarın hero olabildiği doğrulandı (Efendim'in istediği
"heterojen" davranış).

### Senaryo 2 (güncellenmiş) — `burak_yilmaz`

`mert_aksoy` ile **iki kulvarda da** yüksek skor var (`now=1.000`, `rare=1.000`
— nadiren rastlanan bir denk durum, ikisi de aynı anda en yüksek). Dedup kuralı
`now`'u seçti (kod: `now_s >= ever_s AND now_s >= rare_s` ilk kontrol ediliyor,
eşitlikte `now` öncelikli). `cem_akgul` ise `rare` kulvarından hero
(`rare_score=0.959` > `now_score=0.665`).

### FAZ B — Sert filtre testi (same_city_only)

`irem_bulut` (Muğla, test verisinde tek Muğlalı) için `same_city_only=true`
filtresi SQL ile eklenip `build_match_batch` yeniden çalıştırıldı:
**5 eşleşmeden 0'a düştü** (havuzda başka Muğlalı yok) — filtre doğru
çalışıyor. Test sonrası filtre kaldırıldı, `irem_bulut` eski 5 eşleşmesine
geri döndü. Gerçek bir filtre ayarları ekranı henüz yok (bu planın kapsamı
dışında — FAZ C2, ayrı bir UI oturumuna bırakıldı); test için SQL ile
`user_match_filters` tablosuna elle satır eklenebilir:
```sql
INSERT INTO user_match_filters (user_id, age_min, age_max, same_city_only, interest_keys, desired_partner_interests)
VALUES ('<user_id>', 20, 35, true, '{}', '{}')
ON CONFLICT (user_id) DO UPDATE SET same_city_only = true;
```

### Bilinen tasarım notu — kulvar dengesi düzeltmesi

İlk uygulamada yalnızca `rare` kulvarı min-max normalize ediliyordu, `now`/
`evergreen` ham skordu — bu, `rare`'in havuzdaki en yüksek nadirliği her zaman
1.0'a çektiği için sistematik olarak "kazanmasına" yol açıyordu (`now` ham
skor 1'e hiç yaklaşamıyordu, en yüksek gözlem ~0.28). Efendim'in kararıyla
(migration 0082) **üçü de aynı yöntemle** kullanıcının kendi aday havuzunda
min-max normalize edildi — artık adil yarışıyorlar (`now`:50 vs `rare`:31,
öncesinde `now`:14 vs `rare`:68'di).
