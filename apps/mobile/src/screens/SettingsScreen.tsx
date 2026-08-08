import React, { useState } from 'react'
import { Alert, Linking, StyleSheet, View } from 'react-native'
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
  SettingRow,
  SkeletonCard,
  Text,
} from '@/components/ui'
import { useAuth } from '@/lib/auth'
import { useAccountSummary } from '@/lib/library'
import { formatDate } from '@/lib/format'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { colors, radius, space } from '@/theme/tokens'
import { goToCreatePlaylist } from '@/navigation/cross-tab'

/**
 * Hesap işlemlerinin web karşılığı — mobilde web'e yönlendiriyoruz.
 *
 * ⚠ ÖNCEDEN `'https://rosso.app'` KODA GÖMÜLÜYDÜ ve o domain BİZE AİT DEĞİL
 * (ölçüldü 2026-08-05): `rosso.app/privacy` İtalyan "Ema Health S.r.l. /
 * Easyblood" şirketinin KVKK metnini açıyor, `/help` ise 404. Yani kullanıcı
 * "Gizlilik politikası"na dokununca BAŞKA BİR ŞİRKETİN hukuki metnini
 * okuyordu. Tek satırlık sabit, en ciddi bulgumuzdu.
 *
 * Artık env'den gelir (`EXPO_PUBLIC_WEB_BASE`, web'in `NEXT_PUBLIC_APP_URL`
 * karşılığı). Tanımlı değilse **boş kalır ve bağlantılar açılmaz** — yanlış
 * siteye götürmektense hiç götürmemek doğru. `supabase.ts`'teki env deseninin
 * aynısı; EAS build için `apps/mobile/EAS-ENV.md`'ye eklenmeli.
 */
const extra = Constants.expoConfig?.extra ?? {}
const WEB_BASE =
  process.env.EXPO_PUBLIC_WEB_BASE ?? (extra.webBase as string | undefined) ?? ''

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
  const [signingOut, setSigningOut] = useState(false)

  const appVersion = Constants.expoConfig?.version ?? '—'

  /**
   * Web'deki karşılık sayfayı tarayıcıda açar.
   *
   * ⚠ `canOpenURL`/`openURL` REDDEDİLEBİLİR (tarayıcı yok, intent engellendi,
   * cihaz kısıtlaması). Korumasız bırakılırsa unhandled promise rejection olur
   * ve kullanıcı hiçbir şey görmez — dokunur, hiçbir şey olmaz.
   */
  async function openWeb(path: string) {
    // Env tanımsızsa hiçbir yere gitme. Boş `WEB_BASE` ile `openURL('/settings')`
    // çağırmak ya sessizce başarısız olur ya da beklenmedik bir uygulamayı açar.
    if (!WEB_BASE) {
      Alert.alert(
        'Bağlantı yapılandırılmamış',
        'Web adresi bu sürümde tanımlı değil. Bu işlemi rosso web sitesinden yapabilirsin.',
      )
      return
    }
    const url = `${WEB_BASE}${path}`
    try {
      const can = await Linking.canOpenURL(url)
      if (!can) {
        Alert.alert('Bağlantı açılamadı', 'Cihazında bu adresi açabilecek bir tarayıcı bulunamadı.')
        return
      }
      await Linking.openURL(url)
    } catch {
      Alert.alert('Bağlantı açılamadı', 'Tarayıcı açılamadı. Daha sonra tekrar dene.')
    }
  }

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
          <Card>
            <Text variant="eyebrow">Hesabın</Text>
            <Text variant="heading" style={{ marginTop: space[2] }} numberOfLines={2}>
              {a?.displayName ?? a?.username ?? 'Rosso Dinleyicisi'}
            </Text>
            {a?.email ? (
              <Text variant="label" color={colors.textSecondary} style={{ marginTop: space[1] }}>
                {a.email}
              </Text>
            ) : null}
            {a?.createdAt ? (
              <Text variant="eyebrow" style={{ marginTop: space[3] }}>
                {formatDate(a.createdAt)} tarihinde katıldın
              </Text>
            ) : null}
          </Card>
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
              <BentoTile
                icon="repeat-outline"
                eyebrow="Otomasyon"
                title="Otomasyonlar"
                desc="Otomatik listeler, kurallar"
                onPress={() => goToCreatePlaylist(navigation)}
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

        {/* ── Oturum (başparmak bölgesinde, §5) ── */}
        <View style={styles.section}>
          <Button
            label="Çıkış yap"
            variant="danger"
            icon="log-out-outline"
            loading={signingOut}
            onPress={confirmSignOut}
          />
          <Text variant="eyebrow" style={styles.version}>
            Rosso {appVersion}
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
