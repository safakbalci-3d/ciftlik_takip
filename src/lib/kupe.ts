// Kulak küpe numarası kuralları ve doğrulama yardımcıları
// Gerçek küpedeki rakam sayısına göre aşağıdaki iki sabit kolayca güncellenebilir

export const KUPE_ONEKI = 'TR';
export const KUPE_EN_AZ_RAKAM = 6;
export const KUPE_EN_COK_RAKAM = 12;

/** Metinden yalnızca rakamları alır ve en fazla izin verilen uzunlukta keser. */
export function kupeRakamTemizle(metin: string): string {
  const sadeceRakam = metin.replace(/\D/g, '');
  return sadeceRakam.slice(0, KUPE_EN_COK_RAKAM);
}

/** Rakamları TR önekiyle birleştirir (örnek: "123456" -> "TR123456"). */
export function kupeNoBirlestir(rakamlar: string): string {
  const temiz = kupeRakamTemizle(rakamlar);
  return `${KUPE_ONEKI}${temiz}`;
}

/** "TR123456" biçimindeki küpeden yalnızca rakam kısmını döndürür. */
export function kupeRakamlariniAyir(kupeNo: string | null | undefined): string {
  if (!kupeNo) return '';
  const oneksiz = kupeNo.trim().toUpperCase().replace(/^TR/, '');
  return kupeRakamTemizle(oneksiz);
}

/**
 * Küpe numarasının rakam kısmını doğrular.
 * Geçerliyse null, hatalıysa Türkçe hata mesajı döndürür.
 */
export function kupeDogrula(rakamlar: string): string | null {
  const temiz = kupeRakamTemizle(rakamlar);

  if (temiz.length === 0) {
    return 'Küpe numarası boş bırakılamaz.';
  }
  if (temiz.length < KUPE_EN_AZ_RAKAM) {
    return `Küpe numarası en az ${KUPE_EN_AZ_RAKAM} rakam olmalı.`;
  }
  if (temiz.length > KUPE_EN_COK_RAKAM) {
    return `Küpe numarası en fazla ${KUPE_EN_COK_RAKAM} rakam olabilir.`;
  }
  return null;
}
