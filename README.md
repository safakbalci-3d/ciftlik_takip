# Çiftlik Takip (Cattle Farm Tracker)

[English](#english) | [Türkçe](#türkçe)

---

## English

An **offline-first Android app** built for cattle farmers to track animals by ear tag number, lineage (mother–calf relationships), inseminations, and upcoming calving dates. All data is stored locally on the phone (`SQLite`) — no internet, accounts, or servers required.

### Features

- **Ear Tag Registration:** Fixed `TR` prefix with a numeric keyboard and uniqueness validation.
- **Mother–Calf Lineage:** Select the mother from registered female animals; tap directly between mother and calves on detail screens. Deleting a mother clears `anne_id` on calves without deleting the calves.
- **Insemination & Calving Forecast:** Automatically calculates expected calving date (insemination + 280 days), days remaining/overdue, and highlights **Upcoming Births (≤ 30 days)** on the home screen.
- **One-Tap Birth Recording:** Adds the newborn calf linked to its mother, marks the insemination as `Doğurdu` (Calved), and refreshes scheduled notifications in one transaction.
- **Local Notifications:** Offline calving reminders on the device (default: 15, 7, 1 days before and on the due date at 08:00). Configurable time, lead days, and optional extra reminders (day 21 heat check, day 40 pregnancy check, 60 days pre-calving dry-off).
- **JSON Backup & Restore:** Export all records to `ciftlik-takip-yedek-YYYY-MM-DD.json` via WhatsApp, Google Drive, or email, and restore on another device with schema/version validation inside a single SQLite transaction.

### Tech Stack & Project Structure

- **Expo SDK 58** + React Native + TypeScript + `expo-router`
- **Database:** `expo-sqlite` (`SQLiteProvider`, schema migrations via `PRAGMA user_version`)
- **Notifications:** `expo-notifications` (local notifications only)
- **Backup:** `expo-file-system`, `expo-sharing`, `expo-document-picker`
- **Android Package:** `com.safakbalci.ciftliktakip`

```text
src/
├── app/
│   ├── _layout.tsx         # SQLiteProvider, startup notification sync, and Stack navigator
│   ├── index.tsx           # Home screen: Upcoming Births, search, animal list
│   ├── hayvan-form.tsx     # Add / edit animal form
│   ├── hayvan.tsx          # Animal detail, mother/calf links, and insemination tracking
│   └── ayarlar.tsx         # JSON backup/restore, notification settings, and app version
├── components/
│   ├── KupeGiris.tsx       # Numeric ear tag input with fixed yellow TR badge
│   ├── TarihGiris.tsx      # Masked DD.MM.YYYY date input
│   ├── AnneSeciciModal.tsx # Searchable modal to pick a registered female as mother
│   └── DogumKaydetModal.tsx# Birth recording modal (adds calf and marks insemination calved)
└── lib/
    ├── veritabani.ts       # SQLite schema migrations (v1→v3) and CRUD queries
    ├── tarih.ts            # Date masking and 280-day gestation math (+ tarih.test.ts)
    ├── kupe.ts             # Ear tag digit-length constants and validation
    ├── bildirim.ts         # Local notification scheduling (bildirimleriYenile)
    ├── yedek.ts            # JSON export/share and document-picker import
    ├── yedek-dogrulama.ts  # Backup schema/version validator (+ yedek.test.ts)
    ├── tema.ts             # High-contrast green theme and touch-target constants
    └── tipler.ts           # Shared TypeScript interfaces
```

### Setup & Running Locally

```powershell
npm install
npx expo start --dev-client
```

> **Windows PowerShell Note:** If `npx` throws a script execution policy error, use `npx.cmd` or run once:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

#### Tests & Type Checking

```powershell
npm test              # Unit tests for tarih.ts and yedek-dogrulama.ts
npx tsc --noEmit      # TypeScript type check
```

### Common Constants

- **Ear tag digit length (default 6–12 digits):** `src/lib/kupe.ts` (`KUPE_EN_AZ_RAKAM`, `KUPE_EN_COK_RAKAM`)
- **Gestation length (default 280 days) & home screen window (30 days):** `src/lib/tarih.ts` (`GEBELIK_GUN_SAYISI`, `YAKLASAN_DOGUM_GUN_SINIRI`)

### Building a Preview APK & Installing on Android

To build a standalone APK that runs without a computer:

```powershell
npx eas-cli@latest build --profile preview --platform android
```

1. Download the generated `.apk` from the Expo dashboard and install it on the Android phone. *(If Android shows an "unknown source" or Play Protect prompt, select **Install anyway**.)*
2. Open the app and grant notification permission.
3. To prevent background notification delays on Xiaomi, Huawei, or Samsung devices: **Phone Settings → Apps → Çiftlik Takip → Battery → Unrestricted**.
4. **Hidden notification test:** Tap the **App Version** card in Settings **5 times** in a row to reveal the 10-second test notification button.
5. **Release rules:** Increment `version` and `android.versionCode` in `app.json` before every new build. Never change `android.package` (`com.safakbalci.ciftliktakip`).

---

## Türkçe

Büyükbaş hayvanların kulak küpesi, soy bağı (anne–buzağı), tohumlama ve doğum takibi için **internetsiz çalışan Android uygulaması**. Tüm veriler yalnızca telefonda (`SQLite`) saklanır; hesap, sunucu veya internet bağlantısı gerekmez.

### Özellikler

- **Kulak Küpe Numarası:** `TR` öneki sabit, sayısal klavye ile hızlı giriş ve benzersizlik kontrolü.
- **Anne – Buzağı Soy Bağlantısı:** Dişi hayvanlar arasından anne seçimi; detay sayfasında anne ve buzağılar arasında tek dokunuşla geçiş. Anne silinirse buzağılar silinmez, yalnızca anne bağlantısı boşalır.
- **Tohumlama ve Doğum Hesabı:** Tohumlama + 280 gün hesabıyla tahmini doğum tarihi, kalan/geciken gün bilgisi ve ana sayfada **Yaklaşan Doğumlar (≤ 30 gün)** kutusu.
- **Tek Dokunuşla Doğum Kaydı:** Buzağıyı anneye bağlayarak ekler, ilgili tohumlamanın sonucunu `Doğurdu` yapar ve bekleyen bildirimleri otomatik günceller.
- **Yerel Bildirimler:** Sunucu olmadan telefon üzerinden doğum hatırlatmaları (varsayılan: 15, 7, 1 gün kala ve doğum günü, saat 08:00). Ayarlardan saat, günler ve isteğe bağlı ek hatırlatmalar (21. gün kızgınlık, 40. gün gebelik muayenesi, doğuma 60 gün kala kuruya çıkarma) düzenlenebilir.
- **JSON Yedekleme ve Geri Yükleme:** Tüm kayıtlar `ciftlik-takip-yedek-YYYY-MM-DD.json` olarak dışa aktarılıp WhatsApp, Google Drive veya e-posta ile saklanabilir; başka bir telefonda şema doğrulamalı ve tek işlemde (`transaction`) geri yüklenebilir.

### Teknoloji ve Klasör Yapısı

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

### Kurulum ve Çalıştırma

```powershell
npm install
npx expo start --dev-client
```

> **Windows PowerShell Notu:** `npx` script izni hatası verirse `npx.cmd` kullanabilir veya bir defalık şu komutu çalıştırabilirsiniz:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

#### Testler ve Tip Kontrolü

```powershell
npm test              # tarih.ts ve yedek-dogrulama.ts birim testleri
npx tsc --noEmit      # TypeScript tip kontrolü
```

### Sık Değiştirilen Sabitler

- **Küpe rakam uzunluğu (varsayılan 6–12 rakam):** `src/lib/kupe.ts` (`KUPE_EN_AZ_RAKAM`, `KUPE_EN_COK_RAKAM`)
- **Gebelik süresi (varsayılan 280 gün) ve ana sayfa penceresi (30 gün):** `src/lib/tarih.ts` (`GEBELIK_GUN_SAYISI`, `YAKLASAN_DOGUM_GUN_SINIRI`)

### Preview APK Derleme ve Telefona Kurulum

Bilgisayara bağlı olmadan doğrudan Android telefona kurulabilen APK üretmek için:

```powershell
npx eas-cli@latest build --profile preview --platform android
```

1. Derleme bittiğinde Expo panelinden oluşan `.apk` dosyasını telefona indirip kurun. *(Android "bilinmeyen kaynak" veya Play Protect uyarısı verirse kendi uygulamanız olduğu için **Yine de yükle** seçin.)*
2. Uygulamayı açınca bildirim iznini onaylayın.
3. Arka plan bildirimlerinin Xiaomi, Huawei veya Samsung cihazlarda gecikmemesi için: **Telefon Ayarları → Uygulamalar → Çiftlik Takip → Pil → Kısıtlama yok**.
4. **Gizli bildirim testi:** Ayarlar sayfasındaki **Uygulama Sürümü** kartına art arda **5 kez** dokunarak 10 saniye sonrası için test bildirimi düğmesini açabilirsiniz.
5. **Güncelleme kuralları:** Her yeni derlemeden önce `app.json` içindeki `version` ve `android.versionCode` değerlerini artırın. `android.package` (`com.safakbalci.ciftliktakip`) değerini asla değiştirmeyin.
