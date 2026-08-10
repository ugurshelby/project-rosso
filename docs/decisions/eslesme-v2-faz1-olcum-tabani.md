# FAZ EŞLEŞME-V2 · FAZ 1 — Ölçüm Tabanı (değişiklik ÖNCESİ fotoğraf)

> **Ölçüm tarihi:** 2026-08-10 · canlı Postgres
> **Amaç:** motor değişmeden önceki durumu dondurmak ki sonra
> *"iyileşti mi?"* sorusu **kanıtlanabilsin**, iddia edilmesin.
> **Kapsam:** 34 profil → **561 çift**, hepsi tek tek hesaplandı.

---

## 1. Havuzun genel şekli

| Ölçü | Değer |
|---|---:|
| Toplam çift | **561** |
| **Ortak noktası SIFIR olan** | **351 (%63)** |
| Ortağı olan | 210 (%37) |

Eski sistemin gösterdiği yüzdeler:

| Ölçü | Değer |
|---|---:|
| Ortalama | **%52** |
| En düşük | **%32** |
| En yüksek | **%99** |
| **Ortak noktası sıfır olanların ortalaması** | **%45** |

🔴 **Taban kırık #1:** hiç ortak şarkısı/sanatçısı olmayan 351 çift
ortalama **%45 uyum** görüyor. Yeni sistemde bunların skoru **0** olacak
ve listeye hiç girmeyecekler.

---

## 2. Üst uç — ayrım kaybı

| Çift | Ortak şarkı | Ortak sanatçı | **Yeni ham** | Eski ham | **Eski %** |
|---|---:|---:|---:|---:|---:|
| ugur ↔ Ferzan | 590 | 321 | **911** | 0,3273 | **99** |
| yanki ↔ Ferzan | 225 | 211 | **436** | 0,2783 | **99** |
| ugur ↔ yanki | 109 | 131 | **240** | 0,3035 | **99** |
| deniz_ozkan ↔ nisa_erol *(test)* | 13 | 11 | 24 | 0,0668 | **95** |
| nazli_kara ↔ deniz_ozkan *(test)* | 11 | 10 | 21 | 0,0742 | **97** |
| sude_aydin ↔ elif_sahin *(test)* | 10 | 8 | 18 | 0,0535 | **90** |

🔴 **Taban kırık #2:** gerçek kullanıcıların üçü de **%99** — 911 ile
240 arasındaki **3,8 kat** fark ekranda görünmüyor.

🔴 **Taban kırık #3 (yeni fark edildi):** 24 ortaklı bir **test çifti
%95**, 911 ortaklı gerçek çift %99. Yani **38 kat** fark yalnız
**4 puan**. Sigmoid üst uçta tamamen doymuş.

---

## 3. FAZ 2+ için kabul eşiği

Yeni motor bu tabloyu şöyle değiştirmeli:

| Ölçüt | Bugün | Hedef |
|---|---:|---|
| Ortak=0 çiftlerin skoru | %45 ort. | **0 — listeye girmez** |
| Gerçek 3 çiftin yüzdesi | 99 / 99 / 99 | **birbirinden ayrı** |
| 911 vs 24 ortak farkı | 4 puan | **belirgin fark** |
| Sıralama doğruluğu | ✅ gerçek kullanıcılar tepede | **korunmalı** |

⚠ Son satır kritik: yeni motor sıralamayı **bozmamalı**. Ham sayı
sıralaması ölçüldü ve doğru (911 > 436 > 240 > 24…); yeni skorun tek
işi bunu **gösterime düzgün yansıtmak**.

---

## 4. Bu ölçümün sınırları

- 561 çiftin **%94'ü** en az bir test profili içeriyor. Kalibrasyon bu
  havuza göre yapılırsa gerçek kullanıcı arttıkça kayar
  (plan FAZ 3.2'de not edildi).
- Yalnız **3 gerçek çift** var; üst uç davranışı bu kadar az veriyle
  *kesin* doğrulanamaz.
- Ölçüm `service_role` bağlamında koştu — RLS uygulanmadı. Skor
  hesabı RLS'ten bağımsız olduğu için bu sonucu etkilemiyor, ama
  okuma yüzeylerinde (FAZ 8) ayrıca doğrulanmalı.
