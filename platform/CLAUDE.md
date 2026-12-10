@AGENTS.md

# Pollangu platformu (Next.js)

- Kök dizindeki `CLAUDE.md` proje kurallarının tamamını içerir; bu dosya yalnızca `platform/` için ektir.
- Kod yazmadan önce ilgili Next.js belgesini `node_modules/next/dist/docs/` altında oku (Next 16, `cacheComponents` açık).
- İş mantığı `src/lib/` altında, saf ve testli kalmalı; bileşenler yalnızca bunları çağırır.
- İlerleme anahtarı biçimi (`seviye|Grup|tam cümle`) eski siteyle uyumludur, değiştirme (bkz. `src/lib/icerik/icerik.test.ts`).
- Her değişiklikten sonra: `npm run kontrol`, gerekiyorsa `npm run build && npm run test:e2e`.
