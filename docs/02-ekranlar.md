# 02. Ekranlar ve Tasarım

## Genel tasarım

- Ana renk yeşil (`#2e7d32`), açık yeşil arka plan (`#f1f8e9`), uyarılar turuncu.
- Büyük yazılar ve büyük düğmeler. Dokunma alanı en az 48 dp.
- Dişi 🐄 (pembe kenar), erkek 🐂 (mavi kenar).
- Küpe numarası girişinde sarı bir `TR` etiketi sabit durur, yanında sayısal giriş.
- Klavye açıkken formlar kaydırılabilir olmalı.
- Boş liste durumları için açıklayıcı mesaj göster.

## Sayfa 1: Ana sayfa (`src/app/index.tsx`)

Yukarıdan aşağıya:
1. **Yaklaşan Doğumlar** kutusu (en üstte, dikkat çekici). Kalan günü ≤ 30 olan inekler, tarih ve "X gün kaldı" ile. Dokununca hayvan detayına gider. Yoksa "30 gün içinde beklenen doğum yok."
2. Arama kutusu (küpe numarası veya isimle filtreleme).
3. Hayvan listesi (küpe, isim, cinsiyet, annesi). Dokununca detay.
4. Sağ altta **+ Yeni Hayvan** düğmesi (form ayrı sayfada veya alttan açılan panelde, liste uzayınca ekleme formunu aramak zorunda kalmasın).

Üst çubukta ayarlar/yedekleme düğmesi.

## Sayfa 2: Hayvan ekleme/düzenleme

Alanlar: küpe (TR sabit), isim, cinsiyet (iki büyük düğme), doğum tarihi, anne küpe numarası, ırk, not.

- Anne küpesi girilince kayıtlı bir **dişi** hayvan olmalı. Bulunamazsa: "Anne bulunamadı, önce anneyi kaydet."
- Mümkünse anneyi yazmak yerine **listeden seçtir** (dişi hayvanlar arasında arama).

## Sayfa 3: Hayvan detayı (`src/app/hayvan.tsx`, parametre `id`)

- Üst kart: küpe, isim, cinsiyet, doğum tarihi, anne (dokunulabilir), buzağılar (dokunulabilir liste), durum.
- Dişi ise **Tohumlama** bölümü:
  - Yeni tohumlama ekle (tarih, boğa bilgisi). Tarih varsayılanı bugün.
  - Geçmiş kayıtlar, yeniden eskiye. Her kayıtta sonuç seçimi: Bekliyor / Gebe / Boş / Doğurdu.
  - En son kayıt `Bekliyor`/`Gebe` ise **tahmini doğum tarihi ve kalan gün** vurgulu gösterilir.
  - Kayıt silme: basılı tutunca onay penceresiyle.
  - **Doğum kaydet** düğmesi: buzağı küpe numarası, cinsiyeti, tarihi sorulur. Buzağı hayvan olarak eklenir (anne bu inek), tohumlama sonucu `Doğurdu` olur, bekleyen bildirimler iptal edilir.
- Hayvanı düzenle ve sil düğmeleri (silmede onay).

## Sayfa 4: Ayarlar / Yedek

- **Yedeği dışa aktar** ve **yedekten geri yükle** (bkz. `03-bildirimler-ve-yayin.md`).
- Bildirim saati ve gün ayarları (varsayılan: 15, 7, 1 gün kala, 08:00).
- Uygulama sürümü.

## Hata ve boş durumlar

- Doğrulama hatalarını `Alert` ile **Türkçe** ve anlaşılır göster ("Küpe numarası en az 6 rakam olmalı").
- Veritabanı hatalarını yakala, uygulama çökmesin.
