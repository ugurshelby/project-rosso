# Rosso Social Media Modülü — Uygulama Spec'i (2026-07-08)

> **Otorite zinciri:** Kararlar `docs/reference/sosyal-platform-kararlari.md` (MODÜL 1-4 + EK A/B).
> UI `docs/design/rosso-design-system.md` + `docs/design/styles/`. Bu spec o kararları
> **somut şema/RPC/route/RLS/bileşen**e çevirir; karar üretmez, uygular.
>
> **Kapsam gerçeği:** Modül 1 (zevk modeli) FAZ P6'da büyük ölçüde CANLIDA
> (`user_track_weights`, `user_genre_vectors`, `user_taste_profile`, `user_top_strips`,
> migration 0032-0038). Bu spec asıl olarak **Modül 2 (eşleşme/öneri), Modül 3
> (mesajlaşma/comment/block), EK A (profil kartı), EK B (kayıt), Modül 4 (RLS/güvenlik)**
> inşasını tanımlar — hepsi P6 taste verisinin ÜZERİNE oturur.
>
> **Durum:** Geliştirme, canlı kullanıcı yok. Launch öncesi KVKK avukatı (Modül 4).

---

## 0. Mimari İlkeler

- **Postgres RPC merkezli** (mevcut analytics/taste deseni). Her RPC `SECURITY DEFINER`
  + IDOR guard (`caller = auth.uid()` veya `service_role`). Ağır iş (eşleşme retrieval)
  DB içinde; Next.js yalnız okuma + Server Action authz.
- **Block her yüzeyde:** tek `SECURITY DEFINER` helper `are_blocked(a,b)` → profil,
  taste, eşleşme, öneri, comment, mesaj hepsinde filtre.
- **RLS her tabloda** `TO authenticated`, `auth.uid()` wrap'li. Mesaj/conversation
  katılımcı-bazlı.
- **Cinsiyet tercihi asla client'a gitmez** — yalnız server-side eşleşme filtresi.
- **Fotoğraf:** private bucket, server-side re-encode (EXIF/GPS strip), UUID path,
  signed URL. (Modül 4.6)
- **Realtime:** Supabase Realtime yalnız `messages` + `conversations` (katılımcı RLS).

---

## 1. VERİTABANI ŞEMASI (FAZ S1)

### 1.1 Profil & kimlik

```sql
-- Sosyal profil (auth.users'a 1:1, taste'ten AYRI — sosyal alanlar)
CREATE TABLE public.social_profiles (
  user_id        UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username       CITEXT UNIQUE NOT NULL,               -- benzersiz, case-insensitive
  display_name   TEXT,
  bio            TEXT CHECK (char_length(bio) <= 300),
  birth_date     DATE NOT NULL,                         -- 18+ kapısı (EK B)
  gender         TEXT NOT NULL,                          -- esnek (ikiliden fazlası mümkün)
  gender_pref    TEXT[] NOT NULL DEFAULT '{}',           -- ASLA client'a gitmez (Modül 4.2)
  is_discoverable BOOLEAN NOT NULL DEFAULT true,          -- havuza girer mi (uygunluk + tercih)
  onboarded_at   TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 18+ guard: birth_date <= now() - 18yr (trigger veya CHECK ile app katmanında da)

-- Fotoğraflar (1-3, biri main) — private bucket path
CREATE TABLE public.profile_photos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,                            -- avatars-private/{uuid}.webp
  position    SMALLINT NOT NULL DEFAULT 0,                -- galeri sırası
  is_main     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT max_three_photos EXCLUDE ... -- app katmanında sayı guard (<=3)
);
```

### 1.2 Sosyal graf (takip + block + report)

```sql
CREATE TABLE public.follows (
  follower_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  followee_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, followee_id),
  CHECK (follower_id <> followee_id)
);

CREATE TABLE public.blocks (
  blocker_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
-- Block → follows'u iki yönlü siler (RPC block_user içinde, tek transaction)

CREATE TABLE public.reports (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type  TEXT NOT NULL CHECK (target_type IN ('profile','comment','message')),
  target_id    UUID NOT NULL,                             -- ilgili kaydın id'si (profile→user_id)
  category     TEXT NOT NULL,
  detail       TEXT,
  status       TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed','actioned','dismissed')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- reports → moderasyon kuyruğu (service_role-only okuma; v1 manuel)
```

### 1.3 Eşleşme (matching)

```sql
CREATE TABLE public.match_requests (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status       TEXT NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending','accepted','rejected')),
  raw_score    REAL,                                      -- iç sıralama (gösterilmez)
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at  TIMESTAMPTZ,
  UNIQUE (sender_id, receiver_id),
  CHECK (sender_id <> receiver_id)
);

-- Günlük eşleşme kovası (batch üretilir; slot yönetimi §2.2)
CREATE TABLE public.match_daily_slots (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  batch_date   DATE NOT NULL,
  raw_score    REAL NOT NULL,
  now_overlap  REAL,                                       -- "Şu An" şerit örtüşmesi (§1.11)
  evergreen_overlap REAL,                                  -- "Değişmeyenler" örtüşmesi
  shared_rare  JSONB,                                      -- IDF'li nadir ortaklıklar (kırılım)
  state        TEXT NOT NULL DEFAULT 'active'
               CHECK (state IN ('active','requested','rejected','matched')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, candidate_id, batch_date)
);

-- Reddedilenler suggestions havuzuna düşer (anti-tekrar için işaretli kalır)
CREATE TABLE public.match_passes (
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  passed_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, passed_id)
);
```

