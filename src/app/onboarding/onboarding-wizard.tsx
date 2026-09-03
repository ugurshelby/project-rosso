'use client'

import { useCallback, useMemo, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check, Loader2, Star, Trash2, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { PhotoCropModal } from '@/components/social/photo-crop-modal'
import {
  checkUsernameAvailable,
  deleteProfilePhoto,
  saveOnboarding,
  setMainPhoto,
  uploadProfilePhoto,
} from '@/lib/social/onboarding'
import {
  USERNAME_RE,
  displayNameSchema,
  genderSchema,
  bioSchema,
  isAdult,
} from '@/lib/social/validation'
import { TR_CITIES } from '@/lib/social/profile-constants'
import { InterestPicker } from '@/components/social/interest-picker'
import { updatePersonalInfo, setInterests } from '@/lib/social/profile-edit-actions'
import styles from './onboarding.module.css'

/**
 * Cinsiyet — SABİT seçenekler (serbest metin YOK, 2026-07-13: gender özgür metin
 * ile eşleşme filtresinin tam-string karşılaştırması çelişiyordu, gerçek kullanıcı
 * verisinde bile "Erkek"/"Kadın" Türkçe kayıtlı kalıp filtreyi kırıyordu).
 * `value` DB'ye yazılır (İngilizce, eşleşme motoruyla uyumlu), `label` ekranda görünür.
 */
const GENDER_OPTIONS = [
  { value: 'female', label: 'Woman' },
  { value: 'male', label: 'Man' },
  { value: 'non-binary', label: 'Non-binary' },
  { value: 'unspecified', label: 'Prefer not to say' },
] as const
/** Tercih seçenekleri — bu ASLA başkasına gösterilmez, yalnız arka plan filtre. */
const PREF_OPTIONS = [
  { value: 'female', label: 'Woman' },
  { value: 'male', label: 'Man' },
  { value: 'non-binary', label: 'Non-binary' },
] as const

type GenderValue = (typeof GENDER_OPTIONS)[number]['value']
type GenderPrefValue = (typeof PREF_OPTIONS)[number]['value']

type UsernameState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid'

interface Photo {
  id: string
  signedUrl: string
  isMain: boolean
}

const STEPS = [
  'Username',
  'Kimlik',
  'Tercih',
  'Age',
  'Photo',
  'Location',        // opsiyonel (atlanabilir)
  'Interests', // opsiyonel (atlanabilir)
  'Consent',
] as const

export function OnboardingWizard({
  suggestedDisplayName,
}: {
  suggestedDisplayName: string
}) {
  const router = useRouter()
  const { toast } = useToast()
  const reduceMotion = useReducedMotion()
  const [pending, startTransition] = useTransition()

  const [step, setStep] = useState(0)

  // ── Alan durumları ──────────────────────────────────────────────────────────
  const [username, setUsername] = useState('')
  const [usernameState, setUsernameState] = useState<UsernameState>('idle')
  const [displayName, setDisplayName] = useState(suggestedDisplayName)
  const [bio, setBio] = useState('')
  const [gender, setGender] = useState<GenderValue | ''>('')
  const [genderPref, setGenderPref] = useState<GenderPrefValue[]>([])
  const [birthDate, setBirthDate] = useState('')
  const [photos, setPhotos] = useState<Photo[]>([])
  const [uploading, setUploading] = useState(false)
  // Seçilen ham dosya → crop/rotate editörüne gider; onaylanınca yüklenir.
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  // Opsiyonel kişisel bilgiler (adım 5-6) — saveOnboarding sonrası yazılır.
  const [city, setCity] = useState('')
  const [interests, setLocalInterests] = useState<string[]>([])
  const [consents, setConsents] = useState({
    music_processing: false,
    taste_profile: false,
    gender_pref_matching: false,
  })
  const fileInputRef = useRef<HTMLInputElement>(null)
  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Username: debounce'lu benzersizlik kontrolü ─────────────────────────────
  const onUsernameChange = useCallback((raw: string) => {
    const v = raw.replace(/\s/g, '')
    setUsername(v)
    if (checkTimer.current) clearTimeout(checkTimer.current)

    if (!USERNAME_RE.test(v)) {
      setUsernameState(v.length === 0 ? 'idle' : 'invalid')
      return
    }
    setUsernameState('checking')
    checkTimer.current = setTimeout(async () => {
      const res = await checkUsernameAvailable(v)
      if (!res.ok) {
        setUsernameState('invalid')
        return
      }
      setUsernameState(res.data.available ? 'available' : 'taken')
    }, 400)
  }, [])

  const togglePref = useCallback((opt: GenderPrefValue) => {
    setGenderPref((prev) =>
      prev.includes(opt) ? prev.filter((p) => p !== opt) : [...prev, opt],
    )
  }, [])

  // ── Fotoğraf yükleme ─────────────────────────────────────────────────────────
  const onPickFile = useCallback(
    async (file: File) => {
      if (photos.length >= 3) {
        toast('error', 'You can add up to 3 photos.')
        return
      }
      setUploading(true)
      const fd = new FormData()
      fd.append('photo', file)
      const res = await uploadProfilePhoto(fd)
      setUploading(false)
      if (!res.ok) {
        toast('error', res.error)
        return
      }
      setPhotos((prev) => [
        ...prev,
        {
          id: res.data.id,
          signedUrl: res.data.signedUrl,
          isMain: prev.length === 0,
        },
      ])
    },
    [photos.length, toast],
  )

  const onRemovePhoto = useCallback(
    async (id: string) => {
      const res = await deleteProfilePhoto(id)
      if (!res.ok) {
        toast('error', res.error)
        return
      }
      setPhotos((prev) => {
        const next = prev.filter((p) => p.id !== id)
        // silinen main ise ilkini main yap
        if (!next.some((p) => p.isMain) && next[0]) {
          next[0] = { ...next[0], isMain: true }
        }
        return next
      })
    },
    [toast],
  )

  const onSetMain = useCallback(
    async (id: string) => {
      const res = await setMainPhoto(id)
      if (!res.ok) {
        toast('error', res.error)
        return
      }
      setPhotos((prev) => prev.map((p) => ({ ...p, isMain: p.id === id })))
    },
    [toast],
  )

  // ── Adım geçerlilikleri ──────────────────────────────────────────────────────
  const canAdvance = useMemo(() => {
    switch (step) {
      case 0:
        return usernameState === 'available'
      case 1:
        return (
          displayNameSchema.safeParse(displayName).success &&
          genderSchema.safeParse(gender).success &&
          bioSchema.safeParse(bio).success
        )
      case 2:
        return true // tercih opsiyonel
      case 3:
        return birthDate.length > 0 && isAdult(birthDate)
      case 4:
        return photos.length >= 1
      case 5:
        return true // konum opsiyonel
      case 6:
        return true // ilgi alanları opsiyonel
      case 7:
        return consents.music_processing && consents.taste_profile
      default:
        return false
    }
  }, [step, usernameState, displayName, gender, bio, birthDate, photos.length, consents])

  const isLast = step === STEPS.length - 1

  const onNext = useCallback(() => {
    if (!canAdvance) return
    if (!isLast) {
      setStep((s) => s + 1)
      return
    }
    // Son adım → kaydet.
    startTransition(async () => {
      const res = await saveOnboarding({
        username,
        displayName,
        bio,
        gender: gender as GenderValue, // canAdvance zaten boş olmadığını doğruladı
        genderPref,
        birthDate,
        isDiscoverable: true,
        consents,
      })
      if (!res.ok) {
        toast('error', res.error)
        return
      }

      // Opsiyonel kişisel bilgiler — social_profiles satırı artık var, şimdi yazılır.
      // Hata olsa bile onboarding'i bloklamaz (opsiyonel alanlar).
      const found = TR_CITIES.find((c) => c.city === city)
      if (city) {
        await updatePersonalInfo({
          city, country: found?.country ?? 'TR',
          lat: found?.lat ?? null, lon: found?.lon ?? null,
        })
      }
      if (interests.length > 0) await setInterests(interests)

      toast('success', "Your profile is ready. Welcome to Rosso.")
      router.replace('/dashboard')
    })
  }, [
    canAdvance, isLast, username, displayName, bio, gender, genderPref,
    birthDate, consents, router, toast, city, interests,
  ])

  const onBack = useCallback(() => setStep((s) => Math.max(0, s - 1)), [])

  const motionProps = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -12 },
        transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const },
      }

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        {/* ── Sol anlatı şeridi (Editorial) ── */}
        <aside className={styles.rail} aria-hidden>
          <span className={styles.railEyebrow}>Rosso</span>
          <h1 className={styles.railTitle}>
            Profilini<br />Kur
          </h1>
          <ol className={styles.railSteps}>
            {STEPS.map((label, i) => (
              <li
                key={label}
                className={[
                  styles.railStep,
                  i === step ? styles.railStepActive : '',
                  i < step ? styles.railStepDone : '',
                ].join(' ')}
              >
                <span className={styles.railStepNum}>
                  {i < step ? <Check size={12} strokeWidth={3} /> : String(i + 1).padStart(2, '0')}
                </span>
                <span className={styles.railStepLabel}>{label}</span>
              </li>
            ))}
          </ol>
          <div className={styles.railFooter}>
            <span className={styles.railFooterLine} />
            <span>18+ · Gizli tercih</span>
          </div>
        </aside>

        {/* ── Sağ form alanı (Swiss ritim) ── */}
        <section className={styles.panel}>
          <div className={styles.progressTrack} aria-hidden>
            <div
              className={styles.progressBar}
              style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            />
          </div>
          <span className={styles.stepCounter}>
            {String(step + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}
          </span>

          <AnimatePresence mode="wait">
            <motion.div key={step} className={styles.stepBody} {...motionProps}>
              {step === 0 && (
                <StepUsername
                  username={username}
                  state={usernameState}
                  onChange={onUsernameChange}
                />
              )}
              {step === 1 && (
                <StepIdentity
                  displayName={displayName}
                  setDisplayName={setDisplayName}
                  bio={bio}
                  setBio={setBio}
                  gender={gender}
                  setGender={setGender}
                />
              )}
              {step === 2 && (
                <StepPreference selected={genderPref} onToggle={togglePref} />
              )}
              {step === 3 && (
                <StepBirthDate value={birthDate} onChange={setBirthDate} />
              )}
              {step === 4 && (
                <StepPhotos
                  photos={photos}
                  uploading={uploading}
                  onPick={() => fileInputRef.current?.click()}
                  onRemove={onRemovePhoto}
                  onSetMain={onSetMain}
                />
              )}
              {step === 5 && (
                <StepCity city={city} setCity={setCity} />
              )}
              {step === 6 && (
                <StepInterests
                  interests={interests}
                  onChange={setLocalInterests}
                />
              )}
              {step === 7 && (
                <StepConsent consents={consents} setConsents={setConsents} />
              )}
            </motion.div>
          </AnimatePresence>

          {/* hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={styles.hiddenFile}
            onChange={(e) => {
              const f = e.target.files?.[0]
              // Ham dosyayı doğrudan yükleme: önce kırp/döndür editörü açılır.
              if (f) setPendingFile(f)
              e.target.value = ''
            }}
          />

          {/* Foto düzenleyici — kırp (1:1) + zoom + döndür, sonra yükle */}
          <PhotoCropModal
            key={pendingFile ? `${pendingFile.name}:${pendingFile.lastModified}` : 'none'}
            file={pendingFile}
            busy={uploading}
            onCancel={() => setPendingFile(null)}
            onConfirm={(cropped) => {
              setPendingFile(null)
              void onPickFile(cropped)
            }}
          />

          <div className={styles.actions}>
            <Button
              variant="ghost"
              onClick={onBack}
              disabled={step === 0 || pending}
            >
              Geri
            </Button>
            {/* Opsiyonel adımlar (konum, ilgi alanları) atlanabilir */}
            {(step === 5 || step === 6) && (
              <Button
                variant="ghost"
                onClick={() => setStep((s) => s + 1)}
                disabled={pending}
              >
                Atla
              </Button>
            )}
            <Button
              variant="primary"
              onClick={onNext}
              disabled={!canAdvance || pending || uploading}
              loading={pending}
            >
              {isLast ? 'Profili tamamla' : 'Devam'}
            </Button>
          </div>
        </section>
      </div>
    </div>
  )
}

