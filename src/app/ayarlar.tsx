import Constants from 'expo-constants';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BOYUTLAR, RENKLER } from '@/lib/tema';

export default function AyarlarSayfasi() {
  const surum = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <View style={stiller.ekran}>
      <View style={stiller.kart}>
        <Text style={stiller.baslik}>Ayarlar ve Yedekleme</Text>
        <Text style={stiller.aciklama}>
          Bildirim saatleri, gün ayarları ve JSON yedekleme/geri yükleme özellikleri
          sonraki adımlarda buraya eklenecektir.
        </Text>
      </View>

      <View style={stiller.kart}>
        <Text style={stiller.surumEtiket}>Uygulama Sürümü</Text>
        <Text style={stiller.surumDeger}>Çiftlik Takip v{surum}</Text>
      </View>
    </View>
  );
}

const stiller = StyleSheet.create({
  ekran: {
    flex: 1,
    backgroundColor: RENKLER.acikYesilArkaplan,
    padding: 16,
    gap: 16,
  },
  kart: {
    backgroundColor: RENKLER.beyaz,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    padding: 18,
    gap: 8,
    elevation: 2,
  },
  baslik: {
    fontSize: 20,
    fontWeight: '800',
    color: RENKLER.koyuYesil,
  },
  aciklama: {
    fontSize: 16,
    color: RENKLER.ikincilYazi,
    lineHeight: 24,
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
});
