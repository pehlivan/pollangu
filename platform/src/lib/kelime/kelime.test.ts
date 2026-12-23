import { dilBahcesi } from "./bahce";
import { soruAdi, yalinBicimler } from "./tekrar";
import { describe, expect, it } from "vitest";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { PAKETLER } from "@/lib/icerik/paketler";
import { ilerlemeAnahtari, tamCumle } from "@/lib/icerik/yardimci";
import { bulutBelgesi, kayitCoz, yedekKodu, yedektenYukle, bosKayit, type Kayit } from "@/lib/uygulama/kayit";
import { arpabetIpa, etiketDuzelt, etiketTuru, type Jeton } from "./cikarim";
import {
  AZAMI_KELIME,
  altFiltrede,
  aramayaUyar,
  bahceBirlestir,
  bahceCoz,
  bahceyeGirenCicekler,
  bahceKelimeleri,
  cicekleriEkle,
  girisGuncelle,
  islenenCicekler,
  kategoriSayilari,
  tamamlananCicekler,
  tazeleOzeti,
  tekrarZamani,
  zorMu,
  type KelimeBahcesi,
} from "./bahce";
import { anlam, kategoride, TUR_ADI } from "./sozluk";
import { KELIME_SOZLUKLERI } from "./sozlukler";
import {
  boslukla,
  cevapla,
  durumaGoreZamanla,
  kelimeDogruMu,
  oturumSec,
  soruUret,
  yuzeyBicimi,
  type Ornek,
} from "./tekrar";

const paket = PAKETLER["tr>en"]!;
const sozluk = KELIME_SOZLUKLERI["tr>en"]!;
const GUN = 20_433;

describe("kelime sözlüğü (içerikten üretilen)", () => {
  it("her çiçeğin kelimeleri var ve hepsi sözlükte", () => {
    const toplam = paket.seviyeler.reduce((t, s) => t + s.kaliplar.length, 0);
    expect(Object.keys(sozluk.cicekler)).toHaveLength(toplam);
    for (const [c, l] of Object.entries(sozluk.cicekler)) {
      expect(l.length, c).toBeGreaterThan(0);
      for (const [id] of l) expect(sozluk.kelimeler[id], `${c} ${id}`).toBeDefined();
    }
  });

  it("çiçekteki her kelime gerçekten o çiçeğin örnek cümlesinde geçiyor", () => {
    for (const [c, l] of Object.entries(sozluk.cicekler)) {
      const [lv, k] = c.split("-").map(Number);
      const kalip = paket.seviyeler[lv!]!.kaliplar[k!]!;
      for (const [id, j, yuzey] of l) {
        const cumle = tamCumle(kalip, kalip.ogeler[j]!);
        if (yuzey) expect(cumle, id).toContain(yuzey);
      }
    }
  });

  it("aynı kelime çiçekte bir kez, çekimler temel biçimde birleşir", () => {
    for (const l of Object.values(sozluk.cicekler)) expect(new Set(l.map(([id]) => id)).size).toBe(l.length);
    // "knows", "knew" ayrı kelime olmaz; "know" tek kayıttır.
    expect(sozluk.kelimeler.knows).toBeUndefined();
    expect(sozluk.kelimeler.know?.t).toEqual(["verb"]);
    expect(sozluk.kelimeler.children).toBeUndefined();
    expect(sozluk.kelimeler.child?.t).toEqual(["noun"]);
  });

  it("kelime türleri bağlamdan: like hem fiil hem edat, I zamir ve büyük harf", () => {
    expect(sozluk.kelimeler.like?.t).toEqual(expect.arrayContaining(["verb", "preposition"]));
    expect(sozluk.kelimeler.i).toMatchObject({ w: "I", t: ["pronoun"] });
    expect(sozluk.kelimeler.happy?.t).toEqual(["adjective"]);
    expect(sozluk.kelimeler.because?.t).toEqual(["conjunction"]);
    expect(sozluk.kelimeler.tired?.t).toEqual(["adjective"]);
    expect(sozluk.kelimeler.bed?.t).toEqual(["noun"]);
    expect(sozluk.kelimeler["i am"]?.t).toEqual(["phrase"]);
    // Tanımlıklar kelime sayılmaz.
    expect(sozluk.kelimeler.the).toBeUndefined();
    expect(sozluk.kelimeler.a).toBeUndefined();
  });

  it("telaffuz CMU sözlüğünden IPA", () => {
    expect(sozluk.kelimeler.know?.ipa).toBe("noʊ");
    expect(sozluk.kelimeler.student?.ipa).toBe("ˈstudənt");
  });

  it("Mustafa'nın kaynağındaki anlamlar sözlüğe geçti", () => {
    expect(sozluk.kelimeler.know?.a?.tr).toBe("bilmek, tanımak");
    expect(sozluk.kelimeler.like?.a?.tr).toBe("sevmek, gibi");
    // "hated" yanlışlıkla "hat"a inmez.
    expect(sozluk.kelimeler.hat).toBeUndefined();
    expect(sozluk.kelimeler.hate?.t).toEqual(["verb"]);
  });

  it("anlamlar uydurulmaz: yalnız kaynak dosyadan, bilinen ana dil kodlarıyla", () => {
    for (const k of Object.values(sozluk.kelimeler))
      for (const [dil, m] of Object.entries(k.a ?? {})) {
        expect(["tr", "de", "es", "fr", "it", "ru", "ar"]).toContain(dil);
        expect(m.trim()).not.toBe("");
      }
  });
});

