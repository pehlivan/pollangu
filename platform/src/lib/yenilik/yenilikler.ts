/**
 * "Yenilikler": kullanıcılara duyurulan güncellemeler. En yenisi en üstte. Yeni bir duyuru için
 * listenin başına bir öğe ekle (`id` = yayın günü, "YYYY-AA-GG"; her duyuruda farklı olmalı).
 * Uygulama açılınca son duyuru bir kez kart olarak gösterilir (görülen `id` localStorage'da);
 * yönetim panelindeki "Duyuru" sayfası aynı metni web push ile ve e-posta taslağı olarak kullanır.
 */

export type YenilikMaddesi = { simge: string; baslik: string; metin: string };
export type Yenilik = {
  id: string;
  baslik: string;
  /** Bildirim ve e-posta konusu için kısa özet (en fazla ~120 harf). */
  ozet: string;
  maddeler: YenilikMaddesi[];
  /**
   * İsteğe bağlı İngilizce metin (ana dili İngilizce olanlar, İngilizce → Türkçe kursu). Olmayan duyuru
   * onlara gösterilmez: çoğu duyuru Türkçe konuşanlara yönelik özellikler hakkındadır.
   */
  en?: { baslik: string; ozet: string; maddeler: YenilikMaddesi[] };
};

export const YENILIKLER: readonly Yenilik[] = [
  {
    id: "2027-01-02",
    baslik: "IELTS Academic geldi",
    ozet: "IELTS Bahçesi'nde yeni Academic sekmesi: 10 Dosya, makale, grafik yorumu ve deneme 📊",
    maddeler: [
      {
        simge: "🎓",
        baslik: "General Training ya da Academic",
        metin:
          "IELTS Bahçesi'ne girince Vızı hangi IELTS'e hazırlandığını sorar. Seçimini üstteki sekmeden istediğin an değiştirebilirsin.",
      },
      {
        simge: "📊",
        baslik: "10 Dosya: makale, grafik, deneme",
        metin:
          "Her Dosya'da akademik bir makale okur, 3 kalıbı Flower'larla çalışır, bir seminer ya da ders dinler, Task 1'de grafik yorumlar ya da Task 2'de deneme yazar ve konuşursun.",
      },
      {
        simge: "🔢",
        baslik: "Grafikte olmayan sayıya uyarı",
        metin:
          "Task 1'de yazdığın bir sayı grafikte yoksa Vızı sorar. Okuma ve yazma tahminin Academic'e göre, dinleme ve konuşma iki türde ortak.",
      },
    ],
  },
  {
    id: "2027-01-01",
    baslik: "IELTS Bahçesi açıldı",
    ozet: "Kovan › Sınavlar'da yeni IELTS Bahçesi: General Training, 10 Sahne, dört beceri 🐝",
    maddeler: [
      {
        simge: "🏠",
        baslik: "10 Sahne, günlük hayat ve iş",
        metin:
          "Taşınma ve ev, iş ve çalışma temalarında her Sahne'de bir metin okursun, 3 kalıbı Flower'larla okuma, yazma ve konuşmada çalışırsın, bir konuşma dinlersin, sonra mektup ya da deneme yazar ve konuşursun.",
      },
      {
        simge: "🎯",
        baslik: "Hedef band ve tahmin",
        metin:
          "İlk girişte hedef bandını ve sınav tarihini seçebilirsin. Birkaç Sahne çalışınca dört beceride tahmini bandını gösteririz; resmi puan değildir.",
      },
      {
        simge: "🎧",
        baslik: "Sınavdaki gibi dinleme",
        metin:
          "Önce sorulara bakarsın, kayıt bir kez çalar, konuşmacılar farklı seslerle okunur. Kontrolden sonra tekrar dinleyip metni ve tuzakları görürsün.",
      },
      {
        simge: "✨",
        baslik: "Yazma ve konuşmaya geri bildirim",
        metin:
          "Giriş yaptıysan IELTS ölçütlerine göre kısa bir yorum ve tahmini band alırsın. Hak TOEFL ile ortak: günde 3 yazma, 3 konuşma.",
      },
    ],
  },
  {
    id: "2026-12-26",
    baslik: "Pollangu artık Google Play'de",
    ozet: "Pollangu'nun Android uygulaması Google Play'de: aynı hesap, aynı bahçe, cebinde 📱",
    maddeler: [
      {
        simge: "📱",
        baslik: "Android uygulaması yayında",
        metin:
          'Google Play\'de "Pollangu" diye aratıp indirebilirsin. Ücretsiz ve reklamsız; uygulama simgesi de bahçenin gülen çiçeği.',
      },
      {
        simge: "🌸",
        baslik: "Aynı hesap, aynı ilerleme",
        metin:
          "Sitede kullandığın hesapla giriş yap; XP'n, serin, çiçeklerin ve Kelime Bahçem olduğu gibi gelir. Google ile tek dokunuşla girebilirsin.",
      },
      {
        simge: "🎤",
        baslik: "Dinleme ve konuşma telefonunda",
        metin: "Cümleleri telefonun kendi sesiyle dinler, konuşma alıştırmalarında telefonun mikrofonunu kullanırsın.",
      },
    ],
    en: {
      baslik: "Pollangu is now on Google Play",
      ozet: "The Pollangu Android app is on Google Play: same account, same garden, in your pocket 📱",
      maddeler: [
        {
          simge: "📱",
          baslik: "The Android app is live",
          metin: 'Search for "Pollangu" on Google Play to install it. Free and ad-free.',
        },
        {
          simge: "🌸",
          baslik: "Same account, same progress",
          metin:
            "Sign in with the account you use on the website; your XP, streak, flowers and My Word Garden come with you. Google sign-in works with one tap.",
        },
        {
          simge: "🎤",
          baslik: "Listening and speaking on your phone",
          metin: "Sentences are read with your phone's own voice, and speaking practice uses your phone's microphone.",
        },
      ],
    },
  },
  {
    id: "2026-12-25",
    baslik: "Kelime Bahçem artık her yerde",
    ozet: "Açtığın çiçeklerin kelimeleri Kelime Bahçem'de toplanıyor; Bugün'den tek dokunuşla tazele 🌱",
    maddeler: [
      {
        simge: "🌱",
        baslik: "Kelimeler çiçek açınca bahçene geçer",
        metin:
          "Açtığın her çiçeğin kelimeleri Kelime Bahçem'e eklenir. Çiçek bitince kaç yeni kelimenin geçtiğini pembe olarak görürsün.",
      },
      {
        simge: "💧",
        baslik: 'Bugün\'de "Kelimelerini tazele"',
        metin:
          "Tekrar zamanı gelen kelimeler Bugün ekranında sayıyla çıkar. Karta dokun, tekrar hemen başlasın; kelimelerin taze kalsın.",
      },
      {
        simge: "🌸",
        baslik: "Bahçe'de ve Profil'de en üstte",
        metin:
          "Bahçe ekranındaki \"Kelimelerim\" kutusundan ve Profil'in en üstündeki karttan Kelime Bahçem'e geçebilirsin.",
      },
    ],
    en: {
      baslik: "My Word Garden is now everywhere",
      ozet: "Words from the flowers you bloom gather in My Word Garden; refresh them with one tap from Today 🌱",
      maddeler: [
        {
          simge: "🌱",
          baslik: "Words move to your garden when a flower blooms",
          metin:
            "The words of every flower you bloom are added to My Word Garden. When a flower ends you see in pink how many new words moved.",
        },
        {
          simge: "💧",
          baslik: '"Refresh your words" on Today',
          metin:
            "Words due for review show up with a count on the Today screen. Tap the card and the review starts right away.",
        },
        {
          simge: "🌸",
          baslik: "On the Garden screen and at the top of Profile",
          metin:
            'Open My Word Garden from the "My words" box on the Garden screen or the card at the top of your Profile.',
        },
      ],
    },
  },
  {
    id: "2026-12-24",
    baslik: "Çiçekler artık daha kolay açılıyor",
    ozet: "Her beceride 4 doğru cevap çiçeği açıyor; 4. doğrudan sonra istersen sıradaki beceriye geç 🌸",
    maddeler: [
      {
        simge: "🌸",
        baslik: "Her beceride 4 doğru yeter",
        metin:
          "Dinleme, Okuma, Yazma ve Konuşma'nın her birinde 8 cümleden 4'ünü doğru yapınca çiçeğin açılır ve sıradaki çiçeğe geçebilirsin.",
      },
      {
        simge: "⏭️",
        baslik: "İstersen sıradaki beceriye geç",
        metin:
          "Bir becerinin 4. doğrusundan sonra kısa bir ara ekran çıkar: sıradaki beceriye geçebilir ya da kalan cümlelerle devam edebilirsin.",
      },
      {
        simge: "✨",
        baslik: "Tam açma aynı",
        metin: "İsteyen hepsini doldurur: 400 puanın 360'ını geçersen çiçek tam açar, +20 bonus XP.",
      },
    ],
    en: {
      baslik: "Flowers now bloom more easily",
      ozet: "4 correct answers in each skill make your flower bloom; after the 4th, switch to the next skill if you like 🌸",
      maddeler: [
        {
          simge: "🌸",
          baslik: "4 correct answers per skill",
          metin:
            "Get 4 of the 8 sentences right in each of Listening, Reading, Writing and Speaking and your flower blooms: the next flower opens.",
        },
        {
          simge: "⏭️",
          baslik: "Move on when you like",
          metin:
            "After the 4th correct answer in a skill, a short break screen appears: switch to the next skill or keep going with the remaining sentences.",
        },
        {
          simge: "✨",
          baslik: "Full bloom is the same",
          metin: "Want more? Pass 360 of 400 points and the flower reaches full bloom: +20 bonus XP.",
        },
      ],
    },
  },
  {
    id: "2026-12-23",
    baslik: "TOEFL Bahçesi açıldı",
    ozet: "Kovan › Sınavlar'da yeni TOEFL Bahçesi: 10 Parça, dört beceri, kalıplarla okuma ve dinleme 🐝",
    maddeler: [
      {
        simge: "🎓",
        baslik: "10 Parça, dört beceri",
        metin:
          "Her Parça'da bir akademik ya da kampüs metni okursun, 3 kalıbı Flower'larla çalışırsın, bir ders ya da konuşma dinlersin, sonra konuşma ve yazma görevini yaparsın.",
      },
      {
        simge: "🧩",
        baslik: "Soru Turu ve Parça Turu",
        metin:
          "Harf Tamamla, Cümle Kur ve Cevabı Seç soruları, sonunda 10 kutuluk Parça Turu. Yanlışlar puan düşürmez; ilerlemen YDS'den ve Bahçe'den ayrı tutulur.",
      },
      {
        simge: "✨",
        baslik: "Yazma ve konuşmaya geri bildirim",
        metin:
          'Giriş yaptıysan Görev\'de "Geri bildirim al" ile kalıp kullanımın, dil hataların ve tahmini bandın hakkında kısa bir yorum alırsın (günde 3 yazma, 3 konuşma).',
      },
    ],
  },
  {
    id: "2026-12-22",
    baslik: "Pollangu'nun yeni yüzü",
    ozet: "Yeni logomuzla bahçe de yenilendi: parlak pembe yapraklar, bal sarısı çiçek, gün ışığı renkleri 🌸",
    maddeler: [
      {
        simge: "🌸",
        baslik: "Yeni çiçeğimiz",
        metin: "Gülen çiçeğimiz artık yeni logodaki hâliyle: parlak pembe yapraklar, ortada bal sarısı bir yüz.",
      },
      {
        simge: "🎨",
        baslik: "Gün ışığı renkleri",
        metin:
          "Bahçe, dersler, Kovan, Lig ve Profil şeftaliden turkuaza açık bir zeminde. Düğmeler, yapraklar ve kartlar da yenilendi; dersler ve ilerlemen aynı kaldı.",
      },
    ],
  },
  {
    id: "2026-12-20",
    baslik: "Kovan açıldı: YDS'ye Pollangu ile hazırlan",
    ozet: "Yeni Kovan sekmesinde YDS Bahçesi, Petek Defteri ve Soru Turu; yavaş dinleme daha doğal 🐝",
    maddeler: [
      {
        simge: "🐝",
        baslik: "Kovan ve YDS Bahçesi",
        metin:
          "Alt menüde yeni Kovan sekmesi. Sınavlar › YDS'de 90 sınav kalıbı seni bekliyor: her Flower'da Öğren, Oku, Yaz, sonra 3 soruluk Soru Turu. Sınava kalan günü de görürsün.",
      },
      {
        simge: "📘",
        baslik: "Kalıbın kuralı",
        metin:
          "YDS Flower'larının Öğren adımında her kalıbın kuralı, yapısı, dikkat edilecek tuzaklar ve sınavda nasıl sorulduğu tek kartta.",
      },
      {
        simge: "📒",
        baslik: "Petek Defteri ve Zorlandıklarım",
        metin:
          'Çalıştıkça 570\'ten fazla kelime, öbek ve kalıp defterine eklenir. Zorlandıklarını ayrı listede tekrar et, öğrenince "Öğrendim" de.',
      },
      {
        simge: "🌾",
        baslik: "Hasat kartı",
        metin: "Soru Turu'ndaki doğru oranını soru türlerine göre gör; en zayıf iki türün Flower'ları sana önerilir.",
      },
      {
        simge: "🐢",
        baslik: "Daha doğal yavaş dinleme",
        metin: "🐢 düğmesi cümleyi artık ikişer üçer kelimelik gruplarla, rahat bir hızla okuyor.",
      },
    ],
  },
  {
    id: "2026-12-17",
    baslik: "Bahçende yeni neler var?",
    ozet: "İstatistiklerin, konuşma ipuçları, solan çiçekler, seri dondurma ve paylaşım kartları 🌸",
    maddeler: [
      {
        simge: "📊",
        baslik: "İstatistiklerim",
        metin:
          "Profil'de bu haftaki doğru cevapların, son 7 günün XP'si ve en çok zorlandığın beceri. Nerede olduğunu bir bakışta gör.",
      },
      {
        simge: "🎤",
        baslik: "Konuşmada ipucu",
        metin:
          "Cümleyi söylerken tutmayan kelimeler artık işaretleniyor. 🐢 düğmesiyle cümleyi yavaş dinleyip bir kez daha dene.",
      },
      {
        simge: "💧",
        baslik: "Solan çiçekler",
        metin:
          "Tamamladığın bir çiçeği 7 gün tekrar etmezsen susar, 21 günde solar. Yapraklarının yarısını sula, yeniden canlansın.",
      },
      {
        simge: "🧊",
        baslik: "Seri dondurma",
        metin: "Bir gün kaçırırsan serin bozulmaz: dondurma o günü kendiliğinden kapatır (7 günde bir).",
      },
      {
        simge: "📤",
        baslik: "Paylaş",
        metin: "Yeni rozetini, haftalık özetini ya da seviyeni görsel olarak arkadaşlarınla paylaş.",
      },
    ],
  },
  {
    id: "2026-12-16",
    baslik: "Pollangu'da neler yeni?",
    ozet: "7 dil, rozetler, lig, Kelime Bahçem ve hatırlatma bildirimleri geldi 🌸",
    maddeler: [
      {
        simge: "🌍",
        baslik: "7 dil",
        metin:
          "İngilizcenin yanında İspanyolca, Almanca, Fransızca, İtalyanca, Arapça ve Rusça. Her dilin ilerlemesi ayrı saklanır; Arapça ve Rusçada okunuş ve ekran klavyesi var.",
      },
      {
        simge: "🏅",
        baslik: "Rozetler ve özet kartı",
        metin:
          "Çalıştıkça rozet kazan, profilinde sergile. Her pazartesi geçen haftanın, her ayın 1'inde geçen ayın özetini gör.",
      },
      {
        simge: "🏔️",
        baslik: "Lig",
        metin: "Haftalık XP ile sıralamaya gir, çiçek avatarını seç. İstersen profilinden gizli kalabilirsin.",
      },
      {
        simge: "🌱",
        baslik: "Kelime Bahçem",
        metin: "Tamamladığın her çiçeğin kelimeleri koleksiyonuna eklenir; Profil'den tekrar edebilirsin.",
      },
      {
        simge: "🔔",
        baslik: "Hatırlatma bildirimleri",
        metin:
          "Profil'de Bildirimler'i açarsan o gün çalışmadıysan akşam 19:00'da küçük bir hatırlatma gelir. (iPhone'da siteyi ana ekrana eklemen gerekir.)",
      },
      {
        simge: "🌸",
        baslik: "Daha adil puan",
        metin:
          "Sonraki çiçek 400 puanın 280'ine ulaşınca açılır; puanın hangi beceriden geldiği fark etmez. İkinci denemede doğru yarım XP, arka arkaya 3 doğru +5 bonus.",
      },
    ],
  },
];

