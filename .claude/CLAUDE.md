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
4. **🔴 Disk ve canlı HER ZAMAN eşit.** Migration **önce dosyaya yazılır**, sonra canlıya uygulanır — asla tersi. `apply_migration` diske YAZMAZ; onunla uygulayıp dosyayı unutmak, repoda olmayan bir şemayı canlıda bırakır (deploy'da o migration hiç koşmaz). Faz sonunda **aralık taraması** yap: son numara boşluk yokluğunu kanıtlamaz. *(2026-08-06: 19 migration yalnız canlıda kaldı, commit'ten hemen önce yakalandı.)*
5. **Görev sonunda:** `logs/YYYY-AA-GG.md`'ye 1-2 satır · commit+push (Efendim Vercel'den bakıyor) · kalıcı API/tablo → `reference/teknik-mimari-referansi.md`, üst-düzey dosya → kök `README.md` ağacı.
6. **Dur ve sor:** production etkisi · `.env`/`package.json` · silme · geri alınamaz migration · mimari değişiklik · bağımlılık güncellemesi · Railway deploy · kapsam dışı iş · birden çok makul yol · **commit+push**.
7. **Rapor:** Ne yaptım → Sonuç → Sıradaki tek adım. Ham log yapıştırma; "bu şu demek, önerim şu" diye çevir.

## Duruma göre OKU (bağlayıcı)

| Ne yapıyorsam | Önce şunu oku |
|---|---|
| Migration · RPC · cron/batch · dış API | `docs/reference/kural-veritabani-islemleri.md` |
| Herhangi bir UI işi | `docs/reference/kural-frontend-akisi.md` (katman→design.md→**`apple-design`**→müfettiş→**gözle bak**) |
| Mobil (`apps/mobile`) | üstteki + `docs/design/katmanlar/mobil-design.md` |
| Belge yazma/taşıma · inceleme raporu | `docs/README.md` |
| Ürün kararı · UI dili · metin | `docs/vision/` — felsefe + yaratıcı vizyon |
| Mimari · entegrasyon · skill seçimi | `docs/reference/` — teknik-mimari · skill-haritasi |
| Bir kuralın **nedeni** merak edilirse | `docs/reference/ogrenilen-dersler.md` |

> Bu dosya **sınırları** tanımlar. Kural eklerken sor: *"her işte mi geçerli?"*
> Hayırsa buraya değil, ilgili kural dosyasına yaz.
