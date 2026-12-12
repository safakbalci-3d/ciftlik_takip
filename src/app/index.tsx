import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { isoToGosterim, kalanGunMetni } from '@/lib/tarih';
import { BOYUTLAR, RENKLER } from '@/lib/tema';
import type { HayvanListesiOgesi, YaklasanDogum } from '@/lib/tipler';
import { hayvanlariGetir, yaklasanDogumlariGetir } from '@/lib/veritabani';

export default function AnaSayfa() {
  const db = useSQLiteContext();
  const router = useRouter();

  const [arama, setArama] = useState('');
  const [hayvanlar, setHayvanlar] = useState<HayvanListesiOgesi[]>([]);
  const [yaklasanDogumlar, setYaklasanDogumlar] = useState<YaklasanDogum[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  const verileriYukle = useCallback(
    async (aramaMetni: string) => {
      try {
        const [liste, yaklasanlar] = await Promise.all([
          hayvanlariGetir(db, aramaMetni),
          yaklasanDogumlariGetir(db),
        ]);
        setHayvanlar(liste);
        setYaklasanDogumlar(yaklasanlar);
      } catch (hata) {
        const mesaj =
          hata instanceof Error ? hata.message : 'Veriler yüklenirken hata oluştu.';
        Alert.alert('Hata', mesaj);
      } finally {
        setYukleniyor(false);
      }
    },
    [db]
  );

  // Sayfaya her dönüldüğünde listeyi ve yaklaşan doğumları yenile
  useFocusEffect(
    useCallback(() => {
      verileriYukle(arama);
    }, [arama, verileriYukle])
  );

  // Arama metni değiştikçe listeyi filtrele
  useEffect(() => {
    verileriYukle(arama);
  }, [arama, verileriYukle]);

  const ustBolum = (
    <View style={stiller.ustBolum}>
      {/* 1. Yaklaşan Doğumlar kutusu */}
      <View style={stiller.yaklasanKutu}>
        <View style={stiller.yaklasanBaslikSatir}>
          <Text style={stiller.yaklasanBaslik}>🐄 Yaklaşan Doğumlar (30 gün)</Text>
          {yaklasanDogumlar.length > 0 && (
            <View style={stiller.sayiRozet}>
              <Text style={stiller.sayiRozetYazi}>{yaklasanDogumlar.length}</Text>
            </View>
          )}
        </View>

        {yaklasanDogumlar.length === 0 ? (
          <Text style={stiller.yaklasanBos}>30 gün içinde beklenen doğum yok.</Text>
        ) : (
          <View style={stiller.yaklasanListe}>
            {yaklasanDogumlar.map((dogum) => {
              const acil = dogum.kalanGun <= 7;
              return (
                <Pressable
                  key={dogum.hayvanId}
                  style={({ pressed }) => [
                    stiller.yaklasanSatir,
                    acil && stiller.yaklasanSatirAcil,
                    pressed && stiller.basili,
                  ]}
                  onPress={() =>
                    router.push({
                      pathname: '/hayvan',
                      params: { id: String(dogum.hayvanId) },
                    })
                  }
                >
                  <View style={stiller.yaklasanSol}>
                    <Text style={stiller.yaklasanKupe}>
                      {dogum.kupeNo}
                      {dogum.isim ? ` (${dogum.isim})` : ''}
                    </Text>
                    <Text style={stiller.yaklasanTarih}>
                      Tahmini doğum: {isoToGosterim(dogum.tahminiDogumTarihi)}
                    </Text>
                  </View>
                  <View
                    style={[
                      stiller.kalanRozet,
                      acil && stiller.kalanRozetAcil,
                    ]}
                  >
                    <Text style={stiller.kalanRozetYazi}>
                      {kalanGunMetni(dogum.kalanGun)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {/* 2. Arama kutusu */}
      <View style={stiller.aramaSatir}>
        <TextInput
          style={stiller.aramaGiris}
          value={arama}
          onChangeText={setArama}
          placeholder="Küpe numarası veya isim ara..."
          placeholderTextColor="#75857a"
          returnKeyType="search"
        />
        {arama.length > 0 && (
          <Pressable
            style={({ pressed }) => [stiller.temizleDugme, pressed && stiller.basili]}
            onPress={() => setArama('')}
          >
            <Text style={stiller.temizleYazi}>✕</Text>
          </Pressable>
        )}
      </View>

      <Text style={stiller.listeBaslik}>
        Hayvanlar ({hayvanlar.length})
      </Text>
    </View>
  );

  return (
    <View style={stiller.ekran}>
      <Stack.Screen
        options={{
          title: 'Çiftlik Takip',
          headerRight: () => (
            <Pressable
              style={({ pressed }) => [stiller.ayarDugme, pressed && stiller.basili]}
              onPress={() => router.push('/ayarlar')}
            >
              <Text style={stiller.ayarDugmeYazi}>⚙️ Ayarlar</Text>
            </Pressable>
          ),
        }}
      />

      <FlatList
        data={hayvanlar}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={ustBolum}
        contentContainerStyle={stiller.listeIcerik}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          !yukleniyor ? (
            <View style={stiller.bosKutu}>
              <Text style={stiller.bosBaslik}>
                {arama.trim()
                  ? 'Aramaya uygun hayvan bulunamadı.'
                  : 'Henüz kayıtlı hayvan yok.'}
              </Text>
              {!arama.trim() && (
                <Text style={stiller.bosAciklama}>
                  Sağ alttaki "+ Yeni Hayvan" düğmesine basarak ilk hayvanınızı kaydedin.
                </Text>
              )}
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const disiMi = item.cinsiyet === 'Dişi';
          return (
            <Pressable
              style={({ pressed }) => [
                stiller.kart,
                disiMi ? stiller.disiKart : stiller.erkekKart,
                pressed && stiller.basili,
              ]}
              onPress={() =>
                router.push({
                  pathname: '/hayvan',
                  params: { id: String(item.id) },
                })
              }
            >
              <View style={stiller.kartUst}>
                <Text style={stiller.kartKupe}>
                  {disiMi ? '🐄' : '🐂'} {item.kupe_no}
                </Text>
                <View style={stiller.rozetler}>
                  <View
                    style={[
                      stiller.cinsiyetRozet,
                      disiMi ? stiller.disiRozet : stiller.erkekRozet,
                    ]}
                  >
                    <Text
                      style={[
                        stiller.cinsiyetYazi,
                        disiMi ? stiller.disiYazi : stiller.erkekYazi,
                      ]}
                    >
                      {item.cinsiyet}
                    </Text>
                  </View>
                  {item.durum !== 'Aktif' && (
                    <View style={stiller.durumRozet}>
                      <Text style={stiller.durumYazi}>{item.durum}</Text>
                    </View>
                  )}
                </View>
              </View>

              {item.isim ? (
                <Text style={stiller.kartIsim}>{item.isim}</Text>
              ) : null}

              {item.anne_kupe_no ? (
                <Text style={stiller.kartAnne}>
                  Anne: {item.anne_kupe_no}
                  {item.anne_isim ? ` (${item.anne_isim})` : ''}
                </Text>
              ) : null}
            </Pressable>
          );
        }}
      />

      {/* Sağ altta sabit Yeni Hayvan düğmesi */}
      <Pressable
        style={({ pressed }) => [stiller.ekleDugme, pressed && stiller.basili]}
        onPress={() => router.push('/hayvan-form')}
      >
        <Text style={stiller.ekleDugmeYazi}>+ Yeni Hayvan</Text>
      </Pressable>
    </View>
  );
}

const stiller = StyleSheet.create({
  ekran: {
    flex: 1,
    backgroundColor: RENKLER.acikYesilArkaplan,
  },
  ayarDugme: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: RENKLER.koyuYesil,
    minHeight: 40,
    justifyContent: 'center',
  },
  ayarDugmeYazi: {
    color: RENKLER.beyaz,
    fontSize: 15,
    fontWeight: '700',
  },
  listeIcerik: {
    padding: 16,
    paddingBottom: 96,
    gap: 12,
  },
  ustBolum: {
    gap: 14,
    marginBottom: 4,
  },
  yaklasanKutu: {
    backgroundColor: RENKLER.uyariArkaplan,
    borderWidth: 2,
    borderColor: RENKLER.uyariTuruncu,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    padding: 14,
    gap: 10,
  },
  yaklasanBaslikSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  yaklasanBaslik: {
    fontSize: 18,
    fontWeight: '800',
    color: RENKLER.uyariTuruncu,
  },
  sayiRozet: {
    backgroundColor: RENKLER.uyariTuruncu,
    borderRadius: 14,
    minWidth: 28,
    height: 28,
    paddingHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sayiRozetYazi: {
    color: RENKLER.beyaz,
    fontWeight: '800',
    fontSize: 15,
  },
  yaklasanBos: {
    fontSize: 16,
    color: RENKLER.ikincilYazi,
  },
  yaklasanListe: {
    gap: 8,
  },
  yaklasanSatir: {
    minHeight: 58,
    backgroundColor: RENKLER.beyaz,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: RENKLER.uyariKenar,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  yaklasanSatirAcil: {
    borderColor: RENKLER.hataKirmizi,
    backgroundColor: '#fff8f6',
  },
  yaklasanSol: {
    flex: 1,
  },
  yaklasanKupe: {
    fontSize: 17,
    fontWeight: '800',
    color: RENKLER.koyuYazi,
  },
  yaklasanTarih: {
    fontSize: 14,
    color: RENKLER.ikincilYazi,
    marginTop: 2,
  },
  kalanRozet: {
    backgroundColor: RENKLER.uyariTuruncu,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  kalanRozetAcil: {
    backgroundColor: RENKLER.hataKirmizi,
  },
  kalanRozetYazi: {
    color: RENKLER.beyaz,
    fontSize: 14,
    fontWeight: '800',
  },
  aramaSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: RENKLER.beyaz,
    borderWidth: 1.5,
    borderColor: RENKLER.anaYesil,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    minHeight: BOYUTLAR.dokunmaAlani,
    paddingHorizontal: 12,
  },
  aramaGiris: {
    flex: 1,
    fontSize: 18,
    color: RENKLER.koyuYazi,
    paddingVertical: 10,
  },
  temizleDugme: {
    minWidth: 40,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  temizleYazi: {
    fontSize: 18,
    fontWeight: '700',
    color: RENKLER.ikincilYazi,
  },
  listeBaslik: {
    fontSize: 17,
    fontWeight: '700',
    color: RENKLER.koyuYesil,
  },
  kart: {
    backgroundColor: RENKLER.beyaz,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    borderLeftWidth: 7,
    padding: 14,
    gap: 6,
    elevation: 2,
  },
  disiKart: {
    borderLeftColor: RENKLER.disiKenar,
  },
  erkekKart: {
    borderLeftColor: RENKLER.erkekKenar,
  },
  kartUst: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  kartKupe: {
    fontSize: 20,
    fontWeight: '800',
    color: RENKLER.koyuYazi,
  },
  rozetler: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  cinsiyetRozet: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  disiRozet: {
    backgroundColor: RENKLER.disiArkaplan,
  },
  erkekRozet: {
    backgroundColor: RENKLER.erkekArkaplan,
  },
  cinsiyetYazi: {
    fontSize: 14,
    fontWeight: '700',
  },
  disiYazi: {
    color: RENKLER.disiKenar,
  },
  erkekYazi: {
    color: RENKLER.erkekKenar,
  },
  durumRozet: {
    backgroundColor: '#eceff1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  durumYazi: {
    fontSize: 13,
    fontWeight: '700',
    color: RENKLER.ikincilYazi,
  },
  kartIsim: {
    fontSize: 18,
    fontWeight: '600',
    color: RENKLER.koyuYazi,
  },
  kartAnne: {
    fontSize: 15,
    color: RENKLER.ikincilYazi,
  },
  bosKutu: {
    backgroundColor: RENKLER.beyaz,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: RENKLER.kenarGri,
  },
  bosBaslik: {
    fontSize: 18,
    fontWeight: '700',
    color: RENKLER.koyuYazi,
    textAlign: 'center',
  },
  bosAciklama: {
    fontSize: 16,
    color: RENKLER.ikincilYazi,
    textAlign: 'center',
  },
  ekleDugme: {
    position: 'absolute',
    right: 18,
    bottom: 22,
    minHeight: 58,
    paddingHorizontal: 22,
    borderRadius: 30,
    backgroundColor: RENKLER.anaYesil,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
  },
  ekleDugmeYazi: {
    color: RENKLER.beyaz,
    fontSize: 19,
    fontWeight: '800',
  },
  basili: {
    opacity: 0.75,
  },
});
