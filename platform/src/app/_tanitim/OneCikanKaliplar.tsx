import Link from "next/link";
import { HAZIR_DILLER } from "./Iskelet";
import { oneCikanKaliplar, vurguParcalari } from "@/lib/tanitim/kalipAciklamalari";
import { KALIP_SAYFALI_DILLER } from "@/lib/tanitim/kalipAdresleri";

/** Sık kullanılan kalıplara doğrudan bağlantılar (dil sayfası ve ana sayfa). */
export function OneCikanKaliplar({ kod, enFazla, baslik }: { kod: string; enFazla?: number; baslik?: string }) {
  const dil = HAZIR_DILLER.find((d) => d.kod === kod);
  const kaliplar = oneCikanKaliplar(kod, enFazla);
  if (!dil || !KALIP_SAYFALI_DILLER.includes(kod) || kaliplar.length === 0) return null;
  const liste = `/${dil.adres}/kaliplar`;
  return (
    <nav aria-label={`Sık kullanılan ${dil.ad} kalıpları`} className="one-cikan-kaliplar">
      <h3 className="font-marka text-2xl text-teal">{baslik ?? `Sık kullanılan ${dil.ad} kalıpları`}</h3>
      <ul className="mt-4 flex flex-wrap justify-center gap-2">
        {kaliplar.map((k) => (
          <li key={k.slug}>
            <Link href={`${liste}/${k.slug}`} className="kalip-baglanti" lang={kod}>
              {k.kalip}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** `*…*` arası hedef dilde (lang) gösterilir. */
export function Vurgulu({ metin, kod }: { metin: string; kod: string }) {
  return (
    <>
      {vurguParcalari(metin).map((p, i) =>
        p.hedef ? (
          <em key={i} lang={kod} className="kalip-ornek">
            {p.metin}
          </em>
        ) : (
          <span key={i}>{p.metin}</span>
        ),
      )}
    </>
  );
}
