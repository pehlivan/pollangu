import { expect, test, type Page } from "@playwright/test";
import flowers from "../icerik/yds/flowers.json" with { type: "json" };
import sorular from "../icerik/yds/soru-turu.json" with { type: "json" };

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1, seeded: 1 }));
    localStorage.setItem("pl-yenilik-goruldu", "9999-12-31");
    localStorage.setItem(
      "pl-orman-gizle",
      JSON.stringify(["tr-en", "tr-es", "tr-de", "tr-fr", "tr-it", "tr-ar", "tr-ru", "en-tr"]),
    );
    localStorage.setItem("pl-tanisma", JSON.stringify({ "*": "test" }));
    // YDS'de mikrofon ve konuşma tanıma hiç çağrılmamalı: çağrılar sayılır.
    const w = window as unknown as { __mikrofon: number; __tanima: number; __ses: number };
    w.__mikrofon = 0;
    w.__tanima = 0;
    w.__ses = 0;
    if (navigator.mediaDevices)
      navigator.mediaDevices.getUserMedia = () => {
        w.__mikrofon++;
        return Promise.reject(new Error("test"));
      };
    const Tanima = function () {
      w.__tanima++;
    };
    Object.assign(window, { SpeechRecognition: Tanima, webkitSpeechRecognition: Tanima });
    const konus = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = (u) => {
      w.__ses++;
      konus(u);
    };
  });
});

const sesSayaci = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __mikrofon: number; __tanima: number; __ses: number };
    return { mikrofon: w.__mikrofon, tanima: w.__tanima, ses: w.__ses };
  });

const f1 = flowers[0]!;
const cevap = new Map(f1.yapraklar.map((y) => [y.turkce, y.kelime]));
const tumu = (s: string) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);

async function kovandanYds(page: Page) {
  await page.getByTestId("nav-kovan").click();
  await expect(page.getByTestId("kovan")).toContainText("Çiçeklerden bal yapılan yer");
  await expect(page.getByTestId("petek-atolye")).toContainText("yakında");
  await page.getByTestId("petek-sinavlar").click();
  await expect(page.getByTestId("sinavlar")).toContainText("IELTS");
  await page.getByTestId("sinav-yds").click();
  await expect(page.getByTestId("yds-kalan-gun")).toBeVisible();
}

