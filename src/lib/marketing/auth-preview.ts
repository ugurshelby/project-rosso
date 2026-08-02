/**
 * Login / register sol panelindeki dekoratif recap kolajı.
 *
 * B-FAZ 1 (2026-08-02) — teşhis AU1/AU2: `previewTile` yalnızca CSS gradient
 * basan boş bir `<span>`di. Kolaj "recap hissi" vermiyordu çünkü içinde hiç
 * albüm kapağı yoktu.
 *
 * Kapaklar vitrinle (`product-showcase.ts`) aynı Spotify CDN'inden — iki
 * yüzey aynı görsel dünyayı paylaşsın, kullanıcı landing'den login'e geçerken
 * kopukluk hissetmesin.
 *
 * ⚠ Salt dekoratif: `aria-hidden` bir kabın içinde yaşar, `alt=""` ile basılır.
 * Gerçek kullanıcı verisi DEĞİL — copy de öyle ("Uykusuz Indie Ayı" örnek bir
 * recap başlığı).
 */
export const AUTH_PREVIEW_COVERS = [
  // M83 — Midnight City
  'https://i.scdn.co/image/ab67616d0000b27362100064780b1d919a95fcf4',
  // Kavinsky — Nightcall
  'https://i.scdn.co/image/ab67616d0000b2731c08bca073e89ae32c68ffaa',
  // Radiohead — Creep
  'https://i.scdn.co/image/ab67616d0000b273ec548c00d3ac2f10be73366d',
  // Eminem — Lose Yourself
  'https://i.scdn.co/image/ab67616d0000b273eab40fc794b88b9d1e012578',
] as const
