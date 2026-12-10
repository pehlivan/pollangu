/** "Ormana gir" seviye belirleme testi: 8 çoktan seçmeli + 1 yazma + 1 konuşma sorusu. */
export type TestSorusu =
  | { tur: "secim"; kalip: string; tr: string; secenekler: string[]; cevap: number }
  | { tur: "yazma" | "konusma"; kalip: string; tr: string; cevap: string };

export const SEVIYE_TESTI: TestSorusu[] = [
  {
    tur: "secim",
    kalip: "I usually …",
    tr: "Genellikle erken uyanırım.",
    secenekler: [
      "wake up early",
      "wakes up early",
      "waking up early",
      "am wake up early",
      "wake early up",
      "to wake up early",
      "woke up early",
      "is waking up early",
    ],
    cevap: 0,
  },
  {
    tur: "secim",
    kalip: "She doesn’t …",
    tr: "O kahve içmez.",
    secenekler: [
      "drinks coffee",
      "drink coffee",
      "drinking coffee",
      "drank coffee",
      "to drink coffee",
      "is drink coffee",
      "drinks coffees",
      "drunk coffee",
    ],
    cevap: 1,
  },
  {
    tur: "secim",
    kalip: "Yesterday, we …",
    tr: "Dün arkadaşlarımızı ziyaret ettik.",
    secenekler: [
      "visit our friends",
      "visits our friends",
      "visited our friends",
      "are visiting our friends",
      "will visit our friends",
      "visiting our friends",
      "has visit our friends",
      "did visited our friends",
    ],
    cevap: 2,
  },
  {
    tur: "secim",
    kalip: "I have to …",
    tr: "Bu raporu bitirmek zorundayım.",
    secenekler: [
      "finishes this report",
      "finished this report",
      "finishing this report",
      "finish this report",
      "to finishing this report",
      "am finish this report",
      "finished the reports",
      "finish to this report",
    ],
    cevap: 3,
  },
  {
    tur: "secim",
    kalip: "If I have time, …",
    tr: "Vaktim olursa seni arayacağım.",
    secenekler: [
      "I called you",
      "I call you yesterday",
      "I will call you",
      "I am call you",
      "I calling you",
      "I calls you",
      "I would called you",
      "I have call you",
    ],
    cevap: 2,
  },
  {
    tur: "secim",
    kalip: "Could you …?",
    tr: "Bana yardım edebilir misin?",
    secenekler: [
      "help me",
      "helps me",
      "helping me",
      "helped me",
      "to help me",
      "are help me",
      "helped to me",
      "help me to",
    ],
    cevap: 0,
  },
  {
    tur: "secim",
    kalip: "I’m interested …",
    tr: "Sanatla ilgileniyorum.",
    secenekler: ["on art", "at art", "for art", "about art", "in art", "with art", "by art", "to art"],
    cevap: 4,
  },
  {
    tur: "secim",
    kalip: "They have lived here …",
    tr: "Beş yıldır burada yaşıyorlar.",
    secenekler: [
      "since five years",
      "for five years",
      "during five years ago",
      "from five years",
      "five years last",
      "at five years",
      "in five years ago",
      "by five years",
    ],
    cevap: 1,
  },
  {
    tur: "yazma",
    kalip: "I want to …",
    tr: "Bu akşam evde kalmak istiyorum.",
    cevap: "I want to stay at home tonight",
  },
  {
    tur: "konusma",
    kalip: "I’m going to …",
    tr: "Yarın erken kalkacağım.",
    cevap: "I am going to wake up early tomorrow",
  },
];

/** Yazma/konuşma sorularındaki süs yaprakları. */
export const TEST_YAPRAKLARI = [
  "tonight",
  "tomorrow",
  "at home",
  "early",
  "with you",
  "every day",
  "after work",
  "this week",
];

/** Test puanından (0-10) açılacak en yüksek seviye indeksi. */
export const testSeviyesi = (puan: number): number =>
  puan <= 2 ? 0 : puan <= 4 ? 1 : puan <= 6 ? 2 : puan <= 8 ? 3 : 4;

export const TEST_YORUMLARI = [
  "Temelleri birlikte sağlamlaştıralım.",
  "Güzel başlangıç! Temel kalıpları pekiştirelim.",
  "İyi gidiyorsun! Daha çeşitli kalıplara hazırsın.",
  "Çok iyi! Daha karmaşık yapıları keşfedebilirsin.",
  "Harika! İleri düzey kalıplara hazırsın.",
];
