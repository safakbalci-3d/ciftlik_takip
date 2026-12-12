import type { SQLiteDatabase } from 'expo-sqlite';
import {
  YAKLASAN_DOGUM_GUN_SINIRI,
  bugununIsoTarihi,
  gunFarkiHesapla,
  tahminiDogumTarihiHesapla,
} from './tarih';
import type {
  BildirimAyarlari,
  Cinsiyet,
  Hayvan,
  HayvanFormVerisi,
  HayvanListesiOgesi,
  Tohumlama,
  TohumlamaSonucu,
  YaklasanDogum,
  YedekVerisi,
} from './tipler';
import {
  GUNCEL_YEDEK_SURUMU,
  VARSAYILAN_AYARLAR,
  ayarlariTemizle,
} from './yedek-dogrulama';

export const VERITABANI_ADI = 'ciftlik_takip.db';
export const GUNCEL_SEMA_SURUMU = 3;

const BILDIRIM_AYAR_ANAHTARI = 'bildirim_ayarlari';

export interface DogumKayitVerisi {
  anneId: number;
  tohumlamaId: number | null;
  buzagiKupeNo: string;
  buzagiIsim: string | null;
  buzagiCinsiyet: Cinsiyet;
  dogumTarihiIso: string;
  irk: string | null;
}

/**
 * Veritabanını açılışta hazırlar ve PRAGMA user_version ile
 * mevcut verileri bozmadan şema geçişlerini uygular.
 */
export async function veritabaniniHazirla(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const satir = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let surum = satir?.user_version ?? 0;

  // Sürüm 1: hayvanlar tablosu
  if (surum < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS hayvanlar (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kupe_no TEXT NOT NULL UNIQUE,
        isim TEXT,
        cinsiyet TEXT NOT NULL CHECK (cinsiyet IN ('Dişi', 'Erkek')),
        dogum_tarihi TEXT,
        anne_id INTEGER REFERENCES hayvanlar(id) ON DELETE SET NULL,
        irk TEXT,
        durum TEXT NOT NULL DEFAULT 'Aktif' CHECK (durum IN ('Aktif', 'Satıldı', 'Öldü')),
        not_metni TEXT
      );
      PRAGMA user_version = 1;
    `);
    surum = 1;
  }

  // Sürüm 2: tohumlamalar tablosu
  if (surum < 2) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS tohumlamalar (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hayvan_id INTEGER NOT NULL REFERENCES hayvanlar(id) ON DELETE CASCADE,
        tarih TEXT NOT NULL,
        boga TEXT,
        sonuc TEXT NOT NULL DEFAULT 'Bekliyor' CHECK (sonuc IN ('Bekliyor', 'Gebe', 'Boş', 'Doğurdu'))
      );
      CREATE INDEX IF NOT EXISTS idx_tohumlamalar_hayvan_tarih
        ON tohumlamalar(hayvan_id, tarih DESC, id DESC);
      PRAGMA user_version = 2;
    `);
    surum = 2;
  }

  // Sürüm 3: ayarlar tablosu (mevcut kayıtlara dokunmaz)
  if (surum < 3) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS ayarlar (
        anahtar TEXT PRIMARY KEY NOT NULL,
        deger TEXT NOT NULL
      );
      PRAGMA user_version = 3;
    `);
  }
}

/** Tüm hayvanları anne bilgileriyle birlikte getirir. Türkçe karakter duyarlı arama yapar. */
export async function hayvanlariGetir(
  db: SQLiteDatabase,
  aramaMetni: string = ''
): Promise<HayvanListesiOgesi[]> {
  const tumHayvanlar = await db.getAllAsync<HayvanListesiOgesi>(`
    SELECT
      h.*,
      a.kupe_no AS anne_kupe_no,
      a.isim AS anne_isim
    FROM hayvanlar h
    LEFT JOIN hayvanlar a ON h.anne_id = a.id
    ORDER BY
      CASE WHEN h.durum = 'Aktif' THEN 0 ELSE 1 END,
      h.id DESC
  `);

  const temizArama = aramaMetni.trim().toLocaleLowerCase('tr-TR');
  if (!temizArama) {
    return tumHayvanlar;
  }

  return tumHayvanlar.filter((hayvan) => {
    const kupe = hayvan.kupe_no.toLocaleLowerCase('tr-TR');
    const isim = (hayvan.isim ?? '').toLocaleLowerCase('tr-TR');
    return kupe.includes(temizArama) || isim.includes(temizArama);
  });
}

/** Tek bir hayvanı ID ile getirir. */
export async function hayvanGetir(
  db: SQLiteDatabase,
  id: number
): Promise<Hayvan | null> {
  return db.getFirstAsync<Hayvan>('SELECT * FROM hayvanlar WHERE id = ?', id);
}

/** Küpe numarasına göre hayvan getirir (TR123456 biçiminde). */
export async function kupeIleHayvanGetir(
  db: SQLiteDatabase,
  kupeNo: string
): Promise<Hayvan | null> {
  return db.getFirstAsync<Hayvan>(
    'SELECT * FROM hayvanlar WHERE UPPER(kupe_no) = UPPER(?)',
    kupeNo.trim()
  );
}

/** Anne seçimi için kayıtlı dişi hayvanları getirir. Düzenlemede kendisini hariç tutar. */
export async function disiHayvanlariGetir(
  db: SQLiteDatabase,
  haricId?: number
): Promise<Hayvan[]> {
  if (haricId !== undefined) {
    return db.getAllAsync<Hayvan>(
      `SELECT * FROM hayvanlar WHERE cinsiyet = 'Dişi' AND id != ? ORDER BY kupe_no ASC`,
      haricId
    );
  }
  return db.getAllAsync<Hayvan>(
    `SELECT * FROM hayvanlar WHERE cinsiyet = 'Dişi' ORDER BY kupe_no ASC`
  );
}

/** Bir ineğin buzağılarını (anne_id eşleşen hayvanları) getirir. */
export async function buzagilariGetir(
  db: SQLiteDatabase,
  anneId: number
): Promise<Hayvan[]> {
  return db.getAllAsync<Hayvan>(
    `SELECT * FROM hayvanlar WHERE anne_id = ? ORDER BY COALESCE(dogum_tarihi, '') DESC, id DESC`,
    anneId
  );
}

/** Yeni hayvan ekler ve oluşturulan kaydın ID'sini döndürür. */
export async function hayvanEkle(
  db: SQLiteDatabase,
  veri: HayvanFormVerisi
): Promise<number> {
  const mevcut = await kupeIleHayvanGetir(db, veri.kupeNo);
  if (mevcut) {
    throw new Error(`Bu küpe numarası (${veri.kupeNo}) zaten kayıtlı.`);
  }

  const sonuc = await db.runAsync(
    `INSERT INTO hayvanlar (kupe_no, isim, cinsiyet, dogum_tarihi, anne_id, irk, durum, not_metni)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    veri.kupeNo,
    veri.isim,
    veri.cinsiyet,
    veri.dogumTarihi,
    veri.anneId,
    veri.irk,
    veri.durum,
    veri.notMetni
  );

  return sonuc.lastInsertRowId;
}