describe("çıkarım kuralları", () => {
  const j = (value: string, pos: string): Jeton => ({ value, normal: value.toLowerCase(), pos });
  const sozcukluk = (s: string) => ({ like: ["IN", "VB", "VBP"], time: ["NN", "VB"] })[s];

  it("Penn etiketi → tür", () => {
    expect(etiketTuru("NNS", "cars")).toBe("noun");
    expect(etiketTuru("MD", "can")).toBe("verb");
    expect(etiketTuru("IN", "because")).toBe("conjunction");
    expect(etiketTuru("IN", "on")).toBe("preposition");
    expect(etiketTuru("DT", "the")).toBeNull();
    expect(etiketTuru("UH", "hello")).toBe("interjection");
  });

  it("özne zamirinden ve yardımcı fiilden sonra fiil, belirleyiciden sonra isim", () => {
    expect(etiketDuzelt([j("I", "PRP"), j("like", "IN"), j("coffee", "NN")], sozcukluk)[1]!.pos).toBe("VB");
    expect(etiketDuzelt([j("He", "PRP"), j("does", "VBZ"), j("n't", "RB"), j("like", "IN")], sozcukluk)[3]!.pos).toBe(
      "VB",
    );
    expect(etiketDuzelt([j("at", "IN"), j("that", "DT"), j("time", "VB")], sozcukluk)[2]!.pos).toBe("NN");
    expect(etiketDuzelt([j("He", "PRP"), j("looks", "VBZ"), j("like", "IN")], sozcukluk)[2]!.pos).toBe("IN");
  });

  it("ARPAbet → IPA", () => {
    expect(arpabetIpa("N OW1")).toBe("noʊ");
    expect(arpabetIpa("B IH0 K AO1 Z")).toBe("bɪˈkɔz");
    expect(arpabetIpa("S T UW1 D AH0 N T")).toBe("ˈstudənt");
  });
});

/** İlk n çiçeğin tüm yapraklarını tamamlanmış sayan `done`. */
function tamamla(n: number, gun = GUN): Kayit["done"] {
  const done: Kayit["done"] = {};
  for (const k of paket.seviyeler[0]!.kaliplar.slice(0, n))
    for (const o of k.ogeler) done[ilerlemeAnahtari(0, k, o)] = gun;
  return done;
}

