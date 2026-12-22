// Kullanım (mobil/ içinde): node kaynak/ciz.js kaynak assets
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [kaynak, cikti] = process.argv.slice(2);
const svg = f => fs.readFileSync(path.join(kaynak, f), 'utf8');
const boyut = (s, n) => s.replace('width="1024" height="1024"', `width="${n}" height="${n}"`);
(async () => {
  const b = await chromium.launch();
  async function ciz(html, w, h, out) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><body style="margin:0;background:transparent;overflow:hidden">${html}</body></html>`);
    await p.screenshot({ path: path.join(cikti, out), omitBackground: true });
    await p.close();
  }
  await ciz(boyut(svg('simge.svg'), 1024), 1024, 1024, 'icon-only.png');
  await ciz(boyut(svg('simge-onplan.svg'), 1024), 1024, 1024, 'icon-foreground.png');
  await ciz(boyut(svg('simge-zemin.svg'), 1024), 1024, 1024, 'icon-background.png');
  // Açılış ekranı: teal zemin, ortada yuvarlatılmış simge.
  for (const ad of ['splash.png', 'splash-dark.png']) {
    await ciz(`<div style="width:2732px;height:2732px;background:#287677;display:flex;align-items:center;justify-content:center">
      <div style="width:700px;height:700px;border-radius:160px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.25)">${boyut(svg('simge.svg'), 700)}</div></div>`, 2732, 2732, ad);
  }
  await ciz(boyut(svg('simge.svg'), 240), 240, 240, '../www/simge.png');
  await b.close();
})();
