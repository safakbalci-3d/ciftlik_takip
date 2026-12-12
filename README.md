# Çiftlik Takip

Büyükbaş hayvanların kulak küpesi, soy bağı (anne–buzağı), tohumlama ve doğum takibi için **internetsiz çalışan Android uygulaması**. Tüm veriler yalnızca telefonda (`SQLite`) saklanır; hesap, sunucu veya internet bağlantısı gerekmez.

## Özellikler

- **Kulak Küpe Numarası:** `TR` öneki sabit, sayısal klavye ile hızlı giriş ve benzersizlik kontrolü.
- **Anne – Buzağı Soy Bağlantısı:** Dişi hayvanlar arasından anne seçimi; detay sayfasında anne ve buzağılar arasında tek dokunuşla geçiş. Anne silinirse buzağılar silinmez, yalnızca anne bağlantısı boşalır.
- **Tohumlama ve Doğum Hesabı:** Tohumlama + 280 gün hesabıyla tahmini doğum tarihi, kalan/geciken gün bilgisi ve ana sayfada **Yaklaşan Doğumlar (≤ 30 gün)** kutusu.
- **Tek Dokunuşla Doğum Kaydı:** Buzağıyı anneye bağlayarak ekler, ilgili tohumlamanın sonucunu `Doğurdu` yapar ve bekleyen bildirimleri otomatik günceller.
- **Yerel Bildirimler:** Sunucu olmadan telefon üzerinden doğum hatırlatmaları (varsayılan: 15, 7, 1 gün kala ve doğum günü, saat 08:00). Ayarlardan saat, günler ve isteğe bağlı ek hatırlatmalar (21. gün kızgınlık, 40. gün gebelik muayenesi, doğuma 60 gün kala kuruya çıkarma) düzenlenebilir.
- **JSON Yedekleme ve Geri Yükleme:** Tüm kayıtlar `ciftlik-takip-yedek-YYYY-MM-DD.json` olarak dışa aktarılıp WhatsApp, Google Drive veya e-posta ile saklanabilir; başka bir telefonda şema doğrulamalı ve tek işlemde (`transaction`) geri yüklenebilir.

## Teknoloji ve Klasör Yapısı

- **Expo SDK 58** + React Native + TypeScript + `expo-router`
- **Veritabanı:** `expo-sqlite` (`SQLiteProvider`, `PRAGMA user_version` ile sürüm takibi)
- **Bildirim:** `expo-notifications` (yalnızca yerel bildirim)
- **Yedekleme:** `expo-file-system`, `expo-sharing`, `expo-document-picker`
- **Android Paket Adı:** `com.safakbalci.ciftliktakip`

```text
src/
├── app/
│   ├── _layout.tsx         # SQLiteProvider, açılış bildirim senkronizasyonu ve Stack düzeni
│   ├── index.tsx           # Ana sayfa: Yaklaşan Doğumlar, arama, hayvan listesi
│   ├── hayvan-form.tsx     # Yeni hayvan ekleme ve düzenleme formu
│   ├── hayvan.tsx          # Hayvan detayı, anne/buzağı bağlantıları ve tohumlama takibi
│   └── ayarlar.tsx         # JSON yedekleme, bildirim saat/gün ayarları ve sürüm
├── components/
│   ├── KupeGiris.tsx       # Sarı TR etiketli sayısal küpe giriş alanı
│   ├── TarihGiris.tsx      # GG.AA.YYYY maskeli tarih giriş alanı
│   ├── AnneSeciciModal.tsx # Kayıtlı dişi hayvanlar arasından anne seçici
│   └── DogumKaydetModal.tsx# Doğum kaydetme ve buzağı ekleme penceresi
└── lib/
    ├── veritabani.ts       # SQLite şema geçişleri (v1→v3) ve CRUD sorguları
    ├── tarih.ts            # Tarih maskeleme ve 280 günlük doğum hesabı (+ tarih.test.ts)
    ├── kupe.ts             # Küpe rakam uzunluğu sabitleri ve doğrulama
    ├── bildirim.ts         # Yerel bildirim planlama (bildirimleriYenile)
    ├── yedek.ts            # JSON dosya dışa/içe aktarma ve paylaşım
    ├── yedek-dogrulama.ts  # Yedek şema/sürüm doğrulaması (+ yedek.test.ts)
    ├── tema.ts             # Yeşil tema renkleri ve büyük dokunma boyutları
    └── tipler.ts           # Ortak TypeScript tipleri
```

## Kurulum ve Çalıştırma

```powershell
npm install
npx expo start --dev-client
```

> **Windows PowerShell Notu:** `npx` script izni hatası verirse `npx.cmd` kullanabilir veya bir defalık şu komutu çalıştırabilirsiniz:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

### Testler ve Tip Kontrolü

```powershell
npm test              # tarih.ts ve yedek-dogrulama.ts birim testleri
npx tsc --noEmit      # TypeScript tip kontrolü
```

## Sık Değiştirilen Sabitler

- **Küpe rakam uzunluğu (varsayılan 6–12 rakam):** `src/lib/kupe.ts` (`KUPE_EN_AZ_RAKAM`, `KUPE_EN_COK_RAKAM`)
- **Gebelik süresi (varsayılan 280 gün) ve ana sayfa penceresi (30 gün):** `src/lib/tarih.ts` (`GEBELIK_GUN_SAYISI`, `YAKLASAN_DOGUM_GUN_SINIRI`)

## Preview APK Derleme ve Telefona Kurulum

Bilgisayara bağlı olmadan doğrudan Android telefona kurulabilen APK üretmek için:

```powershell
npx eas-cli@latest build --profile preview --platform android
```

1. Derleme bittiğinde Expo panelinden oluşan `.apk` dosyasını telefona indirip kurun. *(Android "bilinmeyen kaynak" veya Play Protect uyarısı verirse kendi uygulamanız olduğu için **Yine de yükle** seçin.)*
2. Uygulamayı açınca bildirim iznini onaylayın.
3. Arka plan bildirimlerinin Xiaomi, Huawei veya Samsung cihazlarda gecikmemesi için: **Telefon Ayarları → Uygulamalar → Çiftlik Takip → Pil → Kısıtlama yok**.
4. **Gizli bildirim testi:** Ayarlar sayfasındaki **Uygulama Sürümü** kartına art arda **5 kez** dokunarak 10 saniye sonrası için test bildirimi düğmesini açabilirsiniz.
5. **Güncelleme kuralları:** Her yeni derlemeden önce `app.json` içindeki `version` ve `android.versionCode` değerlerini artırın. `android.package` (`com.safakbalci.ciftliktakip`) değerini asla değiştirmeyin.