describe("Kelime Bahçem koleksiyonu", () => {
  it("yalnız 8 yaprağı da tamamlanan çiçekler sayılır; eski anahtar ve tarihsiz kayıt desteklenir", () => {
    const done = tamamla(2);
    const k0 = paket.seviyeler[0]!.kaliplar[2]!;
    k0.ogeler.slice(0, 7).forEach((o) => (done[ilerlemeAnahtari(0, k0, o)] = GUN));
    // Tohum'un eski anahtarı (yalnız tam cümle), tarih yerine 1.
    const k3 = paket.seviyeler[0]!.kaliplar[3]!;
    k3.ogeler.forEach((o) => (done[tamCumle(k3, o)] = 1));
    expect(tamamlananCicekler(paket, done, GUN + 5)).toEqual([
      { id: "0-0", gun: GUN },
      { id: "0-1", gun: GUN },
      { id: "0-3", gun: GUN + 5 },
    ]);
  });

  it("çiçek tamamlanınca o çiçeğin kelimeleri eklenir, tekrar eklenmez", () => {
    const { bahce, yeni } = cicekleriEkle({}, sozluk, [{ id: "0-0", gun: GUN }]);
    const beklenen = sozluk.cicekler["0-0"]!.map(([id]) => id);
    expect(Object.keys(bahce).sort()).toEqual([...beklenen].sort());
    expect(yeni.sort()).toEqual([...beklenen].sort());
    expect(bahce.student).toEqual({ i: GUN, c: { "0-0": GUN } });
    // Aynı çiçek ikinci kez: değişiklik yok, aynı nesne.
    const ikinci = cicekleriEkle(bahce, sozluk, [{ id: "0-0", gun: GUN + 3 }]);
    expect(ikinci.bahce).toBe(bahce);
    expect(ikinci.yeni).toEqual([]);
  });

  it("aynı kelime başka çiçekte: kopya yok, ilk tarih korunur, yeni çiçek ve karşılaşma günü eklenir", () => {
    const ilk = cicekleriEkle({}, sozluk, [{ id: "0-0", gun: GUN }]).bahce;
    const { bahce, yeni } = cicekleriEkle(ilk, sozluk, [{ id: "0-1", gun: GUN + 2 }]);
    expect(bahce.i).toEqual({ i: GUN, c: { "0-0": GUN, "0-1": GUN + 2 } });
    expect(yeni).not.toContain("i");
    expect(Object.keys(bahce).filter((id) => id === "i")).toHaveLength(1);
    expect(islenenCicekler(bahce)).toEqual(new Set(["0-0", "0-1"]));
  });

  it("kategori sayıları kelimelerin türlerinden hesaplanır", () => {
    const bahce = cicekleriEkle({}, sozluk, [{ id: "0-0", gun: GUN }]).bahce;
    bahce.student = { ...bahce.student!, f: 1 };
    const liste = bahceKelimeleri(bahce, sozluk);
    const say = kategoriSayilari(liste);
    expect(say.all).toBe(liste.length);
    expect(say.noun).toBe(liste.filter((k) => k.s.t.includes("noun")).length);
    expect(say.verb).toBe(liste.filter((k) => k.s.t.includes("verb")).length);
    expect(say.phrase).toBe(1); // "I am"
    expect(say.favorite).toBe(1);
    expect(say.other).toBe(
      liste.filter((k) => k.s.t.some((t) => !["noun", "verb", "adjective", "adverb", "phrase"].includes(t))).length,
    );
    expect(kategoride(sozluk.kelimeler.like!, "other", false)).toBe(true); // edat olarak
  });

  it("misafir ve hesap bahçeleri birleşir; hiçbir kelime kaybolmaz", () => {
    const misafir: KelimeBahcesi = {
      know: { i: GUN + 1, c: { "0-9": GUN + 1 }, f: 1, u: 2000 },
      cat: { i: GUN, c: { "0-2": GUN } },
    };
    const hesap: KelimeBahcesi = {
      know: { i: GUN, c: { "0-8": GUN }, d: "b", u: 1000, r: { k: 3, s: GUN + 4, d: 3, y: 0 } },
      dog: { i: GUN, c: { "0-3": GUN } },
    };
    const b = bahceBirlestir(misafir, hesap);
    expect(Object.keys(b).sort()).toEqual(["cat", "dog", "know"]);
    expect(b.know).toEqual({
      i: GUN,
      c: { "0-9": GUN + 1, "0-8": GUN },
      f: 1,
      u: 2000,
      r: { k: 3, s: GUN + 4, d: 3, y: 0 },
    });
    expect(bahceBirlestir(hesap, misafir)).toEqual(bahceBirlestir(misafir, hesap));
  });

  it("bozuk veri süzülür, geri kalan korunur", () => {
    expect(bahceCoz({ know: { i: GUN, c: { "0-0": GUN } }, kotu: { i: "x" }, dizi: [1] })).toEqual({
      know: { i: GUN, c: { "0-0": GUN } },
    });
    expect(bahceCoz(null)).toEqual({});
  });

  it("sınır: en fazla AZAMI_KELIME kelime", () => {
    const dolu: KelimeBahcesi = Object.fromEntries(
      Array.from({ length: AZAMI_KELIME }, (_, i) => [`w${i}`, { i: GUN, c: { x: GUN } }]),
    );
    expect(Object.keys(cicekleriEkle(dolu, sozluk, [{ id: "0-0", gun: GUN }]).bahce)).toHaveLength(AZAMI_KELIME);
  });

  it("favori, durum ve süzgeçler", () => {
    let b = cicekleriEkle({}, sozluk, [{ id: "0-0", gun: GUN }]).bahce;
    b = girisGuncelle(b, "student", { f: true, d: "t" });
    expect(b.student).toMatchObject({ f: 1, d: "t" });
    expect(altFiltrede(b.student!, "t", GUN)).toBe(true);
    expect(altFiltrede(b.teacher!, "o", GUN)).toBe(true); // varsayılan durum: Öğreniyorum
    expect(altFiltrede(b.teacher!, "yeni", GUN + 6)).toBe(true);
    expect(altFiltrede(b.teacher!, "yeni", GUN + 7)).toBe(false);
    b = girisGuncelle(b, "student", { f: false });
    expect(b.student!.f).toBeUndefined();
  });

  it("arama İngilizce biçimde ve ana dildeki anlamda", () => {
    const k = { id: "know", s: { w: "know", t: ["verb" as const], a: { tr: "Bilmek" } }, g: { i: GUN, c: {} } };
    expect(aramayaUyar(k, "KNO", "tr")).toBe(true);
    expect(aramayaUyar(k, "bilmek", "tr")).toBe(true);
    expect(aramayaUyar(k, "bilmek", "de")).toBe(false);
  });
});

