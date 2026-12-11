import type { ReactNode } from "react";
import { avatarBul } from "@/lib/lig/avatarlar";

/**
 * Çiçek avatarı: markanın gülen çiçeği (8 pembe yaprak, sarı yüz, teal sap) + yaşa/mesleğe göre
 * aksesuar. Yapraklar hafifçe sallanır, gözler kırpar (lig.css; hareket azaltılmışsa durur).
 */
export function Avatar({
  id,
  boyut = 64,
  zemin = true,
  hareketli = true,
  className,
  etiket,
}: {
  id: string | undefined;
  boyut?: number;
  zemin?: boolean;
  hareketli?: boolean;
  className?: string;
  /** Erişilebilir ad; verilmezse süs sayılır. */
  etiket?: string;
}) {
  const t = avatarBul(id);
  return (
    <svg
      viewBox="0 0 100 100"
      width={boyut}
      height={boyut}
      className={`avatar${hareketli ? " av-canli" : ""}${className ? ` ${className}` : ""}`}
      role={etiket ? "img" : undefined}
      aria-label={etiket}
      aria-hidden={etiket ? undefined : true}
      data-avatar={t.id}
    >
      <AvatarGovde id={t.id} zemin={zemin} />
    </svg>
  );
}

/** Avatarın çizimi (dış <svg> olmadan; 100×100 koordinat). Dağ gibi başka bir SVG'nin içine de konur. */
export function AvatarGovde({ id, zemin = true }: { id: string | undefined; zemin?: boolean }) {
  const t = avatarBul(id);
  const [koyu, acik] = t.id === "bilge" ? ["#f597b0", "#fcc8d6"] : ["#f57a9b", "#fba5bf"];
  return (
    <>
      {zemin && <circle cx="50" cy="50" r="50" fill={t.zemin} />}
      {ARKA[t.id]}
      {/* sap ve yapraklar */}
      <rect x="47" y="60" width="6" height="40" rx="3" fill="#4b9c9a" />
      <ellipse cx="38" cy="84" rx="10" ry="4.6" fill="#2f8079" transform="rotate(-28 38 84)" />
      <ellipse cx="62" cy="80" rx="10" ry="4.6" fill="#2f8079" transform="rotate(28 62 80)" />
      {ALT[t.id]}
      {/* taç yaprakları */}
      <g className="av-tac">
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4 - Math.PI / 2;
          return (
            <circle
              key={i}
              cx={(50 + Math.cos(a) * 17).toFixed(2)}
              cy={(44 + Math.sin(a) * 17).toFixed(2)}
              r="11"
              fill={i % 2 ? acik : koyu}
            />
          );
        })}
      </g>
      {/* yüz */}
      <circle cx="50" cy="44" r="15" fill="#ffe066" />
      <circle cx="40.5" cy="48" r="2.7" fill="#f79a9a" opacity=".85" />
      <circle cx="59.5" cy="48" r="2.7" fill="#f79a9a" opacity=".85" />
      <g className="av-goz">
        <ellipse cx="44.5" cy="42" rx="1.7" ry="2.3" fill="#3d2b2b" />
        <ellipse cx="55.5" cy="42" rx="1.7" ry="2.3" fill="#3d2b2b" />
        {t.id === "tomurcuk" && (
          <>
            <circle cx="45.2" cy="41.1" r=".7" fill="#fff" />
            <circle cx="56.2" cy="41.1" r=".7" fill="#fff" />
          </>
        )}
      </g>
      <path d="M45 48 Q50 52.6 55 48" fill="none" stroke="#3d2b2b" strokeWidth="1.8" strokeLinecap="round" />
      {ON[t.id]}
    </>
  );
}

const gozluk = (renk: string, kare = false) =>
  kare ? (
    <g fill="rgba(255,255,255,.3)" stroke={renk} strokeWidth="1.4">
      <rect x="39.5" y="38.5" width="10" height="7" rx="2" />
      <rect x="50.5" y="38.5" width="10" height="7" rx="2" />
      <path d="M49.5 41.5h1" />
    </g>
  ) : (
    <g fill="rgba(255,255,255,.3)" stroke={renk} strokeWidth="1.4">
      <circle cx="44.5" cy="42" r="4.6" />
      <circle cx="55.5" cy="42" r="4.6" />
      <path d="M49.1 41.6h1.8" />
    </g>
  );

