import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';
import { isoTarihAyristir, isoToGosterim } from './tarih';
import { bekleyenDogumlariGetir } from './veritabani';

export const DOGUM_KANAL_ID = 'dogum';
export const VARSAYILAN_BILDIRIM_GUNLERI = [15, 7, 1];
export const VARSAYILAN_BILDIRIM_SAATI = 8;
export const VARSAYILAN_BILDIRIM_DAKIKASI = 0;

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

/** Tahmini doğum tarihinden belirli gün önce, verilen saatte yerel Date oluşturur. */
function bildirimZamaniOlustur(
  tahminiDogumIso: string,
  kacGunOnce: number,
  saat: number,
  dakika: number
): Date | null {
  const dogumTarihi = isoTarihAyristir(tahminiDogumIso);
  if (!dogumTarihi) return null;

  return new Date(
    dogumTarihi.getFullYear(),
    dogumTarihi.getMonth(),
    dogumTarihi.getDate() - kacGunOnce,
    saat,
    dakika,
    0,
    0
  );
}

/**
 * Tüm yerel doğum bildirimlerini veritabanıyla senkronize eder.
 * Önce mevcut planlı bildirimleri temizler, sonra bekleyen her doğum için
 * 15, 7, 1 ve 0 gün kala saat 08:00'e bildirim planlar (geçmiş zamanları atlar).
 */
export async function bildirimleriYenile(
  db: SQLiteDatabase,
  secenekler?: {
    izinIste?: boolean;
    gunler?: number[];
    saat?: number;
    dakika?: number;
  }
): Promise<BildirimYenilemeSonucu> {
  try {
    const izinVar = await kanalVeIzinHazirla(secenekler?.izinIste ?? true);
    if (!izinVar) {
      return { basarili: false, planlananSayi: 0, izinReddedildi: true };
    }

    await Notifications.cancelAllScheduledNotificationsAsync();

    const bekleyenler = await bekleyenDogumlariGetir(db);
    const saat = secenekler?.saat ?? VARSAYILAN_BILDIRIM_SAATI;
    const dakika = secenekler?.dakika ?? VARSAYILAN_BILDIRIM_DAKIKASI;
    const gunler = Array.from(
      new Set([...(secenekler?.gunler ?? VARSAYILAN_BILDIRIM_GUNLERI), 0])
    );

    const simdiMs = Date.now();
    let planlananSayi = 0;

    for (const dogum of bekleyenler) {
      const etiket = `${dogum.kupeNo}${dogum.isim ? ` (${dogum.isim})` : ''}`;
      const tarihMetni = isoToGosterim(dogum.tahminiDogumTarihi);

      for (const gun of gunler) {
        const hedefTarih = bildirimZamaniOlustur(
          dogum.tahminiDogumTarihi,
          gun,
          saat,
          dakika
        );
        if (!hedefTarih || hedefTarih.getTime() <= simdiMs) {
          continue;
        }

        const baslik =
          gun === 0 ? '🐄 Bugün doğum bekleniyor' : '🐄 Doğum yaklaşıyor';
        const metin =
          gun === 0
            ? `${etiket} için bugün doğum bekleniyor (${tarihMetni}).`
            : `${etiket} için tahmini doğuma ${gun} gün kaldı (${tarihMetni}).`;

        await Notifications.scheduleNotificationAsync({
          content: {
            title: baslik,
            body: metin,
            sound: true,
            priority: Notifications.AndroidNotificationPriority.MAX,
            data: { hayvanId: dogum.hayvanId },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: hedefTarih,
            channelId: Platform.OS === 'android' ? DOGUM_KANAL_ID : undefined,
          },
        });

        planlananSayi += 1;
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