### 1.4 Mesajlaşma + comment/intro

```sql
CREATE TABLE public.conversations (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_b       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status       TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','ended')),
  opened_via   TEXT NOT NULL CHECK (opened_via IN ('mutual_follow','comment','match')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- user_a < user_b normalize (tek conversation garantisi)
  CHECK (user_a < user_b),
  UNIQUE (user_a, user_b)
);

CREATE TABLE public.messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body            TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at         TIMESTAMPTZ
);

-- Comment/intro (takipsiz saygılı tanışma — §3.2, görünürlük asimetrisi)
CREATE TABLE public.comments (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body         TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  status       TEXT NOT NULL DEFAULT 'sent'
               CHECK (status IN ('sent','accepted','rejected')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at  TIMESTAMPTZ,
  CHECK (sender_id <> receiver_id)
);
-- Ret sayacı kişi-bazlı: 2. ret → sender artık receiver'a comment atamaz (RPC guard)
```

### 1.5 RLS özeti (Modül 4.5)

| Tablo | SELECT | INSERT/UPDATE |
|---|---|---|
| `social_profiles` | herkese açık ama `gender_pref` view'da HARİÇ; block filtreli | yalnız sahibi |
| `profile_photos` | signed URL üzerinden (bucket RLS) | yalnız sahibi, ≤3 |
| `follows` | ilgili iki taraf | follower = auth.uid() |
| `blocks` | yalnız blocker | blocker = auth.uid() |
| `match_daily_slots` | yalnız `user_id` | service_role (batch) |
| `match_requests` | sender veya receiver | sender = auth.uid() (insert), receiver (accept/reject) |
| `conversations` | katılımcı (user_a/user_b) | RPC ile |
| `messages` | conversation katılımcısı + değil-block | sender = auth.uid() + conversation active |
| `comments` | görünürlük asimetrisi (§3.2 tablosu) | sender (insert), receiver (accept/reject) |
| `reports` | service_role-only | reporter = auth.uid() (insert) |

`gender_pref` sızıntısını önlemek için `social_profiles` üstünde **public view**
(`social_profiles_public`) — `gender_pref` ve `birth_date` HARİÇ (yaş yerine hesap
edilmiş `age`), block filtreli.

---

## 2. RPC KATMANI

### 2.1 Block helper (her yüzey kullanır)
```
are_blocked(a uuid, b uuid) RETURNS boolean  -- STABLE, iki yönlü
block_user(p_target uuid)                     -- block + follows iki yönlü sil (tx)
unblock_user(p_target uuid)                    -- yalnız block kaydını sil (ilişki geri gelmez)
```

### 2.2 Eşleşme retrieval + skorlama (Modül 1.11-1.12, 2.2-2.5)
```
build_match_batch(p_user_id uuid, p_date date)   -- günlük batch üretici (cron/service_role)
  → Stage 1 Multi-Channel Retrieval:
     Kanal A (genre): user_genre_vectors kosinüs, en yakın ~150 (v1: SQL kosinüs;
       pgvector/HNSW v2 optimizasyonu — ölçek gelince)
     Kanal B (high-IDF overlap): user_track_weights nadir örtüşme ~50
  → Hard filter: cinsiyet çift-taraflı + uygunluk eşiği + block + anti-tekrar
     (kendisi/eşleşmiş/beklemede/geçilmiş)
  → Stage 2 Heavy scoring: S_final = 0.85·(0.40şarkı+0.30sanatçı+0.30tür) + 0.15·davranış
     now_overlap + evergreen_overlap AYRI hesaplanır (§1.11 iki şerit)
  → top-5 → match_daily_slots (state='active')

get_match_slots(p_user_id uuid)                  -- kullanıcının 5 slotu + kırılım (percentile %)
send_match_request(p_candidate uuid)             -- slot state='requested', match_requests insert
respond_match_request(p_request uuid, accept bool) -- accept→conversation aç; reject→sessiz
pass_candidate(p_candidate uuid)                 -- reddet → match_passes + suggestions'a düşer
get_suggestions(p_user_id uuid, p_limit int)     -- benzerlik + çeşitlilik(MMR-benzeri) + tazelik
                                                    -- mood homojenlik limiti (§2.3, suggestions'a özel)
```

**Uyum % (§2.1):** raw skor → percentile → "uyum %" (percentile olduğu söylenmez).
Cold-start (havuz <100): sabit sigmoid eğri fallback (bootstrap) — percentile anlamsızken.

