/**
 * YDS içeriğinin öğretmen gözüyle kontrolü (Claude Message Batches API).
 *
 * Uygulamaya dokunmaz; yalnız inceleme listesi üretir. icerik/ dosyaları değişmez.
 * Flower başına bir istek: 8 yaprak + 3 Soru Turu sorusu + kural notu (custom_id yds-flower-NN).
 *
 * Yalnız Mustafa'nın kendi bilgisayarında çalıştırılır. Giriş: `ant auth login` (tarayıcıyla Claude Console'a
 * giriş; anahtar gerekmez) ya da ANTHROPIC_API_KEY ortam değişkeni. Anahtar depoya, sohbete, kayda yazılmaz.
 *
 * Kullanım (platform/ içinden):
 *   npm run yds:kontrol -- tahmin            token sayımı + dolar tahmini (gönderim yok)
 *   npm run yds:kontrol -- gonder --onay     toplu işi gönderir (tahmin 5 $'ı aşarsa durur)
 *   npm run yds:kontrol -- durum             gönderilen işin durumu
 *   npm run yds:kontrol -- sonuc             sonuçları indirir → toplu-cikti/yds-kontrol-sonuc.xlsx
 *
 * Çıktılar toplu-cikti/ altında (depoya girmez).
 */
import Anthropic from "@anthropic-ai/sdk";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import writeXlsxFile from "write-excel-file/node";
import flowers from "../../icerik/yds/flowers.json";
import sorular from "../../icerik/yds/soru-turu.json";
import notlar from "../../icerik/yds/notlar.json";

const MODEL = "claude-sonnet-5-6";
const EFFORT = "medium";
/** 90 × 8000 çıkış × 5 $/1M = 3,6 $: en kötü durumda bile 5 $ sınırının altında kalır. */
const MAX_TOKENS = 8000;
/** Toplu iş fiyatı (standart fiyatın yarısı), dolar / 1M token. Sonnet 5.6: 2 $ giriş, 10 $ çıkış. */
const FIYAT_GIRIS = 1.0;
const FIYAT_CIKIS = 5.0;
/** Tahminde Flower başına varsayılan çıkış (düşünme dahil, düşünme de çıkış olarak ücretlenir). */
const TAHMINI_CIKIS = 4000;
const SINIR_DOLAR = 5;

const CIKTI = resolve(process.cwd(), "toplu-cikti");
const IS_DOSYASI = resolve(CIKTI, "yds-kontrol-is.json");

const DOSYALAR = ["flowers.json", "soru-turu.json", "notlar.json"] as const;
const TURLER = [
  "İngilizce dil bilgisi",
  "Doğallık",
  "Türkçe uyumu",
  "Alternatif cevap",
  "Cevap anahtarı",
  "Tek doğru şık",
  "Çeldirici",
  "Açıklama",
  "Nedenler",
  "Kural notu",
  "Diğer",
] as const;
const ONEMLER = ["yüksek", "orta", "düşük"] as const;

/** Structured output şeması: sorun yoksa boş liste. */
const SEMA = {
  type: "object",
  properties: {
    sorunlar: {
      type: "array",
      items: {
        type: "object",
        properties: {
          dosya: { type: "string", enum: [...DOSYALAR] },
          kayit: { type: "string", description: "Örn. 'yaprak 3 (rising costs)', 'soru 12 / şık B', 'not: dikkat 2'" },
          tur: { type: "string", enum: [...TURLER] },
          mevcut: { type: "string", description: "Sorunlu metin, olduğu gibi" },
          oneri: { type: "string", description: "Önerilen düzeltilmiş metin" },
          onem: { type: "string", enum: [...ONEMLER] },
          gerekce: { type: "string", description: "Kısa Türkçe gerekçe (1-2 cümle)" },
        },
        required: ["dosya", "kayit", "tur", "mevcut", "oneri", "onem", "gerekce"],
        additionalProperties: false,
      },
    },
  },
  required: ["sorunlar"],
  additionalProperties: false,
} as const;

type Sorun = {
  dosya: string;
  kayit: string;
  tur: string;
  mevcut: string;
  oneri: string;
  onem: (typeof ONEMLER)[number];
  gerekce: string;
};