/** Mevcut bir hayvanın bilgilerini günceller. */
export async function hayvanGuncelle(
  db: SQLiteDatabase,
  id: number,
  veri: HayvanFormVerisi
): Promise<void> {
  const mevcut = await kupeIleHayvanGetir(db, veri.kupeNo);
  if (mevcut && mevcut.id !== id) {
    throw new Error(`Bu küpe numarası (${veri.kupeNo}) başka bir hayvanda kayıtlı.`);
  }

  if (veri.anneId === id) {
    throw new Error('Bir hayvan kendisinin annesi olamaz.');
  }

  await db.runAsync(
    `UPDATE hayvanlar
     SET kupe_no = ?, isim = ?, cinsiyet = ?, dogum_tarihi = ?, anne_id = ?, irk = ?, durum = ?, not_metni = ?
     WHERE id = ?`,
    veri.kupeNo,
    veri.isim,
    veri.cinsiyet,
    veri.dogumTarihi,
    veri.anneId,
    veri.irk,
    veri.durum,
    veri.notMetni,
    id
  );
}

/**
 * Hayvanı siler.
 * Anne silinirse buzağıların anne_id alanı boşaltılır, buzağılar silinmez.
 */
export async function hayvanSil(db: SQLiteDatabase, id: number): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE hayvanlar SET anne_id = NULL WHERE anne_id = ?', id);
    await db.runAsync('DELETE FROM tohumlamalar WHERE hayvan_id = ?', id);
    await db.runAsync('DELETE FROM hayvanlar WHERE id = ?', id);
  });
}

/** Bir ineğin tüm tohumlama kayıtlarını yeniden eskiye sıralı getirir. */
export async function tohumlamalariGetir(
  db: SQLiteDatabase,
  hayvanId: number
): Promise<Tohumlama[]> {
  return db.getAllAsync<Tohumlama>(
    `SELECT * FROM tohumlamalar WHERE hayvan_id = ? ORDER BY tarih DESC, id DESC`,
    hayvanId
  );
}

