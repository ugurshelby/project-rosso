/**
 * Login / register sol panel bento kolajı.
 *
 * Vitrinle aynı vibe kartları (`public/vibe-cards`) — landing'den auth'a geçişte
 * görsel kopukluk olmaz. Görseller `object-fit: contain` ile tam gösterilir;
 * arşiv / vibe yüzeylerinde 1:1 crop kullanılmaz.
 *
 * ⚠ Salt dekoratif: `aria-hidden` kabında, `alt=""`. Gerçek kullanıcı verisi değil.
 */
export const AUTH_PREVIEW_COVERS = [
  '/vibe-cards/neon-drifter.webp',
  '/vibe-cards/synthwave-romantic.webp',
  '/vibe-cards/stormbearer.webp',
  '/vibe-cards/night-melancholist.webp',
] as const
