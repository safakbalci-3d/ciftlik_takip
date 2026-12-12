import type {
  BildirimAyarlari,
  Cinsiyet,
  Hayvan,
  HayvanDurumu,
  Tohumlama,
  TohumlamaSonucu,
  YedekVerisi,
} from './tipler';

export const GUNCEL_YEDEK_SURUMU = 1;

export const VARSAYILAN_AYARLAR: BildirimAyarlari = {
  saat: 8,
  dakika: 0,
  gunler: [15, 7, 1],
  ekHatirlatmalar: false,
};

const GECERLI_CINSIYETLER: Cinsiyet[] = ['Dişi', 'Erkek'];
const GECERLI_DURUMLAR: HayvanDurumu[] = ['Aktif', 'Satıldı', 'Öldü'];
const GECERLI_SONUCLAR: TohumlamaSonucu[] = ['Bekliyor', 'Gebe', 'Boş', 'Doğurdu'];

function pozitifTamSayiMi(deger: unknown): deger is number {
  return typeof deger === 'number' && Number.isInteger(deger) && deger > 0;
}

function isoTarihGecerliMi(iso: string): boolean {
  const eslesme = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!eslesme) return false;
  const yil = Number(eslesme[1]);
  const ay = Number(eslesme[2]);
  const gun = Number(eslesme[3]);
  if (ay < 1 || ay > 12 || gun < 1 || gun > 31) return false;
  const tarih = new Date(yil, ay - 1, gun, 0, 0, 0, 0);
  return (
    tarih.getFullYear() === yil &&
    tarih.getMonth() === ay - 1 &&
    tarih.getDate() === gun
  );
}

function opsiyonelMetinTemizle(deger: unknown): string | null {
  if (deger === null || deger === undefined) return null;
  if (typeof deger !== 'string') {
    throw new Error('Yedek dosyasında geçersiz metin alanı bulundu.');
  }
  const temiz = deger.trim();
  return temiz.length > 0 ? temiz : null;
}

export function ayarlariTemizle(ham: unknown): BildirimAyarlari {
  if (!ham || typeof ham !== 'object') return { ...VARSAYILAN_AYARLAR };

  const nesne = ham as Record<string, unknown>;
  const saat =
    typeof nesne.saat === 'number' &&
    Number.isInteger(nesne.saat) &&
    nesne.saat >= 0 &&
    nesne.saat <= 23
      ? nesne.saat
      : VARSAYILAN_AYARLAR.saat;

  const dakika =
    typeof nesne.dakika === 'number' &&
    Number.isInteger(nesne.dakika) &&
    nesne.dakika >= 0 &&
    nesne.dakika <= 59
      ? nesne.dakika
      : VARSAYILAN_AYARLAR.dakika;

  const hamGunler = Array.isArray(nesne.gunler)
    ? nesne.gunler.filter(
        (g): g is number =>
          typeof g === 'number' && Number.isInteger(g) && g >= 1 && g <= 60
      )
    : VARSAYILAN_AYARLAR.gunler;

  const gunler = Array.from(new Set(hamGunler)).sort((a, b) => b - a);
  const ekHatirlatmalar = Boolean(nesne.ekHatirlatmalar);

  return { saat, dakika, gunler, ekHatirlatmalar };
}

/**
 * Dışarıdan seçilen JSON yedek metnini ayrıştırır, sürüm ve şema doğrulaması yapar.
 * Hatalıysa kullanıcıya gösterilecek anlaşılır Türkçe hata fırlatır.
 */