/** Yeni tohumlama kaydı ekler. */
export async function tohumlamaEkle(
  db: SQLiteDatabase,
  hayvanId: number,
  tarihIso: string,
  boga: string | null
): Promise<number> {
  const sonuc = await db.runAsync(
    `INSERT INTO tohumlamalar (hayvan_id, tarih, boga, sonuc) VALUES (?, ?, ?, 'Bekliyor')`,
    hayvanId,
    tarihIso,
    boga
  );
  return sonuc.lastInsertRowId;
}

/** Bir tohumlama kaydının sonucunu (Bekliyor / Gebe / Boş / Doğurdu) günceller. */
export async function tohumlamaSonucuGuncelle(
  db: SQLiteDatabase,
  tohumlamaId: number,
  sonuc: TohumlamaSonucu
): Promise<void> {
  await db.runAsync(
    'UPDATE tohumlamalar SET sonuc = ? WHERE id = ?',
    sonuc,
    tohumlamaId
  );
}

/** Tek bir tohumlama kaydını siler. */
export async function tohumlamaSil(
  db: SQLiteDatabase,
  tohumlamaId: number
): Promise<void> {
  await db.runAsync('DELETE FROM tohumlamalar WHERE id = ?', tohumlamaId);
}

/**
 * Doğum kaydı: buzağıyı yeni hayvan olarak anneye bağlayarak ekler
 * ve ilgili tohumlamanın sonucunu tek bir işlem içinde 'Doğurdu' yapar.
 */
export async function dogumKaydet(
  db: SQLiteDatabase,
  veri: DogumKayitVerisi
): Promise<number> {
  const mevcut = await kupeIleHayvanGetir(db, veri.buzagiKupeNo);
  if (mevcut) {
    throw new Error(`Bu küpe numarası (${veri.buzagiKupeNo}) zaten kayıtlı.`);
  }

  let buzagiId = 0;

  await db.withTransactionAsync(async () => {
    const sonuc = await db.runAsync(
      `INSERT INTO hayvanlar (kupe_no, isim, cinsiyet, dogum_tarihi, anne_id, irk, durum, not_metni)
       VALUES (?, ?, ?, ?, ?, ?, 'Aktif', NULL)`,
      veri.buzagiKupeNo,
      veri.buzagiIsim,
      veri.buzagiCinsiyet,
      veri.dogumTarihiIso,
      veri.anneId,
      veri.irk
    );
    buzagiId = sonuc.lastInsertRowId;

    if (veri.tohumlamaId !== null) {
      await db.runAsync(
        `UPDATE tohumlamalar SET sonuc = 'Doğurdu' WHERE id = ?`,
        veri.tohumlamaId
      );
    }
  });

  return buzagiId;
}

interface SonTohumlamaSatiri {
  hayvan_id: number;
  kupe_no: string;
  isim: string | null;
  tarih: string;
  sonuc: TohumlamaSonucu;
}

/**
 * En son tohumlaması Bekliyor veya Gebe olan tüm aktif dişileri getirir.
 */
export async function bekleyenDogumlariGetir(
  db: SQLiteDatabase,
  bugunIso: string = bugununIsoTarihi()
): Promise<YaklasanDogum[]> {
  const satirlar = await db.getAllAsync<SonTohumlamaSatiri>(`
    SELECT
      h.id AS hayvan_id,
      h.kupe_no,
      h.isim,
      t.tarih,
      t.sonuc
    FROM hayvanlar h
    INNER JOIN tohumlamalar t ON t.id = (
      SELECT t2.id
      FROM tohumlamalar t2
      WHERE t2.hayvan_id = h.id
      ORDER BY t2.tarih DESC, t2.id DESC
      LIMIT 1
    )
    WHERE h.cinsiyet = 'Dişi'
      AND h.durum = 'Aktif'
      AND t.sonuc IN ('Bekliyor', 'Gebe')
  `);

  const bekleyenler: YaklasanDogum[] = [];

  for (const satir of satirlar) {
    const tahminiDogum = tahminiDogumTarihiHesapla(satir.tarih);
    if (!tahminiDogum) continue;

    const kalanGun = gunFarkiHesapla(tahminiDogum, bugunIso);
    if (kalanGun === null) continue;

    bekleyenler.push({
      hayvanId: satir.hayvan_id,
      kupeNo: satir.kupe_no,
      isim: satir.isim,
      tohumlamaTarihi: satir.tarih,
      tahminiDogumTarihi: tahminiDogum,
      kalanGun,
      sonuc: satir.sonuc,
    });
  }

  bekleyenler.sort((a, b) => a.kalanGun - b.kalanGun);
  return bekleyenler;
}

