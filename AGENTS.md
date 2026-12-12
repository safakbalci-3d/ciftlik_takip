# Çiftlik Takip: Ajan Talimatları

Bu dosyayı önce oku. Ayrıntılar `docs/` klasöründeki dosyalarda. Projeyi **sıfırdan** kuracaksın.

## Proje nedir?

Çiftçi bir babanın büyükbaş hayvanlarını takip etmesi için Android uygulaması:

- Hayvanlar **kulak küpe numarasıyla** (TR + rakamlar, örneğin TR123456) kaydedilir.
- Her hayvanın annesi, buzağıları, tohumlama kayıtları tutulur.
- Doğumu yaklaşan inekler **ana sayfada** görünür ve **bildirim** gelir.
- Veriler telefonda durur. İnternet, hesap ve sunucu yoktur.

## Kullanıcı hakkında

- Kullanıcı öğrenci, amacı **çalışan bir uygulama** elde etmek. Kodu satır satır açıklama, kısa tut.
- Kodu **Türkçe** yorumla (kısa), değişken ve fonksiyon adlarını Türkçe ve sade seç (`hayvanlar`, `kaydet`, `dogumTarihi`).
- Her adımın sonunda 2-3 cümleyle ne yaptığını ve **telefonda nasıl deneyeceğini** yaz. Başka açıklama yapma, kullanıcı sorarsa açıkla.
- Karmaşık ama gizli kısayollar yerine okunabilir kod yaz, kullanıcı seneye bu kodu okuyacak.

## Teknoloji (değiştirme)

- Expo + React Native + **TypeScript**, `expo-router` (dosya tabanlı sayfalar)
- Kaynak kod `src/` altında: `src/app` (sayfalar), `src/components`, `src/lib`
- Veritabanı: `expo-sqlite` (`SQLiteProvider`)
- Bildirim: `expo-notifications` (yalnızca **yerel** bildirim)
- Hedef platform: **Android** (iPhone gerekmiyor)
- Proje adı ve klasör: `ciftlik_takip`, uygulamada görünen ad: `Çiftlik Takip`, Android paket adı: `com.safakbalci.ciftliktakip`. Eski bir `soy-takip` projesi var, **onunla karıştırma**: yeni bir Expo/EAS projesi oluştur, eski paket adını kullanma.
- Expo SDK sürümünü kurulum anında resmi belgeden (docs.expo.dev) kontrol et ve güncel olanı kullan.

## Çalışma kuralları

1. Adımları `docs/04-adim-plani.md` sırasıyla yap. Adımlar arasında **durma**, ama şu noktalarda dur ve kullanıcıdan telefonda denemesini iste: Adım 3 sonu, Adım 5 (bildirim derlemesi), Adım 8 (yayın). Dur dediğim yerlerde kullanıcının yapması gereken şeyi (komut, kurulum) net yaz.
2. Her adım sonunda anlamlı bir `git commit` mesajı öner. Kullanıcı istemeden `git push` yapma.
3. **Gizli anahtar, parola, token koda yazılmaz.** Bu uygulamanın hiçbir API anahtarına ihtiyacı yok. `.gitignore` içinde `.env` ve `.env.*` (`!.env.example` hariç) bulunsun.
4. **`eas build` komutunu kullanıcıya sormadan çalıştırma.** Ücretsiz plan aylık derleme hakkı sınırlı ve sıra uzun. Sadece komutu ve ne işe yaradığını anlat.
5. `npm install`, `npx expo install` dışındaki terminal komutlarını çalıştırmadan önce ne yapacağını söyle.
6. Veritabanı şemasını değiştirirsen mevcut kayıtları **bozmayan** bir geçiş yaz (`PRAGMA user_version` ile sürüm takibi).
7. Kullanıcı verisini asla sessizce silme. Silme işlemleri onay ister.
8. Ekranlarda **büyük dokunma alanları** ve yüksek kontrast kullan. Uygulamayı kullanacak kişi çiftçi, ahırda, kirli elle kullanabilir.
9. Tüm arayüz metinleri **Türkçe**.
10. Emin olmadığın bir Expo/React Native API'si için tahmin yürütme, resmi belgeye bak.

## Test

- Kullanıcı kodu telefonda dener. Bildirimler **Expo Go'da güvenilir çalışmıyor** (Android'de SDK 57'de `expo-notifications` içe aktarılınca çökme, SDK 58'de kanal hataları bildirildi). Bildirim adımında development veya preview build gerekir.
- Tarih hesapları (`src/lib/tarih.ts`) saf fonksiyonlardır. Mümkünse kısa birim testleri yaz ve sonucu kullanıcıya göster (örnek: `10.03.2026` + 280 gün = `15.12.2026`).
