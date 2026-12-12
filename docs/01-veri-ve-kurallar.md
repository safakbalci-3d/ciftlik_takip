# 01. Veri Modeli ve İş Kuralları

## Tablolar

### hayvanlar
| Alan | Tür | Açıklama |
|---|---|---|
| id | INTEGER PK AUTOINCREMENT | |
| kupe_no | TEXT NOT NULL UNIQUE | Örnek: `TR123456`. Önek dahil saklanır |
| isim | TEXT | İsteğe bağlı |
| cinsiyet | TEXT NOT NULL | `Dişi` veya `Erkek` |
| dogum_tarihi | TEXT | ISO biçimi `YYYY-MM-DD`, isteğe bağlı |
| anne_id | INTEGER | `hayvanlar(id)` referansı, isteğe bağlı |
| irk | TEXT | İsteğe bağlı (Holştayn, Simental vb.) |
| durum | TEXT NOT NULL DEFAULT 'Aktif' | `Aktif`, `Satıldı`, `Öldü` |
| not_metni | TEXT | Serbest not |

Buzağı için ayrı tablo **yok**. Buzağı da bir hayvandır, `anne_id` ineği gösterir. Soy ağacı buradan çıkar.

### tohumlamalar
| Alan | Tür | Açıklama |
|---|---|---|
| id | INTEGER PK AUTOINCREMENT | |
| hayvan_id | INTEGER NOT NULL | Dişi hayvan |
| tarih | TEXT NOT NULL | ISO `YYYY-MM-DD` |
| boga | TEXT | Boğa veya sperma bilgisi |
| sonuc | TEXT NOT NULL DEFAULT 'Bekliyor' | `Bekliyor`, `Gebe`, `Boş`, `Doğurdu` |

## Küpe numarası

- Biçim: `TR` + rakamlar. Kullanıcı **yalnızca rakamları** yazar, `TR` ekranda sabit görünür.
- Varsayılan doğrulama: **6 ile 12 rakam**. Bunu tek bir yerde sabit olarak tanımla (`src/lib/kupe.ts`), kullanıcı gerçek küpeye bakıp değiştirebilsin. (Resmi küpelerde TR'den sonra genelde 12 rakam olduğu düşünülüyor, doğrulanmadı.)
- Boşluk ve harf girişi engellenir, klavye sayısal açılır.
- Aynı küpe iki kez kaydedilemez, anlaşılır Türkçe hata ver.

## Tarih kuralları

- Veritabanında tarihler **ISO** (`YYYY-MM-DD`), ekranda **GG.AA.YYYY**.
- Tarih girişi: kullanıcı rakam yazdıkça nokta otomatik eklenir. İmleci bozmayacak biçimde maskele.
- Tarih ayrıştırırken `new Date("2026-03-10")` kullanma (UTC kayması yapar). `new Date(yıl, ay-1, gün)` ile yerel saatte oluştur.
- Gün farkı hesabında saat bilgisini sıfırla ve `Math.round` kullan (yaz/kış saati kayması için).

## Doğum hesabı

- Gebelik süresi **280 gün** (ortalama, ırka göre birkaç gün oynar). Sabit olarak tanımla.
- Tahmini doğum = tohumlama tarihi + 280 gün.
- Bir inek için **en son tohumlama** geçerlidir. Sonucu `Bekliyor` veya `Gebe` ise doğum beklenir.
- `Boş` veya `Doğurdu` ise bekleyen doğum yoktur, bildirimler iptal edilir.
- Kalan gün: pozitif ise "X gün kaldı", 0 ise "Bugün bekleniyor", negatif ise "X gün gecikti".
- Ana sayfa: kalan gün **≤ 30** olanlar (gecikenler dahil), en yakın doğum üstte.
- Tohumlama tarihi **gelecekte olamaz**.

## Ek hatırlatma fikirleri (isteğe bağlı, son aşama)

- Tohumlamadan ~21 gün sonra: kızgınlık tekrarı kontrolü
- ~35-45 gün: gebelik muayenesi
- Doğuma ~60 gün kala: kuruya çıkarma

## Veri güvenliği

- Yanlış girilen kayıt düzeltilebilmeli, silme işlemi onay istemeli.
- Anne silinirse buzağıların `anne_id` alanı boşalsın (buzağılar silinmesin).
- Yedekleme için `docs/03-bildirimler-ve-yayin.md` dosyasına bak.