describe("ana dil", () => {
  const s = { w: "know", t: ["verb" as const], a: { tr: "Bilmek", de: "wissen" } };
  it("anlam ana dile göre; bilinmiyorsa null (tahmin yok)", () => {
    expect(anlam(s, "tr")).toBe("Bilmek");
    expect(anlam(s, "de")).toBe("wissen");
    expect(anlam(s, "es")).toBeNull();
    expect(anlam(s, undefined)).toBeNull();
    expect(TUR_ADI.verb).toEqual(["Verb", "Fiil"]);
  });
});

describe("aralıklı tekrar", () => {
  const g = { i: GUN, c: { "0-0": GUN } };
  it("doğru cevap aralığı uzatır, yanlış başa döndürür", () => {
    const a = cevapla(g, true, GUN + 1);
    expect(a.r).toEqual({ k: 1, s: GUN + 2, d: 1, y: 0, t: GUN + 1 });
    const b = cevapla(cevapla(a, true, GUN + 2), true, GUN + 4);
    expect(b.r).toMatchObject({ k: 3, s: GUN + 8, d: 3 });
    const c = cevapla(b, false, GUN + 8);
    expect(c.r).toMatchObject({ k: 0, s: GUN + 9, d: 3, y: 1 });
  });

  it("tekrar zamanı, zorlanılan kelime ve durumla zamanlama", () => {
    expect(tekrarZamani(g, GUN)).toBe(false);
    expect(tekrarZamani(g, GUN + 1)).toBe(true);
    expect(zorMu(g)).toBe(false);
    const zor = cevapla(g, false, GUN);
    expect(zorMu(zor)).toBe(true); // tek yanlış yeter
    const birDogru = cevapla(zor, true, GUN + 1);
    expect(zorMu(birDogru)).toBe(true);
    expect(zorMu(cevapla(birDogru, true, GUN + 2))).toBe(false); // art arda 2 doğru çıkarır
    expect(zorMu(cevapla(cevapla(birDogru, true, GUN + 2), false, GUN + 3))).toBe(true);
    const ogrendim = durumaGoreZamanla({ ...g, d: "b" as const }, GUN);
    expect(ogrendim.r).toMatchObject({ k: 4, s: GUN + 7 });
    expect(tekrarZamani(ogrendim, GUN + 6)).toBe(false);
    expect(tekrarZamani({ ...g, d: "t" }, GUN)).toBe(true);
  });

  it("oturum: zorlananlar önce, en fazla n kelime", () => {
    const liste = bahceKelimeleri(cicekleriEkle({}, sozluk, [{ id: "0-0", gun: GUN }]).bahce, sozluk);
    liste[3]!.g = cevapla(cevapla(liste[3]!.g, false, GUN), false, GUN);
    const o = oturumSec(liste, "tekrar", GUN + 5, 5);
    expect(o).toHaveLength(5);
    expect(o[0]!.id).toBe(liste[3]!.id);
  });
});

