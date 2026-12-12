# 04. Adım Planı

Adımları sırayla yap. `AGENTS.md` içinde belirtilen noktalarda (Adım 3 sonu, Adım 5, Adım 8) dur ve kullanıcıdan telefonda denemesini iste, diğer adımlar arasında durma.

## Adım 0: Kurulum
- Proje zaten oluşturulduysa kullan, yoksa `npx create-expo-app@latest ciftlik_takip` komutunu anlat.
- Windows PowerShell'de `npx` script hatası verirse: `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` veya `npx.cmd` kullanımı.
- Örnek şablon ekranlarını temizle, `src/app`, `src/components`, `src/lib` yapısını kur.
- `.gitignore` içinde `.env` ve `.env.*` (`!.env.example` hariç) olsun.
- `expo-sqlite` kur. Veritabanı kurulumunu `_layout.tsx` içinde `SQLiteProvider` ile yap, `PRAGMA user_version` ile şema sürümlemesi koy.
- Yeşil başlıklı boş bir ana sayfa göster.

## Adım 1: Hayvan ekleme ve listeleme
- `hayvanlar` tablosu, küpe girişi (TR sabit, sayısal klavye), doğrulama, benzersizlik kontrolü.
- İsim, cinsiyet, anne (dişi hayvanlar arasından seçim).
- Liste, arama, boş durum mesajı.

## Adım 2: Hayvan detayı, düzenleme, silme
- Detay sayfası, anne ve buzağı bağlantıları.
- Düzenleme ve onaylı silme (anne silinirse buzağıların `anne_id` boşalır).

## Adım 3: Tohumlama ve doğum hesabı
- `tohumlamalar` tablosu, tarih maskeleme, `src/lib/tarih.ts` (saf fonksiyonlar, birim testi).
- Sonuç seçimi, silme, tahmini doğum ve kalan gün.
- Ana sayfada **Yaklaşan Doğumlar** (≤ 30 gün).
- Doğrulama örneği: `10.03.2026` tohumlama → `15.12.2026` doğum.

## Adım 4: Doğum kaydı
- "Doğum kaydet": buzağıyı ekle, anneyi bağla, sonucu `Doğurdu` yap.

## Adım 5: Bildirimler
- `expo-notifications` ve `expo-dev-client` kur.
- `src/lib/bildirim.ts`, `bildirimleriYenile()`, test bildirimi düğmesi.
- Test için **development build** gerekir. `eas build` komutunu kullanıcıya anlat, kendin çalıştırma.

## Adım 6: Yedekleme
- JSON dışa/içe aktarma, doğrulama, transaction, onay penceresi.

## Adım 7: Cilalama
- Ayarlar sayfası (bildirim saati/günleri, pil tasarrufu ipucu).
- Ek hatırlatmalar (kızgınlık, gebelik muayenesi, kuruya çıkarma), isteğe bağlı.
- Simge, açılış ekranı, uygulama adı (`app.json`).
- Test bildirimi düğmesini kaldır veya gizle.

## Adım 8: Yayın
- `eas.json` içinde `preview` profili (APK). Kullanıcı derlemeyi kendisi başlatır.
- Babanın telefonuna kurulum ve gerçek küpe numarasıyla deneme.
- `README.md` dosyasını güncel tut.

## Bitti sayılması için

- [ ] Gerçek bir küpe numarasıyla kayıt yapılabiliyor
- [ ] Anne ve buzağı bağlantısı çalışıyor
- [ ] Tohumlama sonrası ana sayfada doğum görünüyor
- [ ] Bildirim **gerçek telefonda** geldi
- [ ] Yedek alınıp başka bir kurulumda geri yüklenebiliyor
- [ ] Uygulama internetsiz çalışıyor
- [ ] Babanın telefonunda preview APK ile çalışıyor