test("yds: Kovan › Sınavlar › YDS; Flower Öğren → Oku → Yaz, Soru Turu, hasat; XP, seri ve seviye değişmez", async ({
  page,
}) => {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  await page.goto("/app");
  // Menü: Kovan · Bugün · Bahçe · Lig · Profil; Bahçe'de sınav yok.
  await expect(page.locator(".uyg-nav button")).toHaveText(["Kovan", "Bugün", "Bahçe", "Lig", "Profil"]);
  await expect(page.getByTestId("seviyeler").getByRole("listitem")).toHaveCount(5);
  await expect(page.locator("main")).not.toContainText(/YDS|Sınav|Ücretsiz/);
  await kovandanYds(page);
  await expect(page.locator("main")).not.toContainText(/ücretsiz/i);
  await page.getByTestId("yds-basla").click();

  // 1 · Öğren: 8 cümle sırayla, ses ve cevap yok; Oku ve Yaz kilitli.
  await expect(page.getByText("YDS • Flower 1 / 90")).toBeVisible();
  await expect(page.getByRole("tab")).toHaveText(["1 · Öğren", "2 · Oku", "3 · Yaz"]);
  await expect(page.getByRole("tab", { name: "2 · Oku" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Dinle", exact: true })).toHaveCount(0);
  // Kalıbın kuralı: kural, yapı, dikkat ve sınavda; İngilizce parçalar lang="en".
  const kural = page.getByTestId("kalip-kurali");
  await expect(kural).toContainText("Kalıbın kuralı");
  await expect(kural).toContainText("YAPI");
  await expect(kural).toContainText("DİKKAT");
  await expect(kural).toContainText("SINAVDA");
  await expect(kural.locator('em[lang="en"]').first()).toHaveText("due to");
  for (let i = 0; i < 8; i++) {
    await expect(page.getByTestId("ogren-cumle")).toHaveText(f1.yapraklar[i]!.tam);
    await expect(page.getByTestId("ogren-cumle")).toHaveAttribute("lang", "en");
    await expect(page.getByTestId("ogren-tr")).toHaveText(f1.yapraklar[i]!.turkce);
    await page.getByTestId(i < 7 ? "ogren-sonraki" : "ogren-bitti").click();
  }

  // Öğren adımı sessiz.
  expect(await sesSayaci(page)).toEqual({ mikrofon: 0, tanima: 0, ses: 0 });

  // 2 · Oku: doğru yaprağı seç. Normal Flower'lardaki gibi ses var: Listen, 🐢 ve doğru cevap okunur.
  await expect(page.getByRole("tab", { name: /Oku/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Dinle", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Yavaş dinle" })).toBeVisible();
  await page.getByRole("button", { name: "Dinle", exact: true }).click();
  await expect.poll(async () => (await sesSayaci(page)).ses).toBeGreaterThan(0);
  for (let i = 0; i < 8; i++) {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    await page
      .locator(".crowns button:not([disabled]), .ccards button:not([disabled])")
      .filter({ has: page.locator(".cw", { hasText: tumu(cevap.get(tr)!) }) })
      .first()
      .click();
    await expect(page.getByTestId("xp")).toHaveText("0");
  }
  await expect(page.getByTestId("yds-flower-bitti")).toContainText("Oku adımını bitirdin");
  await page.getByTestId("yds-sonraki-adim").click();

  const okuSesi = (await sesSayaci(page)).ses;
  // Listen + doğru cevapların okunuşu (hızlı tıklamada bir önceki okuma iptal olabilir).
  expect(okuSesi).toBeGreaterThan(1);

  // 3 · Yaz: sessiz; 3 cümle zorunlu, sonra ara ekran.
  // (Telefonda yazarken sekmeler gizlenir; yazma kutusu görünür.)
  await expect(page.getByLabel(/Cümlenin devamını yaz/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Dinle", exact: true })).toHaveCount(0);
  await expect(page.getByText("Yaz · 0 / 3 zorunlu cümle")).toBeAttached();
  for (let i = 0; i < 3; i++) {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    await page.getByLabel(/Cümlenin devamını yaz/).fill(cevap.get(tr)!);
    await page.getByRole("button", { name: "Kontrol et" }).click();
    await expect(page.getByTestId("xp")).toHaveText("0");
  }
  const yazBitti = page.getByTestId("yds-yaz-bitti");
  await expect(yazBitti).toContainText("3 cümleyi yazdın!");
  await expect(page.getByTestId("yds-yaz-hepsi")).toHaveText("Hepsini yaz (5 cümle kaldı)");
  await expect(yazBitti).toContainText("Kalan cümleleri istediğin zaman bu Flower'dan yazabilirsin.");
  await page.getByTestId("yds-yaz-soru-turu").click();

  const qs = sorular.filter((q) => q.flower === 1);
  for (const [i, q] of qs.entries()) {
    await expect(page.getByTestId("yds-soru")).toHaveText(q.soru);
    const sik = i === 0 ? (["A", "B", "C", "D", "E"].find((h) => h !== q.dogru) as string) : q.dogru;
    await page.locator(`.sb-sik[data-sik="${sik}"]`).click();
    await expect(page.locator(`.sb-sik[data-sik="${q.dogru}"]`)).toHaveClass(/dogru/);
    if (i === 0) await expect(page.locator(`.sb-sik[data-sik="${sik}"]`)).toHaveClass(/yanlis/);
    await expect(page.getByText(q.aciklama)).toBeVisible();
    await page.getByTestId("yds-devam").click();
  }
  await expect(page.getByTestId("yds-tur-ozet")).toHaveText(`${qs.length - 1}/${qs.length}`);
  await expect(page.getByTestId("vizi-cheer")).toHaveCount(0);
  await page.getByRole("button", { name: "YDS Bahçesi'ne dön" }).click();

  await expect(page.getByTestId("yds-gunun-isi-bitti")).toBeVisible();
  await page.getByTestId("yds-hasat-ac").click();
  await expect(page.getByTestId("yds-tahmin")).toContainText("en az 30 cevap");
  await expect(page.getByTestId("yds-zayif")).toContainText("Flower 1");

  // Geri okları: Hasat → YDS → Sınavlar → Kovan.
  await page.getByRole("button", { name: "‹ YDS Bahçesi" }).click();
  await page.getByRole("button", { name: "‹ Sınavlar" }).click();
  await page.getByRole("button", { name: "‹ Kovan" }).click();
  await expect(page.getByTestId("kovan")).toBeVisible();

  // Petek Defteri: Flower 1'in ana girdisi (Öğren) + Soru Turu girdileri; Soru Turu'nda yanlış → hepsi zorlandığın.
  await expect(page.getByTestId("petek-defter-sayi")).toHaveText("20 girdi · 5 zorlandığın");
  await page.getByTestId("petek-defter").click();
  await expect(page.getByTestId("defter-toplanan")).toContainText("girdiden 20'si");
  await expect(page.getByTestId("defter-girdi")).toHaveCount(20);
  // Yaprak kelimeleri ve öbekleri de toplanır; Soru Turu yanlışı onları Zorlandıklarım'a sokmaz.
  await expect(page.locator('[data-testid="defter-girdi"][data-id="y-strict"]')).toContainText("stricter");
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("5");
  // Petek hücresi: zorlandıkların Ham Bal; Öğren + Oku + Yaz + Soru Turu (4 tekrar) Olgunlaşan.
  await expect(page.getByTestId("defter-asama-ham")).toContainText("5");
  await expect(page.getByTestId("defter-asama-olgun")).toContainText("15");
  await expect(page.getByTestId("defter-asama-muhur")).toContainText("0");
  await page.getByTestId("defter-asama-ham").click();
  await expect(page.getByTestId("defter-girdi")).toHaveCount(5);
  await page.getByTestId("defter-asama-ham").click();
  await expect(page.getByTestId("defter-girdi")).toHaveCount(20);
  await page.getByTestId("defter-ara").fill("NEDENİYLE");
  await expect(page.getByTestId("defter-girdi")).toHaveCount(1);
  await expect(page.getByTestId("defter-girdi").locator("b")).toHaveText("due to");
  await expect(page.getByTestId("defter-girdi").locator("b")).toHaveAttribute("lang", "en");
  await page.getByTestId("defter-ara").fill("");
  // 390 px'te yatay taşma yok (Defter ve Kovan).
  await page.setViewportSize({ width: 390, height: 844 });
  const tasmaYok = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await tasmaYok();
  await page.getByTestId("defter-zorlandiklarim").click();
  await expect(page.getByTestId("zor-girdi")).toHaveCount(5);
  await expect(page.getByTestId("zor-neden").first()).toHaveText("Soru Turu'nda yanlış");
  await tasmaYok();
  // Tekrar: "Tekrar et" sayacı sıfırlar, üst üste 2 "Hatırladım" listeden çıkarır.
  await expect(page.getByTestId("zor-kart")).toContainText("TEKRAR · 1 / 5");
  await page.getByTestId("zor-cevir").click();
  await expect(page.getByTestId("zor-anlam")).toBeVisible();
  await page.getByTestId("zor-tekrar-et").click();
  for (let i = 1; i < 5; i++) {
    await page.getByTestId("zor-cevir").click();
    await page.getByTestId("zor-hatirladim").click();
  }
  await expect(page.getByTestId("zor-tur-bitti")).toContainText("Listede 5 girdi kaldı");
  await page.getByTestId("zor-yeni-tur").click();
  for (let i = 0; i < 5; i++) {
    await page.getByTestId("zor-cevir").click();
    await page.getByTestId("zor-hatirladim").click();
  }
  await expect(page.getByTestId("zor-girdi")).toHaveCount(1);
  await page.getByRole("button", { name: "‹ Petek Defteri" }).click();
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("1");
  // Elle işaret: "Zorlandım" listeye geri koyar.
  await page.locator('[data-testid="defter-girdi"][data-id="w-instead-of"]').getByTestId("defter-zorlandim").click();
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("2");
  // "Öğrendim" geri alır; yeniden "Zorlandım" listeye koyar.
  const insteadOf = page.locator('[data-testid="defter-girdi"][data-id="w-instead-of"]');
  await insteadOf.getByTestId("defter-ogrendim").click();
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("1");
  await insteadOf.getByTestId("defter-zorlandim").click();
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("2");
  await page.getByTestId("defter-zorlandiklarim").click();
  await expect(page.getByTestId("zor-girdi").filter({ hasText: "instead of" }).getByTestId("zor-neden")).toHaveText(
    "Senin işaretin",
  );
  await page.getByRole("button", { name: "‹ Petek Defteri" }).click();
  await page.getByRole("button", { name: "‹ Kovan" }).click();
  await tasmaYok();
  // Profil satırı; Kelime Bahçem'e YDS girdisi eklenmez.
  await page.getByTestId("nav-profil").click();
  await expect(page.getByTestId("profil-defter")).toContainText("20");
  await expect(page.getByTestId("profil-defter")).toContainText("2 zorlandığın");
  await page.getByTestId("profil-defter").click();
  await expect(page.getByTestId("petek-defteri")).toBeVisible();
  await expect(page.getByTestId("nav-kovan")).toHaveClass(/on/);

  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.xp).toBe(0);
  expect(kayit.done).toEqual({});
  expect(kayit.streak?.n ?? 0).toBe(0);
  expect(Object.keys(kayit.sinav.yds.c)).toHaveLength(qs.length);
  expect(kayit.sinav.yds.b["1"]).toBeTruthy();
  expect(kayit.sinav.yds.z["w-instead-of"]).toMatchObject({ d: 0, k: "m" });
  expect(kayit.kelime ?? {}).toEqual({});
  // Mikrofon ve konuşma tanıma hiç; ses yalnız Oku adımında.
  expect(await sesSayaci(page)).toEqual({ mikrofon: 0, tanima: 0, ses: okuSesi });
  expect(hatalar).toEqual([]);
});

test("yds: derin bağlantı YDS ana ekranını açar; Soru Turu'ndan 'Flower'ı hatırla' Öğren adımına götürür", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    if (!k.sinav) localStorage.setItem("pollangu", JSON.stringify({ ...k, sinav: { yds: { b: { "1": 1 } } } }));
  });
  await page.goto("/app?mod=kovan-yds");
  await expect(page.getByTestId("yds-bahcesi")).toBeVisible();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByTestId("nav-kovan")).toHaveClass(/on/);
  await page.getByTestId("yds-tur-basla").click();
  await page.getByTestId("yds-hatirla").click();
  await expect(page.getByTestId("ogren-adimi")).toBeVisible();
  await expect(page.getByTestId("ogren-cumle")).toHaveText(f1.yapraklar[0]!.tam);
});