describe("tekrar soruları", () => {
  const liste = bahceKelimeleri(
    cicekleriEkle({}, sozluk, [
      { id: "0-0", gun: GUN },
      { id: "0-1", gun: GUN },
    ]).bahce,
    sozluk,
  );
  const ornekler = new Map<string, Ornek>();
  for (const k of liste) {
    const [c, j, yuzey] = [...Object.keys(k.g.c)].map((c) => [
      c,
      ...sozluk.cicekler[c]!.find(([x]) => x === k.id)!.slice(1),
    ])[0] as [string, number, string?];
    const [lv, ki] = c.split("-").map(Number);
    const kalip = paket.seviyeler[lv!]!.kaliplar[ki!]!;
    ornekler.set(k.id, {
      en: tamCumle(kalip, kalip.ogeler[j]!),
      tr: kalip.ogeler[j]!.ceviri,
      cicek: c,
      baslik: "",
      yuzey,
    });
  }
  const student = liste.find((k) => k.id === "student")!;

  it("anlam yoksa İngilizce → anlam sorusu gerçek cümle çevirilerinden seçtirir", () => {
    const anlamsiz = liste.map((k) => ({ ...k, s: { ...k.s, a: undefined } }));
    const k = anlamsiz.find((x) => x.id === "student")!;
    const s = soruUret("anlam", k, anlamsiz, ornekler, "tr", () => 0.3);
    expect(s.tur).toBe("anlam");
    if (s.tur !== "anlam") return;
    expect(s.ipucu).toBe("cumle");
    expect(s.dogru).toBe("Ben bir öğrenciyim");
    expect(s.secenekler).toContain(s.dogru);
    expect(new Set(s.secenekler).size).toBe(4);
  });

  it("anlam varsa anlam şıkları ana dilden", () => {
    const sozlukluListe = liste.map((k, i) => ({ ...k, s: { ...k.s, a: { tr: `anlam${i}` } } }));
    const k = sozlukluListe.find((x) => x.id === "student")!;
    const s = soruUret("anlam", k, sozlukluListe, ornekler, "tr", () => 0.3);
    expect(s.tur === "anlam" && s.ipucu).toBe("kelime");
    // Almanca ana dilde anlam yok: Türkçe çeviri gösterilmez, kart sorusuna düşer.
    const de = soruUret("anlam", k, sozlukluListe, new Map(), "de");
    expect(de.tur).toBe("kart");
  });

  it("çoktan seçmeli: cümlede boşluk ve 4 farklı şık; İngilizce yazma kabul biçimleri", () => {
    const s = soruUret("secmeli", student, liste, ornekler, "tr", () => 0.5);
    expect(s.tur).toBe("secmeli");
    if (s.tur !== "secmeli") return;
    expect(s.bosluklu).toBe("I am a _____");
    expect(s.secenekler).toContain("student");
    expect(new Set(s.secenekler).size).toBe(4);
    const y = soruUret(
      "ingilizce",
      liste.find((k) => k.id === "be")!,
      liste,
      ornekler,
      "tr",
    );
    expect(y.tur).toBe("ingilizce");
    if (y.tur === "ingilizce") {
      expect(kelimeDogruMu("am", y.kabul)).toBe(true);
      expect(kelimeDogruMu("be", y.kabul)).toBe(true);
      expect(kelimeDogruMu("is", y.kabul)).toBe(false);
    }
  });

  it("kelime eşleştirme ve boşluk", () => {
    expect(kelimeDogruMu("studnt", ["student"])).toBe(true);
    expect(kelimeDogruMu("now", ["know"])).toBe(false);
    expect(boslukla("I don't do it", "do")).toBe("I don't _____ it");
    expect(yuzeyBicimi("She knows the answer", { id: "know", s: { w: "know", t: ["verb"] }, g: { i: 0, c: {} } })).toBe(
      "knows",
    );
  });
});