/* ─────────────────────────── Adım bileşenleri ─────────────────────────── */

function StepHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <header className={styles.stepHead}>
      <h2 className={styles.stepTitle}>{title}</h2>
      <p className={styles.stepHint}>{hint}</p>
    </header>
  )
}

function StepUsername({
  username,
  state,
  onChange,
}: {
  username: string
  state: UsernameState
  onChange: (v: string) => void
}) {
  const statusText: Record<UsernameState, string> = {
    idle: '3–30 characters · letters, numbers, underscore',
    checking: 'Checking…',
    available: 'This username is available.',
    taken: 'This username is taken.',
    invalid: 'Invalid — letters, numbers, and underscore only (3–30).',
  }
  return (
    <>
      <StepHeading
        title="Pick a username"
        hint="Your profile is found by this name. You can change it later."
      />
      <div className={styles.field}>
        <div className={styles.usernameRow}>
          <span className={styles.usernameAt}>@</span>
          <input
            className={styles.input}
            value={username}
            onChange={(e) => onChange(e.target.value)}
            placeholder="username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={30}
            aria-label="Username"
          />
          <span className={styles.usernameStatusIcon}>
            {state === 'checking' && <Loader2 size={16} className={styles.spin} />}
            {state === 'available' && <Check size={16} className={styles.okIcon} />}
            {(state === 'taken' || state === 'invalid') && (
              <X size={16} className={styles.errIcon} />
            )}
          </span>
        </div>
        <p
          className={[
            styles.statusLine,
            state === 'available' ? styles.statusOk : '',
            state === 'taken' || state === 'invalid' ? styles.statusErr : '',
          ].join(' ')}
        >
          {statusText[state]}
        </p>
      </div>
    </>
  )
}