export function yedekJsonDogrula(jsonMetni: string): YedekVerisi {
  let veri: unknown;
  try {
    veri = JSON.parse(jsonMetni);
  } catch {
    throw new Error('Seçilen dosya geçerli bir JSON yedek dosyası değil.');
  }

  if (!veri || typeof veri !== 'object') {
    throw new Error('Yedek dosyası biçimi geçersiz.');
  }

  const kok = veri as Record<string, unknown>;

  if (kok.uygulama !== 'ciftlik_takip') {
    throw new Error('Bu dosya Çiftlik Takip yedek dosyası değil.');
  }

  if (kok.yedekSurumu !== GUNCEL_YEDEK_SURUMU) {
    throw new Error(
      `Desteklenmeyen yedek sürümü (${String(kok.yedekSurumu)}). Uygulamayı güncelleyin.`
    );
  }

  if (!Array.isArray(kok.hayvanlar) || !Array.isArray(kok.tohumlamalar)) {
    throw new Error('Yedek dosyasında hayvanlar veya tohumlamalar listesi eksik.');
  }

  const hayvanlar: Hayvan[] = [];
  const hayvanIdSet = new Set<number>();
  const kupeSet = new Set<string>();

  for (const ham of kok.hayvanlar) {
    if (!ham || typeof ham !== 'object') {
      throw new Error('Yedek dosyasında bozuk hayvan kaydı var.');
    }
    const kayit = ham as Record<string, unknown>;

    if (!pozitifTamSayiMi(kayit.id)) {
      throw new Error('Yedek dosyasında geçersiz hayvan numarası (id) var.');
    }
    if (hayvanIdSet.has(kayit.id)) {
      throw new Error(`Yedek dosyasında mükerrer hayvan numarası (${kayit.id}) var.`);
    }

    if (typeof kayit.kupe_no !== 'string' || kayit.kupe_no.trim().length < 3) {
      throw new Error('Yedek dosyasında geçersiz küpe numarası var.');
    }
    const kupeNo = kayit.kupe_no.trim().toUpperCase();
    if (kupeSet.has(kupeNo)) {
      throw new Error(`Yedek dosyasında aynı küpe numarası (${kupeNo}) iki kez geçiyor.`);
    }

    if (!GECERLI_CINSIYETLER.includes(kayit.cinsiyet as Cinsiyet)) {
      throw new Error(`Geçersiz cinsiyet değeri: ${String(kayit.cinsiyet)}`);
    }

    const durum = (kayit.durum ?? 'Aktif') as HayvanDurumu;
    if (!GECERLI_DURUMLAR.includes(durum)) {
      throw new Error(`Geçersiz durum değeri: ${String(kayit.durum)}`);
    }

    const dogumTarihi = opsiyonelMetinTemizle(kayit.dogum_tarihi);
    if (dogumTarihi !== null && !isoTarihGecerliMi(dogumTarihi)) {
      throw new Error(`Geçersiz doğum tarihi: ${dogumTarihi}`);
    }

    let anneId: number | null = null;
    if (kayit.anne_id !== null && kayit.anne_id !== undefined) {
      if (!pozitifTamSayiMi(kayit.anne_id)) {
        throw new Error(`Geçersiz anne bağlantısı (${kupeNo}).`);
      }
      if (kayit.anne_id === kayit.id) {
        throw new Error(`Bir hayvan kendisinin annesi olamaz (${kupeNo}).`);
      }
      anneId = kayit.anne_id;
    }

    hayvanIdSet.add(kayit.id);
    kupeSet.add(kupeNo);

    hayvanlar.push({
      id: kayit.id,
      kupe_no: kupeNo,
      isim: opsiyonelMetinTemizle(kayit.isim),
      cinsiyet: kayit.cinsiyet as Cinsiyet,
      dogum_tarihi: dogumTarihi,
      anne_id: anneId,
      irk: opsiyonelMetinTemizle(kayit.irk),
      durum,
      not_metni: opsiyonelMetinTemizle(kayit.not_metni),
    });
  }

  // Anne referanslarının hepsinin yedek içinde var olduğunu doğrula
  for (const hayvan of hayvanlar) {
    if (hayvan.anne_id !== null && !hayvanIdSet.has(hayvan.anne_id)) {
      throw new Error(
        `${hayvan.kupe_no} kaydının anne bağlantısı yedek dosyasında bulunamadı.`
      );
    }
  }

  const tohumlamalar: Tohumlama[] = [];
  const tohumlamaIdSet = new Set<number>();

  for (const ham of kok.tohumlamalar) {
    if (!ham || typeof ham !== 'object') {
      throw new Error('Yedek dosyasında bozuk tohumlama kaydı var.');
    }
    const kayit = ham as Record<string, unknown>;

    if (!pozitifTamSayiMi(kayit.id) || tohumlamaIdSet.has(kayit.id)) {
      throw new Error('Yedek dosyasında geçersiz veya mükerrer tohumlama kaydı var.');
    }
    if (!pozitifTamSayiMi(kayit.hayvan_id) || !hayvanIdSet.has(kayit.hayvan_id)) {
      throw new Error('Yedek dosyasında bilinmeyen hayvana bağlı tohumlama kaydı var.');
    }
    if (typeof kayit.tarih !== 'string' || !isoTarihGecerliMi(kayit.tarih)) {
      throw new Error(`Yedek dosyasında geçersiz tohumlama tarihi: ${String(kayit.tarih)}`);
    }
    if (!GECERLI_SONUCLAR.includes(kayit.sonuc as TohumlamaSonucu)) {
      throw new Error(`Geçersiz tohumlama sonucu: ${String(kayit.sonuc)}`);
    }

    tohumlamaIdSet.add(kayit.id);
    tohumlamalar.push({
      id: kayit.id,
      hayvan_id: kayit.hayvan_id,
      tarih: kayit.tarih,
      boga: opsiyonelMetinTemizle(kayit.boga),
      sonuc: kayit.sonuc as TohumlamaSonucu,
    });
  }

  const olusturulmaTarihi =
    typeof kok.olusturulmaTarihi === 'string'
      ? kok.olusturulmaTarihi
      : new Date().toISOString();

  return {
    uygulama: 'ciftlik_takip',
    yedekSurumu: GUNCEL_YEDEK_SURUMU,
    olusturulmaTarihi,
    hayvanlar,
    tohumlamalar,
    ayarlar: kok.ayarlar !== undefined ? ayarlariTemizle(kok.ayarlar) : undefined,
  };
}