describe("kayıt ile birlikte", () => {
  it("kelime bahçesi yerelde ve yedek kodunda taşınır, ana buluta belgesine yazılmaz", () => {
    const k: Kayit = { ...bosKayit(), kelime: { know: { i: GUN, c: { "0-0": GUN }, f: 1 } } };
    expect(kayitCoz(JSON.parse(JSON.stringify(k)))?.kelime).toEqual(k.kelime);
    expect(yedektenYukle(yedekKodu(k))?.kelime).toEqual(k.kelime);
    expect(bulutBelgesi(k)).not.toHaveProperty("kelime");
  });
});

describe("dil başına Kelime Bahçem", () => {
  it("İngilizce kimlikler öneksiz, öbür diller önekli; çiçek hesapları dile göre ayrılır", () => {
    const g = { i: 1, c: { "0-0": 1 } };
    const bahce = { know: g, "es:quedar(se)": { i: 2, c: { "0-5": 2 } }, "fr:savoir": g };
    expect(Object.keys(dilBahcesi(bahce, "en"))).toEqual(["know"]);
    expect(Object.keys(dilBahcesi(bahce, "es"))).toEqual(["es:quedar(se)"]);
    expect([...islenenCicekler(dilBahcesi(bahce, "es"))]).toEqual(["0-5"]);
  });

  it("İspanyolca sözlük: her kelimenin anlamı ve ilk çiçeği var, kimlikler önekli", () => {
    const s = KELIME_SOZLUKLERI["tr>es"]!;
    const kelimeler = Object.entries(s.kelimeler);
    expect(kelimeler.length).toBeGreaterThan(1500);
    expect(kelimeler.every(([id, k]) => id.startsWith("es:") && k.a?.tr)).toBe(true);
    const bagli = new Set(Object.values(s.cicekler).flatMap((l) => l.map(([id]) => id)));
    expect(kelimeler.every(([id]) => bagli.has(id))).toBe(true);
  });

  it("Almanca sözlük: artikelli isimler, büyük harf ayrımı (Sie/sie), türü birleşen eş yazımlar", () => {
    const s = KELIME_SOZLUKLERI["tr>de"]!;
    const kelimeler = Object.entries(s.kelimeler);
    expect(kelimeler.length).toBeGreaterThan(1800);
    expect(kelimeler.every(([id, k]) => id.startsWith("de:") && k.a?.tr)).toBe(true);
    expect(s.kelimeler["de:der Abend"]?.t).toEqual(["noun"]);
    expect(s.kelimeler["de:Sie"]?.a?.tr).toContain("nezaket");
    expect(s.kelimeler["de:sie"]).toBeDefined();
    expect(s.kelimeler["de:der"]?.t).toEqual(["determiner", "pronoun"]);
    const bagli = new Set(Object.values(s.cicekler).flatMap((l) => l.map(([id]) => id)));
    expect(kelimeler.every(([id]) => bagli.has(id))).toBe(true);
    // İsim/fiil karışmaz: "versuchen" fiili "Versuche" ismine bağlanmaz.
    const yuzeyler = Object.values(s.cicekler).flatMap((l) =>
      l.filter(([id]) => id === "de:versuchen").map((x) => x[2]),
    );
    expect(yuzeyler).not.toContain("Versuche");
  });

  it("Fransızca sözlük: türler eşlenir, anlamlar var, çoğul isim fiile bağlanmaz", () => {
    const s = KELIME_SOZLUKLERI["tr>fr"]!;
    const kelimeler = Object.entries(s.kelimeler);
    expect(kelimeler.length).toBeGreaterThan(1500);
    expect(kelimeler.every(([id, k]) => id.startsWith("fr:") && k.a?.tr)).toBe(true);
    expect(s.kelimeler["fr:aide"]?.t).toEqual(["noun"]);
    expect(s.kelimeler["fr:aujourd'hui"]).toBeDefined();
    const bagli = new Set(Object.values(s.cicekler).flatMap((l) => l.map(([id]) => id)));
    expect(kelimeler.every(([id]) => bagli.has(id))).toBe(true);
    const yuzeyler = Object.values(s.cicekler).flatMap((l) =>
      l.filter(([id]) => id === "fr:téléphoner").map((x) => x[2]),
    );
    expect(yuzeyler).not.toContain("téléphones");
  });

  it("İtalyanca sözlük: kartta artikelli hâl, yazmada yalın hâl de doğru", () => {
    const s = KELIME_SOZLUKLERI["tr>it"]!;
    const kelimeler = Object.entries(s.kelimeler);
    expect(kelimeler.length).toBeGreaterThan(1600);
    expect(kelimeler.every(([id, k]) => id.startsWith("it:") && k.a?.tr)).toBe(true);
    expect(s.kelimeler["it:acqua"]?.w).toBe("l'acqua");
    expect(s.kelimeler["it:cugino"]?.w).toBe("il cugino / la cugina");
    const bagli = new Set(Object.values(s.cicekler).flatMap((l) => l.map(([id]) => id)));
    expect(kelimeler.every(([id]) => bagli.has(id))).toBe(true);
    expect(yalinBicimler("l'acqua")).toEqual(["acqua"]);
    expect(yalinBicimler("il cugino / la cugina")).toEqual(["il cugino", "la cugina", "cugino", "cugina"]);
    expect(yalinBicimler("der Abend")).toEqual(["Abend"]);
    expect(yalinBicimler("know")).toEqual([]);
    expect(yalinBicimler("el abogado")).toEqual(["abogado"]);
    expect(KELIME_SOZLUKLERI["tr>es"]!.kelimeler["es:casa"]?.w).toBe("la casa");
  });

  it("Arapça sözlük: harekeli yazım, Türk harfleriyle okunuş; hemze ve şedde ayrı kelimeleri ayırır", () => {
    const s = KELIME_SOZLUKLERI["tr>ar"]!;
    const kelimeler = Object.entries(s.kelimeler);
    expect(kelimeler.length).toBeGreaterThan(1300);
    expect(kelimeler.every(([id, k]) => id.startsWith("ar:") && k.a?.tr)).toBe(true);
    expect(s.kelimeler["ar:أَب"]?.ipa).toBe("ab");
    const bagli = new Set(Object.values(s.cicekler).flatMap((l) => l.map(([id]) => id)));
    expect(kelimeler.every(([id]) => bagli.has(id))).toBe(true);
    // "كَاتِب" (yazar) "كِتَاب" (kitap) cümlelerine bağlanmaz.
    const yuzeyler = Object.values(s.cicekler).flatMap((l) => l.filter(([id]) => id === "ar:كَاتِب").map((x) => x[2]));
    expect(yuzeyler.some((y) => y?.includes("كِتَاب"))).toBe(false);
  });

  it("Rusça sözlük: vurgulu yazım, vurgusuz kimlik, Türk harfleriyle okunuş; isim ve fiil çekimleri karışmaz", () => {
    const s = KELIME_SOZLUKLERI["tr>ru"]!;
    const kelimeler = Object.entries(s.kelimeler);
    expect(kelimeler.length).toBeGreaterThan(1800);
    expect(kelimeler.every(([id]) => id.startsWith("ru:") && !id.includes("\u0301"))).toBe(true);
    expect(s.kelimeler["ru:работа"]).toMatchObject({ w: "рабо́та", ipa: "rabOta", a: { tr: "iş" } });
    const yuzeyler = (id: string) =>
      new Set(Object.values(s.cicekler).flatMap((l) => l.filter(([x]) => x === id).map((x) => x[2])));
    // "рабо́ту" (işi) isme, "рабо́таю" (çalışıyorum) fiile bağlanır.
    expect(yuzeyler("ru:работа").has("рабо́ту")).toBe(true);
    expect(yuzeyler("ru:работать").has("рабо́таю")).toBe(true);
    expect(yuzeyler("ru:работать").has("рабо́ту")).toBe(false);
  });

  it("soru adları öğrenilen dile göre", () => {
    expect(soruAdi("ingilizce", "ru")[0]).toBe("Anlam → Rusça");
    expect(soruAdi("ingilizce", "ar")[0]).toBe("Anlam → Arapça");
    expect(soruAdi("ingilizce", "it")[0]).toBe("Anlam → İtalyanca");
    expect(soruAdi("ingilizce", "fr")[0]).toBe("Anlam → Fransızca");
    expect(soruAdi("ingilizce", "de")[0]).toBe("Anlam → Almanca");
    expect(soruAdi("ingilizce", "es")).toEqual(["Anlam → İspanyolca", "Anlamını görüp İspanyolcasını yaz"]);
    expect(soruAdi("anlam", "en")[0]).toBe("İngilizce → anlam");
  });
});

