// Paylaşım (link önizleme) görselini tanıtım sayfasının kahraman bölümünden üretir.
// Kullanım: npm run build && npx next start -p 3100, sonra: node scripts/og-gorseli.mjs
// Çıktı /tmp/og/og.png (1200×630). JPEG'e çevirip public/img/paylasim-<yeni numara>.jpg olarak koy
// ve src/app/layout.tsx'teki PAYLASIM_GORSELI adresini güncelle (önbellekler yeni adresi yeni görsel sayar).
import { chromium } from "playwright";
(async () => {
  const b = await chromium.launch();
  const scale = +process.argv[2] || 1;
  const p = await b.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: scale,
    reducedMotion: "reduce",
  });
  await p.goto(process.env.ADRES || "http://localhost:3100/", { waitUntil: "networkidle" });
  await p.addStyleTag({
    content: `
    .ustbar{background:transparent!important;border:0!important;backdrop-filter:none!important}
    .ustbar nav{max-width:none!important;padding:34px 56px 0!important}
    .ustbar nav > div{display:none!important}
    .kahraman > div.relative{max-width:none!important;padding:0 56px!important;height:630px;padding-bottom:50px!important;grid-template-columns:1.12fr 1fr!important;gap:0!important}
    .kahraman h1{font-size:84px!important;white-space:nowrap} .ustbar img{height:52px!important} .ustbar nav span{font-size:44px!important}
    .kahraman h1 + p, .kahraman .dugme-cizgi, .kahraman p.mt-6{display:none!important}
    .kahraman .mt-9{margin-top:34px!important}
    .demo{transform:scale(.8);transform-origin:center}
    .demo-cumle{display:none!important}
    .kahraman-maskot{display:none!important}
  `,
  });
  await p.evaluate(() => {
    document.querySelector(".kahraman .rozet").textContent = "Ücretsiz İngilizce · A1 → C1";
    const d = document.querySelector(".kahraman .mt-9 a");
    d.childNodes.forEach((n) => {
      if (n.nodeType === 3 && n.textContent.trim()) n.textContent = "pollangu.com";
    });
    const s = d.querySelector("span:not(:has(svg))");
    if (s && /Hemen/.test(s.textContent)) s.textContent = "pollangu.com";
    window.scrollTo(0, 0);
  });
  await p.waitForTimeout(4000);
  await p.screenshot({ path: process.env.CIKTI || "/tmp/og/og.png" });
  await b.close();
})();
