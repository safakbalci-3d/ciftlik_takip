import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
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
import { AnneSeciciModal } from '@/components/AnneSeciciModal';
import { KupeGiris } from '@/components/KupeGiris';
import { TarihGiris } from '@/components/TarihGiris';
import { bildirimleriYenile } from '@/lib/bildirim';
import {
  kupeDogrula,
  kupeNoBirlestir,
  kupeRakamlariniAyir,
} from '@/lib/kupe';
import { gelecekTarihMi, gosterimToIso, isoToGosterim } from '@/lib/tarih';
import { BOYUTLAR, RENKLER } from '@/lib/tema';
import type { Cinsiyet, Hayvan, HayvanDurumu } from '@/lib/tipler';
import {
  disiHayvanlariGetir,
  hayvanEkle,
  hayvanGetir,
  hayvanGuncelle,
  kupeIleHayvanGetir,
} from '@/lib/veritabani';

const DURUMLAR: HayvanDurumu[] = ['Aktif', 'Satıldı', 'Öldü'];

export default function HayvanFormSayfasi() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const duzenlemeId = id ? Number(id) : undefined;
  const duzenlemeModu = duzenlemeId !== undefined && !Number.isNaN(duzenlemeId);

  const [kupeRakamlar, setKupeRakamlar] = useState('');
  const [isim, setIsim] = useState('');
  const [cinsiyet, setCinsiyet] = useState<Cinsiyet>('Dişi');
  const [dogumTarihi, setDogumTarihi] = useState('');
  const [anneKupeRakamlar, setAnneKupeRakamlar] = useState('');
  const [seciliAnneId, setSeciliAnneId] = useState<number | null>(null);
  const [irk, setIrk] = useState('');
  const [durum, setDurum] = useState<HayvanDurumu>('Aktif');
  const [notMetni, setNotMetni] = useState('');

  const [disiler, setDisiler] = useState<Hayvan[]>([]);
  const [anneModalAcik, setAnneModalAcik] = useState(false);
  const [kaydediliyor, setKaydediliyor] = useState(false);

  useEffect(() => {
    async function yukle() {
      try {
        const disiListesi = await disiHayvanlariGetir(db, duzenlemeId);
        setDisiler(disiListesi);

        if (duzenlemeModu && duzenlemeId !== undefined) {
          const mevcut = await hayvanGetir(db, duzenlemeId);
          if (!mevcut) {
            Alert.alert('Hata', 'Düzenlenecek hayvan bulunamadı.');
            router.back();
            return;
          }

          setKupeRakamlar(kupeRakamlariniAyir(mevcut.kupe_no));
          setIsim(mevcut.isim ?? '');
          setCinsiyet(mevcut.cinsiyet);
          setDogumTarihi(isoToGosterim(mevcut.dogum_tarihi));
          setIrk(mevcut.irk ?? '');
          setDurum(mevcut.durum);
          setNotMetni(mevcut.not_metni ?? '');
          setSeciliAnneId(mevcut.anne_id);

          if (mevcut.anne_id !== null) {
            const anne = await hayvanGetir(db, mevcut.anne_id);
            if (anne) {
              setAnneKupeRakamlar(kupeRakamlariniAyir(anne.kupe_no));
            }
          }
        }
      } catch (hata) {
        const mesaj =
          hata instanceof Error ? hata.message : 'Bilgiler yüklenemedi.';
        Alert.alert('Hata', mesaj);
      }
    }

    yukle();
  }, [db, duzenlemeId, duzenlemeModu, router]);

  function anneSecildi(anne: Hayvan | null) {
    if (!anne) {
      setSeciliAnneId(null);
      setAnneKupeRakamlar('');
      return;
    }
    setSeciliAnneId(anne.id);
    setAnneKupeRakamlar(kupeRakamlariniAyir(anne.kupe_no));
  }

  function anneKupeDegisti(rakamlar: string) {
    setAnneKupeRakamlar(rakamlar);
    // Elle değiştirilirse kaydetme anında tekrar aranacak
    setSeciliAnneId(null);
  }

  async function kaydet() {
    if (kaydediliyor) return;

    // 1. Küpe doğrulaması
    const kupeHatasi = kupeDogrula(kupeRakamlar);
    if (kupeHatasi) {
      Alert.alert('Eksik veya Hatalı Küpe', kupeHatasi);
      return;
    }
    const tamKupeNo = kupeNoBirlestir(kupeRakamlar);

    // 2. Doğum tarihi doğrulaması (isteğe bağlı alan)
    let dogumIso: string | null = null;
    if (dogumTarihi.trim().length > 0) {
      dogumIso = gosterimToIso(dogumTarihi);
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
    }

    // 3. Anne doğrulaması (isteğe bağlı alan)
    let cozumlenmisAnneId: number | null = null;
    if (anneKupeRakamlar.trim().length > 0) {
      const anneKupeNo = kupeNoBirlestir(anneKupeRakamlar);
      const anneKaydi = await kupeIleHayvanGetir(db, anneKupeNo);

      if (!anneKaydi || anneKaydi.cinsiyet !== 'Dişi') {
        Alert.alert('Anne Bulunamadı', 'Anne bulunamadı, önce anneyi kaydet.');
        return;
      }
      if (duzenlemeModu && anneKaydi.id === duzenlemeId) {
        Alert.alert('Geçersiz Anne', 'Bir hayvan kendisinin annesi olamaz.');
        return;
      }
      cozumlenmisAnneId = anneKaydi.id;
    }

    setKaydediliyor(true);
    try {
      const veri = {
        kupeNo: tamKupeNo,
        isim: isim.trim() || null,
        cinsiyet,
        dogumTarihi: dogumIso,
        anneId: cozumlenmisAnneId,
        irk: irk.trim() || null,
        durum: duzenlemeModu ? durum : ('Aktif' as HayvanDurumu),
        notMetni: notMetni.trim() || null,
      };

      if (duzenlemeModu && duzenlemeId !== undefined) {
        await hayvanGuncelle(db, duzenlemeId, veri);
        await bildirimleriYenile(db, { izinIste: false });
      } else {
        await hayvanEkle(db, veri);
      }

      router.back();
    } catch (hata) {
      const mesaj =
        hata instanceof Error ? hata.message : 'Hayvan kaydedilemedi.';
      Alert.alert('Kayıt Hatası', mesaj);
    } finally {
      setKaydediliyor(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={stiller.ekran}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen
        options={{
          title: duzenlemeModu ? 'Hayvanı Düzenle' : 'Yeni Hayvan',
        }}
      />

      <ScrollView
        contentContainerStyle={stiller.formIcerik}
        keyboardShouldPersistTaps="handled"
      >
        {/* Küpe Numarası */}
        <View style={stiller.alan}>
          <Text style={stiller.etiket}>Kulak Küpe Numarası *</Text>
          <KupeGiris deger={kupeRakamlar} onDegis={setKupeRakamlar} />
          <Text style={stiller.ipucu}>
            Sadece rakamları yazın (en az 6, en çok 12 rakam).
          </Text>
        </View>

        {/* İsim */}
        <View style={stiller.alan}>
          <Text style={stiller.etiket}>İsim (isteğe bağlı)</Text>
          <TextInput
            style={stiller.giris}
            value={isim}
            onChangeText={setIsim}
            placeholder="Örnek: Sarıkız"
            placeholderTextColor="#8d9991"
          />
        </View>

        {/* Cinsiyet */}
        <View style={stiller.alan}>
          <Text style={stiller.etiket}>Cinsiyet *</Text>
          <View style={stiller.ikiliSatir}>
            <Pressable
              style={[
                stiller.cinsiyetDugme,
                cinsiyet === 'Dişi' && stiller.disiSecili,
              ]}
              onPress={() => setCinsiyet('Dişi')}
            >
              <Text
                style={[
                  stiller.cinsiyetDugmeYazi,
                  cinsiyet === 'Dişi' && stiller.disiSeciliYazi,
                ]}
              >
                🐄 Dişi
              </Text>
            </Pressable>

            <Pressable
              style={[
                stiller.cinsiyetDugme,
                cinsiyet === 'Erkek' && stiller.erkekSecili,
              ]}
              onPress={() => setCinsiyet('Erkek')}
            >
              <Text
                style={[
                  stiller.cinsiyetDugmeYazi,
                  cinsiyet === 'Erkek' && stiller.erkekSeciliYazi,
                ]}
              >
                🐂 Erkek
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Doğum Tarihi */}
        <View style={stiller.alan}>
          <Text style={stiller.etiket}>Doğum Tarihi (isteğe bağlı)</Text>
          <TarihGiris
            deger={dogumTarihi}
            onDegis={setDogumTarihi}
            bugunDugmesiGoster
          />
        </View>

        {/* Anne Seçimi */}
        <View style={stiller.alan}>
          <View style={stiller.anneBaslikSatir}>
            <Text style={stiller.etiket}>Anne Küpe Numarası</Text>
            <Pressable
              style={({ pressed }) => [
                stiller.listedenSecDugme,
                pressed && stiller.basili,
              ]}
              onPress={() => setAnneModalAcik(true)}
            >
              <Text style={stiller.listedenSecYazi}>Listeden Seç</Text>
            </Pressable>
          </View>
          <KupeGiris
            deger={anneKupeRakamlar}
            onDegis={anneKupeDegisti}
            yerTutucu="İsteğe bağlı"
          />
          <Text style={stiller.ipucu}>
            Kayıtlı bir dişi hayvan seçin veya küpe rakamlarını yazın.
          </Text>
        </View>

        {/* Irk */}
        <View style={stiller.alan}>
          <Text style={stiller.etiket}>Irk (isteğe bağlı)</Text>
          <TextInput
            style={stiller.giris}
            value={irk}
            onChangeText={setIrk}
            placeholder="Örnek: Holştayn, Simental, Montofon"
            placeholderTextColor="#8d9991"
          />
        </View>

        {/* Durum (sadece düzenleme modunda) */}
        {duzenlemeModu && (
          <View style={stiller.alan}>
            <Text style={stiller.etiket}>Durum</Text>
            <View style={stiller.ucluSatir}>
              {DURUMLAR.map((secenek) => {
                const secili = durum === secenek;
                return (
                  <Pressable
                    key={secenek}
                    style={[
                      stiller.durumDugme,
                      secili && stiller.durumDugmeSecili,
                    ]}
                    onPress={() => setDurum(secenek)}
                  >
                    <Text
                      style={[
                        stiller.durumDugmeYazi,
                        secili && stiller.durumDugmeSeciliYazi,
                      ]}
                    >
                      {secenek}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Not */}
        <View style={stiller.alan}>
          <Text style={stiller.etiket}>Not (isteğe bağlı)</Text>
          <TextInput
            style={[stiller.giris, stiller.cokSatirli]}
            value={notMetni}
            onChangeText={setNotMetni}
            placeholder="Aşı, sağlık veya diğer notlar..."
            placeholderTextColor="#8d9991"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>

        {/* Kaydet Düğmesi */}
        <Pressable
          style={({ pressed }) => [
            stiller.kaydetDugme,
            (pressed || kaydediliyor) && stiller.basili,
          ]}
          onPress={kaydet}
          disabled={kaydediliyor}
        >
          <Text style={stiller.kaydetYazi}>
            {kaydediliyor
              ? 'Kaydediliyor...'
              : duzenlemeModu
                ? 'Değişiklikleri Kaydet'
                : 'Hayvanı Kaydet'}
          </Text>
        </Pressable>
      </ScrollView>

      <AnneSeciciModal
        gorunur={anneModalAcik}
        disiler={disiler}
        seciliAnneId={seciliAnneId}
        onSec={anneSecildi}
        onKapat={() => setAnneModalAcik(false)}
      />
    </KeyboardAvoidingView>
  );
}

const stiller = StyleSheet.create({
  ekran: {
    flex: 1,
    backgroundColor: RENKLER.acikYesilArkaplan,
  },
  formIcerik: {
    padding: 16,
    paddingBottom: 40,
    gap: 18,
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
  cokSatirli: {
    minHeight: 96,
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
  cinsiyetDugmeYazi: {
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
  anneBaslikSatir: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listedenSecDugme: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: RENKLER.anaYesil,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listedenSecYazi: {
    color: RENKLER.beyaz,
    fontSize: 15,
    fontWeight: '700',
  },
  ucluSatir: {
    flexDirection: 'row',
    gap: 8,
  },
  durumDugme: {
    flex: 1,
    minHeight: BOYUTLAR.dokunmaAlani,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: RENKLER.kenarGri,
    backgroundColor: RENKLER.beyaz,
    justifyContent: 'center',
    alignItems: 'center',
  },
  durumDugmeSecili: {
    borderColor: RENKLER.anaYesil,
    backgroundColor: RENKLER.anaYesil,
  },
  durumDugmeYazi: {
    fontSize: 16,
    fontWeight: '700',
    color: RENKLER.koyuYazi,
  },
  durumDugmeSeciliYazi: {
    color: RENKLER.beyaz,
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
    fontSize: 20,
    fontWeight: '800',
  },
  basili: {
    opacity: 0.75,
  },
});
