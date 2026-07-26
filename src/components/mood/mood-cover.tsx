import type { MoodKey } from '@/lib/analytics/mood'

/**
 * Mood kapakları — her mood için ELDE ÜRETİLMİŞ SVG sanat (Efendim 2026-07-26:
 * "kapak görsellerini de kendin üret svg türüne göre uygun olsun").
 *
 * Neden SVG: mood'un gerçek bir kapağı yok (kalıcı playlist değil, canlı öneri).
 * İlk şarkının minik kapağını basmak sönük duruyordu. Her mood'un karakterine
 * özel, keskin, deterministik bir sanat kapağı çiziyoruz — 1:1 kare, ölçeklenir.
 *
 * Palet: accent'e (amber) yakın ama her mood'un kendi sıcaklığı var. Token
 * kullanamıyoruz (SVG stop-color CSS değişkenini bazı tarayıcılarda <img>
 * bağlamında çözemez) → mood renkleri burada sabit, design paletine uyumlu.
 */

interface MoodCoverProps {
  moodKey: MoodKey
  /** kare kenar (px). Kart ~300, hero ~224. */
  size?: number
  className?: string
}

export function MoodCover({ moodKey, size = 300, className }: MoodCoverProps) {
  const art = COVERS[moodKey]
  return (
    <svg
      viewBox="0 0 300 300"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-hidden
      preserveAspectRatio="xMidYMid slice"
      style={{ display: 'block' }}
    >
      {art}
    </svg>
  )
}

/* Her mood'un id'leri benzersiz olmalı (aynı sayfada birden çok SVG bir arada). */

