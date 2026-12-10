# Pollangu platformu

Next.js (App Router) + TypeScript. Tanıtım sayfası, giriş, öğrenme uygulaması ve admin paneli tek projede.

## Başlangıç

```bash
npm install
npm run dev          # http://localhost:3000
```

## Komutlar

| Komut                   | Ne yapar                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `npm run kontrol`       | Tip denetimi + lint + biçim + birim testleri                                                |
| `npm test`              | Birim testleri (Vitest)                                                                     |
| `npm run test:kurallar` | Firestore kural testleri (emülatör, Java gerekir)                                           |
| `npm run rol:ata`       | Kullanıcıya rol ver: `npm run rol:ata -- e@posta admin`                                     |
| `npm run build`         | Üretim derlemesi                                                                            |
| `npm run test:e2e`      | Tarayıcı testleri (Playwright, önce `npm run build`)                                        |
| `npm run icerik:aktar`  | `icerik/kaynak/*.xlsx` (seviye başına bir Excel) → `icerik/tr-en.json` dönüşümü ve denetimi |

## Yapı

```
src/app/              Rotalar: / (tanıtım), /giris, /app (öğrenme), /admin
src/lib/icerik/       Ders içeriği şeması (zod), yardımcılar, paketler
src/lib/ogrenme/      Cevap kontrolü (normalize/levenshtein), ilerleme ve kilit kuralları
src/lib/firebase/     Firebase istemci + admin (yalnız sunucu) kurulumu
src/lib/oturum/       Sunucu oturumu: çerez kuralları, roller, oturumKullanicisi()
kurallar/             Firestore kural testleri (firestore.rules)
icerik/               Başlangıç ders verisi (JSON)
e2e/                  Playwright testleri
```

## Giriş ve oturum

1. İstemci Firebase ile giriş yapar (Google ya da e-posta/şifre).
2. ID token `oturumAc` Server Action'ına gider; sunucu doğrular (son 5 dk içinde giriş şartı) ve 14 günlük httpOnly `__session` çerezi üretir.
3. Sunucu bileşenleri `oturumKullanicisi()` ile çerezi doğrular (iptal kontrolü dahil). `cookies()` okuduğu için `<Suspense>` içinde çağrılmalı.
4. Roller Firebase custom claim `rol` alanındadır: `admin` ya da `editor`. `/admin` yalnızca bunlara açıktır. Ayrıca `ADMIN_EPOSTALARI` env'indeki (virgülle ayrılmış) doğrulanmış e-postalar admin sayılır.

Servis hesabı env'leri (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) yoksa sunucu oturumu kapalı kalır, site misafir modunda çalışır. Değerler yalnızca Vercel'de ve yerel `.env.local`'de durur; bkz. `.env.example`.

`firestore.rules` konsolda yayında olan kuralın kaynağıdır; değişiklikten sonra testler geçmeli ve konsola aynısı yapıştırılmalıdır.
