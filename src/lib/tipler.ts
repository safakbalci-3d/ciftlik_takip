// Uygulamada kullanılan temel veri tipleri

export type Cinsiyet = 'Dişi' | 'Erkek';

export type HayvanDurumu = 'Aktif' | 'Satıldı' | 'Öldü';

export type TohumlamaSonucu = 'Bekliyor' | 'Gebe' | 'Boş' | 'Doğurdu';

export interface Hayvan {
  id: number;
  kupe_no: string;
  isim: string | null;
  cinsiyet: Cinsiyet;
  dogum_tarihi: string | null; // ISO biçimi: YYYY-MM-DD
  anne_id: number | null;
  irk: string | null;
  durum: HayvanDurumu;
  not_metni: string | null;
}

export interface HayvanListesiOgesi extends Hayvan {
  anne_kupe_no: string | null;
  anne_isim: string | null;
}

export interface HayvanFormVerisi {
  kupeNo: string; // TR öneki dahil (örnek: TR123456)
  isim: string | null;
  cinsiyet: Cinsiyet;
  dogumTarihi: string | null; // ISO: YYYY-MM-DD
  anneId: number | null;
  irk: string | null;
  durum: HayvanDurumu;
  notMetni: string | null;
}

export interface Tohumlama {
  id: number;
  hayvan_id: number;
  tarih: string; // ISO: YYYY-MM-DD
  boga: string | null;
  sonuc: TohumlamaSonucu;
}

export interface YaklasanDogum {
  hayvanId: number;
  kupeNo: string;
  isim: string | null;
  tohumlamaTarihi: string; // ISO
  tahminiDogumTarihi: string; // ISO
  kalanGun: number;
  sonuc: TohumlamaSonucu;
}

export interface BildirimAyarlari {
  saat: number; // 0-23 (varsayılan: 8)
  dakika: number; // 0-59 (varsayılan: 0)
  gunler: number[]; // Doğumdan kaç gün önce (varsayılan: [15, 7, 1])
  ekHatirlatmalar: boolean; // 21. gün kızgınlık, 40. gün muayene, -60. gün kuruya çıkarma
}

export interface YedekVerisi {
  uygulama: 'ciftlik_takip';
  yedekSurumu: number;
  olusturulmaTarihi: string;
  hayvanlar: Hayvan[];
  tohumlamalar: Tohumlama[];
  ayarlar?: BildirimAyarlari;
}
