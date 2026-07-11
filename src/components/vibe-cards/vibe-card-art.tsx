import type { VibeCardId } from '@/lib/vibe-cards/data'

/**
 * Vibe Kartı görselleri — TEMSİLİ (placeholder SVG).
 * Efendim'in onayladığı mockup'tan (Artifact, 2026-07-11, REV3 — figürsüz) birebir taşındı.
 * Gerçek sanat eserleri gelince bu bileşen değişecek; şimdilik tek kaynak burası —
 * story-deck kapanış kartı ve Taste hero'su aynı `<VibeCardArt>`'ı kullanır.
 */

interface VibeCardArtProps {
  id: VibeCardId
  className?: string
}

export function VibeCardArt({ id, className }: VibeCardArtProps) {
  const Art = ART_MAP[id]
  return (
    <svg
      className={className}
      viewBox="0 0 300 300"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-hidden="true"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <Art />
    </svg>
  )
}

function NightMelancholist() {
  return (
    <>
      <defs>
        <radialGradient id="v1bg" cx="32%" cy="22%" r="95%">
          <stop offset="0%" stopColor="#101f3d" />
          <stop offset="50%" stopColor="#060b16" />
          <stop offset="100%" stopColor="#000000" />
        </radialGradient>
        <radialGradient id="v1moonglow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(230,225,255,0.35)" />
          <stop offset="100%" stopColor="rgba(230,225,255,0)" />
        </radialGradient>
        <mask id="v1crescent">
          <rect width="300" height="300" fill="black" />
          <circle cx="228" cy="66" r="26" fill="white" />
          <circle cx="240" cy="58" r="24" fill="black" />
        </mask>
      </defs>
      <rect width="300" height="300" fill="url(#v1bg)" />
      <circle cx="228" cy="66" r="46" fill="url(#v1moonglow)" />
      <circle cx="228" cy="66" r="26" fill="#e9e6f2" mask="url(#v1crescent)" />
      <circle cx="70" cy="50" r="1" fill="rgba(255,255,255,0.55)" />
      <circle cx="112" cy="95" r="1.1" fill="rgba(255,255,255,0.4)" />
      <circle cx="48" cy="120" r="0.9" fill="rgba(255,255,255,0.4)" />
      <circle cx="165" cy="45" r="0.8" fill="rgba(255,255,255,0.35)" />
      <path d="M0,300 L0,250 Q80,225 150,245 T300,235 L300,300 Z" fill="#04060c" />
    </>
  )
}

function SynthwaveRomantic() {
  return (
    <>
      <defs>
        <linearGradient id="v2bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2a0a3d" />
          <stop offset="55%" stopColor="#5c1a4a" />
          <stop offset="100%" stopColor="#1a0018" />
        </linearGradient>
        <radialGradient id="v2sun" cx="50%" cy="48%" r="30%">
          <stop offset="0%" stopColor="#ffb37a" />
          <stop offset="100%" stopColor="#ff6b9d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#v2bg)" />
      <circle cx="150" cy="150" r="70" fill="url(#v2sun)" />
      <circle cx="150" cy="150" r="46" fill="#ffcf9e" opacity="0.85" />
      <rect y="185" width="300" height="115" fill="#180014" />
      <g stroke="rgba(255,180,220,0.25)" strokeWidth="1">
        <line x1="0" y1="195" x2="300" y2="195" />
        <line x1="0" y1="215" x2="300" y2="215" />
        <line x1="0" y1="245" x2="300" y2="245" />
      </g>
    </>
  )
}

function TwilightSeeker() {
  return (
    <>
      <defs>
        <linearGradient id="v3bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#232c4a" />
          <stop offset="55%" stopColor="#8a4a30" />
          <stop offset="100%" stopColor="#160a06" />
        </linearGradient>
        <radialGradient id="v3sun" cx="50%" cy="60%" r="18%">
          <stop offset="0%" stopColor="#ffd9a0" />
          <stop offset="100%" stopColor="#ffd9a0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#v3bg)" />
      <circle cx="150" cy="182" r="38" fill="url(#v3sun)" />
      <circle cx="150" cy="182" r="16" fill="#fff0d2" opacity="0.9" />
      <path d="M0,205 Q75,175 150,196 T300,190 L300,300 L0,300 Z" fill="#2a1610" opacity="0.92" />
      <path d="M0,235 Q75,210 150,226 T300,222 L300,300 L0,300 Z" fill="#160b07" />
      <path d="M0,265 Q75,248 150,258 T300,254 L300,300 L0,300 Z" fill="#0a0503" />
    </>
  )
}

