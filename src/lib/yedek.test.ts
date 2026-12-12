import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GUNCEL_YEDEK_SURUMU, yedekJsonDogrula } from './yedek-dogrulama.ts';

describe('yedek-dogrulama.ts birim testleri', () => {
  it('geçerli yedek JSON dosyasını başarıyla doğrulamalı', () => {
    const json = JSON.stringify({
      uygulama: 'ciftlik_takip',
      yedekSurumu: GUNCEL_YEDEK_SURUMU,
      olusturulmaTarihi: '2026-12-12T10:00:00.000Z',
      hayvanlar: [
        {
          id: 1,
          kupe_no: 'TR123456',
          isim: 'Sarıkız',
          cinsiyet: 'Dişi',
          dogum_tarihi: '2022-04-10',
          anne_id: null,
          irk: 'Simental',
          durum: 'Aktif',
          not_metni: null,
        },
        {
          id: 2,
          kupe_no: 'TR654321',
          isim: 'Pamuk',
          cinsiyet: 'Erkek',
          dogum_tarihi: '2026-12-12',
          anne_id: 1,
          irk: 'Simental',
          durum: 'Aktif',
          not_metni: null,
        },
      ],
      tohumlamalar: [
        {
          id: 10,
          hayvan_id: 1,
          tarih: '2026-03-10',
          boga: 'Boğa-1',
          sonuc: 'Doğurdu',
        },
      ],
      ayarlar: {
        saat: 9,
        dakika: 30,
        gunler: [15, 7, 1],
        ekHatirlatmalar: true,
      },
    });

    const yedek = yedekJsonDogrula(json);
    assert.equal(yedek.hayvanlar.length, 2);
    assert.equal(yedek.tohumlamalar.length, 1);
    assert.equal(yedek.ayarlar?.saat, 9);
    assert.equal(yedek.ayarlar?.ekHatirlatmalar, true);
  });

  it('yanlış uygulama veya sürüm numaralı dosyayı reddetmeli', () => {
    assert.throws(
      () => yedekJsonDogrula(JSON.stringify({ uygulama: 'baska_uygulama', yedekSurumu: 1 })),
      /Çiftlik Takip yedek dosyası değil/
    );
    assert.throws(
      () =>
        yedekJsonDogrula(
          JSON.stringify({
            uygulama: 'ciftlik_takip',
            yedekSurumu: 99,
            hayvanlar: [],
            tohumlamalar: [],
          })
        ),
      /Desteklenmeyen yedek sürümü/
    );
  });

  it('bozuk JSON veya kopuk anne/tohumlama bağlantısını reddetmeli', () => {
    assert.throws(() => yedekJsonDogrula('{bozuk json'), /geçerli bir JSON/);

    const kopukAnne = JSON.stringify({
      uygulama: 'ciftlik_takip',
      yedekSurumu: 1,
      hayvanlar: [
        {
          id: 2,
          kupe_no: 'TR654321',
          isim: null,
          cinsiyet: 'Dişi',
          dogum_tarihi: null,
          anne_id: 999,
          irk: null,
          durum: 'Aktif',
          not_metni: null,
        },
      ],
      tohumlamalar: [],
    });
    assert.throws(() => yedekJsonDogrula(kopukAnne), /anne bağlantısı/);
  });
});
