import React, { useState } from 'react'
import { Alert, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import Constants from 'expo-constants'
import { Ionicons } from '@expo/vector-icons'
import {
  BentoGrid,
  BentoRow,
  Button,
  Card,
  Divider,
  PressableCard,
  Screen,
  ScreenScroll,
  SectionHeader,
  CinematicCard,
  SettingRow,
  SkeletonCard,
  StatusPill,
  Text,
} from '@/components/ui'
import { useAuth } from '@/lib/auth'
import { UserAvatar } from '@/components/user-avatar'
import { useProfilePhoto } from '@/lib/profile-photos'
import { useMyProfile } from '@/lib/queries'
import { useAccountSummary, usePlatformConnections } from '@/lib/library'
import { formatDate, formatRelativeTime } from '@/lib/format'
// FAZ 10.1-10.3: web bağlantısı TEK kaynaktan (`lib/web-base`). Eskiden bu
// ekran kendi `WEB_BASE` sabitini ve kendi `openWeb`'ini taşıyordu; env
// tanımsızken hata mesajı tarayıcıyı suçluyordu (yanlış teşhis).
import { openWeb } from '@/lib/web-base'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Ayarlar — web `/settings` karşılığı.
 *
 * ⚠ KAPSAM KARARI: hesap silme, veri dışa aktarma ve gizlilik anahtarları
 * mobilde YAZMA işlemi olarak uygulanmadı; web'e yönlendiriliyor.
 *
 * Neden: bunlar geri alınamaz veya KVKK sonucu doğuran işlemler. Bir gece
 * prototipinde onay akışını yarım kurmak, "sil"e basıp ne olduğunu anlamayan
 * kullanıcı üretir. Mobil V2 kapsamı OKUMA + gezinme; yazma işlemleri kendi
 * turunu hak ediyor. Kullanıcı buradan ne yapacağını görüyor ve tek dokunuşla
 * doğru yere gidiyor — gizlenmiş değil, yönlendirilmiş.
 */
export function SettingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParams>>()
  const { signOut } = useAuth()
  const account = useAccountSummary()
  const profile = useMyProfile()
  // FAZ 15.9/16.2 — hesap kartındaki gerçek profil fotoğrafı.
  const foto = useProfilePhoto(profile.data?.user_id)
  const platforms = usePlatformConnections()
  const [signingOut, setSigningOut] = useState(false)

  /**
   * Sürüm etiketi — **FAZ 16.4**.
   *
   * 🔴 Sorun: `app.json` `version` alanı elle güncellenen sabit bir metin
   *    (`0.1.0`) ve `eas.json`'da `appVersionSource: "remote"` — yani gerçek
   *    **build numarası EAS'ta** tutuluyor, uygulama içinde hiç görünmüyordu.
   *    Efendim art arda iki APK kurduğunda ikisi de "Rosso 0.1.0" diyordu;
   *    hangi derlemeyi test ettiğini ayırt etmenin yolu yoktu. Bir hata
   *    bildirildiğinde "hangi sürümde?" sorusu cevapsız kalırdı.
   *
   * Çözüm: sürümün yanına **build numarası** eklendi. Android'de bu
   * `versionCode`; EAS her derlemede otomatik artırıyor (remote kaynak),
   * yani elle güncelleme gerektirmiyor — sabit metnin tekrar bayatlaması
   * mümkün değil.
   *
   * ⚠ Development client'ta `versionCode` olmayabilir; o durumda yalnız
   *   sürüm gösterilir, "undefined" yazılmaz.
   */
  const appVersion = Constants.expoConfig?.version ?? '—'
  const buildNo =
    Constants.expoConfig?.android?.versionCode ?? Constants.expoConfig?.ios?.buildNumber
  const versionLabel = buildNo ? `${appVersion} (${buildNo})` : appVersion

  function confirmSignOut() {
    Alert.alert('Çıkış yap', 'Oturumun bu cihazda kapatılacak.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış yap',
        style: 'destructive',
        onPress: () => {
          setSigningOut(true)
          // Oturum kapanınca Gate LoginScreen'e düşer; bu ekran unmount olur.
          void signOut()
            .then(({ error }) => {
              // Sunucuya ulaşılamasa bile yerel oturum düşer (auth.tsx). Yine de
              // sessiz kalmayız: kullanıcı ne olduğunu bilsin (§10 hata durumu).
              if (error) Alert.alert('Çıkış yapıldı', error)
            })
            .finally(() => setSigningOut(false))
        },
      },
    ])
  }

  const a = account.data

  return (
    <Screen atmosphere={false}>
      <ScreenScroll>
        {/* ── Hesap özeti ── */}
        {account.isLoading ? (
          <SkeletonCard lines={3} height={120} />
        ) : account.isError ? (
          /**
           * §10: üç durum ZORUNLU. Hata sessiz kalırsa kullanıcı boş bir kart
           * görür ve "bilgilerim niye yok?" diye düşünür — çıkış yapma gibi
           * kritik eylemlerin olduğu ekranda bu güven kırar.
           * (2026-08-04 müfettiş turu: hata durumu eksikti, eklendi.)
           */
          <Card>
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={20} color={colors.error} />
              <View style={{ flex: 1 }}>
                <Text variant="body">Hesap bilgilerin yüklenemedi</Text>
                <Text variant="label" color={colors.textSecondary} style={{ marginTop: space[1] }}>
                  Bağlantını kontrol et. Aşağıdaki işlemler yine de çalışır.
                </Text>
              </View>
            </View>
            <Button
              label="Tekrar dene"
              variant="ghost"
              onPress={() => void account.refetch()}
              style={{ marginTop: space[4] }}
            />
          </Card>
        ) : (
          /* 🔴 FAZ 15.9 — "Hesabım düzenlenebilir olsun."

             Kart artık hem KİMLİĞİ gösteriyor (avatar + ad + @kullanıcı adı)
             hem de düzenlemeye GİRİŞ veriyor. Düzenleme web'de yapılıyor;
             mobilde form açmak yerine oraya yönlendiriyoruz — bu ekranın
             kapsam kararı (yazma işlemleri kendi turunu hak ediyor) korunur,
             ama artık kullanıcı NEREDEN yapacağını görüyor. */
          <PressableCard
            style={styles.accountCard}
            onPress={() => void openWeb('/settings/profile-info')}
            accessibilityLabel="Hesabını düzenle — web'de açılır"
          >
            <View style={styles.accountHead}>
              <UserAvatar
                url={foto.url}
                name={a?.displayName ?? a?.username ?? 'Rosso Dinleyicisi'}
                size={52}
              />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="eyebrow">Hesabın</Text>
                <Text variant="heading" style={{ marginTop: 2 }} numberOfLines={1}>
                  {a?.displayName ?? a?.username ?? 'Rosso Dinleyicisi'}
                </Text>
                {a?.username ? (
                  <Text variant="label" color={colors.textTertiary} numberOfLines={1}>
                    @{a.username}
                  </Text>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
            </View>

            {a?.email ? (
              <Text
                variant="label"
                color={colors.textSecondary}
                style={{ marginTop: space[3] }}
                numberOfLines={1}
              >
                {a.email}
              </Text>
            ) : null}
            {a?.createdAt ? (
              <Text variant="eyebrow" style={{ marginTop: space[1] }}>
                {formatDate(a.createdAt)} tarihinde katıldın
              </Text>
            ) : null}
          </PressableCard>
        )}

        {/* ── BENTO GRID (Efendim kararı, 2026-08-07) ──
            *"Ayarlar sayfası hem web hem app için bento grid tasarımında
            olacak."* Web'deki `bentoGrid` ile aynı dil: boyut = önem.

            ⚠ 3 eşit kart YASAK (§3) — `BentoRow` en fazla 2 hücre alır. */}
        <View style={styles.section}>
          <SectionHeader title="Uygulama" />
          <BentoGrid>
            <BentoRow>
              <BentoTile
                icon="link-outline"
                eyebrow="Veri"
                title="Veri & Bağlantılar"
                desc="Spotify bağlantısı, eşitleme"
                onPress={() => navigation.navigate('Data')}
              />
              {/* 🔴 FAZ 10.7/12.6: eskiden `goToCreatePlaylist()` idi — başka
                  SEKMEYE atlıyordu, geri tuşu Ayarlar'a değil Listeler'e
                  düşürüyordu. Artık aynı stack'te kendi ekranı açılıyor. */}
              <BentoTile
                icon="repeat-outline"
                eyebrow="Otomasyon"
                title="Otomasyonlar"
                desc="Otomatik listeler, kurallar"
                onPress={() => navigation.navigate('Automations')}
              />
            </BentoRow>
            <BentoRow>
              <BentoTile
                icon="person-circle-outline"
                eyebrow="Profil"
                title="Kişisel Bilgiler"
                desc="Web'de açılır"
                onPress={() => void openWeb('/settings/profile-info')}
              />
              <BentoTile
                icon="lock-closed-outline"
                eyebrow="Gizlilik"
                title="Tercihler"
                desc="Web'de açılır"
                onPress={() => void openWeb('/settings/privacy')}
              />
            </BentoRow>
          </BentoGrid>
        </View>

        {/* ── Hesap yönetimi (web'de) ── */}
        <View style={styles.section}>
          <SectionHeader title="Hesap yönetimi" />
          <Card>
            {/* Profil ve Gizlilik yukarıdaki bento'ya taşındı. */}
            <SettingRow
              icon="download-outline"
              title="Verilerimi indir"
              subtitle="KVKK dışa aktarma — web'de açılır"
              onPress={() => void openWeb('/settings/export')}
            />
          </Card>
          <Text variant="label" color={colors.textTertiary} style={styles.note}>
            Hesap silme ve veri dışa aktarma gibi geri alınamaz işlemler
            güvenlik için yalnız web üzerinden yapılır.
          </Text>
        </View>

        {/* ── Yardım ── */}
        <View style={styles.section}>
          <SectionHeader title="Yardım" />
          <Card>
            <SettingRow
              icon="help-circle-outline"
              title="Yardım merkezi"
              onPress={() => void openWeb('/help')}
            />
            <Divider />
            <SettingRow
              icon="document-text-outline"
              title="Gizlilik politikası"
              onPress={() => void openWeb('/privacy')}
            />
          </Card>
        </View>

        {/* ── Platform bağlantıları — FAZ 15.9 web paritesi ──
            Web'de bento'nun TAM GENİŞLİK kartı; mobilde yoktu. Kullanıcı
            hangi platformun bağlı olduğunu Ayarlar'da göremiyordu. */}
        <View style={styles.section}>
          <SectionHeader title="Bağlantılar" />
          <CinematicCard>
            {platforms.isLoading ? (
              <Text variant="label" color={colors.textTertiary}>
                Yükleniyor…
              </Text>
            ) : (platforms.data ?? []).length === 0 ? (
              <Text variant="label" color={colors.textTertiary}>
                Bağlı platform yok. Veri &amp; Bağlantılar&apos;dan ekleyebilirsin.
              </Text>
            ) : (
              (platforms.data ?? []).map((pl, i) => (
                <View key={pl.platform} style={[styles.platformRow, i > 0 && styles.platformRowSpaced]}>
                  <Ionicons
                    name="musical-notes"
                    size={17}
                    color={pl.connected ? colors.success : colors.textTertiary}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text variant="body" numberOfLines={1}>
                      {pl.displayName}
                    </Text>
                    <Text variant="eyebrow" style={{ marginTop: 2 }}>
                      {pl.lastSyncedAt
                        ? `${formatRelativeTime(pl.lastSyncedAt)} eşitlendi`
                        : 'Henüz eşitlenmedi'}
                    </Text>
                  </View>
                  <StatusPill
                    label={pl.connected ? 'Bağlı' : 'Pasif'}
                    tone={pl.connected ? 'active' : 'neutral'}
                  />
                </View>
              ))
            )}
            <Text variant="label" color={colors.textTertiary} style={styles.note}>
              Bağlantı kaldırınca geçmiş korunur; o platforma bağlı özellikler
              kilitlenir.
            </Text>
          </CinematicCard>
        </View>

        {/* ── Oturum (başparmak bölgesinde, §5) ── */}
        <View style={styles.section}>
          <Button
            label="Çıkış yap"
            variant="danger"
            icon="log-out-outline"
            loading={signingOut}
            onPress={confirmSignOut}
          />
        </View>

        {/* ── Tehlike Bölgesi — FAZ 15.9 web paritesi ──
            Web'de en altta ayrı bir bölüm; mobilde hiç yoktu. Hesap silme
            mobilde YAPILMAZ (geri alınamaz, KVKK sonucu doğurur — bu ekranın
            kapsam kararı) ama kullanıcı bunun VAR olduğunu ve nereden
            yapılacağını görmeli. Gizlemek, aramaya zorlamaktır. */}
        <View style={styles.section}>
          <SectionHeader title="Tehlike bölgesi" />
          <Card>
            <SettingRow
              icon="trash-outline"
              title="Hesabı sil"
              subtitle="Geri alınamaz — web'de açılır"
              onPress={() => void openWeb('/settings')}
            />
          </Card>
          <Text variant="eyebrow" style={styles.version}>
            Rosso {versionLabel}
          </Text>
        </View>
      </ScreenScroll>
    </Screen>
  )
}

/**
 * Bento hücresi — ikon + eyebrow + başlık + açıklama.
 *
 * Web'deki `bentoCardLink` karşılığı. Hiyerarşi BOŞLUKLA kurulur
 * (dashboard §6), kutu içine kutu ile değil.
 */
function BentoTile({
  icon,
  eyebrow,
  title,
  desc,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  eyebrow: string
  title: string
  desc: string
  onPress: () => void
}) {
  return (
    <PressableCard
      style={styles.bentoTile}
      onPress={onPress}
      accessibilityLabel={`${title} — ${desc}`}
    >
      <View style={styles.bentoIcon}>
        <Ionicons name={icon} size={17} color={colors.textSecondary} />
      </View>
      <Text variant="eyebrow" style={{ marginTop: space[2] }}>
        {eyebrow}
      </Text>
      <Text variant="body" style={styles.bentoTitle} numberOfLines={1}>
        {title}
      </Text>
      <Text variant="label" color={colors.textTertiary} numberOfLines={2}>
        {desc}
      </Text>
    </PressableCard>
  )
}

const styles = StyleSheet.create({
  /** Hesap kartı — kimlik + düzenleme girişi (15.9). */
  accountCard: { minHeight: 108 },
  accountHead: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  platformRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 56 },
  platformRowSpaced: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  bentoTile: { minHeight: 132, justifyContent: 'flex-start' },
  bentoIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceHi,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoTitle: { fontWeight: '700', marginTop: 2, marginBottom: 2 },
  section: { marginTop: space[8] },
  errorRow: { flexDirection: 'row', gap: space[3], alignItems: 'flex-start' },
  note: { marginTop: space[3], lineHeight: 20 },
  version: { textAlign: 'center', marginTop: space[6] },
})
