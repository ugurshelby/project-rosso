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
import { INTERESTS, TR_CITIES } from '@/lib/social/profile-constants'
import { updatePersonalInfo, setInterests } from '@/lib/social/profile-edit-actions'
import styles from './onboarding.module.css'

/** Sabit cinsiyet önerileri (esnek metin de yazılabilir). */
const GENDER_SUGGESTIONS = ['Kadın', 'Erkek', 'Non-binary', 'Belirtmek istemiyorum']
/** Tercih seçenekleri — bu ASLA başkasına gösterilmez, yalnız arka plan filtre. */
const PREF_OPTIONS = ['Kadın', 'Erkek', 'Non-binary', 'Fark etmez']

type UsernameState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid'

interface Photo {
  id: string
  signedUrl: string
  isMain: boolean
}

const STEPS = [
  'Kullanıcı adı',
  'Kimlik',
  'Tercih',
  'Yaş',
  'Fotoğraf',
  'Konum',        // opsiyonel (atlanabilir)
  'İlgi alanları', // opsiyonel (atlanabilir)
  'Rıza',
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
  const [gender, setGender] = useState('')
  const [genderPref, setGenderPref] = useState<string[]>([])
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

  const togglePref = useCallback((opt: string) => {
    setGenderPref((prev) =>
      prev.includes(opt) ? prev.filter((p) => p !== opt) : [...prev, opt],
    )
  }, [])

  // ── Fotoğraf yükleme ─────────────────────────────────────────────────────────
  const onPickFile = useCallback(
    async (file: File) => {
      if (photos.length >= 3) {
        toast('error', 'En fazla 3 fotoğraf ekleyebilirsin.')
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
        gender,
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

      toast('success', 'Profilin hazır. Rosso Social’a hoş geldin.')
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
          <span className={styles.railEyebrow}>Rosso Social</span>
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
                  onToggle={(key) =>
                    setLocalInterests((prev) =>
                      prev.includes(key) ? prev.filter((k) => k !== key)
                        : prev.length < 12 ? [...prev, key] : prev
                    )
                  }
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
    idle: '3-30 karakter · harf, rakam, alt çizgi',
    checking: 'Kontrol ediliyor…',
    available: 'Bu kullanıcı adı uygun.',
    taken: 'Bu kullanıcı adı alınmış.',
    invalid: 'Geçersiz — yalnız harf, rakam ve alt çizgi (3-30).',
  }
  return (
    <>
      <StepHeading
        title="Bir kullanıcı adı seç"
        hint="Profilin bu adla bulunur. Sonra değiştirebilirsin."
      />
      <div className={styles.field}>
        <div className={styles.usernameRow}>
          <span className={styles.usernameAt}>@</span>
          <input
            className={styles.input}
            value={username}
            onChange={(e) => onChange(e.target.value)}
            placeholder="kullaniciadi"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={30}
            aria-label="Kullanıcı adı"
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
  gender: string
  setGender: (v: string) => void
}) {
  return (
    <>
      <StepHeading
        title="Kendini tanıt"
        hint="Görünen adın ve kısa bir bio — istediğin kadar."
      />
      <div className={styles.field}>
        <label className={styles.label} htmlFor="ob-name">Görünen ad</label>
        <input
          id="ob-name"
          className={styles.input}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={60}
          placeholder="Adın"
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
          placeholder="Müzik zevkin, ruh halin, ne dinlersen…"
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="ob-gender">Cinsiyet</label>
        <input
          id="ob-gender"
          className={styles.input}
          value={gender}
          onChange={(e) => setGender(e.target.value)}
          maxLength={40}
          placeholder="Kendi kelimenle yaz veya aşağıdan seç"
          list="gender-suggestions"
        />
        <div className={styles.chipRow}>
          {GENDER_SUGGESTIONS.map((g) => (
            <button
              key={g}
              type="button"
              className={[styles.chip, gender === g ? styles.chipActive : ''].join(' ')}
              onClick={() => setGender(g)}
            >
              {g}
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
  selected: string[]
  onToggle: (v: string) => void
}) {
  return (
    <>
      <StepHeading
        title="Kimlerle eşleşmek istersin?"
        hint="Bu tercih yalnız arka planda eşleşme için kullanılır — profilinde ASLA görünmez, kimse göremez."
      />
      <div className={styles.prefGrid}>
        {PREF_OPTIONS.map((opt) => {
          const on = selected.includes(opt)
          return (
            <button
              key={opt}
              type="button"
              className={[styles.prefCard, on ? styles.prefCardActive : ''].join(' ')}
              onClick={() => onToggle(opt)}
              aria-pressed={on}
            >
              <span className={styles.prefCheck}>{on && <Check size={14} strokeWidth={3} />}</span>
              {opt}
            </button>
          )
        })}
      </div>
      <p className={styles.privacyNote}>
        Gizli tutulur. Yalnız eşleşme motoru okur; başka kullanıcıya gönderilmez.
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
        title="Doğum tarihin"
        hint="Rosso Social 18 yaş ve üzeri içindir. Yaşın profilinde yaklaşık olarak gösterilir; tam tarihin gizli kalır."
      />
      <div className={styles.field}>
        <label className={styles.label} htmlFor="ob-birth">Doğum tarihi</label>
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
            Üzgünüz — Rosso Social’a katılmak için en az 18 yaşında olmalısın.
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
        title="Fotoğraflarını ekle"
        hint="1-3 fotoğraf. İlki ana fotoğrafın olur — yıldıza dokunarak değiştir. Konum/EXIF verisi kaldırılır."
      />
      <div className={styles.photoGrid}>
        {photos.map((p) => (
          <div key={p.id} className={styles.photoCell}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.signedUrl} alt="" className={styles.photoImg} />
            {p.isMain && <span className={styles.mainBadge}>Ana</span>}
            <div className={styles.photoOverlay}>
              <button
                type="button"
                className={styles.photoAction}
                onClick={() => onSetMain(p.id)}
                aria-label="Ana fotoğraf yap"
                title="Ana fotoğraf yap"
              >
                <Star size={14} fill={p.isMain ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                className={styles.photoAction}
                onClick={() => onRemove(p.id)}
                aria-label="Fotoğrafı sil"
                title="Sil"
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
            <span>{uploading ? 'Yükleniyor' : 'Ekle'}</span>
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
        title="Nerede yaşıyorsun?"
        hint="Şehir, mesafe hesabı için kullanılır — kesin konumun değil. İstersen atlayabilirsin."
      />
      <label className={styles.field}>
        <span className={styles.label}>Şehir</span>
        <select
          className={styles.input}
          value={city}
          onChange={(e) => setCity(e.target.value)}
        >
          <option value="">Seçilmedi</option>
          {TR_CITIES.map((c) => (
            <option key={c.city} value={c.city}>{c.city}</option>
          ))}
        </select>
      </label>
    </>
  )
}

/* ── Opsiyonel: İlgi alanları (müzik ağırlıklı havuz) ── */
function StepInterests({
  interests,
  onToggle,
}: {
  interests: string[]
  onToggle: (key: string) => void
}) {
  return (
    <>
      <StepHeading
        title="Nelerden hoşlanırsın?"
        hint={`Profilinde görünür. En fazla 12 seçebilirsin (${interests.length}/12). İstersen atlayabilirsin.`}
      />
      <div className={styles.chipRow}>
        {INTERESTS.map((it) => {
          const active = interests.includes(it.key)
          return (
            <button
              key={it.key}
              type="button"
              className={`${styles.chip} ${active ? styles.chipActive : ''}`}
              onClick={() => onToggle(it.key)}
              aria-pressed={active}
            >
              {it.emoji} {it.label}
            </button>
          )
        })}
      </div>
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
      title: 'Müzik verimi işle',
      desc: 'Dinleme geçmişimin analiz edilip zevk verisine dönüştürülmesine izin veriyorum.',
      required: true,
    },
    {
      key: 'taste_profile',
      title: 'Zevk profili oluştur',
      desc: 'Zevk profilimin eşleşme ve öneriler için kullanılmasına izin veriyorum.',
      required: true,
    },
    {
      key: 'gender_pref_matching',
      title: 'Cinsiyet tercihiyle eşleştir',
      desc: 'Belirttiğim cinsiyet tercihinin (gizli) eşleşme filtresi olarak kullanılmasına izin veriyorum.',
      required: false,
    },
  ]
  return (
    <>
      <StepHeading
        title="İzinler"
        hint="Her biri ayrı. İlk ikisi Rosso Social için gerekli; sonuncusu opsiyonel."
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
                  {it.required && <span className={styles.reqTag}>gerekli</span>}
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
