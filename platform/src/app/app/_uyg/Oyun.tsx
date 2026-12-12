"use client";

import Image from "next/image";
import { use, useEffect, useRef, useState, type DragEvent } from "react";
import { grupBasligi, ilerlemeAnahtari, kalipGosterimi, tamCumle } from "@/lib/icerik/yardimci";
import type { PaketIskeleti, Seviye } from "@/lib/icerik/sema";
import { cevapDogruMu, yaprakCevabiDogruMu } from "@/lib/ogrenme/cevap";
import { kalipAcikMi, kalipBitenSayisi } from "@/lib/ogrenme/ilerleme";
import { cicekDurumu, onerilenBeceri, TAM_BONUSU, type CicekDurumu } from "@/lib/ogrenme/cicekPuani";
import type { Beceri, Kayit } from "@/lib/uygulama/kayit";
import { karistir, SES_DILLERI, yaprakSirasi } from "@/lib/uygulama/yardimci";
import {
  BECERI_ADI,
  BECERI_SIRASI,
  ILK_BECERI,
  SERI_UZUNLUGU,
  YANLIS_CEZASI,
  dogruXp,
  seriIlerlet,
} from "@/lib/uygulama/beceri";
import { beceriSay, cicekSonucu, dogruCevap, guncelle, xpDus } from "./depo";
import { AZAMI_ADIM_SN } from "@/lib/uygulama/istat";
import { odagiKoru } from "./klavye";
import {
  dinle,
  konusmaCalisti,
  konusmaHatasiKaydet,
  konusmaKullanilamaz,
  sesYokMesaji,
  soyle,
  tanimaHataMesaji,
  tanimaSinifi,
} from "./ses";
import { seviyeYukle } from "./icerik";
import { CicekKelimeleri } from "./KelimeBahcem";
import { EkranKlavyesi, useEkranKlavyesiTercihi } from "./EkranKlavyesi";
import { klavyeDuzeni } from "@/lib/uygulama/ekranKlavyesi";

/** Yazma/konuşmada bu kadar yanlıştan sonra doğru cümle gösterilir, yaprak XP'siz açılır. */
const DENEME_HAKKI = 2;

const BECERI_ADLARI: [Beceri, string][] = BECERI_SIRASI.map((b) => [b, BECERI_ADI[b]]);

const ALT_BASLIK: Record<Beceri, string> = {
  reading: "Yaprağı çiçeğe sürükle ya da dokun",
  listening: "Cümleyi dinle, doğru kelimeyi seç",
  writing: "Türkçesini görüp cümleyi tamamla",
  speaking: "Türkçesini görüp cümleyi sesli söyle",
};

/** xp: kazanılan (+) ya da kaybedilen (−) XP; bonus: 3'lü seri bonusu. */
/** okunus: tam cümlenin Türk harfleriyle okunuşu (Arapça), cümlenin altında gösterilir. */
type Geri = { ok: boolean; s: string; m: string; xp?: number; bonus?: number; okunus?: string };

/**
 * Arka arkaya ilk denemede doğru sayısı. Çiçekten çiçeğe geçerken korunur (sayfa açık kaldıkça);
 * yanlış cevap sıfırlar. Günlük sulama serisinden (💧) ayrıdır.
 */
let cevapSerisi = 0;

type Props = {
  paket: PaketIskeleti;
  kayit: Kayit;
  sv: number;
  k: number;
  /** İlk (tohum) çiçeği: bitince tebrik ekranına geçilir. */
  ilk?: boolean;
  onIlkBitti: () => void;
  onCicek: (k: number) => void;
  onSeviye: () => void;
  onKelimeBahcem: () => void;
};

/** Seviye içeriğini bekler (Suspense), sonra oyunu açar. */
export function OyunYukleyici(p: Props) {
  const seviye = use(seviyeYukle(p.paket, p.sv));
  return <Oyun {...p} seviye={seviye} />;
}

