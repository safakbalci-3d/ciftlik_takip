// Tarih biçimlendirme, maskeleme ve gebelik/doğum hesaplama (saf fonksiyonlar)
// Not: UTC kayması olmaması için tarihler her zaman yerel saatte new Date(yil, ay - 1, gun) ile oluşturulur.

export const GEBELIK_GUN_SAYISI = 280;
export const YAKLASAN_DOGUM_GUN_SINIRI = 30;

const BIR_GUN_MS = 24 * 60 * 60 * 1000;

function ikiHane(sayi: number): string {
  return String(sayi).padStart(2, '0');
}

/** Date nesnesini yerel tarihe göre ISO (YYYY-MM-DD) metnine çevirir. */
export function tarihiIsoYap(tarih: Date): string {
  const yil = tarih.getFullYear();
  const ay = ikiHane(tarih.getMonth() + 1);
  const gun = ikiHane(tarih.getDate());
  return `${yil}-${ay}-${gun}`;
}

/** Bugünün tarihini yerel saatte ISO (YYYY-MM-DD) olarak döndürür. */
export function bugununIsoTarihi(simdi: Date = new Date()): string {
  return tarihiIsoYap(simdi);
}

/**
 * ISO (YYYY-MM-DD) metnini yerel saatte Date nesnesine çevirir.
 * Geçersiz tarihlerde (örnek: 2026-02-30) null döndürür.
 */
export function isoTarihAyristir(iso: string): Date | null {
  const eslesme = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!eslesme) return null;

  const yil = Number(eslesme[1]);
  const ay = Number(eslesme[2]);
  const gun = Number(eslesme[3]);

  if (ay < 1 || ay > 12 || gun < 1 || gun > 31) return null;

  const tarih = new Date(yil, ay - 1, gun, 0, 0, 0, 0);
  // Takvim taşmasını kontrol et (örnek: 31 Şubat Mart'a kayar)
  if (
    tarih.getFullYear() !== yil ||
    tarih.getMonth() !== ay - 1 ||
    tarih.getDate() !== gun
  ) {
    return null;
  }

  return tarih;
}

/** Veritabanındaki ISO tarihi (YYYY-MM-DD) ekranda gösterim biçimine (GG.AA.YYYY) çevirir. */
export function isoToGosterim(iso: string | null | undefined): string {
  if (!iso) return '';
  const tarih = isoTarihAyristir(iso);
  if (!tarih) return iso;
  return `${ikiHane(tarih.getDate())}.${ikiHane(tarih.getMonth() + 1)}.${tarih.getFullYear()}`;
}

/** Ekrandaki GG.AA.YYYY metnini ISO (YYYY-MM-DD) biçimine çevirir. Geçersizse null döndürür. */
export function gosterimToIso(gosterim: string): string | null {
  const eslesme = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(gosterim.trim());
  if (!eslesme) return null;

  const gun = eslesme[1];
  const ay = eslesme[2];
  const yil = eslesme[3];
  const iso = `${yil}-${ay}-${gun}`;

  return isoTarihAyristir(iso) ? iso : null;
}

/**
 * Kullanıcı rakam yazdıkça GG.AA.YYYY biçiminde otomatik nokta ekler.
 * Silme sırasında noktanın takılı kalmaması için önceki değeri de dikkate alır.
 */
export function tarihMaskele(yeniMetin: string, oncekiMetin: string = ''): string {
  // Kullanıcı nokta sildiyse bir önceki rakamı da silerek akıcı silme sağla
  if (oncekiMetin.length - yeniMetin.length === 1 && oncekiMetin.endsWith('.')) {
    const rakamlar = yeniMetin.replace(/\D/g, '').slice(0, -1);
    return rakamlariTarihYap(rakamlar);
  }

  const rakamlar = yeniMetin.replace(/\D/g, '').slice(0, 8);
  return rakamlariTarihYap(rakamlar);
}

function rakamlariTarihYap(rakamlar: string): string {
  if (rakamlar.length <= 2) return rakamlar;
  if (rakamlar.length <= 4) {
    return `${rakamlar.slice(0, 2)}.${rakamlar.slice(2)}`;
  }
  return `${rakamlar.slice(0, 2)}.${rakamlar.slice(2, 4)}.${rakamlar.slice(4)}`;
}

/** Verilen ISO tarihe gün sayısı ekler ve yeni ISO tarihi döndürür. */
export function gunEkle(isoTarih: string, gunSayisi: number): string | null {
  const tarih = isoTarihAyristir(isoTarih);
  if (!tarih) return null;

  const yeniTarih = new Date(
    tarih.getFullYear(),
    tarih.getMonth(),
    tarih.getDate() + gunSayisi,
    0,
    0,
    0,
    0
  );
  return tarihiIsoYap(yeniTarih);
}

/** Tohumlama tarihinden tahmini doğum tarihini (tohumlama + 280 gün) hesaplar. */
export function tahminiDogumTarihiHesapla(tohumlamaIso: string): string | null {
  return gunEkle(tohumlamaIso, GEBELIK_GUN_SAYISI);
}

/**
 * İki ISO tarih arasındaki gün farkını döndürür (hedef - baslangic).
 * Yaz/kış saati kaymasından etkilenmemek için saatler sıfırlanır ve Math.round kullanılır.
 */
export function gunFarkiHesapla(
  hedefIso: string,
  baslangicIso: string = bugununIsoTarihi()
): number | null {
  const hedef = isoTarihAyristir(hedefIso);
  const baslangic = isoTarihAyristir(baslangicIso);
  if (!hedef || !baslangic) return null;

  return Math.round((hedef.getTime() - baslangic.getTime()) / BIR_GUN_MS);
}

/** Kalan gün sayısını çiftçinin kolay okuyacağı Türkçe metne çevirir. */
export function kalanGunMetni(kalanGun: number): string {
  if (kalanGun > 0) return `${kalanGun} gün kaldı`;
  if (kalanGun === 0) return 'Bugün bekleniyor';
  return `${Math.abs(kalanGun)} gün gecikti`;
}

/** Verilen ISO tarihin bugünden ileride (gelecekte) olup olmadığını kontrol eder. */
export function gelecekTarihMi(
  isoTarih: string,
  bugunIso: string = bugununIsoTarihi()
): boolean {
  const fark = gunFarkiHesapla(isoTarih, bugunIso);
  return fark !== null && fark > 0;
}
