import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';
import { isoTarihAyristir, isoToGosterim } from './tarih';
import { bekleyenDogumlariGetir, bildirimAyarlariniGetir } from './veritabani';

export const DOGUM_KANAL_ID = 'dogum';

// Uygulama açıkken gelen bildirimlerin görünme davranışını açıkça tanımla
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export interface BildirimYenilemeSonucu {
  basarili: boolean;
  planlananSayi: number;
  izinReddedildi?: boolean;
  hataMesaji?: string;
}

/**
 * Android'de önce kanalı oluşturur (Android 13+ izin penceresi için gerekli),
 * sonra bildirim iznini kontrol eder ve gerekirse ister.
 */
async function kanalVeIzinHazirla(izinIste: boolean): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(DOGUM_KANAL_ID, {
      name: 'Doğum Hatırlatmaları',
      importance: Notifications.AndroidImportance.MAX,
      enableVibrate: true,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2e7d32',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }

  const mevcut = await Notifications.getPermissionsAsync();
  if (mevcut.status === 'granted') {
    return true;
  }

  if (!izinIste) {
    return false;
  }

  const istek = await Notifications.requestPermissionsAsync();
  return istek.status === 'granted';
}

/** Verilen ISO tarihten gün farkı ekleyip/çıkarıp yerel saatte Date oluşturur. */
function yerelBildirimZamani(
  isoTarih: string,
  gunFarki: number,
  saat: number,
  dakika: number
): Date | null {
  const temelTarih = isoTarihAyristir(isoTarih);
  if (!temelTarih) return null;

  return new Date(
    temelTarih.getFullYear(),
    temelTarih.getMonth(),
    temelTarih.getDate() + gunFarki,
    saat,
    dakika,
    0,
    0
  );
}

async function tarihliBildirimPlanla(
  hedefTarih: Date | null,
  simdiMs: number,
  baslik: string,
  metin: string,
  hayvanId: number
): Promise<boolean> {
  if (!hedefTarih || hedefTarih.getTime() <= simdiMs) {
    return false;
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: baslik,
      body: metin,
      sound: true,
      priority: Notifications.AndroidNotificationPriority.MAX,
      data: { hayvanId },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: hedefTarih,
      channelId: Platform.OS === 'android' ? DOGUM_KANAL_ID : undefined,
    },
  });

  return true;
}

/**
 * Tüm yerel bildirimleri veritabanı ve kayıtlı ayarlarla senkronize eder.
 * Önce planlı bildirimleri temizler, sonra bekleyen doğumlar için:
 * - Ayarlanan günler + doğum günü (0. gün)
 * - İsteğe bağlı ek hatırlatmalar (21. gün kızgınlık, 40. gün gebelik muayenesi, 60 gün kala kuruya çıkarma)
 * için yerel DATE bildirimleri planlar (geçmiş zamanları atlar).
 */