function Oyun({
  paket,
  seviye,
  kayit,
  sv,
  k,
  ilk,
  onIlkBitti,
  onCicek,
  onSeviye,
  onKelimeBahcem,
}: Props & { seviye: Seviye }) {
  const kalip = seviye.kaliplar[k]!;
  const ogeler = kalip.ogeler;
  const dil = paket.hedefDil;
  const ses = SES_DILLERI[dil] ?? dil;
  const uzun = ogeler.some((o) => o.kelime.length > 12);
  const N = ogeler.length;

  const [sira] = useState(() => karistir(ogeler.map((_, i) => i)));
  const [slot] = useState(() => yaprakSirasi(N));
  const [idx, setIdx] = useState(0);
  const [acilan, setAcilan] = useState<number[]>([]);
  // "4 yaprak" kuralı: çiçeğe girerken eşiğe ulaşmamış ilk beceri seçili gelir (Dinleme → Konuşma).
  // Konuşma bu cihazda çalışmıyorsa Konuşma yaprağı yerine Yazma sayılır (bkz. cicekPuani.ts).
  const [konusmaYok, setKonusmaYok] = useState(konusmaKullanilamaz);
  const secenek = { konusmaYok };
  const [mod, setMod] = useState<Beceri>(() => {
    const m = onerilenBeceri(cicekDurumu(kayit.puan, sv, kalip, secenek)) ?? kayit.mode ?? ILK_BECERI;
    return m === "speaking" && konusmaYok ? "writing" : m;
  });
  // Bu turda verilen "tam açtı" bonusu (bitiş ekranında gösterilir).
  const [tamBonus, setTamBonus] = useState(0);
  const [geri, setGeri] = useState<Geri | null>(null);
  const [deneme, setDeneme] = useState(0);
  const [kazanc, setKazanc] = useState(0);
  const [bitti, setBitti] = useState(false);
  const [ekKlavyeAcik, ekKlavyeSec] = useEkranKlavyesiTercihi();
  const [yanlis, setYanlis] = useState<number | null>(null);
  // Doğru cevaptan sonra cümle okunurken sıradaki cümle beklesin (üst üste binmesin).
  const [onayOkunuyor, setOnayOkunuyor] = useState(false);
  // Kelime Bahçem özeti için: çiçeğe başlarken bahçede olan kelimeler.
  const [oncekiKelimeler] = useState(() => new Set(Object.keys(kayit.kelime ?? {})));
  const kilit = useRef(false);
  const girdi = useRef<HTMLInputElement>(null);
  const zamanlayicilar = useRef<number[]>([]);
  // Yönetici istatistiği için: son etkileşim anı ve bu çiçekte ilk cevabın sayılıp sayılmadığı.
  const sonAn = useRef(0);
  const basladi = useRef(false);
  const adimSn = () => {
    const simdi = Date.now();
    const sn = sonAn.current ? Math.min((simdi - sonAn.current) / 1000, AZAMI_ADIM_SN) : 0;
    sonAn.current = simdi;
    return sn;
  };
  useEffect(() => {
    sonAn.current = Date.now();
  }, []);

  const sonra = (f: () => void, ms: number) => zamanlayicilar.current.push(window.setTimeout(f, ms));
  useEffect(() => () => zamanlayicilar.current.forEach(clearTimeout), []);

  // Son oynanan çiçeği hatırla ("Çiçek" sekmesi buradan devam eder).
  useEffect(() => guncelle((x) => ({ ...x, last: { lv: sv, k } })), [sv, k]);

  const bitmedi = idx < N;
  const simdiki = ogeler[sira[Math.min(idx, N - 1)]!]!;
  const cumle = tamCumle(kalip, simdiki);
  // Bu yaprağın cümlesi okundu mu (elle dinletildiyse kendiliğinden bir daha okunmaz).
  const okunanIdx = useRef(-1);
  /** Cümleyi okur; cihazda bu dilin sesi yoksa sessiz kalmak yerine nedenini söyler. */
  const oku = (metin: string) => {
    if (!soyle(metin, ses)) setGeri({ ok: false, s: "", m: sesYokMesaji(ses) });
  };
  const dinlet = () => {
    okunanIdx.current = idx;
    oku(cumle);
  };

  /** Yaprağı açar. `ceza`: bu açılışa yol açan son yanlışta düşen XP (gösterilir). */
  const yaprakAc = (dogru: boolean, ceza = 0) => {
    const i = sira[idx]!;
    const o = ogeler[i]!;
    const tam = tamCumle(kalip, o);
    setAcilan((a) => [...a, i]);
    setIdx(idx + 1);
    setDeneme(0);
    kilit.current = false;
    // İlk denemede doğru: tam XP ve seri büyür; sonraki denemede doğru: yarım XP.
    const xp = dogru ? dogruXp(mod, deneme) : 0;
    const { seri, bonus } = seriIlerlet(cevapSerisi, dogru && deneme === 0);
    cevapSerisi = seri;
    beceriSay(
      sv,
      mod,
      {
        [dogru ? "dogru" : "atlanan"]: 1,
        saniye: adimSn(),
        baslanan: basladi.current ? 0 : 1,
        biten: idx + 1 >= N ? 1 : 0,
      },
      xp + bonus,
    );
    basladi.current = true;
    if (dogru) {
      dogruCevap(ilerlemeAnahtari(sv, kalip, o), xp + bonus);
      // Çiçek puanı: ilk denemede doğru tam (2), sonra yarım (1). Tam açtıysa +20 bir kez.
      const tb = cicekSonucu(sv, kalip, i, mod, deneme === 0 ? 2 : 1, secenek);
      if (tb) {
        beceriSay(sv, mod, {}, tb);
        setTamBonus(tb);
      }
      setKazanc((g) => g + xp + bonus + tb);
      if (kayit.auto !== false) {
        setOnayOkunuyor(true);
        soyle(tam, ses, () => setOnayOkunuyor(false));
      }
      setGeri({ ok: true, s: tam, m: o.ceviri, xp, bonus, okunus: o.okunus });
    } else
      setGeri({
        ok: false,
        s: tam,
        m: "Doğrusu bu. Bir sonraki yaprağa geçelim.",
        xp: ceza ? -ceza : undefined,
        okunus: o.okunus,
      });
    if (idx + 1 >= N)
      sonra(() => {
        if (ilk) {
          guncelle((x) => ({ ...x, seeded: 1 }));
          onIlkBitti();
        } else setBitti(true);
      }, 1700);
  };

  const sec = (i: number) => {
    if (kilit.current || !bitmedi || mod === "writing" || mod === "speaking") return;
    if (acilan.includes(i)) return;
    if (i === sira[idx]) yaprakAc(true);
    else {
      const ceza = yanlisCeza();
      setDeneme(deneme + 1);
      setGeri({ ok: false, s: "", m: "Bu değil, tekrar dene.", xp: -ceza });
      setYanlis(i);
      sonra(() => setYanlis(null), 400);
    }
  };

  /** Yanlış cevap: becerinin yarısı kadar XP düşer (lig puanı da), cevap serisi sıfırlanır. */
  const yanlisCeza = () => {
    const ceza = YANLIS_CEZASI[mod];
    xpDus(ceza);
    beceriSay(sv, mod, { yanlis: 1, saniye: adimSn() }, -ceza);
    setKazanc((g) => g - ceza);
    cevapSerisi = 0;
    return ceza;
  };

  /** Yazma/konuşmada yanlış: ceza düşer; ikinci yanlışta doğru cümle gösterilir. */
  const yanlisCevap = (duyulan?: string) => {
    const ceza = yanlisCeza();
    if (deneme + 1 >= DENEME_HAKKI) {
      yaprakAc(false, ceza);
      return;
    }
    setDeneme(deneme + 1);
    setGeri({
      ok: false,
      s: "",
      m: duyulan !== undefined ? `Duyduğum: ${duyulan}` : "Neredeyse! Bir kez daha dene.",
      xp: -ceza,
    });
  };

  const kontrol = () => {
    if (kilit.current) return;
    if (yaprakCevabiDogruMu(girdi.current?.value ?? "", kalip.kalip, simdiki.kelime, cumle)) {
      kilit.current = true;
      yaprakAc(true);
    } else {
      yanlisCevap();
      // Yanlışta klavye açık kalsın: dokunuş odağı düğmeye aldıysa kutuya geri ver.
      girdi.current?.focus();
    }
  };

  const konus = () => {
    if (kilit.current) return;
    setGeri({ ok: true, s: "", m: "Mikrofon açılıyor…" });
    dinle(
      ses,
      (alt) => {
        konusmaCalisti();
        if (alt.some((a) => cevapDogruMu(a, cumle, 1))) {
          kilit.current = true;
          yaprakAc(true);
        } else {
          yanlisCevap(alt[0] ?? "");
        }
      },
      (kod) => {
        if (konusmaHatasiKaydet(kod)) setKonusmaYok(true);
        setGeri({ ok: false, s: "", m: tanimaHataMesaji(kod) });
      },
      () => setGeri({ ok: true, s: "", m: "🎙️ Dinliyorum… şimdi söyle." }),
    );
  };

  const modSec = (m: Beceri) => {
    if (m === "speaking" && !tanimaSinifi()) {
      setGeri({
        ok: false,
        s: "",
        m: "Bu tarayıcı konuşma tanımayı desteklemiyor. Konuşma yaprağın yerine Yazma sayılıyor; konuşmayı Chrome ya da Edge'de açabilirsin.",
      });
      return;
    }
    okunanIdx.current = -1;
    setMod(m);
    guncelle((x) => ({ ...x, mode: m }));
  };

  // Dinleme modunda her yeni yaprakta cümle kendiliğinden okunur; önceki doğru cevabın
  // okunuşu bitmeden başlamaz.
  useEffect(() => {
    if (mod !== "listening" || !bitmedi || bitti || onayOkunuyor || okunanIdx.current === idx) return;
    const t = window.setTimeout(() => {
      okunanIdx.current = idx;
      if (!soyle(cumle, ses)) setGeri({ ok: false, s: "", m: sesYokMesaji(ses) });
    }, 350);
    return () => clearTimeout(t);
  }, [mod, idx, bitmedi, bitti, cumle, ses, onayOkunuyor]);

  // Klavye: 1-9 yaprak seçer, R cümleyi tekrar dinletir.
  const klavye = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    klavye.current = (e) => {
      if (bitti || /INPUT|TEXTAREA/.test((e.target as HTMLElement | null)?.tagName ?? "")) return;
      if (/^[1-9]$/.test(e.key)) sec(+e.key - 1);
      else if (e.key.toLowerCase() === "r") dinlet();
    };
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => klavye.current(e);
    document.addEventListener("keydown", f);
    return () => document.removeEventListener("keydown", f);
  }, []);

  if (bitti) {
    const durum = cicekDurumu(kayit.puan, sv, kalip, secenek);
    const sonrakiVar = k + 1 < seviye.kaliplar.length;
    const sonraki = sonrakiVar && kalipAcikMi(paket, kayit, sv, k + 1, secenek);
    const tamam = kalipBitenSayisi(kayit, sv, kalip) === N;
    const oneriHam = onerilenBeceri(durum);
    const oneri = oneriHam === "speaking" && konusmaYok ? "writing" : oneriHam;
    return (
      <div className="gwrap kb-bitti">
        <div className="scard">
          <div className="bigcircle" style={{ margin: "0 auto 8px" }}>
            <Image src={`/img/stage-flower-${durum.acti ? 3 : 2}.webp`} alt="" width={180} height={180} />
          </div>
          <div className="eyebrow">{durum.tam ? "TAM AÇTI! 🌸✨" : durum.acti ? "ÇİÇEK AÇTI! 🌸" : "TUR BİTTİ"}</div>
          <h2>{durum.acti ? "You've completed this flower!" : `${BECERI_ADI[mod]} turunu bitirdin!`}</h2>
          <p>
            <b lang={dil}>{kalipGosterimi(kalip.kalip)}</b> kalıbındaki {N} yaprağı {BECERI_ADI[mod].toLowerCase()} ile
            geçtin.
          </p>
          <div className="stats" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div className="st t1">
              <small>KAZANILAN XP</small>
              <b>{kazanc < 0 ? `−${-kazanc}` : `+${kazanc}`}</b>
            </div>
            <div className="st t2">
              <small>TOPLAM XP</small>
              <b>{kayit.xp}</b>
            </div>
          </div>
          <Yapraklar durum={durum} />
          {tamBonus > 0 && (
            <div className="yp-mesaj ok" data-testid="tam-bonus">
              ✨ Çiçek tam açtı: +{tamBonus} bonus XP!
            </div>
          )}
          {!durum.acti && <div className="yp-mesaj">{eksikMesaji(durum, sonrakiVar, konusmaYok)}</div>}
          {durum.acti && !durum.tam && (
            <div className="yp-mesaj">
              {durum.tamEsik - durum.toplam} XP daha toplarsan çiçek tam açar: +{TAM_BONUSU} bonus.
            </div>
          )}
          {sonraki && (
            <button className="btn" onClick={() => onCicek(k + 1)}>
              Sonraki çiçek →
            </button>
          )}
          {!sonraki && sonrakiVar && (
            <button className="btn kilitli" disabled data-testid="sonraki-kilitli">
              🔒 Sonraki çiçek
            </button>
          )}
          {oneri ? (
            <button className="btn pink" onClick={() => onCicek(k)} data-testid="beceri-devam">
              {BECERI_ADI[oneri]} ile devam et
            </button>
          ) : (
            <button className="btn pink" onClick={() => onCicek(k)}>
              Tekrar oyna
            </button>
          )}
          <button className="btn ghost" onClick={onSeviye}>
            Bahçeye dön
          </button>
        </div>
        <CicekKelimeleri
          paket={paket}
          kayit={kayit}
          seviye={seviye}
          sv={sv}
          k={k}
          onceki={oncekiKelimeler}
          tamam={tamam}
          onKelimeBahcem={onKelimeBahcem}
        />
      </div>
    );
  }

  const durumSimdi = cicekDurumu(kayit.puan, sv, kalip, secenek);
  const gizli = mod === "listening" && bitmedi;
  const birak = (e: DragEvent) => {
    e.preventDefault();
    sec(+e.dataTransfer.getData("text/plain"));
  };
  const uzunKalip = kalip.kalip.length > UZUN_KALIP;
  // Arapça sağdan sola: cümle, yazma kutusu (kalıp sağda, yazılan solunda) ve yapraklar.
  const yon = dil === "ar" ? "rtl" : undefined;
  // Latin dışı alfabe (Arapça, Rusça): yazma kutusunun altında ekran klavyesi.
  const duzen = klavyeDuzeni(dil);
  const ekranKlavyesi = !!duzen && ekKlavyeAcik;
  const ekKlavyeDegistir = () => {
    ekKlavyeSec(!ekKlavyeAcik);
    // Telefonda sistem klavyesi ancak odak yeniden verilince açılır/kapanır.
    requestAnimationFrame(() => {
      girdi.current?.blur();
      girdi.current?.focus();
    });
  };

  return (
    <div className="oyun2">
      <div className="o2-ust">
        <div className="rbadge">
          {seviye.ad} • Çiçek {k + 1} / {seviye.kaliplar.length} <i>•</i> {acilan.length} / {N} Yaprak Doldu
        </div>
        <h1 className="gtitle">Fill the flower</h1>
        <p className="gsub">{ALT_BASLIK[mod]}</p>
        <div className="tcard">
          <div>
            <small>{gizli ? "DİNLE" : "HEDEF ANLAM (TÜRKÇE)"}</small>
            <p className={simdiki.ceviri.length > 38 ? "sm" : ""} data-testid="hedef">
              {!bitmedi ? "Tüm yapraklar açıldı! 🌸" : gizli ? "Cümleyi dinle ve seç" : simdiki.ceviri}
            </p>
          </div>
          <button className="lbtn" onClick={dinlet} aria-label="Dinle">
            <span className="bars">
              <i />
              <i />
              <i />
            </span>
            Listen
          </button>
        </div>
        <div className="segm" role="tablist">
          {BECERI_ADLARI.map(([m, ad]) => (
            <button
              key={m}
              className={m === mod ? "on" : ""}
              role="tab"
              aria-selected={m === mod}
              onClick={() => modSec(m)}
            >
              {ad}
              {durumSimdi.beceriler.find((b) => b.beceri === m)?.tamam && (
                <span className="segm-tik" aria-label="eşik tamam">
                  ✓
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="o2-cicek">
        {uzunKalip && (
          <p className="kalip-serit" lang={dil}>
            <small>KALIP</small>
            {kalip.kalip.includes("…") ? (
              kalip.kalip
            ) : (
              <>
                {kalip.kalip} <span className="bosluk">…</span>
              </>
            )}
          </p>
        )}
        <div className="flwr" onDragOver={(e) => e.preventDefault()} onDrop={birak}>
          <Cicek
            kalip={kalip.kalip}
            konu={grupBasligi(kalip.grup)}
            dil={dil}
            n={N}
            hedef={bitmedi ? slot[idx]! : -1}
            yapraklar={acilan.map((i, s) => ({ yer: slot[s]!, etiket: uzun ? String(i + 1) : ogeler[i]!.kelime }))}
          />
        </div>
        <div className="fcard" aria-live="polite">
          {geri && (
            <div className={`fbox ${geri.ok ? "ok" : "no"}`}>
              <div>
                <p className="ft" lang={dil} dir={yon}>
                  {geri.s}
                </p>
                {geri.s && geri.okunus && (
                  <p className="fo" lang="tr" data-testid="okunus">
                    {geri.okunus}
                  </p>
                )}
                <p className="fs">{geri.m}</p>
              </div>
              <div className="xp-rozetler">
                {geri.xp ? (
                  <span className={`xpp${geri.xp < 0 ? " eksi" : ""}`} data-testid="geri-xp">
                    {geri.xp > 0 ? `+${geri.xp}` : `−${-geri.xp}`} XP
                  </span>
                ) : null}
                {geri.bonus ? (
                  <span className="xpp bonus" title={`Arka arkaya ${SERI_UZUNLUGU} doğru`}>
                    🔥 Seri +{geri.bonus}
                  </span>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="o2-alt meadow">
        {bitmedi && mod === "writing" && (
          <div className="wpanel">
            <small>YAZMA BECERİSİ • YAPRAĞI YAZ</small>
            <div className="wpanel-ust">
              <p>
                {kalip.kalip.includes("…")
                  ? "Boşluklara gelenleri sırayla yaz (ya da tüm cümleyi)."
                  : "Kalıp hazır, yalnız devamını yaz."}
              </p>
              {duzen && (
                <button
                  type="button"
                  className={`ek-ac${ekranKlavyesi ? " secili" : ""}`}
                  aria-pressed={ekranKlavyesi}
                  onMouseDown={odagiKoru}
                  onClick={ekKlavyeDegistir}
                >
                  ⌨ Klavye
                </button>
              )}
            </div>
            {/* Kalıp kutunun başında sabit durur; tüm cümle yazılırsa da kabul edilir. */}
            <label className="yaz-kutu" dir={yon}>
              <span className="yaz-kalip" lang={dil}>
                {kalip.kalip}
              </span>
              <input
                key={idx}
                ref={girdi}
                id="in"
                className="in"
                lang={dil}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                autoFocus
                aria-label={`Cümlenin devamını yaz: ${kalipGosterimi(kalip.kalip)}`}
                placeholder="…"
                // Ekran klavyesi açıkken telefonun kendi klavyesi açılmasın.
                inputMode={ekranKlavyesi ? "none" : undefined}
                onKeyDown={(e) => e.key === "Enter" && kontrol()}
              />
            </label>
            {ekranKlavyesi && duzen && <EkranKlavyesi duzen={duzen} dil={dil} girdi={girdi} />}
            <button className="btn" onMouseDown={odagiKoru} onClick={kontrol}>
              Kontrol et
            </button>
          </div>
        )}
        {bitmedi && mod === "speaking" && (
          <div className="wpanel">
            <small>KONUŞMA BECERİSİ • CÜMLENİ SÖYLE</small>
            <p>Mikrofona dokun ve cümleyi sesli söyle.</p>
            {konusmaYok && (
              <div className="yp-mesaj" data-testid="konusma-yok">
                Mikrofon çalışmıyor gibi. Bu çiçekte Konuşma yaprağın yerine Yazma sayılıyor; konuşmayı Chrome ya da
                Edge&apos;de açabilirsin.
              </div>
            )}
            <button className="btn pink" onClick={konus}>
              🎤 Söyle
            </button>
            {konusmaYok && (
              <button className="btn mint" onClick={() => modSec("writing")}>
                Yazma ile devam et
              </button>
            )}
            <button className="btn ghost" onClick={() => yaprakAc(false)}>
              Atla
            </button>
          </div>
        )}
        {bitmedi && (mod === "reading" || mod === "listening") && (
          <div className={uzun ? "ccards" : "crowns"}>
            {ogeler.map((o, i) => {
              const kullanildi = acilan.includes(i);
              return (
                <button
                  key={i}
                  disabled={kullanildi}
                  lang={dil}
                  draggable={!kullanildi}
                  onClick={() => sec(i)}
                  onDragStart={(e: DragEvent) => e.dataTransfer.setData("text/plain", String(i))}
                  className={`${uzun ? "ccard" : "crown-pin"}${kullanildi ? " used" : ""}${yanlis === i ? " wrong" : ""}`}
                >
                  <span className="cn">{i + 1}</span>
                  <span className="cw">{o.kelime}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/** Bu uzunluğun üstündeki kalıp çiçeğin göbeğine sığmaz: tamamı çiçeğin üstünde şerit olarak yazılır. */
const UZUN_KALIP = 22;

/** Göbekteki konu başlığı en çok iki satır: daha uzunu kelime sınırında kısaltılır. */
const KONU_SINIRI = 34;

/** Göbeğe sığacak kısa biçim: ilk kelimeler + "…". */
function kisalt(metin: string, sinir: number) {
  if (metin.length <= sinir) return metin;
  const kes = metin.slice(0, sinir);
  return `${kes.slice(0, Math.max(kes.lastIndexOf(" "), 8)).trim()}…`;
}

/** Marka rehberindeki çiçek: üst üste binen pembe taç yapraklar, krem göbek. */
export function Cicek(p: {
  kalip: string;
  konu: string;
  dil: string;
  n: number;
  hedef: number;
  yapraklar: { yer: number; etiket: string }[];
}) {
  const yerde = new Map(p.yapraklar.map((y) => [y.yer, y.etiket]));
  const goster = kisalt(p.kalip, UZUN_KALIP);
  // Harekeler (Arapça) yer kaplamaz: boyut harf sayısına göre.
  const uz = goster.replace(/\p{M}/gu, "").length;
  const boy = uz <= 6 ? 13 : uz <= 10 ? 10 : uz <= 15 ? 8 : 6.4;
  const aci = (s: number) => (360 / p.n) * s - 90;
  return (
    <div className="cicek2" role="img" aria-label={p.kalip}>
      {Array.from({ length: p.n }, (_, s) => {
        const etiket = yerde.get(s);
        const durum = etiket !== undefined ? "dolu" : s === p.hedef ? "hedef" : "bos";
        return (
          <span
            key={s}
            className={`tac2 ${durum}${s % 2 ? " cift" : ""}`}
            style={{ "--a": `${aci(s)}deg` } as React.CSSProperties}
          />
        );
      })}
      {Array.from({ length: p.n }, (_, s) => {
        const etiket = yerde.get(s);
        if (etiket === undefined && s !== p.hedef) return null;
        return (
          <span
            key={s}
            lang={p.dil}
            className={`tac2-yazi${etiket === undefined ? " soru" : ""}${etiket && etiket.length > 9 ? " kucuk" : ""}`}
            style={{ "--a": `${aci(s)}deg` } as React.CSSProperties}
          >
            <span>{etiket ?? "?"}</span>
          </span>
        );
      })}
      <span className="gobek2">
        <span lang={p.dil} className="core-t" style={{ fontSize: `${boy}cqw` }}>
          {goster}
        </span>
        {/* Konu başlığı Türkçedir: büyük harf Türkçe kuralıyla (i → İ) ve soldan sağa. */}
        <span lang="tr" className="core-s">
          {kisalt(p.konu, KONU_SINIRI)}
        </span>
      </span>
    </div>
  );
}

/** Eksik yaprağı anlatan kısa mesaj: "Konuşma yaprağın 50/80, 30 XP daha." */
function eksikMesaji(d: CicekDurumu, sonrakiVar: boolean, konusmaYok: boolean): string {
  const sonu = sonrakiVar ? " Sonra sıradaki çiçek açılır." : "";
  const e = d.eksikBeceri;
  if (e) {
    // Konuşma çalışmıyorsa Konuşma yaprağı Yazma ile dolar: öğrenciye Yazma'yı söyle.
    if (e.beceri === "speaking" && konusmaYok)
      return `Konuşma yaprağın yerine Yazma sayılıyor: ${e.puan}/${e.esik}. Yazmada biraz daha puan topla.${sonu} Konuşmayı Chrome ya da Edge'de açabilirsin.`;
    return `${BECERI_ADI[e.beceri]} yaprağın ${e.puan}/${e.esik}: ${e.esik - e.puan} XP daha.${sonu}`;
  }
  return `Çiçeğin ${d.toplam}/${d.esik} XP: açması için ${d.esik - d.toplam} XP daha.${sonu}`;
}

/** Dört beceri yaprağı: her biri puan / en fazla, eşik çizgisiyle; altta çiçeğin toplamı. */
export function Yapraklar({ durum, kucuk }: { durum: CicekDurumu; kucuk?: boolean }) {
  return (
    <div className={`yapraklar${kucuk ? " kucuk" : ""}`} data-testid="yapraklar">
      {durum.beceriler.map((b) => (
        <div key={b.beceri} className={`yp${b.tamam ? " tamam" : ""}`}>
          <span className="yp-ad">
            {b.tamam ? "✓ " : ""}
            {BECERI_ADI[b.beceri]}
            {b.yerine && (
              <small className="yp-yerine" title="Mikrofon çalışmadığı için Yazma sayıldı">
                {" "}
                (Yazma)
              </small>
            )}
          </span>
          <span className="yp-cubuk" aria-hidden>
            <i style={{ width: `${(b.puan / b.enFazla) * 100}%` }} />
            <em style={{ left: `${(b.esik / b.enFazla) * 100}%` }} />
          </span>
          <span className="yp-sayi">
            {b.puan}/{b.enFazla}
          </span>
        </div>
      ))}
      <div className={`yp yp-toplam${durum.acti ? " tamam" : ""}`}>
        <span className="yp-ad">Çiçek</span>
        <span className="yp-cubuk" aria-hidden>
          <i style={{ width: `${(durum.toplam / durum.enFazla) * 100}%` }} />
          <em style={{ left: `${(durum.esik / durum.enFazla) * 100}%` }} />
          <em className="tam" style={{ left: `${(durum.tamEsik / durum.enFazla) * 100}%` }} />
        </span>
        <span className="yp-sayi">
          {durum.toplam}/{durum.enFazla}
        </span>
      </div>
    </div>
  );
}