function NeonDrifter() {
  return (
    <>
      <defs>
        <linearGradient id="v4bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#010103" />
          <stop offset="100%" stopColor="#040407" />
        </linearGradient>
        <linearGradient id="v4glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#00e5ff" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#00e5ff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="v4vp" cx="50%" cy="46%" r="10%">
          <stop offset="0%" stopColor="rgba(0,229,255,0.9)" />
          <stop offset="100%" stopColor="rgba(0,229,255,0)" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#v4bg)" />
      <ellipse cx="150" cy="138" rx="60" ry="20" fill="url(#v4vp)" />
      <path d="M60,300 L150,138 L240,300 Z" fill="#08080b" />
      <path d="M60,300 L150,138 L240,300" fill="none" stroke="rgba(0,229,255,0.55)" strokeWidth="1.5" />
      <path d="M95,300 L150,150 L205,300" fill="none" stroke="rgba(0,229,255,0.25)" strokeWidth="1" />
      <rect y="296" width="300" height="4" fill="url(#v4glow)" opacity="0.5" />
    </>
  )
}

function AnalogCollector() {
  return (
    <>
      <defs>
        <radialGradient id="v5bg" cx="42%" cy="40%" r="75%">
          <stop offset="0%" stopColor="#3a2a16" />
          <stop offset="65%" stopColor="#170f08" />
          <stop offset="100%" stopColor="#080502" />
        </radialGradient>
        <linearGradient id="v5beam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(255,220,160,0.32)" />
          <stop offset="100%" stopColor="rgba(255,220,160,0)" />
        </linearGradient>
      </defs>
      <rect width="300" height="300" fill="url(#v5bg)" />
      <polygon points="0,0 130,0 30,300 0,300" fill="url(#v5beam)" />
      <g stroke="rgba(220,190,150,0.22)" strokeWidth="1" fill="none">
        <circle cx="165" cy="150" r="34" />
        <circle cx="165" cy="150" r="52" />
        <circle cx="165" cy="150" r="70" />
        <circle cx="165" cy="150" r="88" />
        <circle cx="165" cy="150" r="106" />
      </g>
      <circle cx="165" cy="150" r="7" fill="rgba(245,225,195,0.6)" />
      <circle cx="75" cy="70" r="0.8" fill="rgba(255,230,180,0.5)" />
      <circle cx="210" cy="60" r="0.6" fill="rgba(255,230,180,0.4)" />
      <circle cx="90" cy="200" r="0.7" fill="rgba(255,230,180,0.4)" />
    </>
  )
}

function QuietMinimalist() {
  return (
    <>
      <defs>
        <linearGradient id="v6sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5c5c62" />
          <stop offset="100%" stopColor="#dedcd6" />
        </linearGradient>
        <linearGradient id="v6ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f1efe9" />
          <stop offset="100%" stopColor="#c9c6bd" />
        </linearGradient>
      </defs>
      <rect width="300" height="300" fill="url(#v6sky)" />
      <rect y="172" width="300" height="128" fill="url(#v6ground)" />
      <rect y="170" width="300" height="2" fill="rgba(255,255,255,0.5)" />
      <ellipse cx="150" cy="90" rx="150" ry="26" fill="rgba(255,255,255,0.14)" />
      <circle cx="150" cy="70" r="18" fill="rgba(255,255,255,0.5)" />
    </>
  )
}

