import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { bugununIsoTarihi, isoToGosterim, tarihMaskele } from '@/lib/tarih';
import { BOYUTLAR, RENKLER } from '@/lib/tema';

interface TarihGirisProps {
  deger: string; // Ekrandaki GG.AA.YYYY metni
  onDegis: (yeniDeger: string) => void;
  bugunDugmesiGoster?: boolean;
  yerTutucu?: string;
}

/**
 * GG.AA.YYYY biçiminde otomatik noktalayan sayısal tarih giriş kutusu.
 */
export function TarihGiris({
  deger,
  onDegis,
  bugunDugmesiGoster = false,
  yerTutucu = 'GG.AA.YYYY',
}: TarihGirisProps) {
  function bugunuSec() {
    onDegis(isoToGosterim(bugununIsoTarihi()));
  }

  return (
    <View style={stiller.satir}>
      <TextInput
        style={stiller.giris}
        value={deger}
        onChangeText={(metin) => onDegis(tarihMaskele(metin, deger))}
        keyboardType="number-pad"
        maxLength={10}
        placeholder={yerTutucu}
        placeholderTextColor="#8d9991"
        returnKeyType="done"
      />
      {bugunDugmesiGoster && (
        <Pressable
          style={({ pressed }) => [stiller.bugunDugme, pressed && stiller.basili]}
          onPress={bugunuSec}
        >
          <Text style={stiller.bugunYazi}>Bugün</Text>
        </Pressable>
      )}
    </View>
  );
}

const stiller = StyleSheet.create({
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  giris: {
    flex: 1,
    minHeight: BOYUTLAR.dokunmaAlani,
    borderWidth: 1.5,
    borderColor: RENKLER.kenarGri,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    backgroundColor: RENKLER.beyaz,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '600',
    color: RENKLER.koyuYazi,
    letterSpacing: 0.5,
  },
  bugunDugme: {
    minHeight: BOYUTLAR.dokunmaAlani,
    paddingHorizontal: 16,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    backgroundColor: RENKLER.acikYesilArkaplan,
    borderWidth: 1.5,
    borderColor: RENKLER.anaYesil,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bugunYazi: {
    fontSize: 16,
    fontWeight: '700',
    color: RENKLER.anaYesil,
  },
  basili: {
    opacity: 0.75,
  },
});
