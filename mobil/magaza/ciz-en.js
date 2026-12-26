// İngilizce mağaza görselleri (Learn Turkish): önce `node ham-en.js` (ham-en/ içine İngilizce arayüzden), sonra `node ciz-en.js`.
const { chromium } = require('playwright'); const fs = require('fs'); const path=require('path');
const ham = f => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname,'ham-en',f)).toString('base64');
const simge = fs.readFileSync(path.join(__dirname,'../kaynak/simge.svg'),'utf8');
const ekranlar = [
  ['4-okuma','Build sentences,<br>petal by petal','One pattern, eight petals, eight sentences'],
  ['5-konusma','Listen, read,<br>write, speak','Every sentence grows with four skills'],
  ['1-dil','Learn Turkish<br>in English','Clear English meanings for every sentence'],
  ['7-bahce','From seed<br>to forest','Five levels, A1 to C1'],
  ['8-bugun','Water your<br>garden daily','Daily goal, tasks and streaks'],
  ['0-karsilama','Free and<br>ad-free','Start as a guest, sign in to keep your garden'],
];
const yildiz=(x,y,r,o)=>`<svg style="position:absolute;left:${x}px;top:${y}px;opacity:${o}" width="${r*2}" height="${r*2}" viewBox="-1 -1 2 2"><path d="M0-1Q.28-.28 1 0Q.28.28 0 1Q-.28.28-1 0Q-.28-.28 0-1Z" fill="#fff6be"/></svg>`;
const css = `@import url('https://fonts.googleapis.com/css2?family=Fjalla+One&family=Inter:wght@500;600;700&display=swap');
*{margin:0;box-sizing:border-box} body{width:1080px;height:1920px;overflow:hidden;position:relative;font-family:Inter,sans-serif;
background:radial-gradient(120% 70% at 50% 0%,#3d8f9c 0%,#287677 55%,#1f5f63 100%)}
h1{font:400 104px/1.04 'Fjalla One';color:#fff;text-align:center;margin-top:120px;letter-spacing:.5px}
p{font:600 38px/1.3 Inter;color:#fff6be;text-align:center;margin-top:28px;padding:0 60px}
.tel{position:absolute;left:50%;transform:translateX(-50%);top:560px;width:760px;border-radius:72px;padding:18px;background:#10363b;
box-shadow:0 40px 90px rgba(0,0,0,.45),0 0 0 3px rgba(255,255,255,.12)}
.tel img{display:block;width:100%;border-radius:56px}`;
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:1080,height:1920}});
  let i=1;
  for (const [f,b1,a] of ekranlar){
    await p.setContent(`<html><head><style>${css}</style></head><body>
      ${yildiz(90,90,22,.8)}${yildiz(950,300,18,.7)}${yildiz(70,520,14,.6)}${yildiz(990,80,12,.6)}
      <h1>${b1}</h1><p>${a}</p><div class="tel"><img src="${ham(f+'.png')}"></div></body></html>`);
    await p.waitForTimeout(1200);
    await p.screenshot({path:path.join(__dirname,`en/phone-${i}.png`)}); i++;
  }
  // öne çıkan görsel
  await p.setViewportSize({width:1024,height:500});
  await p.setContent(`<html><head><style>@import url('https://fonts.googleapis.com/css2?family=Fjalla+One&family=Inter:wght@600;700&display=swap');
  *{margin:0}body{width:1024px;height:500px;overflow:hidden;position:relative;font-family:Inter;
  background:linear-gradient(115deg,#fde68a 0%,#fcc7a1 34%,#8fe3c6 70%,#19d4c6 100%)}
  .s{position:absolute;left:70px;top:70px;width:360px;height:360px;border-radius:84px;overflow:hidden;box-shadow:0 26px 60px rgba(31,95,99,.35)}
  .s svg{width:100%;height:100%}
  .m{position:absolute;left:480px;top:118px;width:500px}
  h1{font:400 112px/1 'Fjalla One';color:#1f5f63;letter-spacing:1px}
  h2{font:700 36px/1.25 Inter;color:#287677;margin-top:18px}
  .r{display:inline-block;margin-top:26px;background:#F5829D;color:#fff;font:700 26px Inter;padding:12px 24px;border-radius:999px;box-shadow:0 6px 0 #d9497a}
  </style></head><body><div class="s">${simge.replace('width="1024" height="1024"','')}</div>
  <div class="m"><h1>Pollangu</h1><h2>Learn Turkish<br>without memorising</h2><span class="r">Free · No ads</span></div></body></html>`);
  await p.waitForTimeout(1200);
  await p.screenshot({path:path.join(__dirname,'en/feature-graphic-1024x500.png')});

  await b.close();
})();