function Firehearted() {
  return (
    <>
      <defs>
        <linearGradient id="v7sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#050b1c" />
          <stop offset="70%" stopColor="#0c1a33" />
          <stop offset="100%" stopColor="#1a0d08" />
        </linearGradient>
        <linearGradient id="v7flame" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#ff7a1f" />
          <stop offset="45%" stopColor="#ff9a2e" />
          <stop offset="100%" stopColor="#ffcf7a" />
        </linearGradient>
        <radialGradient id="v7glow" cx="50%" cy="88%" r="55%">
          <stop offset="0%" stopColor="rgba(255,140,40,0.55)" />
          <stop offset="100%" stopColor="rgba(255,140,40,0)" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#v7sky)" />
      <ellipse cx="150" cy="300" rx="200" ry="130" fill="url(#v7glow)" />
      <path
        d="M150,140 C165,180 200,205 200,245 C200,278 178,300 150,300 C122,300 100,278 100,245 C100,205 135,180 150,140 Z"
        fill="url(#v7flame)"
      />
      <path
        d="M150,185 C158,210 178,222 178,248 C178,268 165,282 150,282 C135,282 122,268 122,248 C122,222 142,210 150,185 Z"
        fill="#fff1c9"
        opacity="0.85"
      />
    </>
  )
}

function MemoryCollector() {
  return (
    <>
      <defs>
        <radialGradient id="v8bg" cx="50%" cy="34%" r="90%">
          <stop offset="0%" stopColor="#7a5a34" />
          <stop offset="55%" stopColor="#3a2818" />
          <stop offset="100%" stopColor="#160e08" />
        </radialGradient>
        <radialGradient id="v8sun" cx="50%" cy="34%" r="14%">
          <stop offset="0%" stopColor="#f6e2b8" />
          <stop offset="100%" stopColor="#f6e2b8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#v8bg)" />
      <circle cx="150" cy="102" r="60" fill="url(#v8sun)" />
      <circle cx="150" cy="102" r="22" fill="#f4e4c0" opacity="0.85" />
      <path d="M0,190 Q75,165 150,182 T300,178 L300,300 L0,300 Z" fill="#241708" opacity="0.9" />
      <path d="M0,225 Q75,205 150,218 T300,215 L300,300 L0,300 Z" fill="#130c05" />
      <rect width="300" height="300" fill="none" stroke="rgba(244,228,192,0.12)" strokeWidth="10" />
    </>
  )
}

function Stormbearer() {
  return (
    <>
      <defs>
        <linearGradient id="v9bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c2430" />
          <stop offset="60%" stopColor="#3a4250" />
          <stop offset="100%" stopColor="#10141c" />
        </linearGradient>
        <radialGradient id="v9break" cx="40%" cy="35%" r="35%">
          <stop offset="0%" stopColor="#ffe9b0" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ffe9b0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#v9bg)" />
      <ellipse cx="120" cy="105" rx="140" ry="60" fill="url(#v9break)" />
      <path d="M0,80 Q70,50 150,75 T300,65 L300,0 L0,0 Z" fill="#0c0f14" opacity="0.7" />
    </>
  )
}

function LightChaser() {
  return (
    <>
      <defs>
        <linearGradient id="v10bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a8d8e8" />
          <stop offset="42%" stopColor="#ffe6b0" />
          <stop offset="100%" stopColor="#c98a4a" />
        </linearGradient>
        <radialGradient id="v10sun" cx="50%" cy="42%" r="16%">
          <stop offset="0%" stopColor="#fff6e0" />
          <stop offset="100%" stopColor="#fff6e0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" fill="url(#v10bg)" />
      <circle cx="150" cy="126" r="46" fill="url(#v10sun)" />
      <circle cx="150" cy="126" r="17" fill="#fffaf0" opacity="0.9" />
      <path d="M0,190 L60,140 L110,175 L170,120 L230,165 L300,130 L300,300 L0,300 Z" fill="#8a5a35" opacity="0.55" />
      <path d="M0,220 L60,180 L110,205 L170,165 L230,195 L300,170 L300,300 L0,300 Z" fill="#5c3a22" opacity="0.75" />
    </>
  )
}

const ART_MAP: Record<VibeCardId, () => React.JSX.Element> = {
  'night-melancholist': NightMelancholist,
  'synthwave-romantic': SynthwaveRomantic,
  'twilight-seeker': TwilightSeeker,
  'neon-drifter': NeonDrifter,
  'analog-collector': AnalogCollector,
  'quiet-minimalist': QuietMinimalist,
  firehearted: Firehearted,
  'memory-collector': MemoryCollector,
  stormbearer: Stormbearer,
  'light-chaser': LightChaser,
}