/** Arayüz diline göre duyurular: İngilizcede yalnız İngilizce metni olanlar, o metinle. */
export function yenilikListesi(dil: "tr" | "en" = "tr"): Yenilik[] {
  if (dil === "tr") return [...YENILIKLER];
  return YENILIKLER.flatMap((y) => (y.en ? [{ id: y.id, ...y.en }] : []));
}

/** En son duyuru. */
export const sonYenilik = (liste: readonly Yenilik[] = YENILIKLER): Yenilik | undefined => liste[0];

/**
 * Açılışta kart gösterilsin mi: son duyuru henüz görülmediyse. Hiç çalışmamış yeni kullanıcıya
 * gösterilmez (onun için her şey zaten yeni); o, kartı görmüş sayılır.
 */
export function yenilikGosterilsinMi(
  gorulen: string | null | undefined,
  oncedenCalisti: boolean,
  liste: readonly Yenilik[] = YENILIKLER,
): boolean {
  const son = sonYenilik(liste);
  // Kimlikler tarih olduğundan sıralanabilir: görülen, son duyuru ya da daha yenisiyse gösterilmez.
  return !!son && oncedenCalisti && (!gorulen || gorulen < son.id);
}

/** Bildirim ve e-posta için düz metin. */
export function duzMetin(y: Yenilik): string {
  return [y.baslik, "", ...y.maddeler.map((m) => `${m.simge} ${m.baslik}: ${m.metin}`)].join("\n");
}
