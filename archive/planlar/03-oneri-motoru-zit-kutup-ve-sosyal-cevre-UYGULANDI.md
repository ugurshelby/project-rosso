# Öneri Motoru — Zıt-Kutup + Sosyal Çevre

> ## ✅ UYGULANDI (2026-07-25 canlı ölçümle doğrulandı) — bu belge artık REFERANS
>
> Gece oturumunda ölçüldü (§1.5): plan "bağlanmamış" diyordu ama motor
> `get_suggestions` RPC'sinin **İÇİNE entegre edilmiş** ve `/discover`'da canlı:
> - ✅ Sosyal çevre birincil (`get_social_circle_candidates`)
> - ✅ Sosyal aday **< 3** → zıt-kutupla doldur (`contrast_pool WHERE social_count < 3`)
> - ✅ `genre_contrast_raw` skoru + `behavior_similarity >= 0.85` eşiği (çarpan değil)
> - ✅ Dedup (aynı kişi iki listede çıkmaz) · `source: 'social'/'contrast'` işareti
> - ✅ UI: `SuggestionCard` + "Keşif önerisi" etiketi + dürüst empty-state (sahte öneri yok)
> - ✅ Tüm filtreler (yaş/şehir/ilgi/ters-ilgi/blok/pass)
>
> `build_discover_contrast_batch` ayrı RPC olarak duruyor ama `get_suggestions`
> daha gelişmiş inline mantık taşıyor (percent_rank affinity + pair_match_score).
> Karar #7 / Yorum D bağlayıcısı **karşılandı.** V2 (mainstream_ness, üç kulvar)
> ertelenmiş kalır.
>
> ⚠ **Bu dosya 2026-07-24'te YENİDEN İNŞA edildi.** Orijinal içerik 22 Temmuz
> Cursor birleştirmesinde kayboldu (`docs/` gitignore'da olduğu için git'ten
> kurtarılamadı). İçerik hafıza (`karar-7-zit-kutup-v1-hazir`) + canlı DB
> ölçümü + koddan yeniden kuruldu. Eksik detay çıkarsa Efendim'le tamamlanır.

> **Otorite karar:** Karar #7 (2026-07-14 kapandı) → **Yorum D** bağlayıcı.
> **İlgili referans:** `docs/reference/sosyal-platform-kararlari.md`

---

## Amaç

Kullanıcıya, müzik zevki **kendisine zıt** olan insanları keşif önerisi olarak
sunan bir motor. "Senin gibi dinleyenler" değil, **"senin dinlemediğini
dinleyenler"** — Rosso'nun karşıtlık/keşif felsefesi. Sosyal çevre (takip
edilenler) birincil besleme, zıt-kutup ikincil doldurma.

---

## Karar #7 — V1 Tanımı (bağlayıcı, Yorum D)

| Boyut | V1 Kuralı |
|---|---|
| **Ana skor** | `genre_contrast = 1 - genre_cosine` (tür kosinüs benzerliğinin tersi) |
| **Davranış** | `behavior_similarity` bir **eşik** (çarpan değil) — davranışı çok uçuk olanları eler |
| **Besleme önceliği** | Sosyal çevre birincil; sosyal aday **< 3** ise zıt-kutupla doldur |
| **Dedup** | Aynı kişi iki listede (sosyal + zıt) aynı anda çıkmaz |
| **UI dili** | `"Keşif önerisi"` — alt metin sonradan opsiyonel |
| **Swipe/pass** | Mevcut eşleşme altyapısı kullanılır, ayrı sistem YOK |
| **Boş havuz** | Empty-state gösterilir, sahte/uydurma öneri ASLA |
| **RPC** | `build_discover_contrast_batch` — `build_match_batch`'e dokunulmaz |

**Ele alınanlar:** Yorum C (rare ile çakışıyor, RPC karmaşık) ❌ · Yorum B
(`mainstream_ness` — anlatı güçlü ama V2'ye ertelendi) ⏸

---

## CANLI DURUM (2026-07-24 ölçüldü)

### ✅ Backend hazır ama UI'a BAĞLANMAMIŞ (kilit blokaj)

| Parça | Durum (canlı) |
|---|---|
| `build_discover_contrast_batch` RPC | ✅ Canlıda var |
| `genre_contrast_raw` RPC | ✅ Canlıda var (skor hesabı) |
| `pair_match_score`, `get_match_slots` | ✅ Canlıda var (mevcut eşleşme motoru) |
| `follows` tablosu + `follow_user`/`unfollow_user`/`get_follow_state` | ✅ Hepsi canlıda var |
| `send_match_request`/`respond_match_request` | ✅ Canlıda var |
| `/discover` sayfası (`discover-client.tsx`) | ✅ Var — AMA `get_match_slots` + `get_suggestions` çağırıyor |
| **Zıt-kutup UI bağlantısı** | 🔴 **YOK** — `src/lib/social/discover.ts` `build_discover_contrast_batch`'i hiç çağırmıyor |

**Kök tespit:** FAZ 2 (zıt-kutup motoru) RPC'si yazılmış ve canlıda, ama
frontend hâlâ eski `get_suggestions`'a bağlı. Motor çalışıyor ama kimse onu
çağırmıyor — "yazıldı ama devreye alınmadı".

---

## Yapılacaklar

### FAZ 2 — Zıt-kutup motorunu UI'a bağla
- [ ] **Eşiği canlı dağılımla ölç** (Karar #7 kuralı): `behavior_similarity`
      eşik değeri sabit yazılmadan önce gerçek kullanıcı dağılımına bakılır
      (§1.5 — tahminle eşik koyma).
- [ ] `src/lib/social/discover.ts`'e `build_discover_contrast_batch` çağrısı ekle
      (mevcut `get_suggestions` yolunun yanına/yerine — dedup kuralına dikkat).
- [ ] `/discover` sayfasında sosyal-birincil + zıt-doldurma akışını kur
      (sosyal aday < 3 → zıt-kutupla tamamla).
- [ ] Empty-state: havuz boşsa sahte öneri yok, dürüst boş ekran.

### FAZ 3 — Sosyal çevre (birincil besleme)
- [ ] `follows` tablosu canlıda var; takip grafiğinden aday üretimini
      `/discover` akışına birincil kaynak olarak bağla.
- [ ] Sosyal + zıt-kutup dedup: aynı kişi iki kez çıkmasın.

### Test / kalibrasyon
- [ ] Test profillerini gerçek kullanıcı gibi geliştir (ön koşul — zayıf veriyle
      kalibre edilen eşik gerçekte tutmaz; bkz. hafıza `test-fixtures-gercek-profil-gelistirme`).

---

## V2'ye ertelenenler
- Yorum B katmanı (`mainstream_ness` anlatısı) — veri olgunlaşınca.
- Üç kulvar eşleşme sıralaması (Şu An / Değişmeyenler / Nadir-Ortak) — bu iş
  `00-rosso-ana-plan.md` **FAZ EŞLEŞME-V2** ile aynı altyapıyı paylaşır.