test("yds: Yaz'da Oku'da zorlanılan cümle önce gelir; 'Hepsini yaz' 8'i bitirip Soru Turu'na geçer; Petek Defteri başlamamışa boş", async ({
  page,
}) => {
  // Öğren ve Oku bitti; Oku'da 2. yaprak ikinci denemede (puan 1).
  const anahtar = `0|${f1.grup}|${f1.kalip}`;
  await page.addInitScript((a) => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    if (!k.sinav)
      localStorage.setItem(
        "pollangu",
        JSON.stringify({ ...k, sinav: { yds: { p: { [a]: "22222222.21222222.00000000." } } } }),
      );
  }, anahtar);
  await page.goto("/app?mod=kovan-yds");
  await page.getByTestId("yds-basla").click();
  await expect(page.getByLabel(/Cümlenin devamını yaz/)).toBeVisible();
  await expect(page.getByTestId("hedef")).toHaveText(f1.yapraklar[1]!.turkce);
  await expect(page.getByTestId("yaz-zorlandigin")).toHaveText("Oku'da zorlandığın cümle");
  await expect(page.getByTestId("yaz-once-yanlis")).toHaveText("Önce yanlış yaptıkların gelir");
  // İki yanlış: doğrusu hangi cümleye ait olduğuyla gösterilir, zorunlu 3'e sayılmaz.
  // Her yanlışta Vızı kalıbın ilk tuzağını tek notla hatırlatır (Kalıbın kuralı › DİKKAT).
  const igne = "due to edattır; ardından cümle gelmez.";
  for (let i = 0; i < 2; i++) {
    await page.getByLabel(/Cümlenin devamını yaz/).fill("yanlış cevap");
    await page.getByRole("button", { name: "Kontrol et" }).click();
    await expect(page.getByTestId("vizi-igne")).toHaveText(`Vızı: ${igne}`);
    await expect(page.getByTestId("vizi-igne").locator('em[lang="en"]').first()).toHaveText("due to");
  }
  await expect(page.getByText(`“${f1.yapraklar[1]!.turkce}” cümlesinin doğrusu bu.`)).toBeVisible();
  await expect(page.getByText("Yaz · 0 / 3 zorunlu cümle")).toBeAttached();
  await expect(page.getByTestId("hedef")).not.toHaveText(f1.yapraklar[1]!.turkce);
  for (let i = 0; i < 3; i++) {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    await page.getByLabel(/Cümlenin devamını yaz/).fill(cevap.get(tr)!);
    await page.getByRole("button", { name: "Kontrol et" }).click();
  }
  await expect(page.getByTestId("yds-yaz-hepsi")).toHaveText("Hepsini yaz (4 cümle kaldı)");
  await page.getByTestId("yds-yaz-hepsi").click();
  for (let i = 0; i < 4; i++) {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    await page.getByLabel(/Cümlenin devamını yaz/).fill(cevap.get(tr)!);
    await page.getByRole("button", { name: "Kontrol et" }).click();
  }
  await expect(page.getByTestId("yds-soru-turu")).toBeVisible();
  // Oku'da 2. denemede → ana girdi zorlandığın; Defter'de Flower bağlantısı Öğren'i açar.
  await page.getByTestId("nav-kovan").click();
  await expect(page.getByTestId("petek-defter-sayi")).toHaveText("16 girdi · 1 zorlandığın");
  await page.getByTestId("petek-defter").click();
  await page.getByTestId("defter-zorlandiklarim").click();
  await expect(page.getByTestId("zor-neden")).toHaveText("Oku'da 2. denemede");
  // "Öğrendim" listeden çıkarır.
  await page.getByTestId("zor-ogrendim").click();
  await expect(page.getByTestId("zor-girdi")).toHaveCount(0);
  await page.getByRole("button", { name: "‹ Petek Defteri" }).click();
  // Öğren + Oku + Yaz (3) ve listeden çıkış (+2): ana girdi Mühürlü; öbürleri 3 tekrarla Olgunlaşan.
  await expect(
    page.locator('[data-testid="defter-girdi"][data-id="f001"]').getByTestId("defter-girdi-asama"),
  ).toHaveText("Mühürlü");
  await expect(page.getByTestId("defter-asama-muhur")).toContainText("1");
  await expect(page.getByTestId("defter-asama-olgun")).toContainText("15");
  await expect(page.getByTestId("defter-asama-ham")).toContainText("0");
  await page.getByTestId("defter-flower").first().click();
  await expect(page.getByTestId("ogren-adimi")).toBeVisible();
});

