'use client'

import { useState, useTransition } from 'react'
import { BellRing, Check, Save } from 'lucide-react'
import {
  testHatirlatmaGonder,
  tokenHatirlaticiGuncelle,
  type TokenHatirlaticiSatiri,
} from '@/lib/settings/token-hatirlatici-action'
import styles from './token-hatirlaticilar.module.css'

interface Props {
  kayitlar: TokenHatirlaticiSatiri[]
}

function kalanGunHesapla(tarih: string | null): number | null {
  if (!tarih) return null
  const hedef = new Date(`${tarih}T00:00:00Z`).getTime()
  if (Number.isNaN(hedef)) return null
  const bugun = new Date()
  const bugunUtc = Date.UTC(bugun.getUTCFullYear(), bugun.getUTCMonth(), bugun.getUTCDate())
  return Math.round((hedef - bugunUtc) / 86_400_000)
}

/**
 * Sahibin token / alan adı / Spotify Premium yenileme hatırlatıcıları.
 * Bitiş tarihine uyarı günü kadar kalınca sağlık nöbetçisi GitHub Issue + e-posta gönderir.
 */
export function TokenHatirlaticilar({ kayitlar }: Props) {
  const [degerler, setDegerler] = useState<Record<string, { tarih: string; gun: number }>>(() =>
    Object.fromEntries(
      kayitlar.map((k) => [
        k.anahtar,
        { tarih: k.son_gecerlilik_tarihi ?? '', gun: k.uyari_gun },
      ]),
    ),
  )
  const [mesaj, setMesaj] = useState<{ tur: 'ok' | 'hata'; metin: string } | null>(null)
  const [kaydedilen, setKaydedilen] = useState<string | null>(null)
  const [bekliyor, basla] = useTransition()

  function kaydet(anahtar: string) {
    if (bekliyor) return
    const v = degerler[anahtar]
    if (!v) return
    setMesaj(null)
    basla(async () => {
      const sonuc = await tokenHatirlaticiGuncelle({
        anahtar,
        sonGecerlilikTarihi: v.tarih.trim() ? v.tarih.trim() : null,
        uyariGun: Math.max(1, Math.min(90, Number(v.gun) || 14)),
      })
      if (sonuc.ok) {
        setKaydedilen(anahtar)
        setTimeout(() => setKaydedilen(null), 2000)
        setMesaj({ tur: 'ok', metin: 'Hatırlatıcı tarihi kaydedildi. Süre yaklaşınca GitHub üzerinden e-posta düşecek.' })
      } else {
        setMesaj({ tur: 'hata', metin: 'Kaydedilemedi. Tarih biçimini kontrol edip tekrar dene.' })
      }
    })
  }

  function testGonder() {
    if (bekliyor) return
    setMesaj(null)
    basla(async () => {
      const sonuc = await testHatirlatmaGonder()
      setMesaj(
        sonuc.ok
          ? { tur: 'ok', metin: 'Deneme hatırlatma bildirimi GitHub’a gönderildi — birkaç saniye içinde e-postana düşer.' }
          : { tur: 'hata', metin: 'Deneme gönderilemedi. Biraz sonra tekrar dene.' },
      )
    })
  }

  return (
    <div className={styles.kutu}>
      <p className={styles.aciklama}>
        Token, alan adı ve abonelik bitiş tarihlerini buraya gir. Süre dolmadan seçtiğin gün kadar önce{' '}
        <strong>GitHub sağlık nöbetçisi</strong> otomatik issue açıp e-posta bildirimi gönderir.
      </p>

      <ul className={styles.liste}>
        {kayitlar.map((k) => {
          const v = degerler[k.anahtar] ?? { tarih: '', gun: k.uyari_gun }
          const kalan = kalanGunHesapla(v.tarih || null)
          const durum =
            kalan === null
              ? { sinif: styles.rozetNotr, metin: 'Tarih girilmedi' }
              : kalan < 0
                ? { sinif: styles.rozetHata, metin: `${Math.abs(kalan)} gün geçti` }
                : kalan <= v.gun
                  ? { sinif: styles.rozetUyari, metin: `${kalan} gün kaldı` }
                  : { sinif: styles.rozetYesil, metin: `${kalan} gün kaldı` }

          return (
            <li key={k.anahtar} className={styles.satir}>
              <div className={styles.bilgi}>
                <div className={styles.baslikSatir}>
                  <span className={styles.baslik}>{k.baslik}</span>
                  <span className={durum.sinif}>{durum.metin}</span>
                </div>
                <span className={styles.yer}>{k.yer}</span>
              </div>

              <div className={styles.kontroller}>
                <input
                  type="date"
                  className={styles.tarihGirdi}
                  aria-label={`${k.baslik} bitiş tarihi`}
                  value={v.tarih}
                  disabled={bekliyor}
                  onChange={(e) =>
                    setDegerler((prev) => ({
                      ...prev,
                      [k.anahtar]: { ...v, tarih: e.target.value },
                    }))
                  }
                />
                <input
                  type="number"
                  min={1}
                  max={90}
                  className={styles.gunGirdi}
                  aria-label={`${k.baslik} uyarı günü`}
                  title="Kaç gün kala mail atsın"
                  value={v.gun}
                  disabled={bekliyor}
                  onChange={(e) =>
                    setDegerler((prev) => ({
                      ...prev,
                      [k.anahtar]: { ...v, gun: Number(e.target.value) },
                    }))
                  }
                />
                <button
                  type="button"
                  className={styles.kaydetDugme}
                  disabled={bekliyor}
                  onClick={() => kaydet(k.anahtar)}
                >
                  {kaydedilen === k.anahtar ? <Check size={14} aria-hidden /> : <Save size={14} aria-hidden />}
                  <span>{kaydedilen === k.anahtar ? 'Kaydedildi' : 'Kaydet'}</span>
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <div className={styles.altSatir}>
        <button type="button" className={styles.testDugme} disabled={bekliyor} onClick={testGonder}>
          <BellRing size={14} aria-hidden />
          <span>Test Hatırlatma Maili Gönder</span>
        </button>
      </div>

      {mesaj && (
        <p
          className={mesaj.tur === 'hata' ? styles.hata : styles.basarili}
          role={mesaj.tur === 'hata' ? 'alert' : 'status'}
        >
          {mesaj.metin}
        </p>
      )}
    </div>
  )
}