function StepIdentity({
  displayName,
  setDisplayName,
  bio,
  setBio,
  gender,
  setGender,
}: {
  displayName: string
  setDisplayName: (v: string) => void
  bio: string
  setBio: (v: string) => void
  gender: GenderValue | ''
  setGender: (v: GenderValue) => void
}) {
  return (
    <>
      <StepHeading
        title="Introduce yourself"
        hint="Your display name and a short bio — as much as you like."
      />
      <div className={styles.field}>
        <label className={styles.label} htmlFor="ob-name">Display name</label>
        <input
          id="ob-name"
          className={styles.input}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={60}
          placeholder="Your name"
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="ob-bio">
          Bio <span className={styles.counter}>{bio.length}/300</span>
        </label>
        <textarea
          id="ob-bio"
          className={styles.textarea}
          value={bio}
          onChange={(e) => setBio(e.target.value.slice(0, 300))}
          rows={3}
          placeholder="Your taste, your mood, whatever you listen to…"
        />
      </div>
      <div className={styles.field}>
        <span className={styles.label}>Gender</span>
        <div className={styles.chipRow}>
          {GENDER_OPTIONS.map((g) => (
            <button
              key={g.value}
              type="button"
              className={[styles.chip, gender === g.value ? styles.chipActive : ''].join(' ')}
              onClick={() => setGender(g.value)}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

function StepPreference({
  selected,
  onToggle,
}: {
  selected: GenderPrefValue[]
  onToggle: (v: GenderPrefValue) => void
}) {
  return (
    <>
      <StepHeading
        title="Who do you want to match with?"
        hint="This preference is used only for matching in the background — it never appears on your profile, and nobody else can see it."
      />
      <div className={styles.prefGrid}>
        {PREF_OPTIONS.map((opt) => {
          const on = selected.includes(opt.value)
          return (
            <button
              key={opt.value}
              type="button"
              className={[styles.prefCard, on ? styles.prefCardActive : ''].join(' ')}
              onClick={() => onToggle(opt.value)}
              aria-pressed={on}
            >
              <span className={styles.prefCheck}>{on && <Check size={14} strokeWidth={3} />}</span>
              {opt.label}
            </button>
          )
        })}
      </div>
      <p className={styles.privacyNote}>
        Kept private. Only the matching engine reads it; it is never sent to another user.
      </p>
    </>
  )
}

function StepBirthDate({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  const tooYoung = value.length > 0 && !isAdult(value)
  const today = new Date().toISOString().slice(0, 10)
  return (
    <>
      <StepHeading
        title="Your date of birth"
        hint="Rosso is for 18 and over. Your age is shown approximately on your profile; the exact date stays private."
      />
      <div className={styles.field}>
        <label className={styles.label} htmlFor="ob-birth">Date of birth</label>
        <input
          id="ob-birth"
          type="date"
          className={styles.input}
          value={value}
          max={today}
          onChange={(e) => onChange(e.target.value)}
        />
        {tooYoung && (
          <p className={[styles.statusLine, styles.statusErr].join(' ')}>
            Sorry — you must be at least 18 to join Rosso.
          </p>
        )}
      </div>
    </>
  )
}

function StepPhotos({
  photos,
  uploading,
  onPick,
  onRemove,
  onSetMain,
}: {
  photos: Photo[]
  uploading: boolean
  onPick: () => void
  onRemove: (id: string) => void
  onSetMain: (id: string) => void
}) {
  return (
    <>
      <StepHeading
        title="Add your photos"
        hint="1–3 photos. The first becomes your main photo — tap the star to change. Location/EXIF data is stripped."
      />
      <div className={styles.photoGrid}>
        {photos.map((p) => (
          <div key={p.id} className={styles.photoCell}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.signedUrl} alt="" className={styles.photoImg} />
            {p.isMain && <span className={styles.mainBadge}>Main</span>}
            <div className={styles.photoOverlay}>
              <button
                type="button"
                className={styles.photoAction}
                onClick={() => onSetMain(p.id)}
                aria-label="Make main photo"
                title="Make main photo"
              >
                <Star size={14} fill={p.isMain ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                className={styles.photoAction}
                onClick={() => onRemove(p.id)}
                aria-label="Delete photo"
                title="Delete"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        {photos.length < 3 && (
          <button
            type="button"
            className={styles.photoAdd}
            onClick={onPick}
            disabled={uploading}
          >
            {uploading ? (
              <Loader2 size={20} className={styles.spin} />
            ) : (
              <Upload size={20} />
            )}
            <span>{uploading ? 'Loading' : 'Add'}</span>
          </button>
        )}
      </div>
    </>
  )
}

/* ── Opsiyonel: Konum (mesafe hesabı; kesin konum değil) ── */
function StepCity({ city, setCity }: { city: string; setCity: (v: string) => void }) {
  return (
    <>
      <StepHeading
        title="Where do you live?"
        hint="City is used for distance — not your exact location. You can skip this."
      />
      <label className={styles.field}>
        <span className={styles.label}>City</span>
        <select
          className={styles.input}
          value={city}
          onChange={(e) => setCity(e.target.value)}
        >
          <option value="">Not selected</option>
          {TR_CITIES.map((c) => (
            <option key={c.city} value={c.city}>{c.city}</option>
          ))}
        </select>
      </label>
    </>
  )
}

/* ── Opsiyonel: İlgi alanları (kategorik havuz + arama) ── */
function StepInterests({
  interests,
  onChange,
}: {
  interests: string[]
  onChange: (keys: string[]) => void
}) {
  return (
    <>
      <StepHeading
        title="What do you like?"
        hint="Browse categories or search. Pick up to 12 — or skip."
      />
      <InterestPicker selected={interests} max={12} onChange={onChange} />
    </>
  )
}

function StepConsent({
  consents,
  setConsents,
}: {
  consents: { music_processing: boolean; taste_profile: boolean; gender_pref_matching: boolean }
  setConsents: (v: typeof consents) => void
}) {
  const items: {
    key: keyof typeof consents
    title: string
    desc: string
    required: boolean
  }[] = [
    {
      key: 'music_processing',
      title: 'Process my music data',
      desc: 'I allow my listening history to be analyzed and turned into taste data.',
      required: true,
    },
    {
      key: 'taste_profile',
      title: 'Build a Taste profile',
      desc: 'I allow my Taste profile to be used for matching and recommendations.',
      required: true,
    },
    {
      key: 'gender_pref_matching',
      title: 'Match with gender preference',
      desc: 'I allow my gender preference (kept private) to be used as a matching filter.',
      required: false,
    },
  ]
  return (
    <>
      <StepHeading
        title="Permissions"
        hint="Each one is separate. The first two are required for Rosso; the last is optional."
      />
      <div className={styles.consentList}>
        {items.map((it) => {
          const on = consents[it.key]
          return (
            <label key={it.key} className={styles.consentRow}>
              <input
                type="checkbox"
                className={styles.consentBox}
                checked={on}
                onChange={(e) =>
                  setConsents({ ...consents, [it.key]: e.target.checked })
                }
              />
              <span className={styles.consentText}>
                <span className={styles.consentTitle}>
                  {it.title}
                  {it.required && <span className={styles.reqTag}>required</span>}
                </span>
                <span className={styles.consentDesc}>{it.desc}</span>
              </span>
            </label>
          )
        })}
      </div>
    </>
  )
}
