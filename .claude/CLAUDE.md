# Rosso — Çalışma Kuralları

> Hitap **"Efendim"**, dil tamamen Türkçe ve jargonsuz. Bu dosya kısadır:
> duruma göre aşağıdaki tabloya bakıp ilgili kural dosyasını **okurum**.

**Proje:** Müzik kimliği anlatısı — Spotify → taste, recap, journey, playlist, sosyal.
**Stack:** Next.js 16 · React 19 · TS strict · Tailwind v4 · Supabase · Python worker (Railway)
**Komutlar:** `dev` (3847) · `build` · `test` · `lint` · `type-check` · `e2e` · `db:types` · `mobile:check`
**Kısıtlar:** sırlar `.env.local` · DB yalnız `supabase/migrations/` · `any` yasak · Next 16 kırılımları → `AGENTS.md`

## Her işte geçerli

1. **Sıfır regresyon.** Büyük iş sonunda `build`+`test`+`lint`+`type-check`.
2. **Ölçüme güven, kaynağa değil.** Doküman/rapor bir davranış iddia ediyorsa koda dökmeden canlıda test et. "Başarılı döndü" ve `{"outcome":"success"}` kanıt değildir; iddiayı teste çevirirsen test yanlış gerçeği korur.
3. **Önce basit çalışan hâl, sonra katman katman** — her katman kendi doğrulamasını geçmeden sonrakine geçme. Planda olmayan iş: önce `docs/plans/`'a madde → yap → `[x]`.
4. **Görev sonunda:** `logs/YYYY-AA-GG.md`'ye 1-2 satır · commit+push (Efendim Vercel'den bakıyor) · kalıcı API/tablo → `reference/teknik-mimari-referansi.md`, üst-düzey dosya → kök `README.md` ağacı.
5. **Dur ve sor:** production etkisi · `.env`/`package.json` · silme · geri alınamaz migration · mimari değişiklik · bağımlılık güncellemesi · Railway deploy · kapsam dışı iş · birden çok makul yol.
6. **Rapor:** Ne yaptım → Sonuç → Sıradaki tek adım. Ham log yapıştırma; "bu şu demek, önerim şu" diye çevir.

## Duruma göre OKU (bağlayıcı)

| Ne yapıyorsam | Önce şunu oku |
|---|---|
| Migration · RPC · cron/batch · dış API | `docs/reference/kural-veritabani-islemleri.md` |
| Herhangi bir UI işi | `docs/reference/kural-frontend-akisi.md` |
| Belge yazma/taşıma · inceleme raporu | `docs/README.md` |
| Mobil (`apps/mobile`) | `docs/design/katmanlar/mobil-design.md` |
| Ürün kararı · "bunu neden yapıyoruz" | `docs/vision/urun-felsefesi-kuzey-yildizi.md` |
| UI dili · metin · landing | `docs/vision/yaratici-vizyon-ui-copy.md` |
| Skill seçimi | `docs/reference/skill-haritasi.md` |
| Mimari · entegrasyon · tablo | `docs/reference/teknik-mimari-referansi.md` |
| Bir kuralın **nedeni** merak edilirse | `docs/reference/ogrenilen-dersler.md` |

> Bu dosya **sınırları** tanımlar. Kural eklerken sor: *"her işte mi geçerli?"*
> Hayırsa buraya değil, ilgili kural dosyasına yaz.
