# 03. Bildirimler, Yedekleme ve Yayın

## Bildirimler

Yerel bildirim kullanılır, sunucu ve push yoktur.

**Önce resmi belgeyi oku:** https://docs.expo.dev/versions/latest/sdk/notifications/

### Bilinen sorunlar (araştırıldı)

- Android'de Expo Go'da **push** bildirimi SDK 53'ten beri yok, **yerel** bildirim belgeye göre çalışıyor.
- Ama pratikte bildirilenler: SDK 57'de `expo-notifications` içe aktarılınca Expo Go (Android) çöküyor (`ExpoTopicSubscriptionModule` bulunamadı, expo/expo#52175). SDK 58'de Android'de kanal işlemleri hata veriyor (expo/expo#53907).
- **Sonuç:** Bildirimleri **development build** (`expo-dev-client`) veya **preview build** ile test et. Expo Go'ya güvenme.
- `expo-notifications` 58, içe aktarılınca varsayılan bir "göster" davranışı kurabiliyor. Bu yüzden `setNotificationHandler` ile davranışı kendin açıkça belirle.

### Tasarım (basit ve sağlam)

Tek bir fonksiyon: **`bildirimleriYenile()`** (`src/lib/bildirim.ts`)

1. Bildirim iznini kontrol et, yoksa iste (Android 13+ için gerekli). Android'de önce kanal oluştur, çünkü Android 13+'ta izin penceresi kanal olmadan çıkmayabilir.
2. Tüm planlanmış bildirimleri iptal et (`cancelAllScheduledNotificationsAsync`).
3. Veritabanından, en son tohumlaması `Bekliyor` veya `Gebe` olan tüm dişileri oku.
4. Her biri için doğum tarihine **15, 7 ve 1 gün kala, saat 08:00** için `DATE` tetikleyicili bildirim planla. **Geçmişte kalan** zamanları planlama.
5. Doğum günü (0. gün) için de "Bugün doğum bekleniyor" bildirimi ekle.

Bu fonksiyonu şu anlarda çağır: uygulama açılışında, tohumlama eklenince/silinince/sonucu değişince, doğum kaydedilince, hayvan silinince, ayarlardaki saat/gün değişince.

Böylece tek tek bildirim iptal etmekle uğraşılmaz ve veri her zaman bildirimlerle uyumlu kalır.

### Bildirim metni örneği

- Başlık: `🐄 Doğum yaklaşıyor`
- Metin: `TR123456 (Sarıkız) için tahmini doğuma 7 gün kaldı (15.12.2026).`

### Android ayrıntıları

- Kanal: `dogum` adlı, önem düzeyi yüksek.
- Tam saatinde bildirim için Android 12+ `SCHEDULE_EXACT_ALARM` gerekir ve Android 14+'ta varsayılan kapalıdır. **Doğum bildirimi için dakikasına tam saat şart değil**, 08:00 civarı gelmesi yeterli. Bu yüzden özel izin isteme, bildirimin birkaç dakika kayabileceğini kullanıcıya not olarak yaz.
- Telefonun pil tasarrufu bazı üreticilerde (Xiaomi, Huawei vb.) bildirimleri geciktirebilir. Ayarlar sayfasına kısa bir ipucu ekle: "Bildirim gelmezse uygulama için pil tasarrufunu kapat."

### Test

- Geliştirme sırasında kısa bir **"Test bildirimi gönder (10 sn sonra)"** düğmesi ekle (sadece ayarlar sayfasında, sürüm alırken kaldırılabilir).
- Telefonda gerçekten bildirimin geldiğini kullanıcıya gösterterek doğrula.

## Yedekleme ve geri yükleme

- **Dışa aktar:** Tüm tablolar tek bir **JSON** dosyasına yazılır (`ciftlik-takip-yedek-YYYY-MM-DD.json`), `expo-file-system` ve `expo-sharing` ile paylaşım menüsü açılır (WhatsApp, Drive, e-posta). Dosyada sürüm numarası olsun.
- **İçe aktar:** `expo-document-picker` ile dosya seçilir, **şema ve sürüm doğrulanır**, onay penceresi ("Mevcut kayıtların üzerine yazılacak") gösterilir, sonra tek bir **transaction** içinde yüklenir. Hata olursa hiçbir şey değişmez.
- İçe aktarmadan sonra `bildirimleriYenile()` çağrılır.

## Yayın (babanın telefonuna kurulum)

- `eas.json` içinde iki profil:
  - `development`: test için, `expo-dev-client` ile.
  - `preview`: **APK**, bilgisayara bağlanmadan çalışır, babanın telefonuna kurulur. `android.buildType: "apk"`.
- Komut: `npx eas-cli@latest build --profile preview --platform android` (**kullanıcı çalıştırır**).
- Kurulum: Expo hesabındaki derleme sayfasından APK indirilir. Android "bilinmeyen kaynak" ve Play Protect uyarısı verebilir. Kendi uygulama olduğu için yine de yüklenir.
- Her derlemeden önce `app.json` içinde sürümü ve `android.versionCode` değerini artır.
- Babanın telefonuna kurulumdan **önce** yedekleme özelliğinin çalıştığı doğrulanmalı. Veri yalnızca telefonda duruyor.
- Keystore (imza anahtarı) Expo tarafından saklanır. Uygulama paket adı (`com.safakbalci.ciftliktakip`) sonradan **değiştirilmez**, değişirse eski uygulama güncellenmez.
