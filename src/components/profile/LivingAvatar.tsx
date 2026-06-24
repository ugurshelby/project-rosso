'use client'

import { useRef, useMemo, Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useReducedMotion } from 'motion/react'
import * as THREE from 'three'
import type { Mesh, ShaderMaterial } from 'three'
import styles from './LivingAvatar.module.css'

export type Mood = 'Electric Indie' | 'Midnight Jazz' | 'Neon Pop' | 'Lo-fi Dawn'

interface Palette {
  bg: string
  colorA: string
  colorB: string
  colorC: string
  glow: string
  rimColor: string
}

// Renkleri THREE.Vector3'e çevir
function hexToVec3(hex: string): THREE.Vector3 {
  const c = new THREE.Color(hex)
  return new THREE.Vector3(c.r, c.g, c.b)
}

export const PALETTES: Record<Mood, Palette> = {
  'Electric Indie': {
    bg: '#080608',
    colorA: '#FFB000',
    colorB: '#FF5E7E',
    colorC: '#7C3AED',
    glow: 'rgba(255, 176, 0, 0.55)',
    rimColor: 'rgba(255, 176, 0, 0.18)',
  },
  'Midnight Jazz': {
    bg: '#060810',
    colorA: '#3B82F6',
    colorB: '#9333EA',
    colorC: '#1E3A8A',
    glow: 'rgba(59, 130, 246, 0.50)',
    rimColor: 'rgba(59, 130, 246, 0.18)',
  },
  'Neon Pop': {
    bg: '#08060C',
    colorA: '#F472B6',
    colorB: '#22D3EE',
    colorC: '#FACC15',
    glow: 'rgba(244, 114, 182, 0.55)',
    rimColor: 'rgba(244, 114, 182, 0.18)',
  },
  'Lo-fi Dawn': {
    // Deep Ocean → Coastal Sand: Navy Blue → Stone Beige (null genre fallback)
    bg: '#060C14',
    colorA: '#1B3A6B',
    colorB: '#4A7FB5',
    colorC: '#C4A882',
    glow: 'rgba(74, 127, 181, 0.45)',
    rimColor: 'rgba(74, 127, 181, 0.18)',
  },
}

export const GENRE_PALETTES: Record<string, Palette> = {
  Electronic: {
    bg: '#03030E',
    colorA: '#4040FF',
    colorB: '#D1B28F',
    colorC: '#8080FF',
    glow: 'rgba(64, 64, 255, 0.55)',
    rimColor: 'rgba(80, 80, 255, 0.20)',
  },
  Metal: {
    bg: '#080000',
    colorA: '#CC0000',
    colorB: '#FF4400',
    colorC: '#660000',
    glow: 'rgba(200, 0, 0, 0.60)',
    rimColor: 'rgba(200, 0, 0, 0.20)',
  },
  Classical: {
    bg: '#06080E',
    colorA: '#90C8E0',
    colorB: '#E8F4FF',
    colorC: '#5090B0',
    glow: 'rgba(144, 200, 224, 0.45)',
    rimColor: 'rgba(144, 200, 224, 0.18)',
  },
  Folk: {
    bg: '#0C0600',
    colorA: '#C84B00',
    colorB: '#E8C08A',
    colorC: '#8B3A00',
    glow: 'rgba(200, 75, 0, 0.50)',
    rimColor: 'rgba(200, 75, 0, 0.18)',
  },
  'Hip-Hop': {
    bg: '#060606',
    colorA: '#FFFFFF',
    colorB: '#A0A0A0',
    colorC: '#505050',
    glow: 'rgba(160, 160, 160, 0.45)',
    rimColor: 'rgba(180, 180, 180, 0.15)',
  },
  Indie: {
    bg: '#0A0505',
    colorA: '#FF8C69',
    colorB: '#C2185B',
    colorC: '#FF5722',
    glow: 'rgba(255, 140, 105, 0.52)',
    rimColor: 'rgba(255, 140, 105, 0.18)',
  },
  Pop: {
    bg: '#0A0408',
    colorA: '#FF80AB',
    colorB: '#EA80FC',
    colorC: '#FF6D00',
    glow: 'rgba(255, 128, 171, 0.55)',
    rimColor: 'rgba(255, 128, 171, 0.20)',
  },
  'R&B': {
    bg: '#08030A',
    colorA: '#E040FB',
    colorB: '#FF1744',
    colorC: '#AA00FF',
    glow: 'rgba(224, 64, 251, 0.52)',
    rimColor: 'rgba(224, 64, 251, 0.18)',
  },
  Reggae: {
    bg: '#020800',
    colorA: '#00C853',
    colorB: '#FFD600',
    colorC: '#DD2C00',
    glow: 'rgba(0, 200, 83, 0.50)',
    rimColor: 'rgba(0, 200, 83, 0.18)',
  },
  Jazz: {
    bg: '#080700',
    colorA: '#FFB300',
    colorB: '#FF6F00',
    colorC: '#E65100',
    glow: 'rgba(255, 179, 0, 0.55)',
    rimColor: 'rgba(255, 179, 0, 0.20)',
  },
  'Turkish Classical': {
    bg: '#0A0600',
    colorA: '#FF8F00',
    colorB: '#FFCA28',
    colorC: '#E65100',
    glow: 'rgba(255, 143, 0, 0.55)',
    rimColor: 'rgba(255, 143, 0, 0.20)',
  },
  Arabesque: {
    bg: '#000808',
    colorA: '#00897B',
    colorB: '#FFB300',
    colorC: '#00695C',
    glow: 'rgba(0, 137, 123, 0.52)',
    rimColor: 'rgba(0, 137, 123, 0.20)',
  },
  'Turkish Rock': {
    bg: '#080008',
    colorA: '#AD1457',
    colorB: '#F06292',
    colorC: '#880E4F',
    glow: 'rgba(173, 20, 87, 0.55)',
    rimColor: 'rgba(173, 20, 87, 0.20)',
  },
  Rock: {
    bg: '#04000A',
    colorA: '#6200EA',
    colorB: '#B388FF',
    colorC: '#AA00FF',
    glow: 'rgba(98, 0, 234, 0.58)',
    rimColor: 'rgba(98, 0, 234, 0.22)',
  },
  Country: {
    bg: '#080500',
    colorA: '#F9A825',
    colorB: '#FFF176',
    colorC: '#F57F17',
    glow: 'rgba(249, 168, 37, 0.52)',
    rimColor: 'rgba(249, 168, 37, 0.18)',
  },
}

