"use client";

import Image from "next/image";
import { use, useEffect, useMemo, useState } from "react";
import type { Kayit } from "@/lib/uygulama/kayit";
import {
  defterAra,
  defterYukle,
  NEDEN_METNI,
  OLGUNLUK_ADI,
  OLGUNLUK_SIRASI,
  olgunluklar,
  type Olgunluk,
  toplananlar,
  turEtiketi,
  ydsBasladiMi,
  zorlandiklarim,
  sayiEki,
  type Defter,
  type DefterGirdisi,
  type ZorlukNedeni,
} from "@/lib/sinav/defter";
import type { SinavIlerlemesi } from "@/lib/sinav/ilerleme";
import { ydsYukle, type YdsVerisi } from "@/lib/sinav/yds";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { sinavZorluk, sinavZorlukCevap, sinavZorlukCikar, sinavZorlukDoldur } from "./depo";

/*
 * Petek Defteri (Kovan): YDS'de toplanan kelime, phrasal verb, kalıp ve bağlaçlar; Zorlandıklarım ve kısa
 * tekrar. Ne toplandığı ilerlemeden hesaplanır (bkz. lib/sinav/defter.ts); XP, seri ve lig değişmez.
 * Kelime Bahçem'den ayrıdır.
 */

const BOS: SinavIlerlemesi = {};

type Sayilar = { toplanan: number; zor: number };

/** Kovan peteği ve Profil satırı için sayılar: YDS'ye başlanmadıysa veri hiç yüklenmez (null). */
function useDefterSayilari(kayit: Kayit): Sayilar | null | undefined {
  const s = kayit.sinav?.yds;
  const basladi = ydsBasladiMi(s);
  const [veri, setVeri] = useState<{ v: YdsVerisi; d: Defter } | null>(null);
  useEffect(() => {
    if (!basladi || veri) return;
    let iptal = false;
    Promise.all([ydsYukle(), defterYukle()]).then(
      ([v, d]) => !iptal && setVeri({ v, d }),
      () => {},
    );
    return () => {
      iptal = true;
    };
  }, [basladi, veri]);
  return useMemo(() => {
    if (!basladi) return null;
    if (!veri || !s) return undefined;
    const t = toplananlar(s, veri.v, veri.d);
    return { toplanan: t.length, zor: zorlandiklarim(s, veri.v, veri.d, t).length };
  }, [basladi, veri, s]);
}

/** Kovan'daki Petek Defteri peteği. */
export function DefterPetegi({ kayit, onAc }: { kayit: Kayit; onAc: () => void }) {
  const n = useDefterSayilari(kayit);
  return (
    <button className="kv-petek" onClick={onAc} data-testid="petek-defter">
      <Image src="/img/kovan/petek-defter.svg" alt="" width={132} height={138} unoptimized />
      <span>Petek Defteri</span>
      <small data-testid="petek-defter-sayi">
        {n === null ? "YDS çalıştıkça dolar" : n ? `${n.toplanan} girdi · ${n.zor} zorlandığın` : "…"}
      </small>
    </button>
  );
}

/** Profil satırı: yalnız YDS'ye başlamış kullanıcıya. */
export function DefterProfilKarti({ kayit, onAc }: { kayit: Kayit; onAc: () => void }) {
  const n = useDefterSayilari(kayit);
  if (n === null) return null;
  return (
    <button className="kb-profil" onClick={onAc} data-testid="profil-defter">
      <span className="kb-profil-ikon" aria-hidden>
        📒
      </span>
      <span>
        <small>YDS · KOVAN</small>
        <b>Petek Defteri</b>
      </span>
      <span className="kb-profil-say">
        <b>{n ? n.toplanan : "…"}</b>
        <small>{n ? `girdi toplandı · ${n.zor} zorlandığın` : "girdi"}</small>
      </span>
    </button>
  );
}

const DIGER = "__diger";

function Bant({ baslik, alt, onGeri, geri }: { baslik: string; alt: string; onGeri: () => void; geri: string }) {
  return (
    <>
      <button className="gback" onClick={onGeri}>
        ‹ {geri}
      </button>
      <div className="kv-bant">
        <div>
          <h2>{baslik}</h2>
          <p>{alt}</p>
        </div>
        <Image src="/img/kovan/vizi-hello.svg" alt="Vızı" width={96} height={96} unoptimized />
      </div>
    </>
  );
}

