import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ORTAK_OG } from "../paylasim";

export const metadata: Metadata = {
  title: "Gizlilik Politikası",
  description:
    "Pollangu (site ve Android uygulaması) hangi bilgileri neden işler, kimlerle paylaşır, ne kadar saklar ve bunları nasıl silebilirsin. KVKK aydınlatma metni.",
  alternates: { canonical: "/gizlilik" },
  openGraph: {
    ...ORTAK_OG,
    url: "/gizlilik",
    title: "Gizlilik Politikası · Pollangu",
    description:
      "Pollangu (site ve Android uygulaması) hangi bilgileri neden işler, kimlerle paylaşır, ne kadar saklar ve bunları nasıl silebilirsin. KVKK aydınlatma metni.",
  },
};

const GUNCELLEME = "1 Ocak 2027";

const baglanti = "font-semibold text-[#173f4a] underline";

const Eposta = () => (
  <a href="mailto:info@pollangu.com" className={baglanti}>
    info@pollangu.com
  </a>
);

function Tablo({ baslik, satirlar }: { baslik: string[]; satirlar: ReactNode[][] }) {
  return (
    <div className="tablo-kap">
      <table>
        <thead>
          <tr>
            {baslik.map((b) => (
              <th key={b} scope="col">
                {b}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {satirlar.map((s, i) => (
            <tr key={i}>
              {s.map((h, j) => (
                <td key={j}>{h}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function GizlilikSayfasi() {
  return (
    <main className="marka-zemin flex flex-1 justify-center px-4 py-12">
      <article className="gizlilik relative z-10 w-full max-w-3xl rounded-3xl bg-white p-6 text-slate-800 shadow-xl md:p-10">
        <h1 className="marka-baslik text-4xl text-[#173f4a]">Gizlilik Politikası ve KVKK Aydınlatma Metni</h1>
        <p className="mt-2 text-sm text-slate-500">Son güncelleme: {GUNCELLEME}</p>

        <p>
          Pollangu ücretsiz bir dil öğrenme hizmetidir: pollangu.com sitesi ve Pollangu Android uygulaması. Site ve
          uygulama aynı hesabı ve aynı verileri kullanır; bu metin ikisi için de geçerlidir. Bilgilerini satmayız,
          reklam için kullanmayız ve reklam izleme araçları kullanmayız.
        </p>

        <h2>1. Veri sorumlusu ve yayıncı</h2>
        <p>
          Kişisel verilerinden 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında veri sorumlusu olarak{" "}
          <b>Komodor Eğitim ve Bilişim Anonim Şirketi</b> sorumludur. Adres: Kurtköy Mah. Ankara Cad. Yelken Plaza No:
          289 İç Kapı No: 21, Pendik / İstanbul, Türkiye. MERSİS no: 0576103467500001. Gizlilikle ilgili her soru ve
          istek için: <Eposta />.
        </p>
        <p>
          Pollangu Android uygulaması Google Play&apos;de <b>Mentorise Ltd</b> (İngiltere ve Galler&apos;de kayıtlı,
          şirket no 17222288; Google Play&apos;deki geliştirici adı &quot;Mentorise&quot;) tarafından yayımlanır.
          Mentorise Ltd uygulamanın yayıncısıdır; kullanıcı verilerini Komodor&apos;un talimatıyla ve yalnız hizmeti
          sunmak için işleyebilir.
        </p>

        <h2>2. Giriş yapmadan (misafir) kullanım</h2>
        <p>
          Giriş yapmadan da Pollangu&apos;nun çoğunu kullanabilirsin. Bu durumda ilerlemen (XP, seri, açtığın çiçekler,
          seçtiğin dil ve ayarların) yalnız kendi cihazında tutulur ve sunucularımıza gönderilmez. Tarayıcı ya da
          uygulama verisini silersen bu ilerleme de silinir.
        </p>

        <h2>3. Hesap açtığında işlenen bilgiler</h2>
        <ul>
          <li>
            <b>Hesap bilgileri:</b> e-posta adresin, Google ile girdiysen Google hesabındaki adın, hesabın açılış ve son
            giriş tarihleri. Şifren Firebase tarafından güvenli biçimde saklanır; biz şifreni göremeyiz.
          </li>
          <li>
            <b>Profil (isteğe bağlı):</b> kendin yazarsan adın, yaşın ve mesleğin.
          </li>
          <li>
            <b>Öğrenme ilerlemen:</b> XP, seri, çalıştığın diller ve seviyeler, açtığın cümleler ve çiçek puanların,
            seviye testi sonuçların, Kelime Bahçem koleksiyonun, Zorlandıklarım listen, rozetlerin ve anı mühürlerin,
            YDS, TOEFL ve IELTS ilerlemen (IELTS&apos;te hazırlandığın tür: General Training ya da Academic; seçersen
            hedef bandın ve sınav tarihin), TOEFL ve IELTS geri bildiriminden dönen tahmini bant aralığı ve günlük
            beceri sayaçların.
          </li>
          <li>
            <b>Lig ayarların:</b> seçtiğin avatar, sıralamada görünüp görünmeme tercihin ve haftalık lig kademen (ör.
            Lale Ligi).
          </li>
          <li>
            <b>Bildirim kaydı (yalnız sitede bildirimleri açarsan):</b> tarayıcına bildirim gönderebilmek için cihaz
            başına bir bildirim belirteci ve en son hangi gün bildirim gönderdiğimiz.
          </li>
          <li>
            <b>Bizimle yazışmaların:</b> <Eposta /> adresine yazdığın e-postalar.
          </li>
        </ul>
        <p>
          Bu bilgiler senin girdiğin bilgilerden ve uygulamayı kullanırken elektronik ortamda otomatik olarak toplanır.
        </p>

        <h2>4. Amaçlar ve hukuki sebepler</h2>
        <Tablo
          baslik={["Amaç", "Veriler", "KVKK m. 5 hukuki sebebi"]}
          satirlar={[
            [
              "Hesabı açmak, girişi sağlamak, ilerlemeni kaydedip cihazlar arasında taşımak",
              "Hesap, profil, öğrenme ilerlemesi",
              "Sözleşmenin kurulması ve ifası (m. 5/2-c)",
            ],
            ["Lig sıralamasını kurmak", "Ad, avatar, haftalık XP, seri, çiçek sayısı", "Sözleşmenin ifası (m. 5/2-c)"],
            [
              "TOEFL ve IELTS yapay zekâ geri bildirimi vermek",
              "Yazdığın ya da söylediğin cevap",
              "Sözleşmenin ifası; düğmeye bastığında (m. 5/2-c)",
            ],
            ["Bildirim göndermek", "Bildirim belirteci", "Sözleşmenin ifası; yalnız sen açarsan (m. 5/2-c)"],
            [
              "Yenilik, kampanya ve çalışma hatırlatması e-postası göndermek",
              "E-posta adresi, onay ve geri alma tarihleri",
              "Açık rızan (ayrı onay kutusu)",
            ],
            [
              "Hizmeti güvenli tutmak, kötüye kullanımı önlemek",
              "IP adresi, giriş kayıtları",
              "Meşru menfaat (m. 5/2-f)",
            ],
            [
              "Hizmeti iyileştirmek (toplu istatistik)",
              "Sayfa görüntüleme ve adım sayaçları (siteye geldiğin bağlantının kaynağına ve giriş yöntemine göre de: Google ya da e-posta); kişiyi tanımlamaz",
              "Meşru menfaat (m. 5/2-f)",
            ],
            ["Taleplerini yanıtlamak", "Yazışmalar", "Hukuki yükümlülük ve hakkın tesisi (m. 5/2-ç, e)"],
          ]}
        />

        <h2>5. Lig sıralaması</h2>
        <p>
          Lig&apos;de başka öğrenciler yalnız adını (ilk adın ve soyadının baş harfi), avatarını, haftalık XP&apos;ni,
          serini ve çiçek sayını görebilir. E-posta adresin hiçbir zaman gösterilmez. Hesap açtığında sıralamada
          görünürsün; Lig ayarlarından istediğin an görünmemeyi seçebilirsin. Haftalık sıralamada seninle aynı ligdeki
          bir grup öğrenci listelenir; grubun ilk sıraları her pazartesi bir üst lige çıkar, son sıraları bir alt lige
          iner. Bunun için hangi ligde olduğun saklanır.
        </p>

        <h2>6. Yapay zekâ geri bildirimi (TOEFL ve IELTS Bahçeleri)</h2>
        <p>
          Bu özellik bir yapay zekâ sistemidir; geri bildirimi bir insan değil, yapay zekâ yazar. Yalnız girişliyken ve
          &quot;Geri bildirim al&quot; düğmesine bastığında, yazdığın metin ya da konuşma tanımanın yazıya geçirdiği
          cevabın, görevin metniyle birlikte Anthropic&apos;in yapay zekâ modeline (Claude, Anthropic PBC, ABD)
          gönderilir. Adın, e-posta adresin ya da hesap kimliğin gönderilmez; ses kaydı gönderilmez. Biz metnini
          saklamayız ve kayıtlara yazmayız; yalnız günde kaç geri bildirim aldığını ve dönen tahmini bant aralığını
          tutarız. TOEFL ve IELTS Bahçeleri aynı günlük hakkı paylaşır. Konuşma geri bildirimi yalnız yazıya geçen metne
          bakar, telaffuzunu değerlendirmez. Anthropic metni kendi ticari koşulları ve kötüye kullanım denetimleri
          çerçevesinde sınırlı süre işleyebilir. Geri bildirim bir tahmindir, resmi puan değildir. Geri bildirimde
          uygunsuz bir şey görürsen ekrandaki &quot;Bildir&quot; düğmesiyle bize iletebilirsin.
        </p>

        <h2>7. Konuşma ve dinleme</h2>
        <p>
          Konuşma ve dinleme alıştırmaları cihazının kendi ses özelliklerini kullanır: sitede tarayıcının konuşma
          özelliği, Android uygulamasında telefonun konuşma tanıma ve metin okuma hizmeti. Ses kaydını biz almayız ve
          saklamayız; bize yalnız tanınan metin üzerinden doğru ya da yanlış sonucu ulaşır. Konuşmayı yazıya çeviren
          hizmet sesini kendi sunucularına gönderebilir (tarayıcıya göre Google ya da Microsoft, Android&apos;de
          çoğunlukla Google); bu işlem o hizmetin kendi koşullarına tabidir. Mikrofon izni yalnız konuşma alıştırmasında
          istenir.
        </p>

        <h2>8. Bildirimler ve e-postalar</h2>
        <p>
          Sitedeki bildirimler kapalı gelir ve yalnız Profil&apos;deki anahtara dokunup izin verirsen açılır; seri
          hatırlatması, rozetler ve yenilik duyuruları içerir. Hesabınla ilgili zorunlu bilgileri (ör. hesap silme
          onayı) e-postayla gönderebiliriz. Yenilikleri, kampanyaları ve çalışma hatırlatmalarını e-postayla yalnız
          ayrıca onay verdiysen göndeririz. Bu onay e-postayla kayıtta formda, Google ile girenlere ve önceden kayıtlı
          kullanıcılara ise ilk çiçekten sonra uygulamada bir kez, işaretsiz bir kutuyla sorulur; istersen “Hayır”
          diyebilirsin; onay ve geri alma tarihlerini saklarız; onayını Profil&apos;den ya da e-postayı yanıtlayarak
          istediğin an geri alabilirsin.
        </p>

        <h2>9. Hizmet sağlayıcılar ve yurt dışına aktarım</h2>
        <p>
          Pollangu&apos;yu çalıştırmak için aşağıdaki hizmetleri kullanıyoruz. Bu şirketler verini yalnız bizim adımıza
          ve hizmeti sunmak için işler; kendi amaçları için kullanmaları sözleşmeleriyle sınırlıdır.
        </p>
        <Tablo
          baslik={["Sağlayıcı", "Ne için", "Verinin bulunduğu yer"]}
          satirlar={[
            [
              "Google Firebase (Google LLC)",
              "Giriş (Authentication), hesap ve ilerleme verisi (Firestore), site bildirimleri",
              <>Giriş: ABD. Veritabanı: Almanya (Frankfurt, Avrupa Birliği)</>,
            ],
            [
              "Vercel Inc.",
              "Sitenin ve sunucu fonksiyonlarının barındırılması, ziyaret istatistikleri (çerezsiz, toplu)",
              "ABD",
            ],
            ["Anthropic PBC", "TOEFL ve IELTS yapay zekâ geri bildirimi (yalnız 6. bölümdeki durumda)", "ABD"],
            ["Cloudflare Inc.", "Alan adı, güvenlik ve trafiğin iletilmesi", "Dünya genelindeki sunucular"],
            [
              "Yandex 360 (sözleşme tarafı Air Smart Advertising Solutions FZ-LLC, BAE)",
              "info@pollangu.com e-posta hizmeti",
              "Rusya",
            ],
            ["Mentorise Ltd", "Android uygulamasının Google Play'de yayımlanması", "Birleşik Krallık"],
          ]}
        />
        <p>
          Google Play&apos;den indirdiğinde Google, indirme ve ödeme bilgilerini kendi gizlilik politikasına göre işler.
        </p>
        <p>
          Bu sağlayıcıların bir kısmı Türkiye dışında olduğu için verilerin yurt dışına aktarılır. Bu aktarımlar için
          KVKK m. 9 uyarınca Kişisel Verileri Koruma Kurulu&apos;nun ilan ettiği standart sözleşmeleri sağlayıcılarla
          imzalama ve Kurum&apos;a bildirme sürecindeyiz. Süreç tamamlandığında bu bölümü güncelleyeceğiz.
        </p>

        <h2>10. Güvenlik</h2>
        <ul>
          <li>Site ve uygulama ile sunucularımız arasındaki tüm trafik HTTPS ile şifrelenir.</li>
          <li>Veritabanı kuralları her kullanıcının yalnız kendi verisini okuyup yazmasına izin verir.</li>
          <li>
            Oturum çerezi tarayıcı kodu tarafından okunamaz, yalnız şifreli bağlantıda gönderilir ve 14 gün sonra sona
            erer.
          </li>
          <li>Şifreler Firebase tarafından saklanır; biz göremeyiz.</li>
          <li>Yönetim paneline yalnız yetkili kişi erişir.</li>
        </ul>
        <p>
          Hiçbir sistem kusursuz değildir. Bir güvenlik ihlali verini etkilerse KVKK&apos;nın öngördüğü şekilde
          Kurul&apos;a ve sana bildiririz.
        </p>

        <h2>11. Saklama süreleri</h2>
        <Tablo
          baslik={["Veri", "Ne kadar süre"]}
          satirlar={[
            ["Hesap, profil ve öğrenme ilerlemesi", "Hesabın açık olduğu sürece; silme isteğinde hemen silinir"],
            [
              "Giriş kaydı (Firebase)",
              "Hesap silindikten sonra Google'ın sistemlerinden en geç 180 gün içinde silinir",
            ],
            ["Sunucu ve güvenlik kayıtları (IP adresi gibi)", "Sağlayıcının süresi kadar, genellikle birkaç hafta"],
            ["Yönetim işlem kayıtları", "2 yıl; daha eskileri kendiliğinden silinir"],
            ["E-posta yazışmaları", "Son yazışmadan itibaren 2 yıl"],
            ["Duyuru onayı kaydı", "Onayın geri alınmasından sonra ispat için 1 yıl"],
            ["Toplu istatistikler", "Kişiyi tanımlamadığı için süresiz"],
          ]}
        />
        <p>Süresi dolan veriler silinir, yok edilir ya da anonim hale getirilir.</p>

        <h2>12. Hesabını silmek</h2>
        <p>Hesabını istediğin an iki yoldan silebilirsin:</p>
        <ul>
          <li>Uygulamada ya da sitede Profil › Hesabını sil adımlarıyla.</li>
          <li>
            Uygulamayı silmiş olsan bile{" "}
            <Link href="/hesap-sil" className={baglanti}>
              pollangu.com/hesap-sil
            </Link>{" "}
            sayfasından ya da <Eposta /> adresine hesabının e-posta adresinden yazarak.
          </li>
        </ul>
        <p>
          Silme onaylandığında hesabın, profilin, öğrenme ilerlemen, lig kaydın ve bildirim kayıtların hemen silinir.
          11. bölümde yazılı kayıtlar orada belirtilen süre boyunca kalır. Silme geri alınamaz.
        </p>

        <h2>13. KVKK kapsamındaki hakların</h2>
        <p>KVKK m. 11 uyarınca şunları isteyebilirsin:</p>
        <ul>
          <li>Kişisel verilerinin işlenip işlenmediğini öğrenmek ve işlendiyse bilgi istemek.</li>
          <li>İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenmek.</li>
          <li>Yurt içinde ya da yurt dışında verilerin aktarıldığı üçüncü kişileri bilmek.</li>
          <li>Eksik ya da yanlış işlenen verilerin düzeltilmesini istemek.</li>
          <li>Verilerinin silinmesini ya da yok edilmesini istemek.</li>
          <li>Düzeltme ve silme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini istemek.</li>
          <li>Yalnız otomatik sistemlerle analiz edilmesi sonucunda aleyhine bir sonuç çıkmasına itiraz etmek.</li>
          <li>Kanuna aykırı işleme nedeniyle zarara uğrarsan zararın giderilmesini talep etmek.</li>
        </ul>
        <p>
          Başvurunu <Eposta /> adresine kayıtlı e-posta adresinden ya da 1. bölümdeki adrese yazılı olarak
          iletebilirsin. Başvurunu en geç 30 gün içinde ücretsiz olarak sonuçlandırırız. Yanıtımızı yeterli bulmazsan
          Kişisel Verileri Koruma Kurulu&apos;na şikayette bulunabilirsin.
        </p>
        <p>
          Türkiye dışında yaşıyorsan, yaşadığın ülkenin veri koruma kanunlarının sana tanıdığı hakları da aynı adresten
          kullanabilirsin.
        </p>

        <h2>14. Yaş sınırı</h2>
        <p>
          Pollangu 13 yaş ve üzeri içindir. 13 yaşından küçüklerin hesap açmasını istemiyoruz. 13 yaşından küçük bir
          çocuğun hesap açtığını öğrenirsek hesabı ve verilerini sileriz; bunu fark eden ebeveynler <Eposta /> adresine
          yazabilir. 18 yaşından küçüksen Pollangu&apos;yu ailenin bilgisiyle kullanmanı öneririz.
        </p>

        <h2>15. Çerezler ve yerel depolama</h2>
        <p>
          Girişini hatırlamak için yalnız zorunlu bir oturum çerezi kullanırız. Misafir ilerlemen ve ayarların cihazının
          yerel depolamasında tutulur. Reklam ya da takip çerezi kullanmayız. Ziyaret istatistiklerimiz çerez kullanmaz
          ve kişiyi tanımlamaz.
        </p>

        <h2>16. Bu metindeki değişiklikler</h2>
        <p>
          Bu metni zaman zaman güncelleyebiliriz. Tarih en üstte yazar. Önemli bir değişiklik olursa uygulamada ya da
          e-postayla haber veririz.
        </p>

        <h2>17. İletişim</h2>
        <p>
          Komodor Eğitim ve Bilişim A.Ş. · <Eposta /> · Kurtköy Mah. Ankara Cad. Yelken Plaza No: 289 İç Kapı No: 21,
          Pendik / İstanbul
        </p>

        <p className="mt-8">
          <Link href="/" className="font-semibold text-[#173f4a] underline">
            Ana sayfaya dön
          </Link>
        </p>
      </article>
    </main>
  );
}