test("yds: Petek Defteri sınava başlamamışta 'Sınav çalıştıkça dolar', Profil'de satır yok", async ({ page }) => {
  await page.goto("/app");
  await page.getByTestId("nav-kovan").click();
  await expect(page.getByTestId("petek-defter-sayi")).toHaveText("Sınav çalıştıkça dolar");
  await page.getByTestId("petek-defter").click();
  await expect(page.getByTestId("defter-bos")).toBeVisible();
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("0");
  await page.getByTestId("nav-profil").click();
  await expect(page.getByTestId("istatistik-ac")).toBeVisible();
  await expect(page.getByTestId("profil-defter")).toHaveCount(0);
});

test("yds: Çeldirici Avı 5 soru; tuzak şıkta neden çeldirici, Petek Defteri'ne düşer; Hasat, XP ve seri değişmez", async ({
  page,
}) => {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  await page.goto("/app");
  await kovandanYds(page);
  await page.getByTestId("yds-av-basla").click();
  for (let i = 0; i < 5; i++) {
    const metin = (await page.getByTestId("yds-soru").textContent())!.trim();
    const q = sorular.find((s) => s.soru === metin)!;
    expect(q.flower).toBeLessThanOrEqual(2);
    // İlk soruda tuzağa düşülür, ötekiler doğru.
    const sik = i === 0 ? (["A", "B", "C", "D", "E"] as const).find((h) => h !== q.dogru)! : q.dogru;
    await page.locator(`[data-testid="yds-av"] [data-sik="${sik}"]`).click();
    if (i === 0) {
      await expect(page.getByTestId("yds-av-aciklama")).toContainText("Bu bir çeldiriciydi");
      // İçerikteki şık açıklaması (her çeldiricinin kendi cümlesi) gösterilir.
      await expect(page.getByTestId("yds-av-neden")).toHaveText((q.nedenler as Partial<Record<string, string>>)[sik]!);
    } else {
      await expect(page.getByTestId("yds-av-aciklama")).toContainText("Tuzağa düşmedin");
      await expect(page.getByTestId("yds-av-neden")).toHaveCount(0);
    }
    await page.getByTestId("yds-devam").click();
  }
  await expect(page.getByTestId("yds-av-ozet")).toHaveText("4/5");
  await expect(page.getByTestId("yds-av-tuzaklar").getByRole("listitem")).toHaveCount(1);
  const k = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(k.xp).toBe(0);
  expect(k.streak).toBeUndefined();
  // Soru Turu cevaplarına (Hasat) yazılmaz; takılınan Flower Zorlandıklarım'a girer.
  expect(k.sinav?.yds?.c).toBeUndefined();
  await expect
    .poll(
      async () =>
        Object.keys((await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!))).sinav?.yds?.z ?? {})
          .length,
    )
    .toBeGreaterThan(0);
  await page.getByTestId("yds-av-yeni").click();
  await expect(page.getByTestId("yds-av")).toBeVisible();
  expect(hatalar).toEqual([]);
});