/** Girdinin Türkçesi; dilbilgisi girdilerinde Türkçe karşılık yerine açıklama. */
const anlam = (g: DefterGirdisi) => g.tr ?? g.aciklama ?? "";

type DefterProps = {
  kayit: Kayit;
  onGeri: () => void;
  onFlower: (no: number) => void;
  onZorlandiklarim: () => void;
};

/** Petek Defteri ekranı (veri gelene kadar Suspense). */
export function PetekDefteri(p: DefterProps) {
  const v = use(ydsYukle());
  const d = use(defterYukle());
  return <DefterEkrani {...p} v={v} d={d} />;
}

function DefterEkrani({ kayit, onGeri, onFlower, onZorlandiklarim, v, d }: DefterProps & { v: YdsVerisi; d: Defter }) {
  const s = kayit.sinav?.yds ?? BOS;
  const toplanan = useMemo(() => toplananlar(s, v, d), [s, v, d]);
  const zor = useMemo(() => zorlandiklarim(s, v, d, toplanan), [s, v, d, toplanan]);
  const [sorgu, setSorgu] = useState("");
  const [tur, setTur] = useState<string | null>(null);
  const [asama, setAsama] = useState<Olgunluk | null>(null);
  const olgunlukAcik = ozellikAcik("petekOlgunlasma");
  const asamalar = useMemo(
    () => (olgunlukAcik ? olgunluklar(s, v, toplanan, new Set(zor.map((z) => z.girdi.id))) : null),
    [olgunlukAcik, s, v, toplanan, zor],
  );
  // İlerlemeden çıkan otomatik zorluklar ilk görüldükleri gün kaydedilir.
  useEffect(() => {
    sinavZorlukDoldur(v, d);
  }, [v, d]);

  const turAnahtari = (g: DefterGirdisi) => (d.turler[g.tur] ? g.tur : DIGER);
  const sayac = new Map<string, number>();
  for (const g of toplanan) sayac.set(turAnahtari(g), (sayac.get(turAnahtari(g)) ?? 0) + 1);
  const cipler = [...Object.keys(d.turler), DIGER].filter((t) => sayac.get(t));
  const asamaSayisi = new Map<Olgunluk, number>();
  for (const a of asamalar?.values() ?? []) asamaSayisi.set(a, (asamaSayisi.get(a) ?? 0) + 1);
  const liste = defterAra(
    toplanan.filter((g) => (!tur || turAnahtari(g) === tur) && (!asama || asamalar?.get(g.id) === asama)),
    sorgu,
  );
  const zorNeden = new Map(zor.map((z) => [z.girdi.id, z.neden]));

  return (
    <div className="sb-ekran kv-ekran pd-ekran" data-testid="petek-defteri">
      <Bant baslik="Petek Defteri" alt="Kovan · YDS kelime ve kalıpların" geri="Kovan" onGeri={onGeri} />
      <div className="pd-ust">
        <button className="pd-zor-dugme" onClick={onZorlandiklarim} data-testid="defter-zorlandiklarim">
          <b>Zorlandıklarım</b>
          <small>
            <span data-testid="defter-zor-sayi">{zor.length}</span> girdi · tekrar et
          </small>
        </button>
        <div className="pd-toplanan">
          <b>Toplanan</b>
          <small data-testid="defter-toplanan">
            {d.girdiler.length} girdiden {sayiEki(toplanan.length)}
          </small>
        </div>
      </div>
      {toplanan.length === 0 ? (
        <div className="sb-kutu" data-testid="defter-bos">
          <p>
            Defterin henüz boş. YDS Bahçesi&apos;nde bir Flower&apos;ın Öğren adımını bitirince kalıbı buraya eklenir;
            Soru Turu&apos;nu bitirince o turdaki kelimeler de gelir.
          </p>
        </div>
      ) : (
        <>
          <input
            className="pd-ara"
            type="search"
            value={sorgu}
            onChange={(e) => setSorgu(e.target.value)}
            placeholder="Ara: kelime, kalıp ya da Türkçesi"
            aria-label="Petek Defteri'nde ara"
            data-testid="defter-ara"
          />
          <div className="pd-cipler" role="group" aria-label="Tür">
            <button className={`pd-cip${tur === null ? " secili" : ""}`} onClick={() => setTur(null)}>
              Tümü {toplanan.length}
            </button>
            {cipler.map((t) => (
              <button
                key={t}
                className={`pd-cip${tur === t ? " secili" : ""}`}
                onClick={() => setTur(tur === t ? null : t)}
                data-testid={`defter-cip-${t}`}
              >
                {t === DIGER ? "Diğer" : d.turler[t]} {sayac.get(t)}
              </button>
            ))}
          </div>
          {asamalar && (
            <div className="pd-olgunluk" role="group" aria-label="Petek hücresi" data-testid="defter-olgunluk">
              {OLGUNLUK_SIRASI.map((a) => (
                <button
                  key={a}
                  className={`pd-hucre ${a}${asama === a ? " secili" : ""}`}
                  onClick={() => setAsama(asama === a ? null : a)}
                  aria-pressed={asama === a}
                  data-testid={`defter-asama-${a}`}
                >
                  <i aria-hidden />
                  <b>{asamaSayisi.get(a) ?? 0}</b>
                  <small>{OLGUNLUK_ADI[a]}</small>
                </button>
              ))}
              <p className="pd-olgunluk-not">
                Her adım ve tekrar hücreyi olgunlaştırır: 0–1 tekrar Ham Bal, 2–4 Olgunlaşan, 5 ve üstü Mühürlü.
                Zorlandığın girdi, listeden çıkana kadar Ham Bal kalır.
              </p>
            </div>
          )}
          {liste.length === 0 && <p className="pd-yok">Aramana uyan girdi yok.</p>}
          <ul className="pd-liste">
            {liste.map((g) => (
              <li key={g.id} className="pd-kart" data-testid="defter-girdi" data-id={g.id}>
                <div className="pd-kart-ust">
                  <b lang="en">{g.en}</b>
                  <span className="pd-etiketler">
                    {asamalar?.has(g.id) && (
                      <span className={`pd-etiket hucre ${asamalar.get(g.id)}`} data-testid="defter-girdi-asama">
                        {OLGUNLUK_ADI[asamalar.get(g.id)!]}
                      </span>
                    )}
                    {zorNeden.has(g.id) && <span className="pd-etiket zor">Zorlandım</span>}
                    <span className="pd-etiket">{turEtiketi(d, g.tur)}</span>
                    {g.sozcuk && <span className="pd-etiket sozcuk">{g.sozcuk}</span>}
                  </span>
                </div>
                <span className="pd-tr">{anlam(g)}</span>
                {g.tr && g.aciklama && <span className="pd-aciklama">{g.aciklama}</span>}
                {g.ornek && (
                  <span className="pd-ornek" lang="en">
                    {g.ornek}
                  </span>
                )}
                {g.ornek_tr && <span className="pd-ornek-tr">{g.ornek_tr}</span>}
                <div className="pd-kart-alt">
                  <button className="pd-flower" onClick={() => onFlower(g.flower)} data-testid="defter-flower">
                    Flower {g.flower} ›
                  </button>
                  {zorNeden.has(g.id) ? (
                    <button
                      className="pd-isaret cikar"
                      onClick={() => sinavZorlukCikar(g.id, zorNeden.get(g.id)!)}
                      data-testid="defter-ogrendim"
                    >
                      Öğrendim ✓
                    </button>
                  ) : (
                    <button
                      className="pd-isaret"
                      onClick={() => sinavZorluk([g.id], "m")}
                      data-testid="defter-zorlandim"
                    >
                      Zorlandım
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

type ZorProps = { kayit: Kayit; onGeri: () => void };

/** Zorlandıklarım: liste ve kısa tekrar (kart çevir, "Tekrar et" / "Hatırladım"). */
export function Zorlandiklarim(p: ZorProps) {
  const v = use(ydsYukle());
  const d = use(defterYukle());
  return <ZorEkrani {...p} v={v} d={d} />;
}

function ZorEkrani({ kayit, onGeri, v, d }: ZorProps & { v: YdsVerisi; d: Defter }) {
  const s = kayit.sinav?.yds ?? BOS;
  const liste = useMemo(() => zorlandiklarim(s, v, d), [s, v, d]);
  useEffect(() => {
    sinavZorlukDoldur(v, d);
  }, [v, d]);
  // Tekrar sırası açılışta sabitlenir; cevaplandıkça liste canlı güncellenir.
  const [sira, setSira] = useState(() => liste.map((x) => x.girdi.id));
  const [i, setI] = useState(0);
  const [acik, setAcik] = useState(false);
  const girdi = d.girdiler.find((g) => g.id === sira[i]);
  const cevap = (hatirladi: boolean) => {
    if (!girdi) return;
    sinavZorlukCevap(girdi.id, hatirladi);
    setAcik(false);
    setI(i + 1);
  };
  /** "Öğrendim": listeden çıkar; tekrar sırasından da düşer. */
  const ogrendim = (id: string, k: ZorlukNedeni) => {
    sinavZorlukCikar(id, k);
    const j = sira.indexOf(id);
    if (j < 0) return;
    setSira(sira.filter((x) => x !== id));
    if (j < i) setI(i - 1);
    else if (j === i) setAcik(false);
  };
  const yeniTur = () => {
    setSira(liste.map((x) => x.girdi.id));
    setI(0);
    setAcik(false);
  };

  return (
    <div className="sb-ekran kv-ekran pd-ekran" data-testid="zorlandiklarim">
      <Bant baslik="Zorlandıklarım" alt="Petek Defteri · kısa tekrar" geri="Petek Defteri" onGeri={onGeri} />
      <p className="pd-bilgi">
        Soru Turu&apos;nda yanlış yaptıkların, Oku&apos;da ilk denemede bilemediklerin ve &quot;Zorlandım&quot;
        dediklerin burada toplanır. Tekrarda üst üste 2 kez bilince ya da &quot;Öğrendim&quot; deyince listeden çıkar.
      </p>
      {liste.length === 0 && sira.length === 0 ? (
        <div className="sb-kutu" data-testid="zor-bos">
          <p>Şu an zorlandığın girdi yok. 🌸</p>
        </div>
      ) : (
        <>
          {girdi ? (
            <div className="pd-tekrar" data-testid="zor-kart">
              <small className="pd-tekrar-sayac">
                TEKRAR · {i + 1} / {sira.length}
              </small>
              <b className="pd-tekrar-en" lang="en">
                {girdi.en}
              </b>
              {acik ? (
                <>
                  <span className="pd-tr" data-testid="zor-anlam">
                    {anlam(girdi)}
                  </span>
                  {girdi.ornek && (
                    <span className="pd-ornek" lang="en">
                      {girdi.ornek}
                    </span>
                  )}
                  <div className="pd-tekrar-dugmeler">
                    <button className="pd-tekrar-et" onClick={() => cevap(false)} data-testid="zor-tekrar-et">
                      Tekrar et
                    </button>
                    <button className="pd-hatirladim" onClick={() => cevap(true)} data-testid="zor-hatirladim">
                      Hatırladım
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="pd-ipucu">Önce anlamını içinden söyle, sonra kartı çevir.</span>
                  <button className="btn" onClick={() => setAcik(true)} data-testid="zor-cevir">
                    Kartı çevir
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="pd-tekrar" data-testid="zor-tur-bitti">
              <Image src="/img/kovan/vizi-cheer.svg" alt="Vızı seviniyor" width={88} height={88} unoptimized />
              <b>Bu turluk tekrar bitti!</b>
              <span className="pd-ipucu">
                {liste.length
                  ? `Listede ${liste.length} girdi kaldı. Üst üste 2 kez bildiğin girdi listeden çıkar.`
                  : "Listede girdi kalmadı. 🌸"}
              </span>
              {liste.length > 0 && (
                <button className="btn" onClick={yeniTur} data-testid="zor-yeni-tur">
                  Bir tur daha
                </button>
              )}
            </div>
          )}
          <ul className="pd-zor-liste">
            {liste.map((x) => (
              <li key={x.girdi.id} data-testid="zor-girdi">
                <b lang="en">{x.girdi.en}</b>
                <small data-testid="zor-neden">{NEDEN_METNI[x.neden]}</small>
                <button
                  className="pd-isaret cikar"
                  onClick={() => ogrendim(x.girdi.id, x.neden)}
                  aria-label={`${x.girdi.en}: öğrendim, listeden çıkar`}
                  data-testid="zor-ogrendim"
                >
                  Öğrendim ✓
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
