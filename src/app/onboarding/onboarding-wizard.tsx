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
 * Gender options — Fixed values (English for DB/matching consistency)
 */
const GENDER_OPTIONS = [
  { value: 'female', label: 'Woman' },
  { value: 'male', label: 'Man' },
  { value: 'non-binary', label: 'Non-binary' },
  { value: 'unspecified', label: 'Prefer not to say' },
] as const

/** Preference options — Matching background filter */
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
  'Identity',
  'Preferences',
  'Age',
  'Photos',
  'Location',
  'Interests',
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

  // ── Form States ───────────────────────────────────────────────────────────
  const [username, setUsername] = useState('')
  const [usernameState, setUsernameState] = useState<UsernameState>('idle')
  const [displayName, setDisplayName] = useState(suggestedDisplayName)
  const [bio, setBio] = useState('')
  const [gender, setGender] = useState<GenderValue | ''>('')
  const [genderPref, setGenderPref] = useState<GenderPrefValue[]>([])
  const [birthDate, setBirthDate] = useState('')
  const [photos, setPhotos] = useState<Photo[]>([])
  const [uploading, setUploading] = useState(false)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [city, setCity] = useState('')
  const [interests, setLocalInterests] = useState<string[]>([])
  const [consents, setConsents] = useState({
    music_processing: false,
    taste_profile: false,
    gender_pref_matching: false,
  })
  const fileInputRef = useRef<HTMLInputElement>(null)
  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Username Debounced Check ──────────────────────────────────────────────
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

  // ── Photo Upload ──────────────────────────────────────────────────────────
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

  // ── Step Validation ───────────────────────────────────────────────────────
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
        return true // preferences optional
      case 3:
        return birthDate.length > 0 && isAdult(birthDate)
      case 4:
        return photos.length >= 1
      case 5:
        return true // location optional
      case 6:
        return true // interests optional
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
    // Final step → Save
    startTransition(async () => {
      const res = await saveOnboarding({
        username,
        displayName,
        bio,
        gender: gender as GenderValue,
        genderPref,
        birthDate,
        isDiscoverable: true,
        consents,
      })
      if (!res.ok) {
        toast('error', res.error)
        return
      }

      const found = TR_CITIES.find((c) => c.city === city)
      if (city) {
        await updatePersonalInfo({
          city, country: found?.country ?? 'TR',
          lat: found?.lat ?? null, lon: found?.lon ?? null,
        })
      }
      if (interests.length > 0) await setInterests(interests)

      toast('success', 'Your profile is ready. Welcome to Rosso.')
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
        initial: { opacity: 0, x: 12 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -12 },
        transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] as const },
      }

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        {/* ── Left Editorial Rail (Desktop & Tablet) ── */}
        <aside className={styles.rail} aria-hidden>
          <span className={styles.railEyebrow}>Rosso Profile</span>
          <h1 className={styles.railTitle}>
            Set Up Your<br />Profile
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
            <span>Rosso</span>
            <div className={styles.railFooterLine} />
            <span>Music First</span>
          </div>
        </aside>

        {/* ── Right Content Panel ── */}
        <section className={styles.panel} aria-label="Profile setup step">
          {/* Mobile Header Bar */}
          <div className={styles.mobileHeader}>
            <span className={styles.railEyebrow}>Rosso Profile</span>
            <span className={styles.mobileStepBadge}>
              Step {step + 1} of {STEPS.length}
            </span>
          </div>

          <div className={styles.progressTrack}>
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

          {/* Hidden File Input */}
          <input name="profilePhoto"
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={styles.hiddenFile}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) setPendingFile(f)
              e.target.value = ''
            }}
          />

          {/* Photo Crop Modal */}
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

          {/* Navigation Action Buttons */}
          <div className={styles.actions}>
            <Button
              variant="ghost"
              onClick={onBack}
              disabled={step === 0 || pending}
            >
              Back
            </Button>
            {(step === 5 || step === 6) && (
              <Button
                variant="ghost"
                onClick={() => setStep((s) => s + 1)}
                disabled={pending}
              >
                Skip
              </Button>
            )}
            <Button
              variant="primary"
              onClick={onNext}
              disabled={!canAdvance || pending || uploading}
              loading={pending}
            >
              {isLast ? 'Complete Profile' : 'Continue'}
            </Button>
          </div>
        </section>
      </div>
    </div>
  )
}

