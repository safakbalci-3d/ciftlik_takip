import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  bildirimleriYenile,
  planliBildirimSayisiniGetir,
  testBildirimiGonder,
} from '@/lib/bildirim';
import { BOYUTLAR, RENKLER } from '@/lib/tema';

export default function AyarlarSayfasi() {
  const db = useSQLiteContext();
  const surum = Constants.expoConfig?.version ?? '1.0.0';

  const [planliSayi, setPlanliSayi] = useState<number>(0);
  const [islemYapiliyor, setIslemYapiliyor] = useState(false);

  const sayiyiYenile = useCallback(async () => {
    const sayi = await planliBildirimSayisiniGetir();
    setPlanliSayi(sayi);
  }, []);

  useFocusEffect(
    useCallback(() => {
      sayiyiYenile();
    }, [sayiyiYenile])
  );

  async function testGonder() {
    if (islemYapiliyor) return;
    setIslemYapiliyor(true);
    try {
      await testBildirimiGonder();
      await sayiyiYenile();
      Alert.alert(
        'Test Bildirimi Planlandı',
        '10 saniye içinde test bildirimi gelecek. Uygulamayı arka plana alıp da deneyebilirsin.'
      );
    } catch (hata) {
      const mesaj =
        hata instanceof Error ? hata.message : 'Test bildirimi gönderilemedi.';
      Alert.alert('Bildirim Hatası', mesaj);
    } finally {
      setIslemYapiliyor(false);
    }
  }

  async function simdiYenile() {
    if (islemYapiliyor) return;
    setIslemYapiliyor(true);
    try {
      const sonuc = await bildirimleriYenile(db, { izinIste: true });
      await sayiyiYenile();

      if (sonuc.izinReddedildi) {
        Alert.alert(
          'İzin Gerekli',
          'Bildirim izni kapalı. Telefon ayarlarından Çiftlik Takip bildirimlerine izin verin.'
        );
      } else if (!sonuc.basarili) {
        Alert.alert('Bildirim Hatası', sonuc.hataMesaji ?? 'Bildirimler yenilenemedi.');
      } else {
        Alert.alert(
          'Bildirimler Güncellendi',
          `${sonuc.planlananSayi} adet doğum hatırlatması planlandı.`
        );
      }
    } finally {
      setIslemYapiliyor(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={stiller.icerik}>
      {/* Bildirim Ayarları ve Test */}
      <View style={stiller.kart}>
        <Text style={stiller.baslik}>🔔 Doğum Bildirimleri</Text>
        <Text style={stiller.aciklama}>
          Bekleyen doğumlar için 15, 7, 1 gün kala ve doğum günü saat 08:00 civarında
          yerel bildirim gelir.
        </Text>
        <Text style={stiller.notYazi}>
          Android güç yönetimi nedeniyle bildirim saat 08:00&apos;den birkaç dakika
          kayabilir.
        </Text>

        <View style={stiller.durumKutusu}>
          <Text style={stiller.durumEtiket}>Planlı bildirim sayısı</Text>
          <Text style={stiller.durumSayi}>{planliSayi}</Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            stiller.anaDugme,
            (pressed || islemYapiliyor) && stiller.basili,
          ]}
          onPress={testGonder}
          disabled={islemYapiliyor}
        >
          <Text style={stiller.anaDugmeYazi}>
            🔔 Test Bildirimi Gönder (10 sn sonra)
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            stiller.ikincilDugme,
            (pressed || islemYapiliyor) && stiller.basili,
          ]}
          onPress={simdiYenile}
          disabled={islemYapiliyor}
        >
          <Text style={stiller.ikincilDugmeYazi}>Bildirimleri Şimdi Yenile</Text>
        </Pressable>
      </View>

      {/* Pil Tasarrufu İpucu */}
      <View style={stiller.uyariKart}>
        <Text style={stiller.uyariBaslik}>⚠️ Bildirim gelmezse</Text>
        <Text style={stiller.uyariMetin}>
          Xiaomi, Huawei veya Samsung gibi telefonlarda pil tasarrufu bildirimleri
          geciktirebilir. Bildirim gelmezse telefon ayarlarından Çiftlik Takip için
          pil tasarrufunu kapatın.
        </Text>
      </View>

      {/* Yedekleme Yer Tutucu (Adım 6) */}
      <View style={stiller.kart}>
        <Text style={stiller.baslik}>💾 Yedekleme</Text>
        <Text style={stiller.aciklama}>
          JSON dışa/içe aktarma ile yedekleme özelliği bir sonraki adımda (Adım 6)
          eklenecektir.
        </Text>
      </View>

      {/* Sürüm Bilgisi */}
      <View style={stiller.kart}>
        <Text style={stiller.surumEtiket}>Uygulama Sürümü</Text>
        <Text style={stiller.surumDeger}>Çiftlik Takip v{surum}</Text>
      </View>
    </ScrollView>
  );
}

const stiller = StyleSheet.create({
  icerik: {
    padding: 16,
    paddingBottom: 36,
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
  basili: {
    opacity: 0.75,
  },
});