const SISTEM = `Sen deneyimli bir İngilizce öğretmeni ve YDS (Türkiye'deki Yabancı Dil Sınavı) soru yazarısın.
Pollangu adlı dil öğrenme uygulamasının YDS içeriğinden bir "Flower" (kalıp dersi) inceleyeceksin.

Bir Flower şunlardan oluşur:
- Kalıp ("kalip") ve 8 yaprak. Her yaprakta "kelime" (kalıbı tamamlayan parça), "tam" (kalıp + kelime, tam İngilizce cümle), "turkce" (cümlenin Türkçesi) ve bazen "alternatif" (öğrencinin yazınca doğru sayılan başka bir İngilizce cümle) vardır.
- 3 Soru Turu sorusu: "soru", beş şık ("siklar"), doğru şık harfi ("dogru"), "aciklama" ve "nedenler" (her yanlış şık için neden yanlış olduğunu anlatan tek cümle; doğru şıkta neden yazılmaz).
- Kural notu: "kural", "yapi", "dikkat" maddeleri ve "sinavda" (sınav ipucu). Yıldız (*...*) italik yazımdır, hata değildir.

Kontrol et:
1. İngilizce dil bilgisi ve doğallık (tam cümleler, alternatifler, sorular, şıklar).
2. Türkçe çevirinin İngilizce cümleyle anlamca uyumu ve Türkçenin doğallığı.
3. Alternatif cevabın gerçekten doğru ve aynı anlamda olması.
4. Her soruda tek bir doğru şık olması ve "dogru" alanının o şık olması.
5. Çeldiricilerin gerçekten yanlış olması (dil bilgisi ya da anlam açısından kabul edilebilir ikinci bir doğru olmamalı).
6. Açıklamanın, nedenlerin ve kural notunun doğruluğu (yanlış bilgi, yanlış örnek, yanlış genelleme).

Kurallar:
- Yalnız gerçek sorunları yaz. Zevk meselesi olan üslup tercihlerini yazma; doğallık sorunu yalnız ana dili İngilizce olan biri gerçekten garip bulacaksa "düşük" önemle yazılabilir.
- Önem: "yüksek" = yanlış bilgi öğretir ya da soru çözülemez/iki doğru şık var/cevap anahtarı yanlış; "orta" = anlam kayması, yanıltıcı açıklama, belirgin doğallık sorunu; "düşük" = küçük üslup ya da yazım düzeltmesi.
- "mevcut" alanına sorunlu metni olduğu gibi yaz, "oneri" alanına onun düzeltilmiş halini yaz (yalnız ilgili cümle ya da şık).
- "gerekce" kısa ve Türkçe olsun.
- Sorun yoksa boş liste döndür.`;

function flowerMetni(no: number): string {
  const f = flowers.find((x) => x.no === no);
  if (!f) throw new Error(`Flower ${no} yok`);
  const s = sorular.filter((x) => x.flower === no);
  const n = notlar.find((x) => x.no === no);
  return [
    `Flower ${String(no).padStart(2, "0")} (${f.konu}) inceleniyor.`,
    "",
    "flowers.json kaydı:",
    JSON.stringify(f, null, 2),
    "",
    `soru-turu.json kayıtları (${s.length} soru):`,
    JSON.stringify(s, null, 2),
    "",
    "notlar.json kaydı:",
    JSON.stringify(n ?? null, null, 2),
  ].join("\n");
}

const NUMARALAR = flowers.map((f) => f.no).sort((a, b) => a - b);
const kimlik = (no: number) => `yds-flower-${String(no).padStart(2, "0")}`;

function istekParametreleri(no: number): Anthropic.MessageCreateParamsNonStreaming {
  return {
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: SISTEM,
    messages: [{ role: "user", content: flowerMetni(no) }],
    output_config: { effort: EFFORT, format: { type: "json_schema", schema: SEMA } },
  } as Anthropic.MessageCreateParamsNonStreaming;
}

