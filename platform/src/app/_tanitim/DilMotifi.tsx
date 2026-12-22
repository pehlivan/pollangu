import Image from "next/image";

/**
 * Dil sayfasının kahraman bölümündeki motifler (public/img/motif/<kod>.svg ve <kod>-kose.svg) ve zemine
 * vuran iki hafif renk ışığı. Motifler dilin kültüründen, yanlarında markanın gülen çiçeği; yalnız süs (alt="").
 */
const ISIK: Record<string, [string, string]> = {
  en: ["rgb(214 58 58 / 0.18)", "rgb(42 76 143 / 0.22)"],
  es: ["rgb(255 204 77 / 0.24)", "rgb(214 58 58 / 0.18)"],
  de: ["rgb(255 204 77 / 0.2)", "rgb(200 85 61 / 0.18)"],
  fr: ["rgb(42 93 159 / 0.24)", "rgb(224 80 95 / 0.16)"],
  it: ["rgb(0 146 70 / 0.22)", "rgb(206 43 55 / 0.16)"],
  ar: ["rgb(47 154 138 / 0.24)", "rgb(255 204 77 / 0.18)"],
  ru: ["rgb(192 70 61 / 0.2)", "rgb(42 76 143 / 0.2)"],
};

/** Kahraman bölümünün zemini: dilin iki renginden hafif ışıklar + markanın teal geçişi. */
export function motifZemini(kod: string): React.CSSProperties | undefined {
  const isik = ISIK[kod];
  if (!isik) return undefined;
  return {
    background: `radial-gradient(40% 50% at 85% 62%, ${isik[0]}, transparent 70%), radial-gradient(35% 45% at 12% 25%, ${isik[1]}, transparent 70%), linear-gradient(180deg, var(--t1) 0%, var(--t2) 55%, var(--t3) 100%)`,
  };
}

export function DilMotifi({ kod }: { kod: string }) {
  if (!ISIK[kod]) return null;
  return (
    <>
      <Image src={`/img/motif/${kod}.svg`} alt="" width={420} height={380} className="motif-ana" unoptimized />
      <Image src={`/img/motif/${kod}-kose.svg`} alt="" width={200} height={150} className="motif-kose" unoptimized />
    </>
  );
}
