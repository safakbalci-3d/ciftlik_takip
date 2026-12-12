import { Stack } from 'expo-router';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { bildirimleriYenile } from '@/lib/bildirim';
import { RENKLER } from '@/lib/tema';
import { VERITABANI_ADI, veritabaniniHazirla } from '@/lib/veritabani';

/** Uygulama açıldığında planlı doğum bildirimlerini veritabanıyla eşler. */
function BildirimBaslatici() {
  const db = useSQLiteContext();

  useEffect(() => {
    bildirimleriYenile(db, { izinIste: true });
  }, [db]);

  return null;
}

export default function KokDuzen() {
  return (
    <SQLiteProvider databaseName={VERITABANI_ADI} onInit={veritabaniniHazirla}>
      <BildirimBaslatici />
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: RENKLER.anaYesil },
          headerTintColor: RENKLER.beyaz,
          headerTitleStyle: { fontWeight: '700', fontSize: 20 },
          contentStyle: { backgroundColor: RENKLER.acikYesilArkaplan },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Çiftlik Takip' }} />
        <Stack.Screen name="hayvan-form" options={{ title: 'Yeni Hayvan' }} />
        <Stack.Screen name="hayvan" options={{ title: 'Hayvan Detayı' }} />
        <Stack.Screen name="ayarlar" options={{ title: 'Ayarlar ve Yedek' }} />
      </Stack>
    </SQLiteProvider>
  );
}
