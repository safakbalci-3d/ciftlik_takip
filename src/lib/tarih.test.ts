import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  GEBELIK_GUN_SAYISI,
  gelecekTarihMi,
  gosterimToIso,
  gunFarkiHesapla,
  isoToGosterim,
  kalanGunMetni,
  tahminiDogumTarihiHesapla,
  tarihMaskele,
} from './tarih.ts';

describe('tarih.ts birim testleri', () => {
  it('10.03.2026 tohumlama tarihi için tahmini doğum 15.12.2026 olmalı', () => {
    const tohumlamaIso = gosterimToIso('10.03.2026');
    assert.equal(tohumlamaIso, '2026-03-10');

    const dogumIso = tahminiDogumTarihiHesapla(tohumlamaIso!);
    assert.equal(dogumIso, '2026-12-15');
    assert.equal(isoToGosterim(dogumIso), '15.12.2026');
    assert.equal(GEBELIK_GUN_SAYISI, 280);
  });

  it('geçersiz takvim tarihlerini reddetmeli', () => {
    assert.equal(gosterimToIso('30.02.2026'), null);
    assert.equal(gosterimToIso('32.01.2026'), null);
    assert.equal(gosterimToIso('10.13.2026'), null);
    assert.equal(gosterimToIso('10.03.26'), null);
  });

  it('artık yıl tarihini doğru kabul etmeli', () => {
    assert.equal(gosterimToIso('29.02.2024'), '2024-02-29');
    assert.equal(gosterimToIso('29.02.2026'), null);
  });

  it('tarih maskeleme rakamları GG.AA.YYYY biçimine getirmeli', () => {
    assert.equal(tarihMaskele('10'), '10');
    assert.equal(tarihMaskele('1003'), '10.03');
    assert.equal(tarihMaskele('10032026'), '10.03.2026');
    assert.equal(tarihMaskele('10a03b202699'), '10.03.2026');
  });

  it('gün farkı ve kalan gün metinleri doğru hesaplanmalı', () => {
    assert.equal(gunFarkiHesapla('2026-12-15', '2026-12-08'), 7);
    assert.equal(gunFarkiHesapla('2026-12-15', '2026-12-15'), 0);
    assert.equal(gunFarkiHesapla('2026-12-15', '2026-12-18'), -3);

    assert.equal(kalanGunMetni(7), '7 gün kaldı');
    assert.equal(kalanGunMetni(0), 'Bugün bekleniyor');
    assert.equal(kalanGunMetni(-3), '3 gün gecikti');
  });

  it('gelecek tarih kontrolü doğru çalışmalı', () => {
    assert.equal(gelecekTarihMi('2026-12-13', '2026-12-12'), true);
    assert.equal(gelecekTarihMi('2026-12-12', '2026-12-12'), false);
    assert.equal(gelecekTarihMi('2026-12-11', '2026-12-12'), false);
  });
});
