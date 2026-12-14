import { okunusParcalari } from "@/lib/uygulama/tanisma";

/** Türk harfleriyle okunuş; Rusçada vurgulu ünlü kalın (tUrtsıi → t**u**rtsıi). Her zaman soldan sağa. */
export function Okunus({
  metin,
  dil,
  className,
  testId,
}: {
  metin: string;
  dil: string;
  className?: string;
  testId?: string;
}) {
  return (
    <span className={className} lang="tr" dir="ltr" data-testid={testId}>
      {okunusParcalari(metin, dil).map((p, i) => (p.vurgu ? <b key={i}>{p.t}</b> : p.t))}
    </span>
  );
}
