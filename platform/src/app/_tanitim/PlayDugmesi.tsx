import { PLAY_ADRESI } from "@/lib/tanitim/magaza";

/**
 * Android uygulamasına bağlantı. Google'ın resmî rozeti değil (onun görseli değiştirilemez ve
 * play.google.com'dan alınmalı); kendi tarzımızda, Google logosu olmadan yazılı bir düğme.
 */
export function PlayDugmesi({ koyuZemin = false }: { koyuZemin?: boolean }) {
  return (
    <a
      href={PLAY_ADRESI}
      target="_blank"
      rel="noopener"
      className={`play-dugme${koyuZemin ? " koyu" : ""}`}
      aria-label="Android uygulamasını Google Play'den indir"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="play-dugme-ikon">
        <rect x="6" y="2" width="12" height="20" rx="3" />
        <path d="M10.5 18.5h3" />
      </svg>
      <span className="play-dugme-yazi">
        <small>Android uygulaması</small>
        <b>Google Play&apos;de indir</b>
      </span>
    </a>
  );
}
