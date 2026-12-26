# E-posta onayı: KVKK / İYS açısından eksik kalanlar

Son güncelleme: 26 Aralık 2026. Bu liste hukuki görüş değildir; ilk kampanya ya da hatırlatma
e-postasından önce bir hukukçuyla gözden geçirilmelidir.

## Yapılanlar (kodda)

- Onay üç yerde, hep işaretsiz ve isteğe bağlı: e-postayla kayıt formu; Google ile girenlere ve
  önceden kayıtlı kullanıcılara ilk çiçekten sonra bir kez soru kartı ("Kaydet" / "Hayır, teşekkürler");
  Profil'de açma/kapama.
- Onay ve geri alma tarihleri sunucu zamanıyla `users/{uid}/izin/eposta`'da (`a`, `g`).
- Onay metni tek yerde (`EPOSTA_IZNI_METNI`), değişiklik geçmişiyle (`EPOSTA_IZNI_GECMISI`).
- Duyuru e-postası listesi yalnız onay verenler ve doğrulanmış adresler.
- Gizlilik politikası 4. ve 8. bölüm onayı, nerede sorulduğunu ve nasıl geri alınacağını anlatır.

## Eksikler

1. **İYS kaydı.** Kampanya e-postası 6563 sayılı Kanun'a göre ticari elektronik ileti sayılır.
   Göndermeden önce Komodor Eğitim ve Bilişim A.Ş.'nin İleti Yönetim Sistemi'ne (iys.org.tr) hizmet
   sağlayıcı olarak kaydolması gerekir. Şu an İYS bağlantısı yok.
2. **Onayların İYS'ye yüklenmesi.** Kayıt sonrası alınan onaylar belirli süre içinde İYS'ye bildirilmeli
   (elle ya da API ile; API ayrı bir iş). İYS'de olmayan onayla ticari ileti gönderilmemeli.
3. **Ret yolu.** Her ticari e-postada kolay ve ücretsiz ret yolu olmalı. Duyuru metninde "Profil'den ya da
   yanıtlayarak geri al" cümlesi var; İYS üzerinden ret bağlantısı yok.
4. **Gönderen kimliği.** E-postada gönderen olarak şirket unvanı ve iletişim bilgisi bulunmalı.
5. **Onayın kanıtı.** Metin ve tarihi kodda tutuluyor; ama her kullanıcının hangi metin sürümüne ve
   hangi kanaldan (kayıt / uygulama / Profil) onay verdiği belgede yazmıyor. Eklemek için Firestore
   kuralına bir alan eklenir ve kural konsola yapıştırılır.
6. **Hatırlatma e-postaları.** Çalışma hatırlatmaları da bu onaya bağlandı. İçinde kampanya yoksa ticari
   ileti sayılmayabilir; yine de onaysız kişiye gönderilmemeli.
7. **Hesap e-postaları ayrı.** Doğrulama ve hesap silme e-postaları onaysız gidebilir; içine kampanya
   ya da tanıtım karıştırılmamalı.
8. **Yurt dışı aktarım (KVKK m.9).** E-posta Yandex (Rusya) üzerinden gidiyor; standart sözleşme ve
   Kurum'a bildirim yükümlülüğü takip edilmeli. Toplu gönderim için AB'de sunucusu olan bir hizmet
   düşünülebilir (yeni servis, karar şirketin).
9. **VERBİS.** Komodor'un VERBİS kaydı yükümlülüğü varsa (çalışan sayısı / mali bilanço eşiği),
   Pollangu veri kategorileri (e-posta onayı dahil) oraya işlenmeli.
