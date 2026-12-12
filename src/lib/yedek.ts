import type { SQLiteDatabase } from 'expo-sqlite';
import { bildirimleriYenile } from './bildirim';
import { bugununIsoTarihi } from './tarih';
import type { YedekVerisi } from './tipler';
import { tumVerileriDisaAktar, yedegiIceAktar } from './veritabani';
import { yedekJsonDogrula } from './yedek-dogrulama';

export interface SecilenYedek {
  dosyaAdi: string;
  yedek: YedekVerisi;
}

const YENI_DERLEME_UYARISI =
  'Yedekleme modülleri (dosya/paylaşım) telefonundaki mevcut APK içinde yok. Yeni bir APK derlemesi (preview veya development) alıp kurman gerekiyor.';

/**
 * Tüm veritabanını JSON dosyasına yazar (ciftlik-takip-yedek-YYYY-MM-DD.json)
 * ve Android paylaşım menüsünü (WhatsApp, Drive, e-posta) açar.
 */
export async function yedegiDisaAktarVePaylas(
  db: SQLiteDatabase
): Promise<{ dosyaAdi: string; hayvanSayisi: number; tohumlamaSayisi: number }> {
  let FileCtor: typeof import('expo-file-system').File;
  let PathsObj: typeof import('expo-file-system').Paths;
  let SharingMod: typeof import('expo-sharing');

  try {
    const fsMod = await import('expo-file-system');
    FileCtor = fsMod.File;
    PathsObj = fsMod.Paths;
    SharingMod = await import('expo-sharing');
  } catch {
    throw new Error(YENI_DERLEME_UYARISI);
  }

  const yedek = await tumVerileriDisaAktar(db);
  const dosyaAdi = `ciftlik-takip-yedek-${bugununIsoTarihi()}.json`;
  const jsonMetni = JSON.stringify(yedek, null, 2);

  const dosya = new FileCtor(PathsObj.cache, dosyaAdi);
  dosya.create({ overwrite: true });
  dosya.write(jsonMetni);

  const paylasilabilir = await SharingMod.isAvailableAsync();
  if (!paylasilabilir) {
    throw new Error('Bu cihazda dosya paylaşım menüsü kullanılamıyor.');
  }

  await SharingMod.shareAsync(dosya.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Çiftlik Takip Yedeğini Kaydet / Paylaş',
  });

  return {
    dosyaAdi,
    hayvanSayisi: yedek.hayvanlar.length,
    tohumlamaSayisi: yedek.tohumlamalar.length,
  };
}

/**
 * Kullanıcıya cihazdan yedek dosyası seçtirir, okur ve şema/sürüm doğrulaması yapar.
 * Kullanıcı seçimden vazgeçerse null döndürür.
 */
export async function yedekDosyasiSecVeDogrula(): Promise<SecilenYedek | null> {
  let DocumentPickerMod: typeof import('expo-document-picker');
  let FileCtor: typeof import('expo-file-system').File;

  try {
    DocumentPickerMod = await import('expo-document-picker');
    const fsMod = await import('expo-file-system');
    FileCtor = fsMod.File;
  } catch {
    throw new Error(YENI_DERLEME_UYARISI);
  }

  const secim = await DocumentPickerMod.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (secim.canceled || !secim.assets || secim.assets.length === 0) {
    return null;
  }

  const dosyaBilgisi = secim.assets[0];
  const dosya = new FileCtor(dosyaBilgisi.uri);
  const metin = await dosya.text();
  const yedek = yedekJsonDogrula(metin);

  return {
    dosyaAdi: dosyaBilgisi.name || 'yedek.json',
    yedek,
  };
}

/**
 * Doğrulanmış yedeği tek transaction içinde yükler ve ardından bildirimleri yeniler.
 */
export async function yedegiUygulaVeBildirimYenile(
  db: SQLiteDatabase,
  yedek: YedekVerisi
): Promise<void> {
  await yedegiIceAktar(db, yedek);
  await bildirimleriYenile(db, { izinIste: false });
}
