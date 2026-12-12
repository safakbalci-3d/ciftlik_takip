import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {
  bildirimleriYenile,
  planliBildirimSayisiniGetir,
  testBildirimiGonder,
} from '@/lib/bildirim';
import { BOYUTLAR, RENKLER } from '@/lib/tema';
import type { BildirimAyarlari } from '@/lib/tipler';
import {
  bildirimAyarlariniGetir,
  bildirimAyarlariniKaydet,
} from '@/lib/veritabani';
import {
  yedegiDisaAktarVePaylas,
  yedegiUygulaVeBildirimYenile,
  yedekDosyasiSecVeDogrula,
} from '@/lib/yedek';
import { VARSAYILAN_AYARLAR } from '@/lib/yedek-dogrulama';

const GUN_SECENEKLERI = [30, 21, 15, 10, 7, 3, 1];
const DAKIKA_SECENEKLERI = [0, 15, 30, 45];

function ikiHane(sayi: number): string {
  return String(sayi).padStart(2, '0');
}

export default function AyarlarSayfasi() {
  const db = useSQLiteContext();
  const surum = Constants.expoConfig?.version ?? '1.1.0';

  const [ayarlar, setAyarlar] = useState<BildirimAyarlari>(VARSAYILAN_AYARLAR);
  const [planliSayi, setPlanliSayi] = useState<number>(0);
  const [islemYapiliyor, setIslemYapiliyor] = useState(false);

  // Test bildirimi düğmesini günlük kullanımda gizle, sürüm kartına 5 kez dokununca aç
  const [surumDokunmaSayisi, setSurumDokunmaSayisi] = useState(0);
  const [gelistiriciAcik, setGelistiriciAcik] = useState(false);

  const verileriYukle = useCallback(async () => {
    try {
      const [kayitliAyarlar, sayi] = await Promise.all([
        bildirimAyarlariniGetir(db),
        planliBildirimSayisiniGetir(),
      ]);
      setAyarlar(kayitliAyarlar);
      setPlanliSayi(sayi);
    } catch (hata) {
      const mesaj =
        hata instanceof Error ? hata.message : 'Ayarlar yüklenemedi.';
      Alert.alert('Hata', mesaj);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      verileriYukle();
    }, [verileriYukle])
  );

  function saatDegistir(fark: number) {
    setAyarlar((onceki) => {
      const yeniSaat = (onceki.saat + fark + 24) % 24;
      return { ...onceki, saat: yeniSaat };
    });
  }

  function dakikaSec(dakika: number) {
    setAyarlar((onceki) => ({ ...onceki, dakika }));
  }

  function gunAcKapa(gun: number) {
    setAyarlar((onceki) => {
      const varMi = onceki.gunler.includes(gun);
      const yeniGunler = varMi
        ? onceki.gunler.filter((g) => g !== gun)
        : [...onceki.gunler, gun].sort((a, b) => b - a);
      return { ...onceki, gunler: yeniGunler };
    });
  }

  async function ayarlariKaydet() {
    if (islemYapiliyor) return;
    setIslemYapiliyor(true);
    try {
      await bildirimAyarlariniKaydet(db, ayarlar);
      const sonuc = await bildirimleriYenile(db, { izinIste: true });
      const sayi = await planliBildirimSayisiniGetir();
      setPlanliSayi(sayi);

      if (sonuc.izinReddedildi) {
        Alert.alert(
          'Ayarlar Kaydedildi (İzin Kapalı)',
          'Ayarlar kaydedildi ancak telefonun bildirim izni kapalı. Telefon ayarlarından Çiftlik Takip bildirimlerine izin verin.'
        );
      } else if (!sonuc.basarili) {
        Alert.alert('Bildirim Hatası', sonuc.hataMesaji ?? 'Bildirimler yenilenemedi.');
      } else {
        Alert.alert(
          'Ayarlar Kaydedildi',
          `Bildirim saati ${ikiHane(ayarlar.saat)}:${ikiHane(ayarlar.dakika)} olarak güncellendi. ${sonuc.planlananSayi} adet hatırlatma planlandı.`
        );
      }
    } catch (hata) {
      const mesaj =
        hata instanceof Error ? hata.message : 'Ayarlar kaydedilemedi.';
      Alert.alert('Hata', mesaj);
    } finally {
      setIslemYapiliyor(false);
    }
  }

  async function disaAktar() {
    if (islemYapiliyor) return;
    setIslemYapiliyor(true);
    try {
      await yedegiDisaAktarVePaylas(db);
    } catch (hata) {
      const mesaj =
        hata instanceof Error ? hata.message : 'Yedek dışa aktarılamadı.';
      Alert.alert('Yedekleme Hatası', mesaj);
    } finally {
      setIslemYapiliyor(false);
    }
  }

  async function iceAktar() {
    if (islemYapiliyor) return;
    setIslemYapiliyor(true);
    try {
      const secilen = await yedekDosyasiSecVeDogrula();
      if (!secilen) {
        setIslemYapiliyor(false);
        return;
      }

      const { dosyaAdi, yedek } = secilen;
      Alert.alert(
        'Yedekten Geri Yükle',
        `Dosya: ${dosyaAdi}\n\nİçerik: ${yedek.hayvanlar.length} hayvan, ${yedek.tohumlamalar.length} tohumlama kaydı.\n\nMevcut kayıtların üzerine yazılacak. Devam etmek istediğinize emin misiniz?`,
        [
          {
            text: 'Vazgeç',
            style: 'cancel',
            onPress: () => setIslemYapiliyor(false),
          },
          {
            text: 'Geri Yükle',
            style: 'destructive',
            onPress: async () => {
              try {
                await yedegiUygulaVeBildirimYenile(db, yedek);
                await verileriYukle();
                Alert.alert(
                  'Geri Yükleme Tamamlandı',
                  `${yedek.hayvanlar.length} hayvan ve ${yedek.tohumlamalar.length} tohumlama kaydı geri yüklendi.`
                );
              } catch (hata) {
                const mesaj =
                  hata instanceof Error
                    ? hata.message
                    : 'Yedek geri yüklenemedi. Mevcut verileriniz korundu.';
                Alert.alert('Geri Yükleme Hatası', mesaj);
              } finally {
                setIslemYapiliyor(false);
              }
            },
          },
        ]
      );
    } catch (hata) {
      const mesaj =
        hata instanceof Error ? hata.message : 'Yedek dosyası okunamadı.';
      Alert.alert('Geçersiz Yedek Dosyası', mesaj);
      setIslemYapiliyor(false);
    }
  }

  async function testGonder() {
    if (islemYapiliyor) return;
    setIslemYapiliyor(true);
    try {
      await testBildirimiGonder();
      const sayi = await planliBildirimSayisiniGetir();
      setPlanliSayi(sayi);
      Alert.alert(
        'Test Bildirimi Planlandı',
        '10 saniye içinde test bildirimi gelecek. Uygulamayı arka plana alıp deneyebilirsiniz.'
      );
    } catch (hata) {
      const mesaj =
        hata instanceof Error ? hata.message : 'Test bildirimi gönderilemedi.';
      Alert.alert('Bildirim Hatası', mesaj);
    } finally {
      setIslemYapiliyor(false);
    }
  }

  function surumKartinaDokunuldu() {
    if (gelistiriciAcik) return;
    const yeniSayi = surumDokunmaSayisi + 1;
    setSurumDokunmaSayisi(yeniSayi);
    if (yeniSayi >= 5) {
      setGelistiriciAcik(true);
    }
  }

  return (
    <ScrollView contentContainerStyle={stiller.icerik}>
      {/* 1. Yedekleme ve Geri Yükleme */}
      <View style={stiller.kart}>
        <Text style={stiller.baslik}>💾 Yedekleme ve Geri Yükleme</Text>
        <Text style={stiller.aciklama}>
          Tüm hayvan ve tohumlama kayıtları yalnızca bu telefonda saklanır. Düzenli
          olarak yedek alıp WhatsApp, Google Drive veya e-posta ile kendinize
          gönderin.
        </Text>

        <Pressable
          style={({ pressed }) => [
            stiller.anaDugme,
            (pressed || islemYapiliyor) && stiller.basili,
          ]}
          onPress={disaAktar}
          disabled={islemYapiliyor}
        >
          <Text style={stiller.anaDugmeYazi}>📤 Yedeği Dışa Aktar (JSON)</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            stiller.ikincilDugme,
            (pressed || islemYapiliyor) && stiller.basili,
          ]}
          onPress={iceAktar}
          disabled={islemYapiliyor}
        >
          <Text style={stiller.ikincilDugmeYazi}>📥 Yedekten Geri Yükle</Text>
        </Pressable>
      </View>

      {/* 2. Bildirim Ayarları */}
      <View style={stiller.kart}>
        <Text style={stiller.baslik}>🔔 Bildirim Ayarları</Text>

        {/* Saat seçimi */}
        <Text style={stiller.altEtiket}>Bildirim Saati</Text>
        <View style={stiller.saatSatir}>
          <Pressable
            style={({ pressed }) => [stiller.saatDugme, pressed && stiller.basili]}
            onPress={() => saatDegistir(-1)}
          >
            <Text style={stiller.saatDugmeYazi}>−</Text>
          </Pressable>

          <View style={stiller.saatGosterge}>
            <Text style={stiller.saatMetin}>
              {ikiHane(ayarlar.saat)}:{ikiHane(ayarlar.dakika)}
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [stiller.saatDugme, pressed && stiller.basili]}
            onPress={() => saatDegistir(1)}
          >
            <Text style={stiller.saatDugmeYazi}>+</Text>
          </Pressable>
        </View>

        <View style={stiller.dakikaSatir}>
          {DAKIKA_SECENEKLERI.map((dk) => {
            const secili = ayarlar.dakika === dk;
            return (
              <Pressable
                key={dk}
                style={[stiller.secimChip, secili && stiller.secimChipSecili]}
                onPress={() => dakikaSec(dk)}
              >
                <Text
                  style={[
                    stiller.secimChipYazi,
                    secili && stiller.secimChipYaziSecili,
                  ]}
                >
                  :{ikiHane(dk)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Gün seçimi */}
        <Text style={stiller.altEtiket}>Doğuma Kaç Gün Kala Bildirim Gelsin?</Text>
        <View style={stiller.gunSatir}>
          {GUN_SECENEKLERI.map((gun) => {
            const secili = ayarlar.gunler.includes(gun);
            return (
              <Pressable
                key={gun}
                style={[stiller.gunChip, secili && stiller.secimChipSecili]}
                onPress={() => gunAcKapa(gun)}
              >
                <Text
                  style={[
                    stiller.secimChipYazi,
                    secili && stiller.secimChipYaziSecili,
                  ]}
                >
                  {gun} gün
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={stiller.notYazi}>
          Doğum günü (0. gün) hatırlatması her zaman açıktır.
        </Text>

        {/* Ek hatırlatmalar */}
        <View style={stiller.ayrac} />
        <View style={stiller.anahtarSatir}>
          <View style={stiller.anahtarMetinKutu}>
            <Text style={stiller.altEtiket}>Ek Hatırlatmalar (İsteğe Bağlı)</Text>
            <Text style={stiller.notYazi}>
              21. gün kızgınlık kontrolü, 40. gün gebelik muayenesi ve doğuma 60 gün
              kala kuruya çıkarma hatırlatması.
            </Text>
          </View>
          <Switch
            value={ayarlar.ekHatirlatmalar}
            onValueChange={(deger) =>
              setAyarlar((onceki) => ({ ...onceki, ekHatirlatmalar: deger }))
            }
            trackColor={{ false: '#cfd8dc', true: '#a5d6a7' }}
            thumbColor={ayarlar.ekHatirlatmalar ? RENKLER.anaYesil : '#f5f5f5'}
          />
        </View>

        <View style={stiller.durumKutusu}>
          <Text style={stiller.durumEtiket}>Planlı bildirim sayısı</Text>
          <Text style={stiller.durumSayi}>{planliSayi}</Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            stiller.anaDugme,
            (pressed || islemYapiliyor) && stiller.basili,
          ]}
          onPress={ayarlariKaydet}
          disabled={islemYapiliyor}
        >
          <Text style={stiller.anaDugmeYazi}>Ayarları Kaydet ve Yenile</Text>
        </Pressable>
      </View>

      {/* 3. Pil Tasarrufu İpucu */}
      <View style={stiller.uyariKart}>
        <Text style={stiller.uyariBaslik}>⚠️ Bildirim gelmezse</Text>
        <Text style={stiller.uyariMetin}>
          Bildirim gelmezse telefon ayarlarından Çiftlik Takip için pil tasarrufunu
          kapatın (Pil → Kısıtlama yok). Bazı cihazlarda bildirim seçilen saatten
          birkaç dakika kayabilir.
        </Text>
      </View>

      {/* 4. Sürüm Bilgisi (5 dokunuşla gizli test düğmesini açar) */}
      <Pressable style={stiller.kart} onPress={surumKartinaDokunuldu}>
        <Text style={stiller.surumEtiket}>Uygulama Sürümü</Text>
        <Text style={stiller.surumDeger}>Çiftlik Takip v{surum}</Text>

        {gelistiriciAcik && (
          <View style={stiller.gelistiriciKutu}>
            <Text style={stiller.notYazi}>Geliştirici bildirim testi:</Text>
            <Pressable
              style={({ pressed }) => [
                stiller.ikincilDugme,
                (pressed || islemYapiliyor) && stiller.basili,
              ]}
              onPress={testGonder}
              disabled={islemYapiliyor}
            >
              <Text style={stiller.ikincilDugmeYazi}>
                🔔 Test Bildirimi Gönder (10 sn sonra)
              </Text>
            </Pressable>
          </View>
        )}
      </Pressable>
    </ScrollView>
  );
}

const stiller = StyleSheet.create({
  icerik: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  kart: {
    backgroundColor: RENKLER.beyaz,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    padding: 18,
    gap: 12,
    elevation: 2,
  },
  baslik: {
    fontSize: 20,
    fontWeight: '800',
    color: RENKLER.koyuYesil,
  },
  altEtiket: {
    fontSize: 16,
    fontWeight: '700',
    color: RENKLER.koyuYazi,
  },
  aciklama: {
    fontSize: 16,
    color: RENKLER.koyuYazi,
    lineHeight: 23,
  },
  notYazi: {
    fontSize: 14,
    color: RENKLER.ikincilYazi,
    lineHeight: 20,
  },
  saatSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  saatDugme: {
    width: 56,
    height: 52,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    backgroundColor: RENKLER.acikYesilArkaplan,
    borderWidth: 2,
    borderColor: RENKLER.anaYesil,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saatDugmeYazi: {
    fontSize: 26,
    fontWeight: '800',
    color: RENKLER.anaYesil,
  },
  saatGosterge: {
    flex: 1,
    minHeight: 52,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    borderWidth: 1.5,
    borderColor: RENKLER.kenarGri,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fafafa',
  },
  saatMetin: {
    fontSize: 24,
    fontWeight: '800',
    color: RENKLER.koyuYazi,
    letterSpacing: 1,
  },
  dakikaSatir: {
    flexDirection: 'row',
    gap: 8,
  },
  secimChip: {
    flex: 1,
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: RENKLER.kenarGri,
    backgroundColor: '#f7faf8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gunSatir: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gunChip: {
    minHeight: 46,
    minWidth: 74,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: RENKLER.kenarGri,
    backgroundColor: '#f7faf8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secimChipSecili: {
    backgroundColor: RENKLER.anaYesil,
    borderColor: RENKLER.anaYesil,
  },
  secimChipYazi: {
    fontSize: 16,
    fontWeight: '700',
    color: RENKLER.koyuYazi,
  },
  secimChipYaziSecili: {
    color: RENKLER.beyaz,
  },
  ayrac: {
    height: 1,
    backgroundColor: '#e0e7e2',
    marginVertical: 4,
  },
  anahtarSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  anahtarMetinKutu: {
    flex: 1,
    gap: 4,
  },
  durumKutusu: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: RENKLER.acikYesilArkaplan,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#c5e1a5',
  },
  durumEtiket: {
    fontSize: 16,
    fontWeight: '700',
    color: RENKLER.koyuYazi,
  },
  durumSayi: {
    fontSize: 20,
    fontWeight: '800',
    color: RENKLER.anaYesil,
  },
  anaDugme: {
    minHeight: BOYUTLAR.dokunmaAlani + 2,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    backgroundColor: RENKLER.anaYesil,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  anaDugmeYazi: {
    color: RENKLER.beyaz,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  ikincilDugme: {
    minHeight: BOYUTLAR.dokunmaAlani,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    borderWidth: 2,
    borderColor: RENKLER.anaYesil,
    backgroundColor: RENKLER.beyaz,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  ikincilDugmeYazi: {
    color: RENKLER.anaYesil,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  uyariKart: {
    backgroundColor: RENKLER.uyariArkaplan,
    borderWidth: 2,
    borderColor: RENKLER.uyariTuruncu,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    padding: 16,
    gap: 6,
  },
  uyariBaslik: {
    fontSize: 17,
    fontWeight: '800',
    color: RENKLER.uyariTuruncu,
  },
  uyariMetin: {
    fontSize: 15,
    color: RENKLER.koyuYazi,
    lineHeight: 22,
  },
  surumEtiket: {
    fontSize: 15,
    fontWeight: '700',
    color: RENKLER.ikincilYazi,
  },
  surumDeger: {
    fontSize: 18,
    fontWeight: '800',
    color: RENKLER.koyuYazi,
  },
  gelistiriciKutu: {
    marginTop: 8,
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#e0e7e2',
  },
  basili: {
    opacity: 0.75,
  },
});
