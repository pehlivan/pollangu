# Elde tutma planı (taslak, 2026-12-27)

Durum: **yalnız plan, kod yok.** Mustafa onaylamadan hiçbir parça uygulanmaz; hiçbir kullanıcıya bildirim ya da e-posta gitmez. Flower ders akışına (Oyun, beceriler, puanlar) dokunulmaz. Her parça `lib/ayar/ozellikler.ts`'te kendi anahtarıyla gelir, kapalı başlar, kapatılınca eski davranış aynen döner.

## Önerilen sıra

| #   | Parça                                   | Neden bu sırada                                                                                                | Firestore kuralı              | Büyüklük   |
| --- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------- | ---------- |
| 1   | Pazartesi kutlama kartı + haftalık özet | Var olan özet kartına (`lib/rozet/ozet.ts`) ve geçmiş hafta hesabına (`gecmisLigGetir`) eklenir; yeni veri yok | Gerekmez                      | Küçük      |
| 2   | Seri koruma hatırlatması                | Akşam bildirimi zaten var; yalnız mesaj ve kural inceltilir                                                    | Gerekmez                      | Küçük      |
| 3   | Kurucu Bahçıvan rozeti                  | Rozet sistemi hazır; tek seferlik, sunucu denetimiyle verilir                                                  | Gerekmez (rozet kaydı mevcut) | Küçük      |
| 4   | Kademeli ligler (öncelik)               | En büyük etki, ama yeni kalıcı veri ve sunucu işi ister; 1–3'ün verisini kullanır                              | **Gerekir**                   | Orta-büyük |
| 5   | Haftalık ortak hedef                    | Lig sunucusunun toplamından tek sayı; 4'le aynı ekranda                                                        | Gerekmez                      | Küçük      |
| 6   | Ayın bahçıvanları                       | Kamuya açık ad gösterir → açık onay ister; en sona                                                             | **Gerekir** (onay alanı)      | Orta       |

Öncelik kademeli liglerde. Yine de 4. sıraya koydum: 1–3 birkaç günde, risksiz çıkar ve ilk haftadan etki gösterir. Kademeli lig ise kuralın konsola yapıştırılmasını ve bir pazartesi geçişini ister. İstenirse 4 doğrudan başa alınabilir; diğerlerine bağımlı değil.

## 1. Pazartesi kutlama kartı + haftalık özet

- Pazartesi /app açılışında, var olan özet kartının (`/app?ozet=hafta`) başına bir şerit eklenir.
  - Geçen haftanın ilk 3'üne "Podyumdaydın: 2." kutlaması (konfeti, paylaş düğmesi; `PaylasDugmesi` hazır).
  - Herkese "geçen haftaya göre" satırı: XP farkı, sıra değişimi, en iyi gün.
- Veri: `gecmisLigGetir` geçmiş 6 haftanın sırasını zaten kuruyor; gölge ligin (`golgeHafta`) hesabı da var. Yeni alan yok.
- Lig rozetleri (Zirve, Podyum) bugünkü gibi pazartesi denetiminde verilmeye devam eder; kart yalnız gösterir.
- Bayrak: `haftaKutlamasi`.

## 2. Seri koruma hatırlatması

- Bugün: 19:00 TR'de, `streak.last` bugün olmayan aboneye günde bir hatırlatma gidiyor (`aksamGonderimleri`, mesajda seri uzunluğu ve susayan çiçek sayısı var). Yani "seri koruma anı"nın çoğu hazır.
- Eklenecekler:
  - Serisi ≥3 gün olana mesaj seri vurgulu olur: "7 günlük serin bu gece bitiyor, bir yaprak yeter."
  - Otomatik dondurma o gece seriyi zaten kurtaracaksa mesaj "Dondurma bu geceyi kapatır, ama yarın sulamazsan biter" olur; yalan söylemez.
  - Uygulamada, Bugün'de akşam saatlerinde (18:00 sonrası, bugün çalışılmamışsa) aynı cümleyle küçük bir kart. Bildirimi kapalı olana da ulaşır.
- Sınırlar değişmez: günde en fazla bir bildirim; geri çağırma alana gitmez.
- Bayrak: `seriKoruma`. Metinlerin İngilizcesi `en.ts`'e ve `cevir()`'e eklenir.

## 3. Kurucu Bahçıvan rozeti

- Kural önerisi: 2027-01-31'e kadar kayıt olmuş **ve** en az 7 farklı günde çalışmış kişi. Tarih geçince bir daha verilmez; katalogda "artık kazanılamaz" etiketi.
- Pazartesi rozet denetimine eklenir (sunucuda kayıt tarihi ve `istat` günleri var). Gizli kullanıcı da alır; lig rozeti değil.
- Çizim, var olan rozet çerçevesiyle (`scripts/gorsel/gen.py`).
- Erken erişim: aynı kişiler için `ozellikler.ts`'te bugün yalnız "herkes" katmanı var. İleride bir `katman: "kurucu"` eklenebilir, ama bu ayrı karar; bu planda yok.
- Bayrak: `kurucuRozeti`.

## 4. Kademeli ligler (öncelik)

**Kurgu**