export async function bildirimleriYenile(
  db: SQLiteDatabase,
  secenekler?: { izinIste?: boolean }
): Promise<BildirimYenilemeSonucu> {
  try {
    const izinVar = await kanalVeIzinHazirla(secenekler?.izinIste ?? true);
    if (!izinVar) {
      return { basarili: false, planlananSayi: 0, izinReddedildi: true };
    }

    await Notifications.cancelAllScheduledNotificationsAsync();

    const [bekleyenler, ayarlar] = await Promise.all([
      bekleyenDogumlariGetir(db),
      bildirimAyarlariniGetir(db),
    ]);

    const gunler = Array.from(new Set([...ayarlar.gunler, 0]));
    const simdiMs = Date.now();
    let planlananSayi = 0;

    for (const dogum of bekleyenler) {
      const etiket = `${dogum.kupeNo}${dogum.isim ? ` (${dogum.isim})` : ''}`;
      const tarihMetni = isoToGosterim(dogum.tahminiDogumTarihi);

      // 1. Temel doğum yaklaşımı ve doğum günü hatırlatmaları
      for (const gun of gunler) {
        const hedefTarih = yerelBildirimZamani(
          dogum.tahminiDogumTarihi,
          -gun,
          ayarlar.saat,
          ayarlar.dakika
        );
        const baslik =
          gun === 0 ? '🐄 Bugün doğum bekleniyor' : '🐄 Doğum yaklaşıyor';
        const metin =
          gun === 0
            ? `${etiket} için bugün doğum bekleniyor (${tarihMetni}).`
            : `${etiket} için tahmini doğuma ${gun} gün kaldı (${tarihMetni}).`;

        const eklendi = await tarihliBildirimPlanla(
          hedefTarih,
          simdiMs,
          baslik,
          metin,
          dogum.hayvanId
        );
        if (eklendi) planlananSayi += 1;
      }

      // 2. İsteğe bağlı ek hatırlatmalar (kızgınlık, gebelik muayenesi, kuruya çıkarma)
      if (ayarlar.ekHatirlatmalar) {
        if (dogum.sonuc === 'Bekliyor') {
          const kizginlikZamani = yerelBildirimZamani(
            dogum.tohumlamaTarihi,
            21,
            ayarlar.saat,
            ayarlar.dakika
          );
          if (
            await tarihliBildirimPlanla(
              kizginlikZamani,
              simdiMs,
              '🐄 Kızgınlık tekrarı kontrolü',
              `${etiket} tohumlanalı 21 gün oldu. Kızgınlık tekrarı kontrolü yapın.`,
              dogum.hayvanId
            )
          ) {
            planlananSayi += 1;
          }

          const muayeneZamani = yerelBildirimZamani(
            dogum.tohumlamaTarihi,
            40,
            ayarlar.saat,
            ayarlar.dakika
          );
          if (
            await tarihliBildirimPlanla(
              muayeneZamani,
              simdiMs,
              '🐄 Gebelik muayenesi zamanı',
              `${etiket} tohumlanalı 40 gün oldu. Gebelik muayenesi zamanı geldi.`,
              dogum.hayvanId
            )
          ) {
            planlananSayi += 1;
          }
        }

        const kuruyaCikarmaZamani = yerelBildirimZamani(
          dogum.tahminiDogumTarihi,
          -60,
          ayarlar.saat,
          ayarlar.dakika
        );
        if (
          await tarihliBildirimPlanla(
            kuruyaCikarmaZamani,
            simdiMs,
            '🐄 Kuruya çıkarma hatırlatması',
            `${etiket} için tahmini doğuma 60 gün kaldı (${tarihMetni}). Kuruya çıkarma zamanı.`,
            dogum.hayvanId
          )
        ) {
          planlananSayi += 1;
        }
      }
    }

    return { basarili: true, planlananSayi };
  } catch (hata) {
    const hataMesaji =
      hata instanceof Error ? hata.message : 'Bildirimler planlanamadı.';
    return { basarili: false, planlananSayi: 0, hataMesaji };
  }
}

/**
 * 10 saniye sonra çalacak bir deneme bildirimi planlar.
 * Gerçek doğum bildirimleriyle aynı DATE tetikleyicisini kullanır.
 */
export async function testBildirimiGonder(): Promise<void> {
  const izinVar = await kanalVeIzinHazirla(true);
  if (!izinVar) {
    throw new Error(
      'Bildirim izni verilmedi. Telefon ayarlarından Çiftlik Takip bildirimlerini açın.'
    );
  }

  const onSaniyeSonra = new Date(Date.now() + 10_000);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🐄 Doğum yaklaşıyor (Test)',
      body: 'Çiftlik Takip bildirimleri çalışıyor! Gerçek hatırlatmalar bu şekilde gelecek.',
      sound: true,
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: onSaniyeSonra,
      channelId: Platform.OS === 'android' ? DOGUM_KANAL_ID : undefined,
    },
  });
}

/** Şu anda telefonda planlı olan bildirim sayısını döndürür. */
export async function planliBildirimSayisiniGetir(): Promise<number> {
  try {
    const liste = await Notifications.getAllScheduledNotificationsAsync();
    return liste.length;
  } catch {
    return 0;
  }
}