const kulaklik = (renk: string) => (
  <g>
    <path d="M24 46 A26 26 0 0 1 76 46" fill="none" stroke={renk} strokeWidth="4" strokeLinecap="round" />
    <rect x="18" y="40" width="9" height="15" rx="4" fill={renk} />
    <rect x="73" y="40" width="9" height="15" rx="4" fill={renk} />
  </g>
);

/** Çiçeğin arkasında kalan parçalar. */
const ARKA: Record<string, ReactNode> = {
  astronot: (
    <g fill="#fff">
      <circle cx="16" cy="20" r="1.4" />
      <circle cx="84" cy="28" r="1.1" />
      <circle cx="22" cy="72" r="1" />
      <circle cx="82" cy="70" r="1.4" />
    </g>
  ),
  muzisyen: (
    <g className="av-suz" fill="#7b4198" fontFamily="sans-serif" fontWeight="700">
      <text x="10" y="30" fontSize="14">
        ♪
      </text>
      <text x="80" y="24" fontSize="12">
        ♫
      </text>
    </g>
  ),
};

/** Sapın önünde, yapraklardan önce çizilen parçalar (gövdedeki eşyalar). */
const ALT: Record<string, ReactNode> = {
  bilge: <path d="M74 98 V70 a5 5 0 0 0 -10 0" fill="none" stroke="#8a6440" strokeWidth="3" strokeLinecap="round" />,
  doktor: (
    <g fill="none" stroke="#5c6b73" strokeWidth="2" strokeLinecap="round">
      <path d="M41 58 C40 70 46 74 50 74 C54 74 60 70 59 58" />
      <circle cx="50" cy="77" r="3.6" fill="#cfd8dc" />
    </g>
  ),
  sporcu: (
    <g>
      <path d="M43 57 L50 69 L57 57" fill="none" stroke="#e0507a" strokeWidth="3" />
      <circle cx="50" cy="71" r="5.5" fill="#ffcc4d" stroke="#e5a91a" strokeWidth="1.2" />
      <text x="50" y="73.5" fontSize="6" textAnchor="middle" fill="#9a6a00" fontWeight="700">
        1
      </text>
    </g>
  ),
  ogretmen: (
    <g transform="rotate(-8 70 72)">
      <rect x="61" y="64" width="20" height="14" rx="2" fill="#327585" />
      <rect x="63" y="66" width="16" height="10" rx="1" fill="#fff6be" />
      <path d="M71 66 V76" stroke="#327585" strokeWidth="1" />
    </g>
  ),
  yazilimci: (
    <g>
      <rect x="58" y="62" width="24" height="15" rx="2" fill="#4b5b75" />
      <rect x="60" y="64" width="20" height="11" rx="1" fill="#9fe0e8" />
      <text x="70" y="72" fontSize="6.5" textAnchor="middle" fill="#23395b" fontFamily="monospace" fontWeight="700">
        {"</>"}
      </text>
      <rect x="55" y="77" width="30" height="3" rx="1.5" fill="#33405a" />
    </g>
  ),
  sanatci: (
    <g>
      <ellipse cx="27" cy="74" rx="12" ry="8.5" fill="#f3dcb4" />
      <circle cx="22" cy="71" r="2" fill="#e0507a" />
      <circle cx="28" cy="69.5" r="2" fill="#ffcc4d" />
      <circle cx="33" cy="73" r="2" fill="#327585" />
      <circle cx="25" cy="77.5" r="1.8" fill="#fff" />
      <path d="M70 92 L80 66" stroke="#8a6440" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M80 66 l2 -5 l1.5 5.5z" fill="#e0507a" />
    </g>
  ),
  bahcivan: (
    <g>
      <path d="M62 70 h14 v12 a3 3 0 0 1 -3 3 h-8 a3 3 0 0 1 -3 -3z" fill="#5db0b0" />
      <path d="M76 73 l9 -6" stroke="#5db0b0" strokeWidth="3" strokeLinecap="round" />
      <path d="M64 70 a5 5 0 0 1 10 0" fill="none" stroke="#3f8f8f" strokeWidth="2" />
    </g>
  ),
  astronot: <ellipse cx="50" cy="73" rx="16" ry="5" fill="#dfe6ee" stroke="#b8c4d2" strokeWidth="1.5" />,
};

