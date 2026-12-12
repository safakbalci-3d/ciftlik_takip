import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { KUPE_EN_COK_RAKAM, KUPE_ONEKI, kupeRakamTemizle } from '@/lib/kupe';
import { BOYUTLAR, RENKLER } from '@/lib/tema';

interface KupeGirisProps {
  deger: string; // Yalnızca rakam kısmı (örnek: "123456")
  onDegis: (rakamlar: string) => void;
  yerTutucu?: string;
  duzenlenebilir?: boolean;
}

/**
 * Sol tarafta sarı sabit TR etiketi, sağında sayısal giriş kutusu bulunan küpe alanı.
 */
export function KupeGiris({
  deger,
  onDegis,
  yerTutucu = '123456',
  duzenlenebilir = true,
}: KupeGirisProps) {
  return (
    <View style={stiller.kap}>
      <View style={stiller.trKutusu}>
        <Text style={stiller.trMetin}>{KUPE_ONEKI}</Text>
      </View>
      <TextInput
        style={stiller.giris}
        value={deger}
        onChangeText={(metin) => onDegis(kupeRakamTemizle(metin))}
        keyboardType="number-pad"
        maxLength={KUPE_EN_COK_RAKAM}
        placeholder={yerTutucu}
        placeholderTextColor="#8d9991"
        editable={duzenlenebilir}
        returnKeyType="done"
      />
    </View>
  );
}

const stiller = StyleSheet.create({
  kap: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 2,
    borderColor: RENKLER.anaYesil,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    backgroundColor: RENKLER.beyaz,
    overflow: 'hidden',
    minHeight: BOYUTLAR.dokunmaAlani + 4,
  },
  trKutusu: {
    backgroundColor: RENKLER.trSari,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 2,
    borderRightColor: RENKLER.anaYesil,
  },
  trMetin: {
    fontSize: 20,
    fontWeight: '800',
    color: RENKLER.trYazi,
    letterSpacing: 1,
  },
  giris: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: RENKLER.koyuYazi,
    paddingHorizontal: 14,
    paddingVertical: 12,
    letterSpacing: 1,
  },
});