### 2.3 Sosyal aksiyonlar (Modül 3)
```
follow_user(p_target) / unfollow_user(p_target)  -- karşılıklı olunca "Mesaj" açılır
get_follow_state(p_target) → {i_follow, follows_me, mutual}
open_or_get_conversation(p_target)               -- mutual_follow yolu
send_message(p_conversation, p_body)             -- active + katılımcı + değil-block guard
end_conversation(p_conversation)                 -- status='ended' (mesajlar kalır)
send_comment(p_target, p_body)                   -- ret-sayacı guard (2. ret → engel)
respond_comment(p_comment, accept bool)          -- accept→conversation(opened_via='comment')
report_target(p_type, p_target, p_category, p_detail)
```

---

## 3. ROUTE & UI HARİTASI

Yeni route'lar (dashboard grubu içinde, mevcut shell/nav'a eklenir):

| Route | İçerik | Ana bileşenler |
|---|---|---|
| `/u/[username]` | Public profil kartı (EK A) | `ProfileHeroCard` (flip), taste özeti, takip/mesaj |
| `/discover` | Eşleşme (günlük 5) + Öneri (tab) | `MatchDeck`, `SuggestionGrid`, uyum% kırılım |
| `/messages` | Sohbetler + Comments (tab) | `ConversationList`, `ChatThread`, `CommentInbox` |
| `/messages/[id]` | Tek sohbet (realtime) | `ChatThread` (Supabase Realtime) |
| `/onboarding` | Kayıt sonrası profil kurulumu (EK B) | `OnboardingWizard` (cinsiyet/tercih/yaş/foto/rıza) |
| `/settings/privacy` | Block listesi + unblock + görünürlük + rıza | `BlockList`, `DiscoverToggle` |

Mevcut `/register` → onboarding'e granular rıza + 18+ kapısı eklenir (EK B).

### 3.1 UI tasarım yönü (yeni social sayfaları)

Rosso tasarım dilini (dark-first, amber `#F59E0B`, 8pt, monospace metrik, cover-art
merkez, AI-slop yok) **koruyarak**, `docs/design/styles/`'ten şu stilleri mix ederek
social sayfalarına özgün ama tutarlı bir karakter:

- **Profil kartı (`/u/[username]`):** **Editorial** (anlatı hiyerarşisi, büyük tipografi)
  + **Card-Based** (flip kart) + Rosso glassmorphism. İki yüzlü kart merkezi landmark.
- **Discover (`/discover`):** **Bento Grid** (asimetrik kartlar) + **Swiss** (net grid,
  tipografik uyum% metrikleri). Eşleşme kartları = büyük Bento hücreleri; kırılım
  monospace. Nadir ortaklık = amber vurgulu chip.
- **Messages (`/messages`):** **Minimalism** (sohbet netliği, düşük gürültü) + Rosso
  yüzeyler. Sakin, okunur; balonlar `--surface-1/2`.
- **Onboarding (`/onboarding`):** **Editorial** adım anlatısı + **Swiss** form ritmi.
  Rıza metinleri net, granular checkbox'lar.

Motion: reveal/stagger `prefers-reduced-motion` korumalı; flip 3D transform; realtime
mesaj giriş animasyonu hafif. Mobilde yatay scroll YOK (ilke).

---

## 4. GÜVENLİK & KVKK (Modül 4 — inşada uygulanan kısım)

- **18+ kapısı:** `birth_date` gerçek tarih; <18 → kayıt reddedilir, veri yazılmaz (EK B).
- **Cinsiyet tercihi:** yalnız `social_profiles` (RLS: sahibi); public view'da YOK.
- **Foto pipeline:** private bucket + server re-encode (EXIF strip) + signed URL + UUID.
- **Granular rıza:** müzik işleme / taste / cinsiyet-tercih ayrı checkbox (Modül 4.3);
  `user_consents` kaydı (type, granted_at).
- **Block:** her RPC'de `are_blocked` guard; her yüzey filtreli.
- **Rate limit:** comment/gün, mesaj/dk, hesap bazlı (mevcut `rate-limit.ts` deseni +
  DB sayaç kritik uçlarda).
- **Mesaj:** E2EE yok (v1); encryption-at-rest + katılımcı RLS. Moderasyon yalnız report.
- Launch-öncesi (bu inşada DEĞİL, not): CSAM hash, görsel moderasyon, cross-border,
  VERBİS, avukat — Modül 4.7/4.1.

---

## 5. KAPSAM DIŞI (v1) / SONRAYA

- Feed/gönderi YOK (vizyon kararı).
- pgvector HNSW optimizasyonu: v1 SQL kosinüs yeter (ölçek küçük); v2.
- CSAM/görsel moderasyon otomasyonu: launch-öncesi ayrı iş.
- Reflection prompt / cognitive reframing (araştırma bulgusu 5-6): v1 sonrası.
- Social timers / self-inhibition (bulgu 7): v1 sonrası vizyon notu.

---

## 6. İNŞA SIRASI (plana işlenir)

S1 şema+RLS → S2 kayıt/onboarding → S3 profil kartı → S4 eşleşme/öneri →
S5 takip/mesaj/comment → S6 block/report. Her faz TDD + type-check/lint/build,
Efendim canlı test eder, düzeltmeler iteratif.