/** Yüzün önünde/üstünde: şapka, gözlük, kask. */
const ON: Record<string, ReactNode> = {
  tomurcuk: (
    <g>
      <path d="M50 18 Q49 10 52 5" fill="none" stroke="#4b9c9a" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="56" cy="7" rx="5" ry="2.6" fill="#5db0b0" transform="rotate(-25 56 7)" />
      <ellipse cx="45" cy="10" rx="4" ry="2.2" fill="#5db0b0" transform="rotate(25 45 10)" />
    </g>
  ),
  filiz: (
    <g>
      {kulaklik("#327585")}
      <path d="M78 18 l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5z" fill="#ffcc4d" />
    </g>
  ),
  bilge: (
    <g>
      {gozluk("#7a5a3a")}
      <path
        d="M40.5 36.2 q4 -2 7 0 M52.5 36.2 q3 -2 7 0"
        fill="none"
        stroke="#d9d9d9"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </g>
  ),
  ogrenci: (
    <g>
      <rect x="39" y="15" width="22" height="8" rx="1.5" fill="#2c3e50" />
      <path d="M26 15 L50 6 L74 15 L50 24z" fill="#34495e" />
      <path d="M68 13 V24" stroke="#ffcc4d" strokeWidth="1.4" />
      <circle cx="68" cy="25" r="2" fill="#ffcc4d" />
    </g>
  ),
  ogretmen: gozluk("#327585", true),
  doktor: (
    <g>
      <path d="M30 26 Q50 14 70 26" fill="none" stroke="#5c6b73" strokeWidth="2.4" />
      <circle cx="50" cy="18" r="5.5" fill="#e8f1f5" stroke="#9fb3bd" strokeWidth="1.6" />
      <circle cx="50" cy="18" r="2" fill="#fff" />
    </g>
  ),
  asci: (
    <g fill="#fff" stroke="#e1e6ea" strokeWidth="1">
      <circle cx="40" cy="14" r="8" />
      <circle cx="60" cy="14" r="8" />
      <circle cx="50" cy="9" r="9.5" />
      <rect x="38" y="15" width="24" height="10" rx="2" />
    </g>
  ),
  muhendis: (
    <g>
      <path d="M31 23 A19 16 0 0 1 69 23 Z" fill="#ffcc4d" />
      <rect x="47.5" y="7.5" width="5" height="15" rx="2" fill="#f2b630" />
      <rect x="26" y="21" width="48" height="5" rx="2.5" fill="#f2b630" />
    </g>
  ),
  yazilimci: gozluk("#23395b", true),
  sanatci: (
    <g>
      <ellipse cx="46" cy="15" rx="19" ry="7" fill="#e0507a" transform="rotate(-12 46 15)" />
      <circle cx="47" cy="8" r="2.2" fill="#c43d65" />
    </g>
  ),
  muzisyen: kulaklik("#e0507a"),
  sporcu: (
    <g>
      <rect x="35" y="31" width="30" height="5" rx="2.5" fill="#e0507a" />
      <path d="M65 33 l7 -3 -1 6z" fill="#e0507a" />
    </g>
  ),
  bahcivan: (
    <g>
      <ellipse cx="50" cy="21" rx="28" ry="6.5" fill="#e8c46a" />
      <rect x="37" y="7" width="26" height="14" rx="7" fill="#f0d27e" />
      <rect x="37" y="15" width="26" height="3.4" fill="#5db0b0" />
      <circle cx="60" cy="16.5" r="2.6" fill="#fff" />
      <circle cx="60" cy="16.5" r="1.1" fill="#ffcc4d" />
    </g>
  ),
  pilot: (
    <g>
      <rect x="33" y="9" width="34" height="12" rx="6" fill="#23395b" />
      <ellipse cx="50" cy="22" rx="19" ry="4" fill="#142640" />
      <path d="M41 14 h18 M44 12.2 h12" stroke="#ffcc4d" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="50" cy="14" r="1.8" fill="#ffcc4d" />
    </g>
  ),
  astronot: (
    <g>
      <circle cx="50" cy="44" r="32" fill="rgba(210,235,255,.22)" stroke="#d6dee8" strokeWidth="3" />
      <path
        d="M30 32 A24 24 0 0 1 44 18"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".8"
      />
      <path d="M50 12 V5" stroke="#b8c4d2" strokeWidth="2" />
      <circle cx="50" cy="4.5" r="2.4" fill="#e0507a" />
    </g>
  ),
};