describe("Kelime Bahçem görünürlüğü (2026-12-23)", () => {
  it("çiçek açınca (her becerinin yarısı) kelimeler bahçeye geçer; 8 yaprağı tamam olan da sayılır", () => {
    const k1 = paket.seviyeler[0]!.kaliplar[1]!;
    const k2 = paket.seviyeler[0]!.kaliplar[2]!;
    // 0-1: her becerinin ilk 4 cümlesi doğru → açtı (yaprakların hepsi değil).
    const yari = "22220000";
    const puan = { [cicekAnahtari(0, k1)]: [yari, yari, yari, yari].join("."), [cicekAnahtari(0, k2)]: "22000000" };
    const done = tamamla(1);
    k1.ogeler.slice(0, 4).forEach((o) => (done[ilerlemeAnahtari(0, k1, o)] = GUN + 2));
    expect(bahceyeGirenCicekler(paket, { done, puan }, GUN + 5)).toEqual([
      { id: "0-0", gun: GUN },
      { id: "0-1", gun: GUN + 2 },
    ]);
    // Konuşma kullanılamıyorsa Konuşma aranmaz (Yazma ile dolar).
    const konusmasiz = { [cicekAnahtari(0, k1)]: [yari, yari, yari, "00000000"].join(".") };
    expect(bahceyeGirenCicekler(paket, { done: {}, puan: konusmasiz }, GUN)).toEqual([]);
    expect(bahceyeGirenCicekler(paket, { done: {}, puan: konusmasiz }, GUN, { konusmaYok: true })).toEqual([
      { id: "0-1", gun: GUN },
    ]);
  });

  it("tazele özeti: toplam, bugün tekrar zamanı gelen ve yarın gelecek kelimeler", () => {
    const bahce: KelimeBahcesi = {
      a: { i: GUN - 3, c: {} }, // hiç tekrar edilmedi → öğrenildiğinin ertesi günü geldi
      b: { i: GUN, c: {} }, // bugün öğrenildi → yarın
      c: { i: GUN - 10, c: {}, r: { k: 3, s: GUN + 4, d: 3, y: 0 } }, // ileride
      d: { i: GUN - 10, c: {}, d: "t", r: { k: 3, s: GUN + 4, d: 3, y: 0 } }, // "Tekrar etmeliyim"
    };
    expect(tazeleOzeti(bahce, GUN)).toEqual({ toplam: 4, tekrar: 2, yarin: 1 });
    expect(tazeleOzeti({}, GUN)).toEqual({ toplam: 0, tekrar: 0, yarin: 0 });
  });
});
