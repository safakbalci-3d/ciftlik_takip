import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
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

/**
 * Tüm veritabanını JSON dosyasına yazar (ciftlik-takip-yedek-YYYY-MM-DD.json)
 * ve Android paylaşım menüsünü (WhatsApp, Drive, e-posta) açar.
 */
export async function yedegiDisaAktarVePaylas(
  db: SQLiteDatabase
): Promise<{ dosyaAdi: string; hayvanSayisi: number; tohumlamaSayisi: number }> {
  const yedek = await tumVerileriDisaAktar(db);
  const dosyaAdi = `ciftlik-takip-yedek-${bugununIsoTarihi()}.json`;
  const jsonMetni = JSON.stringify(yedek, null, 2);

  const dosya = new File(Paths.cache, dosyaAdi);
  dosya.create({ overwrite: true });
  dosya.write(jsonMetni);

  const paylasilabilir = await Sharing.isAvailableAsync();
  if (!paylasilabilir) {
    throw new Error('Bu cihazda dosya paylaşım menüsü kullanılamıyor.');
  }

  await Sharing.shareAsync(dosya.uri, {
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
  const secim = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (secim.canceled || !secim.assets || secim.assets.length === 0) {
    return null;
  }

  const dosyaBilgisi = secim.assets[0];
  const dosya = new File(dosyaBilgisi.uri);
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
