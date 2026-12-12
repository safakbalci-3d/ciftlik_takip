// Uygulama genelinde kullanılan renkler ve boyut sabitleri
// Ahır ortamında yüksek kontrast ve rahat okunabilirlik için seçildi

export const RENKLER = {
  anaYesil: '#2e7d32',
  koyuYesil: '#1b5e20',
  acikYesilArkaplan: '#f1f8e9',
  kartArkaplan: '#ffffff',
  uyariTuruncu: '#e65100',
  uyariArkaplan: '#fff3e0',
  uyariKenar: '#ffb74d',
  disiKenar: '#e91e63',
  disiArkaplan: '#fce4ec',
  erkekKenar: '#1976d2',
  erkekArkaplan: '#e3f2fd',
  trSari: '#fbc02d',
  trYazi: '#1b1b1b',
  koyuYazi: '#1b1b1b',
  ikincilYazi: '#4e5d52',
  kenarGri: '#cfd8dc',
  hataKirmizi: '#c62828',
  hataArkaplan: '#ffebee',
  beyaz: '#ffffff',
} as const;

export const BOYUTLAR = {
  dokunmaAlani: 52, // En az 48 dp kuralı için rahat dokunma yüksekliği
  koseYuvarlaklik: 12,
  bosluk: 16,
  kucukBosluk: 8,
} as const;
