import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BOYUTLAR, RENKLER } from '@/lib/tema';
import type { Hayvan } from '@/lib/tipler';

interface AnneSeciciModalProps {
  gorunur: boolean;
  disiler: Hayvan[];
  seciliAnneId: number | null;
  onSec: (anne: Hayvan | null) => void;
  onKapat: () => void;
}

/**
 * Kayıtlı dişi hayvanlar arasından arama yaparak anne seçmeyi sağlayan pencere.
 */
export function AnneSeciciModal({
  gorunur,
  disiler,
  seciliAnneId,
  onSec,
  onKapat,
}: AnneSeciciModalProps) {
  const [arama, setArama] = useState('');

  const filtrelenmis = useMemo(() => {
    const temiz = arama.trim().toLocaleLowerCase('tr-TR');
    if (!temiz) return disiler;
    return disiler.filter((hayvan) => {
      const kupe = hayvan.kupe_no.toLocaleLowerCase('tr-TR');
      const isim = (hayvan.isim ?? '').toLocaleLowerCase('tr-TR');
      return kupe.includes(temiz) || isim.includes(temiz);
    });
  }, [disiler, arama]);

  function secVeKapat(anne: Hayvan | null) {
    setArama('');
    onSec(anne);
    onKapat();
  }

  return (
    <Modal visible={gorunur} animationType="slide" onRequestClose={onKapat}>
      <SafeAreaView style={stiller.ekran}>
        <View style={stiller.ustBar}>
          <Text style={stiller.baslik}>Anne Seç (Dişi Hayvanlar)</Text>
          <Pressable
            style={({ pressed }) => [stiller.kapatDugme, pressed && stiller.basili]}
            onPress={onKapat}
          >
            <Text style={stiller.kapatYazi}>Kapat</Text>
          </Pressable>
        </View>

        <View style={stiller.icerik}>
          <TextInput
            style={stiller.aramaKutusu}
            value={arama}
            onChangeText={setArama}
            placeholder="Küpe no veya isim ara..."
            placeholderTextColor="#7a8a7e"
          />

          <Pressable
            style={({ pressed }) => [stiller.temizleDugme, pressed && stiller.basili]}
            onPress={() => secVeKapat(null)}
          >
            <Text style={stiller.temizleYazi}>Anne Seçimini Kaldır (Bilinmiyor)</Text>
          </Pressable>

          <FlatList
            data={filtrelenmis}
            keyExtractor={(item) => String(item.id)}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={stiller.listeIcerik}
            ListEmptyComponent={
              <View style={stiller.bosKutu}>
                <Text style={stiller.bosYazi}>
                  {disiler.length === 0
                    ? 'Henüz kayıtlı dişi hayvan yok. Önce anneyi kaydedin.'
                    : 'Aramaya uygun dişi hayvan bulunamadı.'}
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const secili = item.id === seciliAnneId;
              return (
                <Pressable
                  style={({ pressed }) => [
                    stiller.satir,
                    secili && stiller.seciliSatir,
                    pressed && stiller.basili,
                  ]}
                  onPress={() => secVeKapat(item)}
                >
                  <Text style={stiller.satirKupe}>🐄 {item.kupe_no}</Text>
                  <Text style={stiller.satirIsim}>
                    {item.isim ? item.isim : 'İsimsiz'}
                    {item.durum !== 'Aktif' ? ` (${item.durum})` : ''}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const stiller = StyleSheet.create({
  ekran: {
    flex: 1,
    backgroundColor: RENKLER.acikYesilArkaplan,
  },
  ustBar: {
    backgroundColor: RENKLER.anaYesil,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  baslik: {
    color: RENKLER.beyaz,
    fontSize: 20,
    fontWeight: '700',
  },
  kapatDugme: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: RENKLER.koyuYesil,
  },
  kapatYazi: {
    color: RENKLER.beyaz,
    fontSize: 16,
    fontWeight: '700',
  },
  icerik: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  aramaKutusu: {
    minHeight: BOYUTLAR.dokunmaAlani,
    backgroundColor: RENKLER.beyaz,
    borderWidth: 1.5,
    borderColor: RENKLER.anaYesil,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    paddingHorizontal: 14,
    fontSize: 18,
    color: RENKLER.koyuYazi,
  },
  temizleDugme: {
    minHeight: BOYUTLAR.dokunmaAlani,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    borderWidth: 1.5,
    borderColor: RENKLER.ikincilYazi,
    backgroundColor: RENKLER.beyaz,
    justifyContent: 'center',
    alignItems: 'center',
  },
  temizleYazi: {
    fontSize: 16,
    fontWeight: '700',
    color: RENKLER.ikincilYazi,
  },
  listeIcerik: {
    gap: 10,
    paddingBottom: 24,
  },
  satir: {
    minHeight: 60,
    backgroundColor: RENKLER.beyaz,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    borderLeftWidth: 6,
    borderLeftColor: RENKLER.disiKenar,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center',
    elevation: 1,
  },
  seciliSatir: {
    backgroundColor: RENKLER.disiArkaplan,
  },
  satirKupe: {
    fontSize: 19,
    fontWeight: '800',
    color: RENKLER.koyuYazi,
  },
  satirIsim: {
    fontSize: 16,
    color: RENKLER.ikincilYazi,
    marginTop: 2,
  },
  bosKutu: {
    padding: 24,
    alignItems: 'center',
  },
  bosYazi: {
    fontSize: 17,
    color: RENKLER.ikincilYazi,
    textAlign: 'center',
  },
  basili: {
    opacity: 0.75,
  },
});