/* ─────────────────────────── Step Components ─────────────────────────── */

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
  return (
    <>
      <StepHeading
        title="Pick a username"
        hint="Unique to you on Rosso. 3–30 lowercase letters, numbers, dots, and underscores."
      />
      <div className={styles.field}>
        <label className={styles.label} htmlFor="ob-username">
          <span>Username</span>
          <span className={styles.counter}>{username.length}/30</span>
        </label>
        <div className={styles.usernameRow}>
          <span className={styles.usernameAt}>@</span>
          <input
            id="ob-username"
            type="text"
            className={styles.input}
            placeholder="yourhandle"
            value={username}
            onChange={(e) => onChange(e.target.value)}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={30}
            autoFocus
          />
          <span className={styles.usernameStatusIcon}>
            {state === 'checking' && <Loader2 size={16} className={`${styles.spin}`} />}
            {state === 'available' && <Check size={16} className={styles.okIcon} />}
            {(state === 'taken' || state === 'invalid') && <X size={16} className={styles.errIcon} />}
          </span>
        </div>
        <p className={styles.statusLine}>
          {state === 'idle' && 'Must start and end with an alphanumeric character.'}
          {state === 'checking' && 'Checking availability...'}
          {state === 'available' && (
            <span className={styles.statusOk}>Available</span>
          )}
          {state === 'taken' && (
            <span className={styles.statusErr}>Username is already taken</span>
          )}
          {state === 'invalid' && (
            <span className={styles.statusErr}>
              Must be 3–30 chars; letters, numbers, _, . allowed.
            </span>
          )}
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
        title="Identity"
        hint="This is how other listeners will see you on Rosso."
      />

      <div className={styles.field}>
        <label className={styles.label} htmlFor="ob-name">
          <span>Display name</span>
          <span className={styles.counter}>{displayName.length}/50</span>
        </label>
        <input
          id="ob-name"
          type="text"
          className={styles.input}
          placeholder="Your Name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={50}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label}>
          <span>Gender</span>
        </label>
        <div className={styles.chipRow}>
          {GENDER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={[
                styles.chip,
                gender === opt.value ? styles.chipActive : '',
              ].join(' ')}
              onClick={() => setGender(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="ob-bio">
          <span>Bio</span>
          <span className={styles.counter}>{bio.length}/500</span>
        </label>
        <textarea
          id="ob-bio"
          className={styles.textarea}
          placeholder="Share your musical taste, favorite concerts, or vibe..."
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={500}
        />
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
        title="Match preferences"
        hint="Who would you like to discover and match with? Select all that apply."
      />
      <div className={styles.prefGrid}>
        {PREF_OPTIONS.map((opt) => {
          const active = selected.includes(opt.value)
          return (
            <button
              key={opt.value}
              type="button"
              className={[
                styles.prefCard,
                active ? styles.prefCardActive : '',
              ].join(' ')}
              onClick={() => onToggle(opt.value)}
            >
              <span className={styles.prefCheck}>
                {active && <Check size={14} strokeWidth={3} />}
              </span>
              <span>{opt.label}</span>
            </button>
          )
        })}
      </div>
      <p className={styles.privacyNote}>
        This preference is <strong>completely private</strong> and only used for your recommendation feed.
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
  const adult = value.length > 0 && isAdult(value)
  return (
    <>
      <StepHeading
        title="Date of birth"
        hint="Rosso is an 18+ community. Your exact birth date is kept private; only your age is shown."
      />
      <div className={styles.field}>
        <label className={styles.label} htmlFor="ob-birth">
          <span>Birth date</span>
        </label>
        <input
          id="ob-birth"
          type="date"
          className={styles.input}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {value.length > 0 && !adult && (
          <p className={styles.statusLine}>
            <span className={styles.statusErr}>
              You must be at least 18 years old to join Rosso.
            </span>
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
        title="Profile photos"
        hint="Add at least 1 photo to continue (up to 3). The first one will be your primary avatar."
      />
      <div className={styles.photoGrid}>
        {photos.map((p) => (
          <div key={p.id} className={styles.photoCell}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.signedUrl} alt="Profile photo" className={styles.photoImg} />
            {p.isMain && <span className={styles.mainBadge}>Main</span>}
            <div className={styles.photoOverlay}>
              {!p.isMain && (
                <button
                  type="button"
                  aria-label="Set as main photo"
                  className={styles.photoAction}
                  onClick={() => onSetMain(p.id)}
                >
                  <Star size={14} />
                </button>
              )}
              <button
                type="button"
                aria-label="Remove photo"
                className={styles.photoAction}
                onClick={() => onRemove(p.id)}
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
              <Loader2 size={20} className={`${styles.spin}`} />
            ) : (
              <Upload size={20} />
            )}
            <span>{uploading ? 'Uploading...' : 'Add photo'}</span>
          </button>
        )}
      </div>
    </>
  )
}

function StepCity({
  city,
  setCity,
}: {
  city: string
  setCity: (v: string) => void
}) {
  return (
    <>
      <StepHeading
        title="Where are you listening from?"
        hint="Optional. Connect with nearby listeners who share your musical frequency."
      />
      <div className={styles.field}>
        <label className={styles.label} htmlFor="ob-city">
          <span>City</span>
        </label>
        <select
          id="ob-city"
          className={styles.input}
          value={city}
          onChange={(e) => setCity(e.target.value)}
        >
          <option value="">Select city (Optional)</option>
          {TR_CITIES.map((c) => (
            <option key={c.city} value={c.city}>
              {c.city}
            </option>
          ))}
        </select>
      </div>
    </>
  )
}

function StepInterests({
  interests,
  onChange,
}: {
  interests: string[]
  onChange: (v: string[]) => void
}) {
  return (
    <>
      <StepHeading
        title="What are your interests?"
        hint="Browse categories or search. Pick up to 12 — or skip for now."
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
        title="Permissions & Privacy"
        hint="Each permission is separate. The first two are required for Rosso; the last is optional."
      />
      <div className={styles.consentList}>
        {items.map((it) => {
          const on = consents[it.key]
          return (
            <label key={it.key} className={styles.consentRow}>
              <input name={`consent-${it.key}`}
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
