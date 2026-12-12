import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KupeGiris } from '@/components/KupeGiris';
import { TarihGiris } from '@/components/TarihGiris';
import { bildirimleriYenile } from '@/lib/bildirim';
import { kupeDogrula, kupeNoBirlestir } from '@/lib/kupe';
import {
  bugununIsoTarihi,
  gelecekTarihMi,
  gosterimToIso,
  isoToGosterim,
} from '@/lib/tarih';
import { BOYUTLAR, RENKLER } from '@/lib/tema';
import type { Cinsiyet, Hayvan } from '@/lib/tipler';
import { dogumKaydet } from '@/lib/veritabani';

interface DogumKaydetModalProps {
  gorunur: boolean;
  anne: Hayvan;
  tohumlamaId: number | null;
  onKaydedildi: () => void;
  onKapat: () => void;
}

/**
 * Bir ineğin doğumunu kaydeder: buzağıyı ekler, anneyi bağlar,
 * tohumlama sonucunu 'Doğurdu' yapar ve bildirimleri yeniler.
 */
export function DogumKaydetModal({
  gorunur,
  anne,
  tohumlamaId,
  onKaydedildi,
  onKapat,
}: DogumKaydetModalProps) {
  const db = useSQLiteContext();

  const [buzagiKupeRakamlar, setBuzagiKupeRakamlar] = useState('');
  const [buzagiIsim, setBuzagiIsim] = useState('');
  const [buzagiCinsiyet, setBuzagiCinsiyet] = useState<Cinsiyet>('Dişi');
  const [dogumTarihi, setDogumTarihi] = useState(() =>
    isoToGosterim(bugununIsoTarihi())
  );
  const [kaydediliyor, setKaydediliyor] = useState(false);

  // Modal her açıldığında formu temizle
  useEffect(() => {
    if (gorunur) {
      setBuzagiKupeRakamlar('');
      setBuzagiIsim('');
      setBuzagiCinsiyet('Dişi');
      setDogumTarihi(isoToGosterim(bugununIsoTarihi()));
    }
  }, [gorunur]);

  async function kaydet() {
    if (kaydediliyor) return;

    const kupeHatasi = kupeDogrula(buzagiKupeRakamlar);
    if (kupeHatasi) {
      Alert.alert('Eksik veya Hatalı Küpe', kupeHatasi);
      return;
    }

    const dogumIso = gosterimToIso(dogumTarihi);
    if (!dogumIso) {
      Alert.alert(
        'Geçersiz Tarih',
        'Doğum tarihini GG.AA.YYYY biçiminde geçerli bir tarih olarak yazın.'
      );
      return;
    }

    if (gelecekTarihMi(dogumIso)) {
      Alert.alert('Geçersiz Tarih', 'Doğum tarihi gelecekte olamaz.');
      return;
    }

    setKaydediliyor(true);
    try {
      const tamKupeNo = kupeNoBirlestir(buzagiKupeRakamlar);

      await dogumKaydet(db, {
        anneId: anne.id,
        tohumlamaId,
        buzagiKupeNo: tamKupeNo,
        buzagiIsim: buzagiIsim.trim() || null,
        buzagiCinsiyet,
        dogumTarihiIso: dogumIso,
        irk: anne.irk,
      });

      // Doğum tamamlandığı için bekleyen bildirimleri güncelle/iptal et
      await bildirimleriYenile(db, { izinIste: false });

      onKaydedildi();
      onKapat();
      Alert.alert(
        'Doğum Kaydedildi',
        `${tamKupeNo} buzağı olarak eklendi ve annesine bağlandı.`
      );
    } catch (hata) {
      const mesaj =
        hata instanceof Error ? hata.message : 'Doğum kaydedilemedi.';
      Alert.alert('Kayıt Hatası', mesaj);
    } finally {
      setKaydediliyor(false);
    }
  }

  return (
    <Modal visible={gorunur} animationType="slide" onRequestClose={onKapat}>
      <SafeAreaView style={stiller.ekran}>
        <View style={stiller.ustBar}>
          <Text style={stiller.baslik}>🐄 Doğum Kaydet</Text>
          <Pressable
            style={({ pressed }) => [stiller.kapatDugme, pressed && stiller.basili]}
            onPress={onKapat}
          >
            <Text style={stiller.kapatYazi}>Vazgeç</Text>
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={stiller.esnek}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={stiller.icerik}
            keyboardShouldPersistTaps="handled"
          >
            <View style={stiller.anneBilgiKutu}>
              <Text style={stiller.anneBilgiEtiket}>Anne</Text>
              <Text style={stiller.anneBilgiDeger}>
                🐄 {anne.kupe_no}
                {anne.isim ? ` (${anne.isim})` : ''}
              </Text>
            </View>

            <View style={stiller.alan}>
              <Text style={stiller.etiket}>Buzağı Küpe Numarası *</Text>
              <KupeGiris
                deger={buzagiKupeRakamlar}
                onDegis={setBuzagiKupeRakamlar}
              />
              <Text style={stiller.ipucu}>
                Buzağının kulak küpesindeki rakamları yazın (6–12 rakam).
              </Text>
            </View>

            <View style={stiller.alan}>
              <Text style={stiller.etiket}>Buzağı Cinsiyeti *</Text>
              <View style={stiller.ikiliSatir}>
                <Pressable
                  style={[
                    stiller.cinsiyetDugme,
                    buzagiCinsiyet === 'Dişi' && stiller.disiSecili,
                  ]}
                  onPress={() => setBuzagiCinsiyet('Dişi')}
                >
                  <Text
                    style={[
                      stiller.cinsiyetYazi,
                      buzagiCinsiyet === 'Dişi' && stiller.disiSeciliYazi,
                    ]}
                  >
                    🐄 Dişi
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    stiller.cinsiyetDugme,
                    buzagiCinsiyet === 'Erkek' && stiller.erkekSecili,
                  ]}
                  onPress={() => setBuzagiCinsiyet('Erkek')}
                >
                  <Text
                    style={[
                      stiller.cinsiyetYazi,
                      buzagiCinsiyet === 'Erkek' && stiller.erkekSeciliYazi,
                    ]}
                  >
                    🐂 Erkek
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={stiller.alan}>
              <Text style={stiller.etiket}>Doğum Tarihi *</Text>
              <TarihGiris
                deger={dogumTarihi}
                onDegis={setDogumTarihi}
                bugunDugmesiGoster
              />
            </View>

            <View style={stiller.alan}>
              <Text style={stiller.etiket}>Buzağı İsmi (isteğe bağlı)</Text>
              <TextInput
                style={stiller.giris}
                value={buzagiIsim}
                onChangeText={setBuzagiIsim}
                placeholder="Örnek: Pamuk"
                placeholderTextColor="#8d9991"
              />
            </View>

            <Pressable
              style={({ pressed }) => [
                stiller.kaydetDugme,
                (pressed || kaydediliyor) && stiller.basili,
              ]}
              onPress={kaydet}
              disabled={kaydediliyor}
            >
              <Text style={stiller.kaydetYazi}>
                {kaydediliyor ? 'Kaydediliyor...' : 'Doğumu ve Buzağıyı Kaydet'}
              </Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const stiller = StyleSheet.create({
  ekran: {
    flex: 1,
    backgroundColor: RENKLER.acikYesilArkaplan,
  },
  esnek: {
    flex: 1,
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
    fontWeight: '800',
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
    padding: 16,
    paddingBottom: 40,
    gap: 18,
  },
  anneBilgiKutu: {
    backgroundColor: RENKLER.beyaz,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    borderLeftWidth: 6,
    borderLeftColor: RENKLER.disiKenar,
    padding: 14,
    gap: 4,
  },
  anneBilgiEtiket: {
    fontSize: 14,
    fontWeight: '700',
    color: RENKLER.ikincilYazi,
  },
  anneBilgiDeger: {
    fontSize: 19,
    fontWeight: '800',
    color: RENKLER.koyuYazi,
  },
  alan: {
    gap: 8,
  },
  etiket: {
    fontSize: 17,
    fontWeight: '700',
    color: RENKLER.koyuYazi,
  },
  ipucu: {
    fontSize: 14,
    color: RENKLER.ikincilYazi,
  },
  ikiliSatir: {
    flexDirection: 'row',
    gap: 12,
  },
  cinsiyetDugme: {
    flex: 1,
    minHeight: 58,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    borderWidth: 2,
    borderColor: RENKLER.kenarGri,
    backgroundColor: RENKLER.beyaz,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disiSecili: {
    borderColor: RENKLER.disiKenar,
    backgroundColor: RENKLER.disiArkaplan,
  },
  erkekSecili: {
    borderColor: RENKLER.erkekKenar,
    backgroundColor: RENKLER.erkekArkaplan,
  },
  cinsiyetYazi: {
    fontSize: 19,
    fontWeight: '700',
    color: RENKLER.ikincilYazi,
  },
  disiSeciliYazi: {
    color: RENKLER.disiKenar,
  },
  erkekSeciliYazi: {
    color: RENKLER.erkekKenar,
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
  kaydetDugme: {
    marginTop: 8,
    minHeight: 58,
    borderRadius: BOYUTLAR.koseYuvarlaklik,
    backgroundColor: RENKLER.anaYesil,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  kaydetYazi: {
    color: RENKLER.beyaz,
    fontSize: 19,
    fontWeight: '800',
  },
  basili: {
    opacity: 0.75,
  },
});
