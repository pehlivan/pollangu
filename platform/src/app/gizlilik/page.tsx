import type { Metadata } from "next";
import Link from "next/link";
import { ORTAK_OG } from "../paylasim";

export const metadata: Metadata = {
  title: "Gizlilik Politikası",
  description: "Pollangu hangi bilgileri neden saklar, kimlerle paylaşır ve bunları nasıl silebilirsin.",
  alternates: { canonical: "/gizlilik" },
  openGraph: {
    ...ORTAK_OG,
    url: "/gizlilik",
    title: "Gizlilik Politikası · Pollangu",
    description: "Pollangu hangi bilgileri neden saklar, kimlerle paylaşır ve bunları nasıl silebilirsin.",
  },
};

const GUNCELLEME = "20 Aralık 2026";

export default function GizlilikSayfasi() {
  return (
    <main className="marka-zemin flex flex-1 justify-center px-4 py-12">
      <article className="gizlilik relative z-10 w-full max-w-3xl rounded-3xl bg-white p-6 text-slate-800 shadow-xl md:p-10">
        <h1 className="marka-baslik text-4xl text-[#287677]">Gizlilik Politikası</h1>
        <p className="mt-2 text-sm text-slate-500">Son güncelleme: {GUNCELLEME}</p>

        <p>
          Pollangu (pollangu.com) ücretsiz bir dil öğrenme sitesidir. Bu sayfa, siteyi kullanırken hangi bilgilerin
          saklandığını, neden saklandığını ve bunları nasıl silebileceğini açıklar. Bilgilerini satmayız, reklam için
          kullanmayız ve reklam izleme araçları kullanmayız.
        </p>

        <h2>1. Giriş yapmadan (misafir) kullanım</h2>
        <p>
          Giriş yapmadan da Pollangu&apos;nun tamamını kullanabilirsin. Bu durumda ilerlemen (XP, seri, açtığın
          çiçekler, seçtiğin dil ve ayarların) yalnız kendi tarayıcının yerel deposunda (localStorage) tutulur ve
          sunucularımıza gönderilmez. Tarayıcı verilerini temizlersen bu ilerleme silinir.
        </p>

        <h2>2. Hesap açtığında saklanan bilgiler</h2>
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
            testi sonucun, Kelime Bahçem koleksiyonun ve günlük beceri sayaçların (kaç dinleme, okuma, yazma ve konuşma
            sorusu çözdüğün).
          </li>
          <li>
            <b>Lig ayarların:</b> seçtiğin avatar ve sıralamada görünüp görünmeme tercihin.
          </li>
        </ul>

        <h2>3. Lig sıralaması</h2>
        <p>
          Lig&apos;de başka öğrenciler yalnız adını (ilk adın ve soyadının baş harfi), avatarını, haftalık XP&apos;ni,
          serini ve çiçek sayını görebilir. E-posta adresin hiçbir zaman gösterilmez. Lig ayarlarından sıralamada
          görünmemeyi seçebilirsin.
        </p>

        <h2>4. Konuşma ve dinleme</h2>
        <p>
          Konuşma ve dinleme alıştırmaları tarayıcının kendi ses özelliklerini (Web Speech) kullanır. Ses kaydını biz
          almayız ve saklamayız. Ancak bazı tarayıcılar (örneğin Chrome ve Edge) konuşmayı yazıya çevirmek için sesini
          kendi sunucularına (Google, Microsoft) gönderebilir; bu, tarayıcının kendi gizlilik koşullarına tabidir.
          Mikrofon izni yalnız konuşma alıştırmasında istenir ve tarayıcı ayarlarından her zaman kapatılabilir.
        </p>

        <h2>5. Çerezler</h2>
        <p>
          Yalnız giriş yaptığında oturumunu açık tutmak için zorunlu bir oturum çerezi (<code>__session</code>)
          kullanırız. Reklam, izleme ya da pazarlama çerezi kullanmayız.
        </p>

        <h2>6. Bilgilerin nerede tutulur, kimler görür</h2>
        <ul>
          <li>
            <b>Google Firebase</b> (kimlik doğrulama ve veritabanı): hesap ve ilerleme bilgilerin burada saklanır.
            Güvenlik kuralları gereği her kullanıcı yalnız kendi verisini okuyup yazabilir.
          </li>
          <li>
            <b>Vercel</b> (barındırma): site Vercel üzerinde çalışır; sunucu kayıtlarında, her web sitesinde olduğu
            gibi, IP adresi ve tarayıcı bilgisi kısa süreli tutulabilir.
          </li>
          <li>
            <b>Vercel Web Analytics</b> (ziyaret istatistiği): hangi sayfaların kaç kez görüntülendiğini çerezsiz ve
            anonim olarak sayar. Yalnız sayfanın yolu (ör. <code>/app</code>) gönderilir; adın, e-posta adresin ya da
            hesap kimliğin gönderilmez.
          </li>
          <li>
            <b>Cloudflare</b> (alan adı, güvenlik ve sayfa hızı ölçümü): siteye gelen istekler Cloudflare üzerinden
            geçer. Cloudflare Web Analytics, sayfaların ne kadar hızlı yüklendiğini çerezsiz ölçer; sayfanın adresi,
            tarayıcı türü ve yükleme süreleri gönderilir, adın, e-posta adresin ya da hesap kimliğin gönderilmez.
            Cloudflare ayrıca sayfadaki e-posta adreslerini spam botlarından gizler.
          </li>
          <li>
            <b>Pollangu yöneticileri:</b> destek vermek, siteyi iyileştirmek ve öğrenme istatistiklerini görmek için
            hesap ve ilerleme bilgilerine erişebilir.
          </li>
        </ul>
        <p>
          Bu hizmetler dışında bilgilerini kimseyle paylaşmayız; yasal bir zorunluluk olursa yalnız gerektiği kadarını.
        </p>

        <h2>7. Çocuklar</h2>
        <p>
          Pollangu her yaştan öğrenciye açıktır. Küçük yaştaki çocukların hesap açmadan, misafir olarak kullanmasını ya
          da bir ebeveyn gözetiminde hesap açmasını öneririz.
        </p>

        <h2>8. Haklarını kullanma ve silme</h2>
        <p>
          6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında bilgilerine erişmeyi, düzeltilmesini ya da
          silinmesini isteyebilirsin. Profil bilgilerini uygulamadaki Profil ekranından değiştirebilirsin. Hesabının ve
          tüm ilerlemenin silinmesini istersen, hesabına kayıtlı e-posta adresinden{" "}
          <a href="mailto:info@pollangu.com" className="font-semibold text-[#287677] underline">
            info@pollangu.com
          </a>{" "}
          adresine yazman yeterli; isteğini en geç 30 gün içinde yerine getiririz. Bu politika hakkındaki her soru için
          de aynı adrese yazabilirsin.
        </p>

        <h2>9. Değişiklikler</h2>
        <p>
          Bu politikayı zaman zaman güncelleyebiliriz. Önemli değişiklikleri bu sayfada, üstteki tarihle birlikte
          duyururuz.
        </p>

        <p className="mt-8">
          <Link href="/" className="font-semibold text-[#287677] underline">
            Ana sayfaya dön
          </Link>
        </p>
      </article>
    </main>
  );
}
