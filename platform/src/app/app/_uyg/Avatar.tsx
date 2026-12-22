import { avatarBul } from "@/lib/lig/avatarlar";

/** Avatar çiziminin yolu (`public/img/avatar/<id>.svg`, 200×200, kendi daire zeminiyle). */
export const avatarGorseli = (id: string | undefined) => `/img/avatar/${avatarBul(id).id}.svg`;

/**
 * Çiçek avatarı: logodaki 8 yapraklı gülen çiçek + yaşa/mesleğe göre aksesuar (SVG dosyası).
 * Canlıysa hafifçe sallanır (lig.css; hareket azaltılmışsa durur).
 */
export function Avatar({
  id,
  boyut = 64,
  hareketli = true,
  className,
  etiket,
}: {
  id: string | undefined;
  boyut?: number;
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
      <AvatarGovde id={t.id} />
    </svg>
  );
}

/** Avatarın çizimi (dış <svg> olmadan; 100×100 koordinat). Dağ gibi başka bir SVG'nin içine de konur. */
export function AvatarGovde({ id }: { id: string | undefined }) {
  return <image className="av-resim" href={avatarGorseli(id)} x="0" y="0" width="100" height="100" />;
}
