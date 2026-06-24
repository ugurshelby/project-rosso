'use client'

import { useRef, useMemo, Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import { useReducedMotion } from 'motion/react'
import * as THREE from 'three'
import type { ShaderMaterial } from 'three'
import styles from './LivingAvatar.module.css'

export type Mood = 'Electric Indie' | 'Midnight Jazz' | 'Neon Pop' | 'Lo-fi Dawn'

interface Palette {
  bg: string
  colorBase: string
  colorMix: string
  light1Color: string
  light2Color: string
  glow: string
}

function hexToColor(hex: string): THREE.Color {
  return new THREE.Color(hex)
}

// Genre → iki ana renk + ışık rengi eşleşmesi
// colorBase: sphere'in ana tonu, colorMix: karışım rengi
export const GENRE_PALETTES: Record<string, Palette> = {
  Rock: {
    bg: '#04000A',
    colorBase: '#6200EA',
    colorMix: '#B388FF',
    light1Color: '#AA00FF',
    light2Color: '#6200EA',
    glow: 'rgba(98, 0, 234, 0.55)',
  },
  Metal: {
    bg: '#080000',
    colorBase: '#CC0000',
    colorMix: '#111111',
    light1Color: '#FF4400',
    light2Color: '#660000',
    glow: 'rgba(200, 0, 0, 0.60)',
  },
  Electronic: {
    bg: '#03030E',
    colorBase: '#0044AA',
    colorMix: '#00CCFF',
    light1Color: '#4040FF',
    light2Color: '#00AAEE',
    glow: 'rgba(0, 68, 170, 0.55)',
  },
  Classical: {
    bg: '#06080E',
    colorBase: '#90C8E0',
    colorMix: '#E8F4FF',
    light1Color: '#5090B0',
    light2Color: '#ADD8E6',
    glow: 'rgba(144, 200, 224, 0.45)',
  },
  Folk: {
    bg: '#0C0600',
    colorBase: '#C84B00',
    colorMix: '#E8C08A',
    light1Color: '#8B3A00',
    light2Color: '#E8A050',
    glow: 'rgba(200, 75, 0, 0.50)',
  },
  'Hip-Hop': {
    bg: '#0A0A0A',
    colorBase: '#282842',
    colorMix: '#8888B8',
    light1Color: '#46466A',
    light2Color: '#5C5C84',
    glow: 'rgba(40, 40, 66, 0.55)',
  },
  Indie: {
    bg: '#0A0505',
    colorBase: '#FF8C69',
    colorMix: '#C2185B',
    light1Color: '#FF5722',
    light2Color: '#FF8C69',
    glow: 'rgba(255, 140, 105, 0.52)',
  },
  Pop: {
    bg: '#0A0408',
    colorBase: '#FF80AB',
    colorMix: '#EA80FC',
    light1Color: '#FF6D00',
    light2Color: '#EA80FC',
    glow: 'rgba(255, 128, 171, 0.55)',
  },
  'R&B': {
    bg: '#1A0022',
    colorBase: '#720090',
    colorMix: '#EAD2D2',
    light1Color: '#E040FB',
    light2Color: '#AA00FF',
    glow: 'rgba(114, 0, 144, 0.52)',
  },
  Reggae: {
    bg: '#020800',
    colorBase: '#00C853',
    colorMix: '#FFD600',
    light1Color: '#DD2C00',
    light2Color: '#00C853',
    glow: 'rgba(0, 200, 83, 0.50)',
  },
  Jazz: {
    bg: '#080700',
    colorBase: '#FFB300',
    colorMix: '#E65100',
    light1Color: '#FF6F00',
    light2Color: '#FFB300',
    glow: 'rgba(255, 179, 0, 0.55)',
  },
  'Turkish Classical': {
    bg: '#00111A',
    colorBase: '#004455',
    colorMix: '#FFAA00',
    light1Color: '#FF8F00',
    light2Color: '#FFCA28',
    glow: 'rgba(0, 68, 85, 0.55)',
  },
  Arabesque: {
    bg: '#000808',
    colorBase: '#00897B',
    colorMix: '#FFB300',
    light1Color: '#00695C',
    light2Color: '#FFB300',
    glow: 'rgba(0, 137, 123, 0.52)',
  },
  'Turkish Rock': {
    bg: '#080008',
    colorBase: '#AD1457',
    colorMix: '#F06292',
    light1Color: '#880E4F',
    light2Color: '#F06292',
    glow: 'rgba(173, 20, 87, 0.55)',
  },
  Country: {
    bg: '#080500',
    colorBase: '#F9A825',
    colorMix: '#FFF176',
    light1Color: '#F57F17',
    light2Color: '#F9A825',
    glow: 'rgba(249, 168, 37, 0.52)',
  },
}

const FALLBACK_PALETTE: Palette = {
  bg: '#060C14',
  colorBase: '#1B3A6B',
  colorMix: '#C4A882',
  light1Color: '#4A7FB5',
  light2Color: '#1B3A6B',
  glow: 'rgba(74, 127, 181, 0.45)',
}

export function resolveGenrePalette(genre: string | null | undefined): Palette {
  if (!genre) return FALLBACK_PALETTE
  const normalized = genre.trim()
  if (GENRE_PALETTES[normalized]) return GENRE_PALETTES[normalized]
  const lower = normalized.toLowerCase()
  const found = Object.entries(GENRE_PALETTES).find(([k]) => k.toLowerCase() === lower)
  return found ? found[1] : FALLBACK_PALETTE
}

// ── Simplex 3D Noise (Ian McEwan / Ashima Arts) — GPU'da koşar ──
const SIMPLEX_GLSL = /* glsl */ `
vec4 _permute(vec4 x){return mod(((x*34.0)+1.0)*x,289.0);}
vec4 _taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}

float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod(i,289.0);
  vec4 p=_permute(_permute(_permute(
    i.z+vec4(0.0,i1.z,i2.z,1.0))
    +i.y+vec4(0.0,i1.y,i2.y,1.0))
    +i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=1.0/7.0;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=_taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`

const vertexShader = /* glsl */ `
${SIMPLEX_GLSL}

uniform float uTime;
uniform float uNoiseFreq;
uniform float uNoiseAmp;

varying vec2 vUv;
varying vec3 vNormal;
varying float vNoise;
varying vec3 vWorldPosition;

void main() {
  vUv = uv;
  float noise = snoise(position * uNoiseFreq + uTime * 0.5);
  vNoise = noise;
  vec3 newPosition = position + normal * noise * uNoiseAmp;
  vNormal = normalize(normalMatrix * normal);
  vec4 worldPos = modelMatrix * vec4(newPosition, 1.0);
  vWorldPosition = worldPos.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`

const fragmentShader = /* glsl */ `
uniform float uTime;
uniform vec3 uColorBase;
uniform vec3 uColorMix;
uniform vec3 uLight1Pos;
uniform vec3 uLight1Color;
uniform vec3 uLight2Pos;
uniform vec3 uLight2Color;

varying vec2 vUv;
varying vec3 vNormal;
varying float vNoise;
varying vec3 vWorldPosition;

void main() {
  float mixValue = smoothstep(-0.2, 1.2, vNoise * 0.5 + 0.5);
  vec3 color = mix(uColorBase, uColorMix, mixValue);

  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(cameraPosition - vWorldPosition);

  // Directional light
  vec3 dirLight = normalize(vec3(5.0, 5.0, 5.0));
  float diff1 = max(dot(normal, dirLight), 0.0);
  vec3 h1 = normalize(dirLight + viewDir);
  float spec1 = pow(max(dot(normal, h1), 0.0), 32.0);

  // Point light 1
  vec3 pl1Dir = normalize(uLight1Pos - vWorldPosition);
  float d1 = length(uLight1Pos - vWorldPosition);
  float att1 = 1.0 / (1.0 + 0.1 * d1 + 0.05 * d1 * d1);
  float diff2 = max(dot(normal, pl1Dir), 0.0);
  vec3 h2 = normalize(pl1Dir + viewDir);
  float spec2 = pow(max(dot(normal, h2), 0.0), 64.0);

  // Point light 2
  vec3 pl2Dir = normalize(uLight2Pos - vWorldPosition);
  float d2 = length(uLight2Pos - vWorldPosition);
  float att2 = 1.0 / (1.0 + 0.1 * d2 + 0.05 * d2 * d2);
  float diff3 = max(dot(normal, pl2Dir), 0.0);
  vec3 h3 = normalize(pl2Dir + viewDir);
  float spec3 = pow(max(dot(normal, h3), 0.0), 64.0);

  // Fresnel rim
  float fresnel = 1.0 - max(dot(viewDir, normal), 0.0);
  float rim = smoothstep(0.5, 1.0, fresnel);

  vec3 ambient = color * 0.2;
  vec3 diffuse = color * (diff1 * 0.5 + diff2 * att1 * 0.3 + diff3 * att2 * 0.3);
  vec3 specular = (color * spec1 * 0.3)
    + (uLight1Color * spec2 * att1 * 2.0)
    + (uLight2Color * spec3 * att2 * 2.0);
  vec3 rimLight = color * rim * 0.6;

  gl_FragColor = vec4(ambient + diffuse + specular + rimLight, 1.0);
}
`

interface SphereInnerProps {
  palette: Palette
  reducedMotion: boolean
}

function SphereInner({ palette, reducedMotion }: SphereInnerProps) {
  const matRef = useRef<ShaderMaterial>(null)

  const baseColor = useMemo(() => hexToColor(palette.colorBase), [palette.colorBase])
  const mixColor = useMemo(() => hexToColor(palette.colorMix), [palette.colorMix])
  const l1Color = useMemo(() => hexToColor(palette.light1Color), [palette.light1Color])
  const l2Color = useMemo(() => hexToColor(palette.light2Color), [palette.light2Color])

  const light1Pos = useMemo(() => new THREE.Vector3(-3, -1, 2), [])
  const light2Pos = useMemo(() => new THREE.Vector3(2, 3, 3), [])

  const uniforms = useRef({
    uTime: { value: 0 },
    uNoiseFreq: { value: 1.2 },
    uNoiseAmp: { value: 0.22 },
    uColorBase: { value: baseColor.clone() },
    uColorMix: { value: mixColor.clone() },
    uLight1Pos: { value: light1Pos },
    uLight1Color: { value: l1Color.clone() },
    uLight2Pos: { value: light2Pos },
    uLight2Color: { value: l2Color.clone() },
  })

  // Renk değişince uniform'ları güncelle
  useMemo(() => {
    const u = uniforms.current
    u.uColorBase.value.copy(baseColor)
    u.uColorMix.value.copy(mixColor)
    u.uLight1Color.value.copy(l1Color)
    u.uLight2Color.value.copy(l2Color)
  }, [baseColor, mixColor, l1Color, l2Color])

  useFrame(({ clock }, delta) => {
    if (!matRef.current || reducedMotion) return
    matRef.current.uniforms.uTime.value += delta * 0.5
    // Clamp delta'yı — tab hidden sonrası büyük jump engelle
    matRef.current.uniforms.uTime.value = Math.min(
      matRef.current.uniforms.uTime.value,
      clock.getElapsedTime() * 0.55
    )
  })

  return (
    <mesh>
      {/* icosahedron detail 64 → ~24k vertex, sphere 128² → ~33k vertex. Görsel fark yok. */}
      <icosahedronGeometry args={[1, 64]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms.current}
      />
    </mesh>
  )
}

interface LivingAvatarProps {
  mood?: Mood
  genre?: string | null
  liveliness?: number
  hero?: boolean
}

export function LivingAvatar({
  genre,
  hero = false,
}: LivingAvatarProps) {
  const prefersReducedMotion = useReducedMotion() ?? false
  const palette = resolveGenrePalette(genre)
  const bgColor = useMemo(() => new THREE.Color(palette.bg), [palette.bg])

  return (
    <div
      className={`${styles.sphere} ${hero ? styles.hero : ''}`}
      role="img"
      aria-label={`Müzik kimliği görseli — ${genre ?? 'varsayılan'}`}
      aria-hidden={hero}
    >
      <Canvas
        camera={{ position: [0, 0, 4.5], fov: 45 }}
        gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
        dpr={[1, 1.5]}
        frameloop={prefersReducedMotion ? 'demand' : 'always'}
      >
        <color attach="background" args={[bgColor.r, bgColor.g, bgColor.b]} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[5, 5, 5]} intensity={1.5} />
        <pointLight position={[-3, -1, 2]} color={palette.light1Color} intensity={4} distance={10} />
        <pointLight position={[2, 3, 3]} color={palette.light2Color} intensity={4} distance={10} />
        <Suspense fallback={null}>
          <Float
            speed={prefersReducedMotion ? 0 : 2}
            rotationIntensity={0.5}
            floatIntensity={1}
          >
            <SphereInner palette={palette} reducedMotion={prefersReducedMotion} />
          </Float>
        </Suspense>
      </Canvas>

      {/* Dış parıltı — CSS, GPU'yu etkilemez */}
      <div
        className={styles.outerGlow}
        style={{ '--glow': palette.glow } as React.CSSProperties}
        aria-hidden
      />
    </div>
  )
}
