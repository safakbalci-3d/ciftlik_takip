# Çiftlik Takip

Büyükbaş hayvanların kulak küpesi, soy bağı, tohumlama ve doğum takibi için **internetsiz çalışan Android uygulaması**.

## Özellikler

- **Küpe Numarası ile Kayıt:** `TR` öneki sabit, sayısal klavye ve benzersizlik kontrolü (`src/lib/kupe.ts` içinde 6–12 rakam kuralı kolayca düzenlenebilir).
- **Anne – Buzağı Soy Bağlantısı:** Dişi hayvanlar arasından anne seçimi; anne detayında buzağı listesi, buzağı detayında anne bağlantısı. Anne silinirse buzağılar silinmez.
- **Tohumlama ve Doğum Takibi:** Tohumlama + 280 gün hesabıyla tahmini doğum tarihi, kalan/geciken gün bilgisi ve ana sayfada **Yaklaşan Doğumlar (≤ 30 gün)** listesi.
- **Tek Dokunuşla Doğum Kaydı:** Buzağıyı anneye bağlayarak ekler, tohumlamayı `Doğurdu` yapar ve bekleyen bildirimleri günceller.
- **Yerel Bildirimler:** İnternet ve sunucu olmadan telefon üzerinden doğum hatırlatmaları (varsayılan: 15, 7, 1 gün kala ve doğum günü, saat 08:00). Ayarlardan saat, gün ve isteğe bağlı ek hatırlatmalar (21. gün kızgınlık, 40. gün gebelik muayenesi, 60 gün kala kuruya çıkarma) düzenlenebilir.
- **JSON Yedekleme ve Geri Yükleme:** Tüm veriler `ciftlik-takip-yedek-YYYY-MM-DD.json` dosyası olarak WhatsApp, Drive veya e-posta ile paylaşılabilir ve başka bir telefonda geri yüklenebilir.

## Geliştirme ve Test

```powershell
npm install
npm test              # Tarih ve yedek doğrulama birim testleri
npx tsc --noEmit      # TypeScript tip kontrolü
npx expo start --dev-client
```

> **Not:** Windows PowerShell'de `npx` script izni hatası verirse `npx.cmd` kullanabilir veya bir defalık `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` çalıştırabilirsiniz.

## Preview APK Derleme ve Telefona Kurulum

Bilgisayara bağlı olmadan çalışan kurulum dosyası (APK) üretmek için:

```powershell
npx eas-cli@latest build --profile preview --platform android
```

1. Derleme bittiğinde Expo panelinden oluşan `.apk` dosyasını Android telefona indirip kurun. *(Android "bilinmeyen kaynak" veya Play Protect uyarısı verirse kendi uygulamanız olduğu için "Yine de yükle" seçin.)*
2. Uygulamayı açtığınızda bildirim iznini onaylayın.
3. Xiaomi, Huawei veya Samsung cihazlarda arka plan bildirimlerinin gecikmemesi için: **Telefon Ayarları → Uygulamalar → Çiftlik Takip → Pil → Kısıtlama yok**.
4. **Önemli:** Yeni bir APK derlemesinden önce `app.json` içindeki `version` ve `android.versionCode` değerlerini artırın. `android.package` (`com.safakbalci.ciftliktakip`) değerini değiştirmeyin.
5. **Geliştirici test bildirimi:** Ayarlar sayfasındaki **Uygulama Sürümü** kartına art arda **5 kez** dokunarak 10 saniye sonrası için gizli test bildirimi düğmesini açabilirsiniz.