/** Ana sayfa için tahmini doğuma 30 gün veya daha az kalanları (gecikenler dahil) döndürür. */
export async function yaklasanDogumlariGetir(
  db: SQLiteDatabase,
  bugunIso: string = bugununIsoTarihi()
): Promise<YaklasanDogum[]> {
  const bekleyenler = await bekleyenDogumlariGetir(db, bugunIso);
  return bekleyenler.filter((dogum) => dogum.kalanGun <= YAKLASAN_DOGUM_GUN_SINIRI);
}

/** Kayıtlı bildirim ayarlarını okur; yoksa varsayılanları döndürür. */
export async function bildirimAyarlariniGetir(
  db: SQLiteDatabase
): Promise<BildirimAyarlari> {
  const satir = await db.getFirstAsync<{ deger: string }>(
    'SELECT deger FROM ayarlar WHERE anahtar = ?',
    BILDIRIM_AYAR_ANAHTARI
  );
  if (!satir) return { ...VARSAYILAN_AYARLAR };

  try {
    return ayarlariTemizle(JSON.parse(satir.deger));
  } catch {
    return { ...VARSAYILAN_AYARLAR };
  }
}

/** Bildirim ayarlarını veritabanına kaydeder. */
export async function bildirimAyarlariniKaydet(
  db: SQLiteDatabase,
  ayarlar: BildirimAyarlari
): Promise<void> {
  const temiz = ayarlariTemizle(ayarlar);
  await db.runAsync(
    `INSERT INTO ayarlar (anahtar, deger) VALUES (?, ?)
     ON CONFLICT(anahtar) DO UPDATE SET deger = excluded.deger`,
    BILDIRIM_AYAR_ANAHTARI,
    JSON.stringify(temiz)
  );
}

/** Tüm tabloları tek bir JSON yedek nesnesi olarak dışa aktarır. */
export async function tumVerileriDisaAktar(db: SQLiteDatabase): Promise<YedekVerisi> {
  const [hayvanlar, tohumlamalar, ayarlar] = await Promise.all([
    db.getAllAsync<Hayvan>('SELECT * FROM hayvanlar ORDER BY id ASC'),
    db.getAllAsync<Tohumlama>('SELECT * FROM tohumlamalar ORDER BY id ASC'),
    bildirimAyarlariniGetir(db),
  ]);

  return {
    uygulama: 'ciftlik_takip',
    yedekSurumu: GUNCEL_YEDEK_SURUMU,
    olusturulmaTarihi: new Date().toISOString(),
    hayvanlar,
    tohumlamalar,
    ayarlar,
  };
}

/**
 * Doğrulanmış yedek verisini tek bir transaction içinde geri yükler.
 * Herhangi bir hata oluşursa tüm değişiklikler geri alınır, mevcut veri korunur.
 */
export async function yedegiIceAktar(
  db: SQLiteDatabase,
  yedek: YedekVerisi
): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM tohumlamalar');
    await db.runAsync('UPDATE hayvanlar SET anne_id = NULL');
    await db.runAsync('DELETE FROM hayvanlar');

    // Önce tüm hayvanları anne_id boş olarak ekle (sıra bağımlılığını önler)
    for (const h of yedek.hayvanlar) {
      await db.runAsync(
        `INSERT INTO hayvanlar (id, kupe_no, isim, cinsiyet, dogum_tarihi, anne_id, irk, durum, not_metni)
         VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
        h.id,
        h.kupe_no,
        h.isim,
        h.cinsiyet,
        h.dogum_tarihi,
        h.irk,
        h.durum,
        h.not_metni
      );
    }

    // Sonra anne bağlantılarını kur
    for (const h of yedek.hayvanlar) {
      if (h.anne_id !== null) {
        await db.runAsync(
          'UPDATE hayvanlar SET anne_id = ? WHERE id = ?',
          h.anne_id,
          h.id
        );
      }
    }

    // Tohumlamaları geri yükle
    for (const t of yedek.tohumlamalar) {
      await db.runAsync(
        `INSERT INTO tohumlamalar (id, hayvan_id, tarih, boga, sonuc)
         VALUES (?, ?, ?, ?, ?)`,
        t.id,
        t.hayvan_id,
        t.tarih,
        t.boga,
        t.sonuc
      );
    }

    // Yedekte ayarlar varsa geri yükle
    if (yedek.ayarlar) {
      await bildirimAyarlariniKaydet(db, yedek.ayarlar);
    }
  });
}