const COVERS: Record<MoodKey, React.ReactNode> = {
  /* 🌙 Gecenin Üçü — derin gece, hilal, uzak yıldızlar, sisli ufuk. */
  gece3: (
    <>
      <defs>
        <radialGradient id="m-gece3-sky" cx="70%" cy="22%" r="90%">
          <stop offset="0%" stopColor="#243b52" />
          <stop offset="45%" stopColor="#152436" />
          <stop offset="100%" stopColor="#0a1119" />
        </radialGradient>
        <radialGradient id="m-gece3-moon" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f3ead2" />
          <stop offset="80%" stopColor="#d9cba6" />
          <stop offset="100%" stopColor="#bfae82" />
        </radialGradient>
        <radialGradient id="m-gece3-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f3ead2" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#f3ead2" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#m-gece3-sky)" />
      <circle cx="210" cy="78" r="70" fill="url(#m-gece3-glow)" />
      <g>
        <circle cx="210" cy="78" r="34" fill="url(#m-gece3-moon)" />
        <circle cx="226" cy="70" r="30" fill="#152436" />
      </g>
      {/* yıldız serpintisi */}
      <g fill="#e9e2cf">
        <circle cx="58" cy="52" r="1.6" opacity="0.9" />
        <circle cx="96" cy="34" r="1.1" opacity="0.7" />
        <circle cx="140" cy="60" r="1.3" opacity="0.8" />
        <circle cx="44" cy="104" r="1" opacity="0.6" />
        <circle cx="120" cy="112" r="1.4" opacity="0.7" />
        <circle cx="256" cy="150" r="1.2" opacity="0.6" />
        <circle cx="30" cy="150" r="1.5" opacity="0.75" />
        <circle cx="176" cy="40" r="1" opacity="0.5" />
      </g>
      {/* sisli ufuk katmanları */}
      <path d="M0 236 Q75 214 150 232 T300 226 V300 H0 Z" fill="#0d1a28" opacity="0.9" />
      <path d="M0 262 Q90 244 170 260 T300 256 V300 H0 Z" fill="#091320" />
    </>
  ),

  /* 🏎️ Gece Sürüşü — neon ufuk çizgisi, retro grid yol, hız çizgileri. */
  gecesurus: (
    <>
      <defs>
        <linearGradient id="m-sur-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a1030" />
          <stop offset="55%" stopColor="#3a1550" />
          <stop offset="100%" stopColor="#7a1e5a" />
        </linearGradient>
        <linearGradient id="m-sur-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd36e" />
          <stop offset="55%" stopColor="#ff8a3c" />
          <stop offset="100%" stopColor="#ff5a8a" />
        </linearGradient>
        <linearGradient id="m-sur-road" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#160a24" />
          <stop offset="100%" stopColor="#2a0f38" />
        </linearGradient>
      </defs>
      <rect width="300" height="300" fill="url(#m-sur-sky)" />
      {/* güneş + kesik bantlar */}
      <clipPath id="m-sur-sunclip">
        <circle cx="150" cy="150" r="66" />
      </clipPath>
      <g clipPath="url(#m-sur-sunclip)">
        <rect x="84" y="84" width="132" height="132" fill="url(#m-sur-sun)" />
        <rect x="84" y="150" width="132" height="6" fill="#1a1030" opacity="0.85" />
        <rect x="84" y="164" width="132" height="8" fill="#1a1030" opacity="0.85" />
        <rect x="84" y="182" width="132" height="10" fill="#1a1030" opacity="0.85" />
        <rect x="84" y="202" width="132" height="12" fill="#1a1030" opacity="0.85" />
      </g>
      {/* zemin + perspektif grid */}
      <rect y="188" width="300" height="112" fill="url(#m-sur-road)" />
      <g stroke="#ff5a8a" strokeWidth="1.4" opacity="0.55">
        <line x1="150" y1="188" x2="-40" y2="300" />
        <line x1="150" y1="188" x2="70" y2="300" />
        <line x1="150" y1="188" x2="150" y2="300" />
        <line x1="150" y1="188" x2="230" y2="300" />
        <line x1="150" y1="188" x2="340" y2="300" />
      </g>
      <g stroke="#ff5a8a" strokeWidth="1.2" opacity="0.4">
        <line x1="0" y1="210" x2="300" y2="210" />
        <line x1="0" y1="238" x2="300" y2="238" />
        <line x1="0" y1="272" x2="300" y2="272" />
      </g>
      <line x1="0" y1="188" x2="300" y2="188" stroke="#ffd36e" strokeWidth="2" opacity="0.9" />
    </>
  ),

  /* 🥊 Gündüz Yakıtı — keskin diagonal enerji ışınları, sıcak amber patlama. */
  gunduz: (
    <>
      <defs>
        <radialGradient id="m-gun-bg" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#7a2410" />
          <stop offset="60%" stopColor="#4a1408" />
          <stop offset="100%" stopColor="#2a0c06" />
        </radialGradient>
        <linearGradient id="m-gun-ray" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffcf4a" />
          <stop offset="100%" stopColor="#ff6a1e" />
        </linearGradient>
      </defs>
      <rect width="300" height="300" fill="url(#m-gun-bg)" />
      {/* merkezden fışkıran ışınlar */}
      <g fill="url(#m-gun-ray)" opacity="0.92">
        <polygon points="150,150 300,84 300,120" />
        <polygon points="150,150 300,150 300,190" />
        <polygon points="150,150 246,300 210,300" />
        <polygon points="150,150 150,300 116,300" />
        <polygon points="150,150 0,206 0,170" />
        <polygon points="150,150 0,120 0,84" />
        <polygon points="150,150 70,0 108,0" />
        <polygon points="150,150 196,0 232,0" />
      </g>
      {/* çekirdek parlaması */}
      <circle cx="150" cy="150" r="46" fill="#fff2c4" />
      <circle cx="150" cy="150" r="30" fill="#ffd76b" />
      <circle cx="150" cy="150" r="15" fill="#ff8a2e" />
    </>
  ),

  /* 🌅 Sabah — sıcak gündoğumu gradyanı, yumuşak tepe silueti, güneş. */
  sabah: (
    <>
      <defs>
        <linearGradient id="m-sab-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe6b3" />
          <stop offset="42%" stopColor="#ffb877" />
          <stop offset="100%" stopColor="#e97a6d" />
        </linearGradient>
        <radialGradient id="m-sab-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff6df" />
          <stop offset="70%" stopColor="#ffe08a" />
          <stop offset="100%" stopColor="#ffcf6b" />
        </radialGradient>
        <radialGradient id="m-sab-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff2cf" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#fff2cf" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#m-sab-sky)" />
      <circle cx="150" cy="164" r="96" fill="url(#m-sab-halo)" />
      <circle cx="150" cy="164" r="48" fill="url(#m-sab-sun)" />
      {/* uzak sıradağlar */}
      <path d="M0 208 Q60 176 120 200 T300 194 V300 H0 Z" fill="#d8695f" opacity="0.55" />
      <path d="M0 238 Q80 210 160 234 T300 228 V300 H0 Z" fill="#b04f4d" opacity="0.7" />
      <path d="M0 268 Q70 250 150 266 T300 262 V300 H0 Z" fill="#7d3740" />
    </>
  ),

  /* 🎯 Odak — sakin, minimal, konsantrik daireler; tek merkez, dağıtmayan. */
  odak: (
    <>
      <defs>
        <radialGradient id="m-odak-bg" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#123433" />
          <stop offset="60%" stopColor="#0c2321" />
          <stop offset="100%" stopColor="#071513" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#m-odak-bg)" />
      {/* konsantrik halkalar — dışa doğru soluyor */}
      <g fill="none" stroke="#3f7d74" strokeWidth="1.5">
        <circle cx="150" cy="150" r="120" opacity="0.14" />
        <circle cx="150" cy="150" r="96" opacity="0.2" />
        <circle cx="150" cy="150" r="72" opacity="0.3" />
        <circle cx="150" cy="150" r="48" opacity="0.45" />
      </g>
      <circle cx="150" cy="150" r="24" fill="none" stroke="#7fd3c4" strokeWidth="2" opacity="0.8" />
      <circle cx="150" cy="150" r="7" fill="#9fe6d6" />
    </>
  ),
}
