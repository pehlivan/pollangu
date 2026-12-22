import type { Metadata } from "next";
import Link from "next/link";
import { ORTAK_OG } from "../paylasim";

export const metadata: Metadata = {
  title: "Gizlilik Politikası",
  description:
    "Pollangu (site ve Android uygulaması) hangi bilgileri neden saklar, kimlerle paylaşır ve bunları nasıl silebilirsin.",
  alternates: { canonical: "/gizlilik" },
  openGraph: {
    ...ORTAK_OG,
    url: "/gizlilik",
    title: "Gizlilik Politikası · Pollangu",
    description:
      "Pollangu (site ve Android uygulaması) hangi bilgileri neden saklar, kimlerle paylaşır ve bunları nasıl silebilirsin.",
  },
};

const GUNCELLEME = "22 Aralık 2026";

const baglanti = "font-semibold text-[#173f4a] underline";

export default function GizlilikSayfasi() {
  return (
    <main className="marka-zemin flex flex-1 justify-center px-4 py-12">
      <article className="gizlilik relative z-10 w-full max-w-3xl rounded-3xl bg-white p-6 text-slate-800 shadow-xl md:p-10">
        <h1 className="marka-baslik text-4xl text-[#173f4a]">Gizlilik Politikası</h1>
        <p className="mt-2 text-sm text-slate-500">Son güncelleme: {GUNCELLEME}</p>

        <p>
          Pollangu ücretsiz bir dil öğrenme hizmetidir: pollangu.com sitesi ve Pollangu Android uygulaması. Bu sayfa,
          Pollangu&apos;yu kullanırken hangi bilgilerin saklandığını, neden saklandığını, ne kadar tutulduğunu ve
          bunları nasıl silebileceğini açıklar. Site ve uygulama aynı hesabı ve aynı verileri kullanır; bu politika
          ikisi için de geçerlidir. Bilgilerini satmayız, reklam için kullanmayız ve reklam izleme araçları kullanmayız.
        </p>

        <h2>1. Veri sorumlusu</h2>
        <p>
          Kişisel verilerinden sorumlu olan şirket <b>Mentorise Ltd</b>&apos;dir (İngiltere ve Galler&apos;de kayıtlı,
          şirket numarası 17222288). Adres: 167-169 Great Portland Street, 5th Floor, London W1W 5PF, Birleşik Krallık.
          Gizlilikle ilgili her soru ve istek için:{" "}
          <a href="mailto:info@pollangu.com" className={baglanti}>
            info@pollangu.com
          </a>
          .
        </p>

        <h2>2. Giriş yapmadan (misafir) kullanım</h2>
        <p>
          Giriş yapmadan da Pollangu&apos;nun tamamını kullanabilirsin. Bu durumda ilerlemen (XP, seri, açtığın
          çiçekler, seçtiğin dil ve ayarların) yalnız kendi cihazında (tarayıcının ya da uygulamanın yerel deposunda)
          tutulur ve sunucularımıza gönderilmez. Tarayıcı ya da uygulama verisini silersen bu ilerleme de silinir.
        </p>

        <h2>3. Hesap açtığında saklanan bilgiler</h2>
        <p>Google ya da e-posta ile giriş yaparsan, ilerlemen cihazlar arasında taşınsın diye şunlar saklanır:</p>
        <ul>
          <li>
            <b>Hesap bilgileri:</b> e-posta adresin, Google ile girdiysen Google hesabındaki adın ve hesabın açılış/son
            giriş tarihleri. E-posta ile girişte şifren Firebase tarafından güvenli biçimde saklanır; biz şifreni
            göremeyiz.
          </li>
          <li>
            <b>Profil (isteğe bağlı):</b> kendin yazarsan adın, yaşın ve mesleğin.
          </li>
          <li>
            <b>Öğrenme ilerlemen:</b> XP, seri, çalıştığın dil ve seviyeler, açtığın cümleler ve çiçek puanların, seviye
            testi sonucun, Kelime Bahçem koleksiyonun, rozetlerin, Sınav Bahçesi ilerlemen ve günlük beceri sayaçların
            (kaç dinleme, okuma, yazma ve konuşma sorusu çözdüğün).
          </li>
          <li>
            <b>Lig ayarların:</b> seçtiğin avatar ve sıralamada görünüp görünmeme tercihin.
          </li>
          <li>
            <b>Bildirim kaydı (yalnız bildirimleri açarsan):</b> cihazına bildirim gönderebilmek için cihaz başına bir
            bildirim belirteci ve en son hangi gün bildirim gönderdiğimiz.
          </li>
        </ul>
        <p>
          Bu bilgileri hizmeti sunmak (ilerlemeni kaydetmek, cihazlar arasında taşımak, lig sıralamasını kurmak,
          istersen hatırlatma göndermek) ve siteyi iyileştirmek için kullanırız. Hukuki dayanağımız, istediğin hizmeti
          sunmamız (sözleşmenin ifası) ve hizmeti güvenli ve çalışır tutmaktaki meşru menfaatimizdir; bildirimler yalnız
          senin açık izninle gönderilir.
        </p>

        <h2>4. Lig sıralaması</h2>
        <p>
          Lig&apos;de başka öğrenciler yalnız adını (ilk adın ve soyadının baş harfi), avatarını, haftalık XP&apos;ni,
          serini ve çiçek sayını görebilir. E-posta adresin hiçbir zaman gösterilmez. Lig ayarlarından sıralamada
          görünmemeyi seçebilirsin.
        </p>

        <h2>5. Konuşma ve dinleme</h2>
        <p>
          Konuşma ve dinleme alıştırmaları cihazının kendi ses özelliklerini kullanır: sitede tarayıcının konuşma
          özelliği (Web Speech), Android uygulamasında telefonun konuşma tanıma ve metin okuma hizmeti. Ses kaydını biz
          almayız ve saklamayız; bize yalnız tanınan metin üzerinden doğru/yanlış sonucu ulaşır. Ancak konuşmayı yazıya
          çeviren hizmet sesini kendi sunucularına gönderebilir: bazı tarayıcılarda (örneğin Chrome ve Edge) Google ya
          da Microsoft, Android telefonlarda çoğunlukla Google. Bu işlem o hizmetin kendi gizlilik koşullarına tabidir.
          Mikrofon izni yalnız konuşma alıştırmasında istenir; tarayıcı ya da telefon ayarlarından her zaman
          kapatabilirsin.
        </p>

        <h2>6. Bildirimler</h2>
        <p>
          Bildirimler kapalı gelir ve yalnız Profil&apos;deki Bildirimler anahtarına dokunup izin verirsen açılır.
          Açarsan seri hatırlatması, kazandığın rozetler ve yenilik duyuruları gönderebiliriz. Bildirimleri
          Profil&apos;den ya da cihaz ayarlarından istediğin an kapatabilirsin; çıkış yaptığında o cihazın bildirim
          kaydı silinir.
        </p>

        <h2>7. Çerezler ve yerel depolama</h2>
        <p>
          Yalnız giriş yaptığında oturumunu açık tutmak için zorunlu bir oturum çerezi (<code>__session</code>)
          kullanırız. İlerlemen ve tercihlerin (ör. ses ve klavye ayarı) cihazının yerel deposunda tutulur; adım
          sayacının bir kez sayılan adımları ve geldiğin bağlantının kampanya etiketi de orada durur. Reklam, izleme ya
          da pazarlama çerezi kullanmayız.
        </p>

        <h2>8. Bilgilerin nerede tutulur, kimler görür</h2>
        <ul>
          <li>
            <b>Google Firebase</b> (kimlik doğrulama, veritabanı ve bildirim gönderimi): hesap, ilerleme ve bildirim
            bilgilerin burada saklanır. Güvenlik kuralları gereği her kullanıcı yalnız kendi verisini okuyup yazabilir.
          </li>
          <li>
            <b>Vercel</b> (barındırma): site ve uygulamanın sunucu tarafı Vercel üzerinde çalışır; sunucu kayıtlarında,
            her web sitesinde olduğu gibi, IP adresi ve tarayıcı bilgisi kısa süreli tutulabilir.
          </li>
          <li>
            <b>Vercel Web Analytics</b> (ziyaret istatistiği): hangi sayfaların kaç kez görüntülendiğini çerezsiz ve
            anonim olarak sayar. Yalnız sayfanın yolu (ör. <code>/app</code>) gönderilir; adın, e-posta adresin ya da
            hesap kimliğin gönderilmez.
          </li>
          <li>
            <b>Adım sayacı (kendi sayacımız):</b> kaç kişinin dil seçtiğini, ilk çiçeğe başlayıp bitirdiğini, kayıt
            olduğunu, giriş yaptığını, ertesi gün geri geldiğini ve Kovan&apos;a, YDS Bahçesi&apos;ne ya da TOEFL
            Bahçesi&apos;ne ilk kez girdiğini günlük toplam olarak sayarız. Sayaçta kim olduğun, e-posta adresin, hesap
            kimliğin, IP adresin ya da cihaz kimliğin tutulmaz; yalnız &quot;bugün 12 kişi İspanyolca seçti&quot; gibi
            bir sayı artar. Siteye bir reklam ya da paylaşım bağlantısıyla geldiysen bağlantıdaki kampanya etiketi
            (utm_source, utm_medium, utm_campaign) cihazında saklanır ve yalnız kayıt sayısına kaynak olarak eklenir.
          </li>
          <li>
            <b>Yapay zekâ geri bildirimi (yalnız TOEFL Bahçesi&apos;nde, girişliyken, düğmeye basarsan):</b> Görev
            adımında &quot;Geri bildirim al&quot;a dokunduğunda yazdığın metin ya da konuşma tanımanın yazıya geçirdiği
            cevabın, görevin metniyle birlikte Vercel AI Gateway üzerinden bir yapay zekâ modeline (Google Gemini)
            gönderilir. Adın, e-posta adresin ya da hesap kimliğin gönderilmez; ses kaydı hiç gönderilmez ve alınmaz.
            Metnini saklamayız ve kayıtlara yazmayız; yalnız günde kaç geri bildirim aldığını (en fazla 3 yazma, 3
            konuşma) ve dönen tahmini bant aralığını ilerlemende tutarız. Geri bildirim bir tahmindir, resmi puan
            değildir.
          </li>
          <li>
            <b>Cloudflare</b> (alan adı, güvenlik ve sayfa hızı ölçümü): istekler Cloudflare üzerinden geçer. Cloudflare
            Web Analytics, sayfaların ne kadar hızlı yüklendiğini çerezsiz ölçer; sayfanın adresi, tarayıcı türü ve
            yükleme süreleri gönderilir, adın, e-posta adresin ya da hesap kimliğin gönderilmez. Cloudflare ayrıca
            sayfadaki e-posta adreslerini spam botlarından gizler.
          </li>
          <li>
            <b>Google Play</b> (yalnız Android uygulaması): uygulamayı Google Play&apos;den indirirsen, indirme ve
            uygulama çökme raporları Google&apos;ın kendi koşullarına göre işlenir.
          </li>
          <li>
            <b>Pollangu yöneticileri:</b> destek vermek, siteyi iyileştirmek ve öğrenme istatistiklerini görmek için
            hesap ve ilerleme bilgilerine erişebilir.
          </li>
        </ul>
        <p>
          Bu hizmet sağlayıcıların sunucuları Türkiye ve Birleşik Krallık dışında (ör. Avrupa Birliği ve ABD) olabilir;
          aktarım, sağlayıcıların standart sözleşme hükümleri gibi yasal güvencelerle yapılır. Bu hizmetler dışında
          bilgilerini kimseyle paylaşmayız; yasal bir zorunluluk olursa yalnız gerektiği kadarını.
        </p>

        <h2>9. Ne kadar saklanır</h2>
        <ul>
          <li>Hesap, profil ve öğrenme ilerlemen: hesabını silene kadar.</li>
          <li>Günlük beceri sayaçları: son 120 gün; daha eskisi kendiliğinden silinir.</li>
          <li>Bildirim belirteci: bildirimleri kapatana, çıkış yapana ya da belirteç geçersiz olana kadar.</li>
          <li>Sunucu kayıtları: barındırma sağlayıcısının kısa saklama süresi boyunca (genellikle birkaç gün).</li>
        </ul>

        <h2>10. Hesabını ve verilerini silme</h2>
        <p>
          Hesabını ve bütün verilerini istediğin an kendin silebilirsin: uygulamada ya da sitede Profil ekranının
          altındaki <b>Hesabımı sil</b> düğmesiyle veya{" "}
          <Link href="/hesap-sil" className={baglanti}>
            pollangu.com/hesap-sil
          </Link>{" "}
          sayfasından. Silme hemen yapılır ve geri alınamaz; ayrıntılar o sayfada. Giriş yapamıyorsan hesabına kayıtlı
          e-posta adresinden{" "}
          <a href="mailto:info@pollangu.com" className={baglanti}>
            info@pollangu.com
          </a>{" "}
          adresine yaz; en geç 30 gün içinde sileriz.
        </p>

        <h2>11. Hakların</h2>
        <p>
          Türkiye&apos;de 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK), Birleşik Krallık&apos;ta UK GDPR ve
          Avrupa Birliği&apos;nde GDPR kapsamında bilgilerine erişmeyi, düzeltilmesini, silinmesini, işlenmesinin
          kısıtlanmasını, bir kopyasını almayı ve işlenmesine itiraz etmeyi isteyebilirsin. Profil bilgilerini
          uygulamadaki Profil ekranından kendin değiştirebilirsin; diğer istekler için info@pollangu.com adresine yaz.
          Yanıtımızdan memnun kalmazsan bulunduğun ülkenin veri koruma kurumuna (Türkiye&apos;de KVKK Kurumu, Birleşik
          Krallık&apos;ta ICO) şikâyette bulunabilirsin.
        </p>

        <h2>12. Çocuklar</h2>
        <p>
          Pollangu her yaştan öğrenciye açıktır. Küçük yaştaki çocukların hesap açmadan, misafir olarak kullanmasını ya
          da bir ebeveyn gözetiminde hesap açmasını öneririz.
        </p>

        <h2>13. Değişiklikler</h2>
        <p>
          Bu politikayı zaman zaman güncelleyebiliriz. Önemli değişiklikleri bu sayfada, üstteki tarihle birlikte
          duyururuz.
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