// Deep Ocean → Coastal Sand: null genre fallback
const DEEP_OCEAN_PALETTE: Palette = {
  bg: '#060C14',
  colorA: '#1B3A6B',
  colorB: '#4A7FB5',
  colorC: '#C4A882',
  glow: 'rgba(74, 127, 181, 0.45)',
  rimColor: 'rgba(74, 127, 181, 0.18)',
}

export function resolveGenrePalette(genre: string | null | undefined): Palette {
  if (!genre) return DEEP_OCEAN_PALETTE
  const normalized = genre.trim()
  if (GENRE_PALETTES[normalized]) return GENRE_PALETTES[normalized]
  const lower = normalized.toLowerCase()
  const found = Object.entries(GENRE_PALETTES).find(([k]) => k.toLowerCase() === lower)
  if (found) return found[1]
  return DEEP_OCEAN_PALETTE
}

// ── Perlin Noise + Vertex Displacement + Gradient Fragment Shader ──
const vertexShader = /* glsl */ `
  // Classic Perlin Noise 3D — GPU'da çalışır, CPU'ya dokunmaz
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x*34.0)+10.0)*x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  vec3 fade(vec3 t) { return t*t*t*(t*(t*6.0-15.0)+10.0); }

  float cnoise(vec3 P) {
    vec3 Pi0 = floor(P);
    vec3 Pi1 = Pi0 + vec3(1.0);
    Pi0 = mod289(Pi0); Pi1 = mod289(Pi1);
    vec3 Pf0 = fract(P);
    vec3 Pf1 = Pf0 - vec3(1.0);
    vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x);
    vec4 iy = vec4(Pi0.yy, Pi1.yy);
    vec4 iz0 = Pi0.zzzz;
    vec4 iz1 = Pi1.zzzz;
    vec4 ixy = permute(permute(ix) + iy);
    vec4 ixy0 = permute(ixy + iz0);
    vec4 ixy1 = permute(ixy + iz1);
    vec4 gx0 = ixy0 * (1.0/7.0);
    vec4 gy0 = fract(floor(gx0) * (1.0/7.0)) - 0.5;
    gx0 = fract(gx0);
    vec4 gz0 = vec4(0.5) - abs(gx0) - abs(gy0);
    vec4 sz0 = step(gz0, vec4(0.0));
    gx0 -= sz0 * (step(0.0, gx0) - 0.5);
    gy0 -= sz0 * (step(0.0, gy0) - 0.5);
    vec4 gx1 = ixy1 * (1.0/7.0);
    vec4 gy1 = fract(floor(gx1) * (1.0/7.0)) - 0.5;
    gx1 = fract(gx1);
    vec4 gz1 = vec4(0.5) - abs(gx1) - abs(gy1);
    vec4 sz1 = step(gz1, vec4(0.0));
    gx1 -= sz1 * (step(0.0, gx1) - 0.5);
    gy1 -= sz1 * (step(0.0, gy1) - 0.5);
    vec3 g000 = vec3(gx0.x,gy0.x,gz0.x);
    vec3 g100 = vec3(gx0.y,gy0.y,gz0.y);
    vec3 g010 = vec3(gx0.z,gy0.z,gz0.z);
    vec3 g110 = vec3(gx0.w,gy0.w,gz0.w);
    vec3 g001 = vec3(gx1.x,gy1.x,gz1.x);
    vec3 g101 = vec3(gx1.y,gy1.y,gz1.y);
    vec3 g011 = vec3(gx1.z,gy1.z,gz1.z);
    vec3 g111 = vec3(gx1.w,gy1.w,gz1.w);
    vec4 norm0 = taylorInvSqrt(vec4(dot(g000,g000),dot(g010,g010),dot(g100,g100),dot(g110,g110)));
    vec4 norm1 = taylorInvSqrt(vec4(dot(g001,g001),dot(g011,g011),dot(g101,g101),dot(g111,g111)));
    g000 *= norm0.x; g010 *= norm0.z; g100 *= norm0.y; g110 *= norm0.w;
    g001 *= norm1.x; g011 *= norm1.z; g101 *= norm1.y; g111 *= norm1.w;
    float n000 = dot(g000, Pf0);
    float n100 = dot(g100, vec3(Pf1.x, Pf0.yz));
    float n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z));
    float n110 = dot(g110, vec3(Pf1.xy, Pf0.z));
    float n001 = dot(g001, vec3(Pf0.xy, Pf1.z));
    float n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z));
    float n011 = dot(g011, vec3(Pf0.x, Pf1.yz));
    float n111 = dot(g111, Pf1);
    vec3 fade_xyz = fade(Pf0);
    vec4 n_z = mix(vec4(n000,n100,n010,n110), vec4(n001,n101,n011,n111), fade_xyz.z);
    vec2 n_yz = mix(n_z.xy, n_z.zw, fade_xyz.y);
    float n_xyz = mix(n_yz.x, n_yz.y, fade_xyz.x);
    return 2.2 * n_xyz;
  }

  uniform float uTime;
  uniform float uNoiseScale;
  uniform float uDisplacement;

  varying vec3 vNormal;
  varying vec3 vPosition;
  varying float vNoise;

  void main() {
    vNormal = normalize(normalMatrix * normal);

    // Kaotik: birden fazla noise frekansı üst üste (oktav)
    float noise1 = cnoise(position * uNoiseScale + vec3(uTime * 0.31, uTime * 0.17, uTime * 0.23));
    float noise2 = cnoise(position * uNoiseScale * 2.1 + vec3(-uTime * 0.19, uTime * 0.28, -uTime * 0.11)) * 0.5;
    float noise3 = cnoise(position * uNoiseScale * 4.3 + vec3(uTime * 0.43, -uTime * 0.37, uTime * 0.29)) * 0.25;
    float totalNoise = noise1 + noise2 + noise3;

    vNoise = totalNoise;

    // Vertex'leri normal yönünde kaydır
    vec3 displaced = position + normal * totalNoise * uDisplacement;
    vPosition = displaced;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uTime;

  varying vec3 vNormal;
  varying vec3 vPosition;
  varying float vNoise;

  void main() {
    // Noise'a göre üç rengi kademeli karıştır
    float t1 = smoothstep(-0.6, 0.4, vNoise);
    float t2 = smoothstep(0.1, 0.9, vNoise + 0.3);

    vec3 col = mix(uColorA, uColorB, t1);
    col = mix(col, uColorC, t2);

    // Zamana göre hafif renk kayması — kaotik hissini artırır
    float drift = sin(uTime * 0.41 + vPosition.y * 1.7) * 0.12;
    col = mix(col, uColorB, drift + 0.12);

    // Fresnel rim glow — kenarlarda parıltı
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0))), 2.8);
    col += uColorA * fresnel * 0.35;

    // Speküler highlight — sol üst köşe
    vec3 lightDir = normalize(vec3(-0.6, 0.8, 1.0));
    float spec = pow(max(0.0, dot(normalize(vNormal), lightDir)), 18.0);
    col += vec3(0.9, 0.95, 1.0) * spec * 0.28;

    gl_FragColor = vec4(col, 1.0);
  }
`

