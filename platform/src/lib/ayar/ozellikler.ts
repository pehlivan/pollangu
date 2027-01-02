/*
 * Özellik anahtarları (feature flags): yeni parçalar burada açılıp kapanır. Tek kaynak bu dosyadır;
 * kapatılan parça ekranda görünmez, kayıttaki verisi silinmez (yeniden açılınca kaldığı yerden sürer).
 *
 * `katman` ileride kullanılacak erişim düzeyi içindir; bugün yalnız "herkes" vardır (ücretli katman yok).
 */

export type Katman = "herkes";

export type Ozellik = {
  /** Açık mı. */
  acik: boolean;
  /** Kimin için (bugün hep "herkes"). */
  katman: Katman;
  /** Kısa açıklama (yönetim ve geliştirici için). */
  aciklama: string;
};

export const OZELLIKLER = {
  ilkDakikalar: {
    acik: true,
    katman: "herkes",
    aciklama:
      "Yeni kullanıcının ilk dakikaları: 'Hemen başla' doğrudan dil seçimine; ilk çiçeğin sonunda XP, yeni kelimeler ve 'Sonraki çiçek'; misafire 'İlerlemeni kaydet' (ilk çiçek sonu ve Ormana gir sonucu).",
  },
  petekOlgunlasma: {
    acik: true,
    katman: "herkes",
    aciklama: "Petek Defteri: girdiler tekrarla Ham Bal → Olgunlaşan → Mühürlü olur; aşama filtresi.",
  },
  aniMuhru: {
    acik: true,
    katman: "herkes",
    aciklama: "Rozet kazanılınca ya da çiçek tam açılınca tarih ve o anki cümle anı olarak saklanır.",
  },
  viziIgnesi: {
    acik: true,
    katman: "herkes",
    aciklama: "YDS Oku/Yaz'da yanlış cevaptan sonra Vızı'dan kalıbın tuzağını hatırlatan tek not.",
  },
  nazikCanlandirma: {
    acik: true,
    katman: "herkes",
    aciklama:
      "Harcanabilir güneş bakiyesi; dondurmanın kapatamadığı kaçırılan dünü 50 güneşle kapatan 'Sula ve kurtar' kartı.",
  },
  golgeLig: {
    acik: true,
    katman: "herkes",
    aciklama: "Lig sekmesinde 'Geçen haftaki sen': bu haftanın XP'si ile geçen haftanın aynı gününe kadarki XP.",
  },
  seriKoruma: {
    acik: true,
    katman: "herkes",
    aciklama:
      "Serisi ≥3 gün olup bugün çalışmamış olana akşam bildirimi ve Bugün'de 18:00 sonrası kart: seri bu gece biter mi, dondurma kurtarır mı.",
  },
  kademeliLig: {
    acik: true,
    katman: "herkes",
    aciklama:
      "Lig › Bu hafta: herkes yerine kullanıcının 10–15 kişilik grubu; Papatya → Lale → Gül → Orkide → Lotus, haftalık yükselme/düşme. Az kişiyle tek lig.",
  },
  celdiriciAvi: {
    acik: true,
    katman: "herkes",
    aciklama:
      "Kovan › YDS: 5 soruluk Çeldirici Avı; yanlış şıkkın neden çeldirici olduğu, takılınan kalıp Petek Defteri'ne.",
  },
  toeflBahcesi: {
    acik: true,
    katman: "herkes",
    aciklama:
      "Kovan › Sınavlar › TOEFL Bahçesi: 10 Parça (Oku, 3 Flower, Dinle, Görev, Soru Turu); ilerleme ayrı (sinav.toefl).",
  },
  toeflGeriBildirim: {
    acik: true,
    katman: "herkes",
    aciklama:
      "TOEFL Görev'de girişliye yapay zekâ geri bildirimi (Anthropic Claude Haiku, ANTHROPIC_API_KEY); günde 3 yazma + 3 konuşma. Kapalıysa düğme yok.",
  },
  ieltsBahcesi: {
    acik: true,
    katman: "herkes",
    aciklama:
      "Kovan › Sınavlar › IELTS General Training: 10 Sahne (Oku, 3 Flower, Dinle, Görev, Soru Turu); ilerleme ayrı (sinav.ielts).",
  },
  ieltsGeriBildirim: {
    acik: true,
    katman: "herkes",
    aciklama:
      "IELTS Görev'de girişliye yapay zekâ geri bildirimi (TOEFL'la aynı servis ve ortak günlük sınır: 3 yazma + 3 konuşma). Kapalıysa düğme yok.",
  },
  ieltsAcademic: {
    acik: true,
    katman: "herkes",
    aciklama:
      "IELTS Bahçesi'nde ikinci sekme Academic: 10 Dosya (makale, grafik, deneme); ilerleme ayrı (sinav.ielts.academic). Kapalıysa IELTS yalnız General Training.",
  },
} as const satisfies Record<string, Ozellik>;

export type OzellikAdi = keyof typeof OZELLIKLER;

/** Özellik açık mı (bilinmeyen ad kapalı sayılır). */
export const ozellikAcik = (ad: OzellikAdi): boolean => OZELLIKLER[ad]?.acik === true;