async function tahmin(client: Anthropic): Promise<number> {
  let giris = 0;
  for (const no of NUMARALAR) {
    const p = istekParametreleri(no);
    const r = await client.messages.countTokens({
      model: p.model,
      system: p.system,
      messages: p.messages,
      output_config: p.output_config,
    } as Anthropic.MessageCountTokensParams);
    giris += r.input_tokens;
  }
  const cikis = TAHMINI_CIKIS * NUMARALAR.length;
  const dolar = (giris * FIYAT_GIRIS + cikis * FIYAT_CIKIS) / 1e6;
  console.log(
    `${NUMARALAR.length} istek (Flower başına 1), model ${MODEL}, effort ${EFFORT}, toplu iş fiyatı (yarı fiyat).`,
  );
  console.log(
    `Giriş: ${giris.toLocaleString("tr-TR")} token (sayıldı) → ${((giris * FIYAT_GIRIS) / 1e6).toFixed(2)} $`,
  );
  console.log(
    `Çıkış: ~${cikis.toLocaleString("tr-TR")} token (tahmin, Flower başına ${TAHMINI_CIKIS}, düşünme dahil) → ~${((cikis * FIYAT_CIKIS) / 1e6).toFixed(2)} $`,
  );
  console.log(
    `Tahmini toplam: ~${dolar.toFixed(2)} $ (sınır ${SINIR_DOLAR} $). En kötü durum (her istek ${MAX_TOKENS} çıkış): ${((giris * FIYAT_GIRIS + MAX_TOKENS * NUMARALAR.length * FIYAT_CIKIS) / 1e6).toFixed(2)} $`,
  );
  return dolar;
}

async function gonder(client: Anthropic) {
  if (!process.argv.includes("--onay"))
    throw new Error("Gönderim için --onay gerekir (Mustafa 'başlat' demeden çalıştırma).");
  if (existsSync(IS_DOSYASI))
    throw new Error(`Daha önce gönderilmiş bir iş var: ${IS_DOSYASI}. Yeniden göndermeden önce sor.`);
  // GitHub Actions'ta iş dosyası çalıştırmalar arasında kalmaz: hesaptaki son işlere de bakılır.
  const onceki = await sonYdsIsi(client);
  if (onceki)
    throw new Error(
      `Daha önce gönderilmiş bir YDS işi var: ${onceki} (çalışma alanında). Yeniden göndermeden önce sor.`,
    );
  const dolar = await tahmin(client);
  if (dolar > SINIR_DOLAR) throw new Error(`Tahmin ${dolar.toFixed(2)} $ > ${SINIR_DOLAR} $: gönderilmedi.`);
  const is = await client.messages.batches.create({
    requests: NUMARALAR.map((no) => ({ custom_id: kimlik(no), params: istekParametreleri(no) })),
  });
  mkdirSync(CIKTI, { recursive: true });
  writeFileSync(IS_DOSYASI, JSON.stringify({ id: is.id, gonderim: new Date().toISOString() }, null, 2));
  console.log(`Gönderildi: ${is.id} (${is.processing_status})`);
}

/** Çalışma alanındaki en yeni YDS kontrol işi (ilk isteği `yds-flower-` ile başlayan); yoksa null. */
async function sonYdsIsi(client: Anthropic): Promise<string | null> {
  const sayfa = await client.messages.batches.list({ limit: 20 });
  for (const b of sayfa.data) {
    if (b.processing_status === "canceling") continue;
    for await (const r of await client.messages.batches.results(b.id).catch(() => [] as never[])) {
      if (r.custom_id.startsWith("yds-flower-")) return b.id;
      break;
    }
    if (b.processing_status === "in_progress") return b.id; // sonuçları henüz okunamaz; yine de bizim olabilir
  }
  return null;
}

/** İş kimliği: önce yerel iş dosyası, yoksa çalışma alanındaki son YDS işi (GitHub Actions). */
const isKimligi = async (client: Anthropic): Promise<string> => {
  if (existsSync(IS_DOSYASI)) return JSON.parse(readFileSync(IS_DOSYASI, "utf8")).id;
  const id = await sonYdsIsi(client);
  if (!id) throw new Error("Gönderilmiş iş yok.");
  return id;
};

async function durum(client: Anthropic) {
  const b = await client.messages.batches.retrieve(await isKimligi(client));
  console.log(`${b.id}: ${b.processing_status}`, b.request_counts);
}

