import Link from "next/link";

/** Marka rehberindeki sarı düğme: solu yuvarlak, sağında yaprak. */
export function YaprakDugme({
  href,
  children,
  kucuk = false,
}: {
  href: string;
  children: React.ReactNode;
  kucuk?: boolean;
}) {
  return (
    <Link href={href} className={`yaprak-dugme${kucuk ? " kucuk" : ""}`}>
      <span>{children}</span>
      <svg className="yaprak-ikon" viewBox="0 0 24 24" aria-hidden>
        <path d="M20 3C11 3 5 8 5 15c0 2 .6 3.6 1.4 4.6L4 22l1.4 1 2.3-2.4C9 21.5 10.5 22 12 22c6 0 9-6 8-19Z" />
        <path className="damar" d="M7.5 19.5C10 15 13 11 17 7" />
      </svg>
    </Link>
  );
}