- Kademeler: Tohum → Filiz → Çiçek → Ağaç → Orman. Seviye adlarıyla karışmasın diye ekranda "Tohum Ligi" gibi yazılır.
- Her hafta, o kademedeki aktif kişiler 10–15 kişilik gruplara bölünür. Gruplama kayıt sırasına göre yapılır, rastgele değildir; yeni gelenler en alt kademeye girer.
- Pazar gecesi gruptaki ilk 3 bir üst kademeye çıkar, son 3 bir alt kademeye iner (Tohum'da inme, Orman'da çıkma yok).
- O hafta hiç XP kazanmayan gruptan düşer, bir sonraki aktif haftasında kaldığı kademeye döner. Boş grup oluşmaz.

**Az kullanıcı sorunu**

- Bugün haftalık aktif kişi az. Bir kademede 6 kişiden azı kalırsa o kademe bir üsttekiyle birleşir.
- Toplam aktif kişi 20'nin altındaysa tek grup olur; bugünkü görünüm sürer, yalnız kademe etiketi çıkar.
- Böylece "21.808 XP ile 103 XP aynı listede" sorunu kullanıcı sayısı arttıkça kendiliğinden çözülür. Az kişiyle sahte rakip göstermez.

**Veri**

- Yeni belge `users/{uid}/lig/kademe` = `{ k: kademe, h: hafta başı, g: grup no }`. Yalnız sunucu (firebase-admin) yazar, sahibi okur.
- Pazartesi denetimi (sabah cron'u, `/api/bildirim/sabah` içinde ya da ayrı uç nokta):
  1. Geçen haftanın gruplarını `istat`'tan yeniden kurar. Bunun hesabı (`haftaTablosu`) var.
  2. Çıkan ve inenleri belirler.
  3. Yeni kademeyi yazar.
- Grup listesi saklanmaz. Aynı hafta, aynı kademe ve aynı sıralama kuralıyla sunucu grubu her istekte yeniden kurar; lig sunucusunun 5 dk önbelleği yeter.

**Firestore kuralı (gerekir)**

- Bugün `match /lig/{belge}` yalnız `ayar` belgesini izinliyor; `kademe` için istemci okuma kuralı eklenmeli, yazma kapalı kalmalı:
  `allow read: if sahip(uid) && belge in ['ayar', 'kademe'];` (yazma kuralı yalnız `ayar` için kalır).
- Kural testi (`firestore.rules` emülatör testleri) ve konsola yapıştırma şart. Yapıştırılmadan bu sürüm yayına girmemeli.
- Hesap silme: `lig` alt koleksiyonu zaten özyinelemeli siliniyor; `SILINEN_ALT_KOLEKSIYONLAR` değişmez.

**Ekran**

- Lig > "Bu hafta" sekmesi kademe grubunu gösterir. Başlıkta "Filiz Ligi · 12 kişi"; çıkma ve inme çizgileri yeşil/kırmızı bölge olarak işaretlenir.
- Seri ve Çiçek sekmeleri genel kalır.
- Gölge lig kartı aynen kalır.
- Lig rozetleri (Zirve, Podyum) grup içi sıraya göre verilir; ≥5 oyuncu kuralı grup için geçerli olur.

**Bayrak ve geçiş**

- Bayrak `kademeliLig`. Kapalıyken bugünkü genel lig.
- İlk hafta herkes geçen haftanın genel sırasına göre kademelere dağıtılır (üst %20 Çiçek, orta Filiz, gerisi Tohum).

## 5. Haftalık ortak hedef

- "Bu hafta topluca 500 çiçek aç" gibi tek sayı. Lig sunucusu bu haftanın toplamını zaten topluyor (XP ya da açılan yaprak sayısı); yeni kayıt gerekmez.
- Hedef `lib/lig/` içinde sabit bir kuraldan gelir: geçen haftanın toplamının %110'u, yuvarlanmış.
- Lig ekranının üstünde ilerleme çubuğu ve "Senin katkın: 14 çiçek".
- Ödül yok ya da yalnız rozet; XP'ye ve lige yansımaz (görev ödülleri gibi).
- Bayrak: `ortakHedef`.

## 6. Ayın bahçıvanları

- Aylık şeref listesi: ayın en çok XP toplayan ilk 10'u (gizli olanlar hariç).
- Uygulama içinde (Lig'de "Bu ayın bahçıvanları") ad + avatar, bugünkü lig kuralıyla: ilk ad + soyadın baş harfi.
- **Sitede ya da Instagram'da paylaşmak kamuya açık yayındır.** Kişiden ayrı, açık ve işaretsiz bir onay gerekir: `users/{uid}/izin/seref` (mevcut `izin` kuralına yeni belge türü). Onay yoksa ad yerine "Bir bahçıvan" yazılır.
  - KVKK aydınlatma metnine ve gizlilik sayfasına satır eklenir; `SAYFA_TARIHLERI.gizlilik` güncellenir.
- Instagram görseli `PaylasDugmesi` canvas'ıyla elle üretilir; otomatik paylaşım yok.
- Bayrak: `ayinBahcivanlari`.

## Bozulmaması gerekenler

- Flower akışı, XP, seri, çiçek açma kuralları ve `done` biçimi değişmez.
- Lig sırası kuralı tek yerde kalır: kart ve liste aynı hesabı kullanır (2026-12-27 düzeltmesi).
- Gölge lig, nazik canlandırma, seri dondurma, günlük görevler aynen çalışır.
- Bildirim sınırları: günde en fazla bir akşam hatırlatması; geri çağırma ile çakışma kuralı korunur; yönetimden gönderim yalnız production'da.
- Misafir modu: kademeli lig ve şeref listesi yalnız girişliye. Misafir bugünkü "giriş yapsan burada olurdun" görünümünü görür.
