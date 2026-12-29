/**
 * Dil sayfalarının dile özgü metinleri (2026-12-21'de onaylanan taslaktan): giriş, Türkçe konuşan biri için
 * kolay ve zor yanlar, dile özgü SSS ve ilgili sınavlar. Sayılar ve örnek cümleler burada değil, paketten gelir.
 * Pollangu hakkındaki iddialar kodla doğrulanmıştır (ör. aksan ve noktalama cevapta yok sayılır, `cevap.ts`).
 * Metni değiştirince `sayfaTarihleri.ts` içindeki `dilSayfalari` tarihini de güncelle.
 */
export type DilTanitimi = {
  giris: string;
  kolay: string[];
  zor: string[];
  sss: { s: string; c: string }[];
  /** Yalnız sınavın adı ve kurumu; Pollangu'nun hazırlattığı söylenmez (YDS dışında). */
  sinavlar: string[];
};

export const DIL_TANITIMI: Record<string, DilTanitimi> = {
  en: {
    giris:
      "İngilizce iş, okul ve internetin ortak dili; Türkiye'de de en çok öğrenilen yabancı dil. Pollangu'da İngilizceyi kelime listesi ezberleyerek değil, “I am”, “There is a”, “Have you ever” gibi her gün kullanılan kalıplarla, cümle kurarak öğrenirsin.",
    kolay: [
      "Fiil kişiye göre neredeyse hiç değişmez (I like, you like, we like); isimlerin cinsiyeti yok.",
      "Latin alfabesi; harflerin çoğu tanıdık.",
    ],
    zor: [
      "Yazıldığı gibi okunmaz (read, bread, great). Bu yüzden her cümle sesli dinlenir, 🐢 ile yavaş da çalınabilir.",
      "Cümle sırası Türkçenin tersi (I drink water: ben içerim su). Kalıp önde sabit durduğu için sıra çiçek çiçek oturur.",
      "Zamanlar, özellikle present perfect (“I have never”, “Have you ever”); B1'de kendi çiçekleri var.",
    ],
    sss: [
      {
        s: "İngilizceye hiç bilmeden başlayabilir miyim?",
        c: "Evet. Tohum (A1) “I am” ile başlar. Biraz biliyorsan “Ormana gir” ile 15 soruluk seviye testini çöz, sana uygun seviyeden devam et.",
      },
      {
        s: "Dil bilgisi kuralı öğretiyor mu?",
        c: "Kuralı ezberletmez; aynı kalıbı sekiz farklı cümlede kullandırır. Kural, cümleleri kurarken kendiliğinden yerleşir.",
      },
      {
        s: "İngilizce kalıp sayfaları nedir?",
        c: "Her kalıbın 8 örnek cümlesi ve Türkçesi ayrı bir sayfada; bu sayfadaki “Tüm İngilizce kalıpları” bağlantısından hepsine ulaşırsın.",
      },
      {
        s: "İngilizce ile mi başlamalıyım, başka bir dille mi?",
        c: "Pollangu'da ilerleme her dil için ayrı tutulur; istediğin dilden başlayıp diğerine geçebilirsin, XP ve serin ortak kalır.",
      },
    ],
    sinavlar: [
      "YDS ve YÖKDİL (ÖSYM): Pollangu'da YDS için ayrı kalıp sayfaları var.",
      "TOEFL (ETS): Pollangu'da TOEFL Bahçesi var; okuma, dinleme, konuşma ve yazma çalışılır.",
      "IELTS: Pollangu'da yakında.",
    ],
  },
  es: {
    giris:
      "İspanyolca İspanya'da ve Latin Amerika'nın çoğunda konuşulur; seyahat, müzik ve dizilerle en çok karşılaşılan dillerden biri. Türkçe konuşan biri için okunuşu en rahat dillerden: yazıldığı gibi okunur. Pollangu'da “Soy”, “Estoy”, “Hay” gibi temel kalıplarla başlarsın.",
    kolay: [
      "Yazıldığı gibi okunur, ünlüler Türkçedeki gibi net (a, e, i, o, u).",
      "Özne çoğu zaman düşer, fiilin sonu kimin yaptığını söyler; Türkçedeki “geliyorum” gibi (“Estoy cansado”: yorgunum).",
    ],
    zor: [
      "İki ayrı “olmak” fiili var: kalıcı özellik için ser (“Soy”), geçici durum ve yer için estar (“Estoy”). İkisi de A1'in ilk çiçekleri; farkı sekizer cümleyle görürsün.",
      "İsimlerin cinsiyeti var (el libro, la casa) ve sıfat buna uyar.",
      "Fiil çekimi kişiye göre değişir; Pollangu çekimleri tablo olarak değil, kalıbın içinde tek tek kullandırır.",
    ],
    sss: [
      {
        s: "Ser ve estar farkını nasıl öğrenirim?",
        c: "Tohum seviyesindeki “Soy” ve “Estoy” çiçeklerini arka arkaya çalış; aynı yapıyı farklı cümlelerde görünce ayrım oturur.",
      },
      {
        s: "İspanya İspanyolcası mı, Latin Amerika İspanyolcası mı?",
        c: "Pollangu'daki cümleler İspanya İspanyolcasıdır (örneğin “vosotros”, “coche”). Latin Amerika'da da anlaşılır; bazı kelimeler ve “vosotros” yerine “ustedes” gibi farklar vardır.",
      },
      {
        s: "Soru cümlelerindeki ters soru işareti (¿) ne?",
        c: "İspanyolcada soru, başta ters ve sonda düz işaretle yazılır: “¿Estás bien?”. Yazarken ¿ işaretini ya da á, ñ gibi aksanlı harfleri yazamazsan cevabın yine kabul edilir.",
      },
    ],
    sinavlar: ["DELE ve SIELE (Instituto Cervantes)."],
  },
  de: {
    giris:
      "Almanca Almanya, Avusturya ve İsviçre'nin dili; Almanya'da okumak, çalışmak ya da ailesi orada yaşayan pek çok kişinin hedefi. Kuralları çok gibi görünür, ama kalıplarla çalışınca düzenli olduğu fark edilir. Pollangu'da “Ich bin”, “Es gibt”, “Ich … gern” gibi kalıplarla başlarsın.",
    kolay: [
      "Okunuş düzenlidir; ö, ü Türkçedeki gibi okunur.",
      "Yan cümlede fiil sona gider (“…, weil ich müde bin”); Türkçede de fiil sondadır.",
    ],
    zor: [
      "Üç artikel (der, die, das) ve haller (çekimler). Artikeli kelimeyle birlikte, cümle içinde görmek en kalıcı yol.",
      "Ayrılabilen fiiller ve cümleyi bölen kalıplar: “Ich lese gern Bücher” cümlesinde “gern” fiille nesnenin arasına girer. Pollangu bu kalıpları “Ich … gern” biçiminde, boşluğun yerini göstererek verir.",
      "Olumsuzlukta iki yol var: “nicht” ve “kein” (“Ich bin nicht müde”, “Ich bin kein Lehrer”); ikisi de A1'in ilk çiçeklerinde.",
    ],
    sss: [
      {
        s: "Der, die, das ezberlemem gerekiyor mu?",
        c: "Liste olarak hayır. Her isim cümlesinin içinde, artikeliyle birlikte gelir; sık kullandıkların kendiliğinden yerleşir.",
      },
      {
        s: "Almanya'ya gitmeden önce hangi seviyeye kadar çalışmalıyım?",
        c: "Pollangu'da A1 ve A2 günlük yaşamın temel kalıplarını kapsar. Vize ya da iş için istenen seviyeyi ilgili kurumdan öğrenmelisin.",
      },
      {
        s: "Almancada “Sie” ve “sie” aynı mı?",
        c: "Hayır. Büyük harfli “Sie” kibar “siz”, küçük harfli “sie” “o (dişil)” ya da “onlar” demek. Kelime Bahçem'de ikisi ayrı kelime olarak toplanır.",
      },
    ],
    sinavlar: ["Goethe-Zertifikat (Goethe-Institut), telc, TestDaF.", "YDS Almanca (ÖSYM)."],
  },
  fr: {
    giris:
      "Fransızca Fransa'nın yanı sıra Belçika, İsviçre, Kanada ve Afrika'nın birçok ülkesinde konuşulur; diplomasi, moda ve mutfağın dili olarak bilinir. Türkçeye geçmiş pek çok kelime (kuaför, asansör, garaj) ilk adımları tanıdık kılar. Pollangu'da “Je suis”, “C'est”, “Il y a” gibi kalıplarla başlarsın.",
    kolay: [
      "Türkçeye Fransızcadan geçmiş yüzlerce kelime var (otobüs, şoför, bulvar); anlamları çoğu zaman aynı.",
      "Fiil kalıpları düzenli tekrar eder; “J'aime”, “Je viens” gibi kalıplar birçok cümleye taşınır.",
    ],
    zor: [
      "Yazılış ve okunuş farklı; sondaki harflerin çoğu okunmaz (“ils parlent”). Her cümle sesli dinlenir, 🐢 ile yavaş da çalınabilir.",
      "Olumsuzluk iki parçalıdır: “Je ne suis pas”. Kalıp “ne … pas” ikilisini birlikte gösterir.",
      "İsimlerin cinsiyeti (le, la) ve kelimelerin birbirine bağlanarak okunması (liaison).",
    ],
    sss: [
      {
        s: "Fransızca telaffuz zor mu?",
        c: "Başta öyle gelir. Aynı kalıbı sekiz cümlede duyup tekrar edince ses kalıpları oturur; konuşma becerisinde söylediğin cümle kelime kelime kontrol edilir.",
      },
      {
        s: "Aksanlı harfleri (é, è, ç) yazamazsam ne olur?",
        c: "Cevabın yine kabul edilir; aksanlar karşılaştırmada yok sayılır.",
      },
      {
        s: "Fransızca Türkçeye neden bu kadar tanıdık geliyor?",
        c: "Osmanlı'nın son döneminden beri Fransızcadan çok kelime alındı; bu kelimeler ilk seviyelerde işini kolaylaştırır.",
      },
    ],
    sinavlar: ["DELF ve DALF, TCF (France Éducation international).", "YDS Fransızca (ÖSYM)."],
  },
  it: {
    giris:
      "İtalyanca sanat, müzik, mutfak ve tasarımın dili; İtalya'da okumak ya da seyahat etmek isteyenlerin ilk tercihi. Sesi Türkçeye yakın olduğu için konuşmaya erken başlanır. Pollangu'da “Sono”, “C'è”, “Mi piace” gibi kalıplarla başlarsın.",
    kolay: [
      "Yazıldığı gibi okunur; ünlüler açık ve net, kelimeler çoğunlukla ünlüyle biter.",
      "Özne çoğu zaman düşer; “Sono stanco” (yorgunum) Türkçedeki gibi tek kelimeyle kişiyi söyler.",
    ],
    zor: [
      "“Mi piace” yapısı: İtalyanca “ben severim” yerine “bana hoş gelir” der. Bu yüzden beğenilen şey çoğulsa fiil değişir (“Mi piacciono”).",
      "İsimlerin cinsiyeti (il, la) ve çoğulda değişen sonlar (libro → libri).",
      "İki “olmak” görevi: “Sono” (essere) ve bazı kalıplarda “Sto” (stare); ikisi de A1'in ilk çiçeklerinde.",
    ],
    sss: [
      {
        s: "İtalyanca Türkler için kolay mı?",
        c: "Okunuş ve ses açısından rahattır; fiil çekimleri ve cinsiyet zaman ister. Kalıplarla çalışınca çekimler tek tek değil, cümle içinde oturur.",
      },
      {
        s: "“Mi piace” ile “Mi piacciono” farkı ne?",
        c: "Sevdiğin şey tekse “piace”, çoğulsa “piacciono”. Tohum seviyesindeki “Mi piace” çiçeği bu yapıyla başlar.",
      },
      {
        s: "İtalyanca ve İspanyolcayı birlikte öğrenebilir miyim?",
        c: "Evet; Pollangu'da ilerleme her dil için ayrı tutulur. İki dil çok benzediğinden bazı kelimeleri karıştırabilirsin; birini A2'ye taşıyıp sonra diğerine başlamak daha rahat olabilir.",
      },
    ],
    sinavlar: [
      "CILS (Università per Stranieri di Siena), CELI (Università per Stranieri di Perugia), PLIDA (Società Dante Alighieri).",
    ],
  },
  ar: {
    giris:
      "Arapça yirmiden fazla ülkenin resmî dili ve Kur'an'ın dili; Türkçede kitap, kalem, ilim gibi yüzlerce Arapça kökenli kelime var. Pollangu'da harekeli fasih Arapça cümlelerle, her cümlenin altında Türk harfleriyle okunuşu görerek öğrenirsin. “Anâ” (ben), “Hâzâ” (bu), “Hunâka” (var) gibi kalıplarla başlarsın.",
    kolay: [
      "Türkçede çok sayıda Arapça kökenli kelime var; kökleri tanıdık gelir.",
      "Şimdiki zamanda “olmak” fiili kullanılmaz: “Anâ tâlib” (ben öğrenciyim) gibi, Türkçedeki isim cümlesine benzer.",
    ],
    zor: [
      "Yeni alfabe, sağdan sola yazı ve harflerin kelime içinde birbirine bağlanması. Okunuş satırı ve ekrandaki Arapça klavye başlangıçta yük almaz.",
      "Türkçede olmayan sesler (ع, ح, ق gibi). Her cümle sesli dinlenir, 🐢 ile yavaş da çalınabilir.",
      "Eril-dişil ayrımı: “Hâzâ” (bu, eril) ve “Hâzihi” (bu, dişil) ayrı çiçeklerdir.",
    ],
    sss: [
      {
        s: "Arap alfabesini bilmeden başlayabilir miyim?",
        c: "Evet. Her cümlenin altında Türk harfleriyle okunuşu yazar; yazarken ekrandaki klavyeyi kullanabilirsin.",
      },
      {
        s: "Harekeleri yazmak zorunda mıyım?",
        c: "Hayır. Harekeler ekranda okumayı kolaylaştırmak için durur; cevabını kontrol ederken yok sayılır.",
      },
      {
        s: "Hangi Arapça öğretiliyor, fasih mi lehçe mi?",
        c: "Gazete, kitap ve resmî dilde kullanılan fasih (standart) Arapça. Mısır, Körfez gibi günlük konuşma lehçeleri ondan ayrılır.",
      },
    ],
    sinavlar: ["YDS Arapça (ÖSYM)."],
  },
  ru: {
    giris:
      "Rusça Rusya'nın ve eski Sovyet ülkelerinin ortak dili; turizm, ticaret ve enerji alanlarında Türkiye'de sık ihtiyaç duyulur. Kiril alfabesi ilk bakışta yabancı gelir, ama kısa sürede okunur. Pollangu'da “Я” (ben), “Э́то” (bu), “Мне нра́вится” (hoşuma gidiyor) gibi kalıplarla başlarsın; her cümlenin altında Türk harfleriyle okunuşu yazar, vurgulu hece büyük harfle (rabOta).",
    kolay: [
      "Şimdiki zamanda “olmak” fiili kullanılmaz: “Я студе́нт” (ben öğrenciyim), Türkçedeki isim cümlesine benzer.",
      "“Мне нра́вится” Türkçedeki “hoşuma gidiyor” gibi kurulur; beğenen kişi “bana” biçimindedir.",
      "Harflerin çoğu tek bir sesi karşılar; okunuş satırıyla birkaç çiçekte okumaya başlarsın.",
    ],
    zor: [
      "Kiril alfabesi ve vurgu: vurgu yazıda gösterilmez, yeri kelimeden kelimeye değişir ve okunuşu etkiler. Pollangu vurguyu ´ işaretiyle gösterir.",
      "Altı hal (çekim) ve isimlerin cinsiyeti. Türkçedeki hal ekleri gibi düşünülünce mantığı tanıdıktır; biçimleri cümle içinde oturur.",
    ],
    sss: [
      {
        s: "Kiril alfabesini bilmem gerekiyor mu?",
        c: "Hayır. Her cümlenin altında Türk harfleriyle okunuşu yazar; yazarken ekrandaki ЙЦУКЕН klavyeyi kullanabilirsin.",
      },
      {
        s: "Vurgu işaretini yazmam gerekiyor mu?",
        c: "Hayır. ´ işareti okumaya yardım için ekranda durur; cevabını kontrol ederken yok sayılır. ё yerine е yazman da kabul edilir.",
      },
      {
        s: "Rusçadaki haller Türkçeye benziyor mu?",
        c: "Mantık olarak evet: Türkçede “-e, -de, -den” ekleri neyse Rusçada hal sonları odur. Fark, sonların kelimenin cinsiyetine göre değişmesidir.",
      },
    ],
    sinavlar: ["TORFL / ТРКИ (Rusya Federasyonu devlet sınavı).", "YDS Rusça (ÖSYM)."],
  },
};
