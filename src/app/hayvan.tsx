import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DogumKaydetModal } from '@/components/DogumKaydetModal';
import { TarihGiris } from '@/components/TarihGiris';
import { bildirimleriYenile } from '@/lib/bildirim';
import {
  bugununIsoTarihi,
  gelecekTarihMi,
  gosterimToIso,
  gunFarkiHesapla,
  isoToGosterim,
  kalanGunMetni,
  tahminiDogumTarihiHesapla,
} from '@/lib/tarih';
import { BOYUTLAR, RENKLER } from '@/lib/tema';
import type { Hayvan, Tohumlama, TohumlamaSonucu } from '@/lib/tipler';
import {
  buzagilariGetir,
  hayvanGetir,
  hayvanSil,
  tohumlamaEkle,
  tohumlamaSil,
  tohumlamaSonucuGuncelle,
  tohumlamalariGetir,
} from '@/lib/veritabani';

const SONUCLAR: TohumlamaSonucu[] = ['Bekliyor', 'Gebe', 'Boş', 'Doğurdu'];

export default function HayvanDetaySayfasi() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const hayvanId = Number(id);

  const [hayvan, setHayvan] = useState<Hayvan | null>(null);
  const [anne, setAnne] = useState<Hayvan | null>(null);
  const [buzagilar, setBuzagilar] = useState<Hayvan[]>([]);
  const [tohumlamalar, setTohumlamalar] = useState<Tohumlama[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  // Yeni tohumlama form durumu
  const [tohumlamaTarihi, setTohumlamaTarihi] = useState(() =>
    isoToGosterim(bugununIsoTarihi())
  );
  const [boga, setBoga] = useState('');
  const [tohumlamaKaydediliyor, setTohumlamaKaydediliyor] = useState(false);

  // Doğum kaydet penceresi
  const [dogumModalAcik, setDogumModalAcik] = useState(false);

  const verileriYukle = useCallback(async () => {
    if (!hayvanId || Number.isNaN(hayvanId)) {
      setYukleniyor(false);
      return;
    }

    try {
      const kayit = await hayvanGetir(db, hayvanId);
      setHayvan(kayit);

      if (!kayit) {
        setAnne(null);
        setBuzagilar([]);
        setTohumlamalar([]);
        return;
      }

      const [anneKaydi, buzagiListesi, tohumlamaListesi] = await Promise.all([
        kayit.anne_id !== null ? hayvanGetir(db, kayit.anne_id) : Promise.resolve(null),
        buzagilariGetir(db, kayit.id),
        kayit.cinsiyet === 'Dişi'
          ? tohumlamalariGetir(db, kayit.id)
          : Promise.resolve([]),
      ]);

      setAnne(anneKaydi);
      setBuzagilar(buzagiListesi);
      setTohumlamalar(tohumlamaListesi);
    } catch (hata) {
      const mesaj =
        hata instanceof Error ? hata.message : 'Hayvan bilgileri yüklenemedi.';
      Alert.alert('Hata', mesaj);
    } finally {
      setYukleniyor(false);
    }
  }, [db, hayvanId]);

  useFocusEffect(
    useCallback(() => {
      verileriYukle();
    }, [verileriYukle])
  );

  function silmeOnayiAc() {
    if (!hayvan) return;

    const ekBilgi =
      buzagilar.length > 0
        ? '\n\nBu hayvanın buzağıları silinmez, yalnızca anne bağlantısı kaldırılır.'
        : '';

    Alert.alert(
      'Hayvanı Sil',
      `${hayvan.kupe_no}${hayvan.isim ? ` (${hayvan.isim})` : ''} kaydını silmek istediğinize emin misiniz?${ekBilgi}`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await hayvanSil(db, hayvan.id);
              await bildirimleriYenile(db, { izinIste: false });
              router.back();
            } catch (hata) {
              const mesaj =
                hata instanceof Error ? hata.message : 'Hayvan silinemedi.';
              Alert.alert('Hata', mesaj);
            }
          },
        },
      ]
    );
  }

  async function yeniTohumlamaKaydet() {
    if (!hayvan || tohumlamaKaydediliyor) return;

    const tarihIso = gosterimToIso(tohumlamaTarihi);
    if (!tarihIso) {
      Alert.alert(
        'Geçersiz Tarih',
        'Tohumlama tarihini GG.AA.YYYY biçiminde geçerli bir tarih olarak yazın.'
      );
      return;
    }

    if (gelecekTarihMi(tarihIso)) {
      Alert.alert('Geçersiz Tarih', 'Tohumlama tarihi gelecekte olamaz.');
      return;
    }

    setTohumlamaKaydediliyor(true);
    try {
      await tohumlamaEkle(db, hayvan.id, tarihIso, boga.trim() || null);
      await bildirimleriYenile(db, { izinIste: true });
      setBoga('');
      setTohumlamaTarihi(isoToGosterim(bugununIsoTarihi()));
      await verileriYukle();
    } catch (hata) {
      const mesaj =
        hata instanceof Error ? hata.message : 'Tohumlama kaydedilemedi.';
      Alert.alert('Hata', mesaj);
    } finally {
      setTohumlamaKaydediliyor(false);
    }
  }

  async function sonucDegistir(tohumlamaId: number, yeniSonuc: TohumlamaSonucu) {
    try {
      await tohumlamaSonucuGuncelle(db, tohumlamaId, yeniSonuc);
      await bildirimleriYenile(db, { izinIste: false });
      await verileriYukle();
    } catch (hata) {
      const mesaj =
        hata instanceof Error ? hata.message : 'Tohumlama sonucu güncellenemedi.';
      Alert.alert('Hata', mesaj);
    }
  }

  function tohumlamaSilmeOnayi(kayit: Tohumlama) {
    Alert.alert(
      'Tohumlama Kaydını Sil',
      `${isoToGosterim(kayit.tarih)} tarihli tohumlama kaydını silmek istiyor musunuz?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await tohumlamaSil(db, kayit.id);
              await bildirimleriYenile(db, { izinIste: false });
              await verileriYukle();
            } catch (hata) {
              const mesaj =
                hata instanceof Error ? hata.message : 'Tohumlama silinemedi.';
              Alert.alert('Hata', mesaj);
            }
          },
        },
      ]
    );
  }

  if (yukleniyor) {
    return (
      <View style={stiller.ortali}>
        <Text style={stiller.bilgiYazi}>Yükleniyor...</Text>
      </View>
    );
  }

  if (!hayvan) {
    return (
      <View style={stiller.ortali}>
        <Text style={stiller.bilgiYazi}>Hayvan kaydı bulunamadı.</Text>
      </View>
    );
  }

  const disiMi = hayvan.cinsiyet === 'Dişi';
  // En son tohumlama kaydı (tarihe göre en yeni)
  const sonTohumlama = tohumlamalar[0] ?? null;
  const dogumBekleniyor =
    disiMi &&
    hayvan.durum === 'Aktif' &&
    sonTohumlama !== null &&
    (sonTohumlama.sonuc === 'Bekliyor' || sonTohumlama.sonuc === 'Gebe');

  const tahminiDogumIso = dogumBekleniyor
    ? tahminiDogumTarihiHesapla(sonTohumlama.tarih)
    : null;
  const kalanGun = tahminiDogumIso ? gunFarkiHesapla(tahminiDogumIso) : null;

  return (
    <KeyboardAvoidingView
      style={stiller.ekran}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={stiller.icerik}
        keyboardShouldPersistTaps="handled"
      >
        {/* Üst Bilgi Kartı */}
        <View
          style={[
            stiller.kart,
            {
              borderLeftWidth: 8,
              borderLeftColor: disiMi ? RENKLER.disiKenar : RENKLER.erkekKenar,
            },
          ]}
        >
          <View style={stiller.baslikSatir}>
            <Text style={stiller.kupeBaslik}>
              {disiMi ? '🐄' : '🐂'} {hayvan.kupe_no}
            </Text>
            <View style={stiller.durumRozet}>
              <Text style={stiller.durumRozetYazi}>{hayvan.durum}</Text>
            </View>
          </View>

          {hayvan.isim ? <Text style={stiller.isim}>{hayvan.isim}</Text> : null}

          <View style={stiller.bilgiListesi}>
            <Text style={stiller.bilgiSatir}>
              <Text style={stiller.bilgiEtiket}>Cinsiyet: </Text>
              {hayvan.cinsiyet}
            </Text>
            <Text style={stiller.bilgiSatir}>
              <Text style={stiller.bilgiEtiket}>Doğum Tarihi: </Text>
              {hayvan.dogum_tarihi ? isoToGosterim(hayvan.dogum_tarihi) : 'Belirtilmedi'}
            </Text>
            {hayvan.irk ? (
              <Text style={stiller.bilgiSatir}>
                <Text style={stiller.bilgiEtiket}>Irk: </Text>
                {hayvan.irk}
              </Text>
            ) : null}
            {hayvan.not_metni ? (
              <Text style={stiller.bilgiSatir}>
                <Text style={stiller.bilgiEtiket}>Not: </Text>
                {hayvan.not_metni}
              </Text>
            ) : null}
          </View>

          {/* Anne Bağlantısı */}
          <View style={stiller.ayrac} />
          <Text style={stiller.altBaslik}>Anne</Text>
          {anne ? (
            <Pressable
              style={({ pressed }) => [stiller.baglantiSatir, pressed && stiller.basili]}
              onPress={() =>
                router.push({
                  pathname: '/hayvan',
                  params: { id: String(anne.id) },
                })
              }
            >
              <Text style={stiller.baglantiYazi}>
                🐄 {anne.kupe_no}
                {anne.isim ? ` (${anne.isim})` : ''}
              </Text>
              <Text style={stiller.ok}>›</Text>
            </Pressable>
          ) : (
            <Text style={stiller.pasifYazi}>Anne kaydı yok.</Text>
          )}

          {/* Buzağılar */}
          {disiMi && (
            <>
              <View style={stiller.ayrac} />
              <Text style={stiller.altBaslik}>Buzağılar ({buzagilar.length})</Text>
              {buzagilar.length === 0 ? (
                <Text style={stiller.pasifYazi}>Kayıtlı buzağı yok.</Text>
              ) : (
                <View style={stiller.buzagiListe}>
                  {buzagilar.map((buzagi) => (
                    <Pressable
                      key={buzagi.id}
                      style={({ pressed }) => [
                        stiller.baglantiSatir,
                        pressed && stiller.basili,
                      ]}
                      onPress={() =>
                        router.push({
                          pathname: '/hayvan',
                          params: { id: String(buzagi.id) },
                        })
                      }
                    >
                      <View>
                        <Text style={stiller.baglantiYazi}>
                          {buzagi.cinsiyet === 'Dişi' ? '🐄' : '🐂'} {buzagi.kupe_no}
                          {buzagi.isim ? ` (${buzagi.isim})` : ''}
                        </Text>
                        {buzagi.dogum_tarihi ? (
                          <Text style={stiller.kucukBilgi}>
                            Doğum: {isoToGosterim(buzagi.dogum_tarihi)}
                          </Text>
                        ) : null}
                      </View>
                      <Text style={stiller.ok}>›</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </>
          )}

          {/* Düzenle / Sil Düğmeleri */}
          <View style={stiller.islemSatir}>
            <Pressable
              style={({ pressed }) => [
                stiller.duzenleDugme,
                pressed && stiller.basili,
              ]}
              onPress={() =>
                router.push({
                  pathname: '/hayvan-form',
                  params: { id: String(hayvan.id) },
                })
              }
            >
              <Text style={stiller.duzenleYazi}>Düzenle</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [stiller.silDugme, pressed && stiller.basili]}
              onPress={silmeOnayiAc}
            >
              <Text style={stiller.silYazi}>Sil</Text>
            </Pressable>
          </View>
        </View>

        {/* Dişi hayvanlar için Tohumlama Bölümü */}
        {disiMi && (
          <View style={stiller.bolum}>
            <Text style={stiller.bolumBaslik}>Tohumlama ve Doğum Takibi</Text>

            {/* Tahmini Doğum Vurgu Kutusu */}
            {dogumBekleniyor && tahminiDogumIso && kalanGun !== null && (
              <View style={stiller.dogumVurguKutu}>
                <Text style={stiller.dogumVurguBaslik}>
                  Tahmini Doğum: {isoToGosterim(tahminiDogumIso)}
                </Text>
                <Text style={stiller.dogumVurguKalan}>
                  {kalanGunMetni(kalanGun)}
                </Text>
                <Text style={stiller.dogumVurguAlt}>
                  Son tohumlama: {isoToGosterim(sonTohumlama.tarih)} ({sonTohumlama.sonuc})
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    stiller.dogumKaydetDugme,
                    pressed && stiller.basili,
                  ]}
                  onPress={() => setDogumModalAcik(true)}
                >
                  <Text style={stiller.dogumKaydetYazi}>🐄 Doğum Kaydet</Text>
                </Pressable>
              </View>
            )}

            {/* Bekleyen tohumlama yoksa bile doğum kaydedebilmek için düğme */}
            {!dogumBekleniyor && hayvan.durum === 'Aktif' && (
              <Pressable
                style={({ pressed }) => [
                  stiller.ikincilDogumDugme,
                  pressed && stiller.basili,
                ]}
                onPress={() => setDogumModalAcik(true)}
              >
                <Text style={stiller.ikincilDogumYazi}>🐄 Doğum Kaydet (Buzağı Ekle)</Text>
              </Pressable>
            )}

            {/* Yeni Tohumlama Ekle */}
            <View style={stiller.kart}>
              <Text style={stiller.altBaslik}>Yeni Tohumlama Ekle</Text>

              <Text style={stiller.alanEtiket}>Tohumlama Tarihi *</Text>
              <TarihGiris
                deger={tohumlamaTarihi}
                onDegis={setTohumlamaTarihi}
                bugunDugmesiGoster
              />

              <Text style={stiller.alanEtiket}>Boğa / Sperma (isteğe bağlı)</Text>
              <TextInput
                style={stiller.giris}
                value={boga}
                onChangeText={setBoga}
                placeholder="Boğa adı veya sperma kodu"
                placeholderTextColor="#8d9991"
              />

              <Pressable
                style={({ pressed }) => [
                  stiller.tohumlamaKaydetDugme,
                  (pressed || tohumlamaKaydediliyor) && stiller.basili,
                ]}
                onPress={yeniTohumlamaKaydet}
                disabled={tohumlamaKaydediliyor}
              >
                <Text style={stiller.tohumlamaKaydetYazi}>
                  {tohumlamaKaydediliyor ? 'Kaydediliyor...' : '+ Tohumlama Kaydet'}
                </Text>
              </Pressable>
            </View>

            {/* Geçmiş Tohumlama Kayıtları */}
            <View style={stiller.gecmisBolum}>
              <Text style={stiller.altBaslik}>
                Tohumlama Geçmişi ({tohumlamalar.length})
              </Text>
              {tohumlamalar.length > 0 && (
                <Text style={stiller.ipucu}>
                  Bir kaydı silmek için üzerine basılı tutun.
                </Text>
              )}

              {tohumlamalar.length === 0 ? (
                <View style={stiller.kart}>
                  <Text style={stiller.pasifYazi}>Henüz tohumlama kaydı yok.</Text>
                </View>
              ) : (
                tohumlamalar.map((kayit) => {
                  const dogumIso = tahminiDogumTarihiHesapla(kayit.tarih);
                  return (
                    <Pressable
                      key={kayit.id}
                      style={({ pressed }) => [
                        stiller.tohumlamaKart,
                        pressed && stiller.basili,
                      ]}
                      onLongPress={() => tohumlamaSilmeOnayi(kayit)}
                    >
                      <View style={stiller.tohumlamaUst}>
                        <Text style={stiller.tohumlamaTarih}>
                          📅 {isoToGosterim(kayit.tarih)}
                        </Text>
                        {dogumIso ? (
                          <Text style={stiller.tohumlamaTahmini}>
                            Doğum: {isoToGosterim(dogumIso)}
                          </Text>
                        ) : null}
                      </View>

                      {kayit.boga ? (
                        <Text style={stiller.tohumlamaBoga}>Boğa: {kayit.boga}</Text>
                      ) : null}

                      <View style={stiller.sonucSatir}>
                        {SONUCLAR.map((secenek) => {
                          const secili = kayit.sonuc === secenek;
                          return (
                            <Pressable
                              key={secenek}
                              style={[
                                stiller.sonucDugme,
                                secili && stiller.sonucDugmeSecili,
                                secili &&
                                  secenek === 'Gebe' && {
                                    backgroundColor: RENKLER.anaYesil,
                                    borderColor: RENKLER.anaYesil,
                                  },
                                secili &&
                                  secenek === 'Boş' && {
                                    backgroundColor: RENKLER.ikincilYazi,
                                    borderColor: RENKLER.ikincilYazi,
                                  },
                                secili &&
                                  secenek === 'Doğurdu' && {
                                    backgroundColor: RENKLER.erkekKenar,
                                    borderColor: RENKLER.erkekKenar,
                                  },
                              ]}
                              onPress={() => sonucDegistir(kayit.id, secenek)}
                            >
                              <Text
                                style={[
                                  stiller.sonucYazi,
                                  secili && stiller.sonucYaziSecili,
                                ]}
                              >
                                {secenek}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </Pressable>
                  );
                })
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Doğum Kaydet Modal */}
      {disiMi && (
        <DogumKaydetModal
          gorunur={dogumModalAcik}
          anne={hayvan}
          tohumlamaId={dogumBekleniyor && sonTohumlama ? sonTohumlama.id : null}
          onKaydedildi={verileriYukle}
          onKapat={() => setDogumModalAcik(false)}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const stiller = StyleSheet.create({
  ekran: {
    flex: 1,
    backgroundColor: RENKLER.acikYesilArkaplan,
  },
  ortali: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  bilgiYazi: {
    fontSize: 18,
    color: RENKLER.ikincilYazi,
  },
  icerik: {
    padding: 16,
    paddingBottom: 40,
    gap: 18,
  },
  kart: {
    backgroundColor: RENKLER.beyaz,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    padding: 16,
    gap: 10,
    elevation: 2,
  },
  baslikSatir: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  kupeBaslik: {
    fontSize: 24,
    fontWeight: '800',
    color: RENKLER.koyuYazi,
  },
  durumRozet: {
    backgroundColor: RENKLER.acikYesilArkaplan,
    borderWidth: 1,
    borderColor: RENKLER.anaYesil,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  durumRozetYazi: {
    fontSize: 14,
    fontWeight: '700',
    color: RENKLER.anaYesil,
  },
  isim: {
    fontSize: 20,
    fontWeight: '700',
    color: RENKLER.koyuYesil,
  },
  bilgiListesi: {
    gap: 6,
    marginTop: 4,
  },
  bilgiSatir: {
    fontSize: 17,
    color: RENKLER.koyuYazi,
  },
  bilgiEtiket: {
    fontWeight: '700',
    color: RENKLER.ikincilYazi,
  },
  ayrac: {
    height: 1,
    backgroundColor: '#e0e7e2',
    marginVertical: 6,
  },
  altBaslik: {
    fontSize: 17,
    fontWeight: '800',
    color: RENKLER.koyuYazi,
  },
  pasifYazi: {
    fontSize: 16,
    color: RENKLER.ikincilYazi,
  },
  baglantiSatir: {
    minHeight: BOYUTLAR.dokunmaAlani,
    backgroundColor: RENKLER.acikYesilArkaplan,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#c5e1a5',
  },
  baglantiYazi: {
    fontSize: 17,
    fontWeight: '700',
    color: RENKLER.koyuYazi,
  },
  kucukBilgi: {
    fontSize: 14,
    color: RENKLER.ikincilYazi,
    marginTop: 2,
  },
  ok: {
    fontSize: 26,
    fontWeight: '700',
    color: RENKLER.anaYesil,
  },
  buzagiListe: {
    gap: 8,
  },
  islemSatir: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },
  duzenleDugme: {
    flex: 1,
    minHeight: BOYUTLAR.dokunmaAlani,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: RENKLER.anaYesil,
    backgroundColor: RENKLER.beyaz,
    justifyContent: 'center',
    alignItems: 'center',
  },
  duzenleYazi: {
    fontSize: 17,
    fontWeight: '800',
    color: RENKLER.anaYesil,
  },
  silDugme: {
    flex: 1,
    minHeight: BOYUTLAR.dokunmaAlani,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: RENKLER.hataKirmizi,
    backgroundColor: RENKLER.hataArkaplan,
    justifyContent: 'center',
    alignItems: 'center',
  },
  silYazi: {
    fontSize: 17,
    fontWeight: '800',
    color: RENKLER.hataKirmizi,
  },
  bolum: {
    gap: 14,
  },
  bolumBaslik: {
    fontSize: 20,
    fontWeight: '800',
    color: RENKLER.koyuYesil,
  },
  dogumVurguKutu: {
    backgroundColor: RENKLER.uyariArkaplan,
    borderWidth: 2,
    borderColor: RENKLER.uyariTuruncu,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    padding: 16,
    gap: 6,
  },
  dogumVurguBaslik: {
    fontSize: 20,
    fontWeight: '800',
    color: RENKLER.uyariTuruncu,
  },
  dogumVurguKalan: {
    fontSize: 19,
    fontWeight: '800',
    color: RENKLER.koyuYazi,
  },
  dogumVurguAlt: {
    fontSize: 15,
    color: RENKLER.ikincilYazi,
  },
  dogumKaydetDugme: {
    marginTop: 8,
    minHeight: BOYUTLAR.dokunmaAlani + 4,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    backgroundColor: RENKLER.anaYesil,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  dogumKaydetYazi: {
    color: RENKLER.beyaz,
    fontSize: 19,
    fontWeight: '800',
  },
  ikincilDogumDugme: {
    minHeight: BOYUTLAR.dokunmaAlani,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    borderWidth: 2,
    borderColor: RENKLER.anaYesil,
    backgroundColor: RENKLER.beyaz,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ikincilDogumYazi: {
    color: RENKLER.anaYesil,
    fontSize: 18,
    fontWeight: '800',
  },
  alanEtiket: {
    fontSize: 16,
    fontWeight: '700',
    color: RENKLER.koyuYazi,
    marginTop: 4,
  },
  giris: {
    minHeight: BOYUTLAR.dokunmaAlani,
    borderWidth: 1.5,
    borderColor: RENKLER.kenarGri,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    backgroundColor: RENKLER.beyaz,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    color: RENKLER.koyuYazi,
  },
  tohumlamaKaydetDugme: {
    marginTop: 6,
    minHeight: BOYUTLAR.dokunmaAlani + 2,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    backgroundColor: RENKLER.anaYesil,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tohumlamaKaydetYazi: {
    color: RENKLER.beyaz,
    fontSize: 18,
    fontWeight: '800',
  },
  gecmisBolum: {
    gap: 10,
  },
  ipucu: {
    fontSize: 14,
    color: RENKLER.ikincilYazi,
  },
  tohumlamaKart: {
    backgroundColor: RENKLER.beyaz,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    padding: 14,
    gap: 10,
    borderWidth: 1.5,
    borderColor: RENKLER.kenarGri,
  },
  tohumlamaUst: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  tohumlamaTarih: {
    fontSize: 18,
    fontWeight: '800',
    color: RENKLER.koyuYazi,
  },
  tohumlamaTahmini: {
    fontSize: 15,
    fontWeight: '700',
    color: RENKLER.uyariTuruncu,
  },
  tohumlamaBoga: {
    fontSize: 16,
    color: RENKLER.ikincilYazi,
  },
  sonucSatir: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sonucDugme: {
    flexGrow: 1,
    minHeight: 46,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: RENKLER.kenarGri,
    backgroundColor: '#f7faf8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sonucDugmeSecili: {
    backgroundColor: RENKLER.uyariTuruncu,
    borderColor: RENKLER.uyariTuruncu,
  },
  sonucYazi: {
    fontSize: 15,
    fontWeight: '700',
    color: RENKLER.koyuYazi,
  },
  sonucYaziSecili: {
    color: RENKLER.beyaz,
  },
  basili: {
    opacity: 0.75,
  },
});
