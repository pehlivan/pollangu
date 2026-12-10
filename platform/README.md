# Pollangu platformu

Next.js (App Router) + TypeScript. Tanıtım sayfası, giriş, öğrenme uygulaması ve admin paneli tek projede.

## Başlangıç

```bash
npm install
npm run dev          # http://localhost:3000
```

## Komutlar

| Komut                  | Ne yapar                                                 |
| ---------------------- | -------------------------------------------------------- |
| `npm run kontrol`      | Tip denetimi + lint + biçim + birim testleri             |
| `npm test`             | Birim testleri (Vitest)                                  |
| `npm run build`        | Üretim derlemesi                                         |
| `npm run test:e2e`     | Tarayıcı testleri (Playwright, önce `npm run build`)     |
| `npm run icerik:aktar` | Kökteki eski `js/data.js` → `icerik/tr-en.json` dönüşümü |

## Yapı

```
src/app/              Rotalar: / (tanıtım), /giris, /app (öğrenme), /admin
src/lib/icerik/       Ders içeriği şeması (zod), yardımcılar, paketler
src/lib/ogrenme/      Cevap kontrolü (normalize/levenshtein), ilerleme ve kilit kuralları
icerik/               Başlangıç ders verisi (JSON)
e2e/                  Playwright testleri
```