interface NoiseSphereProps {
  palette: Palette
  liveliness: number
  reducedMotion: boolean
}

function NoiseSphere({ palette, liveliness, reducedMotion }: NoiseSphereProps) {
  const meshRef = useRef<Mesh>(null)
  const matRef = useRef<ShaderMaterial>(null)

  const colorA = useMemo(() => hexToVec3(palette.colorA), [palette.colorA])
  const colorB = useMemo(() => hexToVec3(palette.colorB), [palette.colorB])
  const colorC = useMemo(() => hexToVec3(palette.colorC), [palette.colorC])

  // liveliness 1.4 gelirse: %40 yavaşlat → 1.4 * 0.6 = 0.84; sonra genel %40 daha yavaş
  // Kullanıcı: animasyon hızını %40 azalt → speed * 0.6
  const speed = liveliness * 0.6

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorA: { value: colorA },
      uColorB: { value: colorB },
      uColorC: { value: colorC },
      uNoiseScale: { value: 1.4 },
      uDisplacement: { value: 0.32 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // Renk değiştiğinde uniform'ları güncelle
  useMemo(() => {
    uniforms.uColorA.value = colorA
    uniforms.uColorB.value = colorB
    uniforms.uColorC.value = colorC
  }, [colorA, colorB, colorC, uniforms])

  useFrame(({ clock }) => {
    if (!matRef.current || reducedMotion) return
    matRef.current.uniforms.uTime.value = clock.getElapsedTime() * speed
    // Çok hafif küre rotasyonu — kaotik hissi tamamlar
    if (meshRef.current) {
      meshRef.current.rotation.y = clock.getElapsedTime() * speed * 0.07
      meshRef.current.rotation.x = Math.sin(clock.getElapsedTime() * speed * 0.11) * 0.04
    }
  })

  return (
    <mesh ref={meshRef}>
      {/* 128 segment: pürüzsüz + vertex displacement için yeterli */}
      <sphereGeometry args={[1, 128, 128]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  )
}

interface LivingAvatarProps {
  mood?: Mood
  genre?: string | null
  /** 0.5–2.0 arası. Default 1.0. */
  liveliness?: number
  /** Büyük dekoratif mod — hero section için */
  hero?: boolean
}

export function LivingAvatar({
  mood = 'Lo-fi Dawn',
  genre,
  liveliness = 1,
  hero = false,
}: LivingAvatarProps) {
  const prefersReducedMotion = useReducedMotion() ?? false
  const palette = genre != null ? resolveGenrePalette(genre) : DEEP_OCEAN_PALETTE

  const speed = Math.min(2.0, Math.max(0.5, liveliness))

  const bgColor = new THREE.Color(palette.bg)

  return (
    <div
      className={`${styles.sphere} ${hero ? styles.hero : ''}`}
      role="img"
      aria-label={`Müzik kimliği görseli — ${genre ?? mood}`}
      aria-hidden={hero}
    >
      <Canvas
        camera={{ position: [0, 0, 2.6], fov: 42 }}
        gl={{ antialias: true, alpha: false }}
        style={{ borderRadius: '50%' }}
        dpr={[1, 2]}
      >
        <color attach="background" args={[bgColor.r, bgColor.g, bgColor.b]} />
        <Suspense fallback={null}>
          <NoiseSphere
            palette={palette}
            liveliness={speed}
            reducedMotion={prefersReducedMotion}
          />
        </Suspense>
        {/* Ambient + directional ışık — shader'ı destekler */}
        <ambientLight intensity={0.15} />
        <directionalLight position={[-1.5, 2, 2]} intensity={0.4} />
      </Canvas>

      {/* Dış parıltı — CSS ile, shader'ı bozmadan */}
      <div
        className={styles.outerGlow}
        style={{ '--glow': palette.glow } as React.CSSProperties}
        aria-hidden
      />
    </div>
  )
}