async function sonuc(client: Anthropic) {
  const id = await isKimligi(client);
  const b = await client.messages.batches.retrieve(id);
  if (b.processing_status !== "ended") {
    console.log(`Henüz bitmedi: ${b.processing_status}`, b.request_counts);
    return;
  }
  const bulgular: (Sorun & { flower: string })[] = [];
  const sorunlu: { flower: string; neden: string }[] = [];
  let giris = 0;
  let cikis = 0;
  for await (const r of await client.messages.batches.results(id)) {
    if (r.result.type !== "succeeded") {
      sorunlu.push({
        flower: r.custom_id,
        neden: r.result.type === "errored" ? `hata: ${r.result.error.error.type}` : r.result.type,
      });
      continue;
    }
    const m = r.result.message;
    giris += m.usage.input_tokens + (m.usage.cache_creation_input_tokens ?? 0) + (m.usage.cache_read_input_tokens ?? 0);
    cikis += m.usage.output_tokens;
    if (m.stop_reason !== "end_turn") {
      sorunlu.push({ flower: r.custom_id, neden: `stop_reason: ${m.stop_reason}` });
      continue;
    }
    const metin = m.content.flatMap((c) => (c.type === "text" ? [c.text] : [])).join("");
    try {
      const veri = JSON.parse(metin) as { sorunlar: Sorun[] };
      for (const s of veri.sorunlar) bulgular.push({ flower: r.custom_id.replace("yds-flower-", "Flower "), ...s });
    } catch {
      sorunlu.push({ flower: r.custom_id, neden: "JSON çözülemedi" });
    }
  }
  const sira = { yüksek: 0, orta: 1, düşük: 2 } as const;
  bulgular.sort((a, b) => sira[a.onem] - sira[b.onem] || a.flower.localeCompare(b.flower));
  const baslik = [
    "Önem",
    "Flower",
    "Dosya",
    "Kayıt",
    "Sorun türü",
    "Mevcut metin",
    "Öneri",
    "Gerekçe",
    "Karar (kabul/ret)",
  ];
  const satirlar = bulgular.map((s) => [s.onem, s.flower, s.dosya, s.kayit, s.tur, s.mevcut, s.oneri, s.gerekce, null]);
  mkdirSync(CIKTI, { recursive: true });
  const xlsx = resolve(CIKTI, "yds-kontrol-sonuc.xlsx");
  await writeXlsxFile([baslik, ...satirlar] as (string | null)[][], {
    sheet: "Bulgular",
    stickyRowsCount: 1,
    columns: [
      { width: 9 },
      { width: 10 },
      { width: 14 },
      { width: 26 },
      { width: 18 },
      { width: 50 },
      { width: 50 },
      { width: 50 },
      { width: 14 },
    ],
  }).toFile(xlsx);
  writeFileSync(resolve(CIKTI, "yds-kontrol-sonuc.json"), JSON.stringify({ bulgular, sorunlu }, null, 2));
  const dolar = (giris * FIYAT_GIRIS + cikis * FIYAT_CIKIS) / 1e6;
  const say = (o: string) => bulgular.filter((s) => s.onem === o).length;
  console.log(
    `Bulgu: ${bulgular.length} (yüksek ${say("yüksek")}, orta ${say("orta")}, düşük ${say("düşük")}) → ${xlsx}`,
  );
  console.log(
    `Kullanım: giriş ${giris.toLocaleString("tr-TR")}, çıkış ${cikis.toLocaleString("tr-TR")} token → ~${dolar.toFixed(2)} $ (toplu iş fiyatıyla)`,
  );
  if (sorunlu.length) {
    console.log("Sonuçlanmayan Flower'lar (yeniden göndermeden önce sor):");
    for (const s of sorunlu) console.log(`  ${s.flower}: ${s.neden}`);
  }
}

const islemler: Record<string, (c: Anthropic) => Promise<unknown>> = { tahmin, gonder, durum, sonuc };
const komut = process.argv[2];
const islem = komut ? islemler[komut] : undefined;
if (!islem) {
  console.log("Komut: tahmin | gonder --onay | durum | sonuc");
  process.exit(1);
}
islem(new Anthropic()).catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
