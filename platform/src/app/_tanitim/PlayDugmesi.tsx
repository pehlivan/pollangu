import { PLAY_ADRESI } from "@/lib/tanitim/magaza";

/** Google Play simgesi: renkler Google'ın marka renkleri, değiştirilmez (marka kuralı). */
function PlaySimgesi() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="magaza-simge">
      <path fill="#4285F4" d="M4.2 2.6c-.4.3-.6.8-.6 1.4v16c0 .6.2 1.1.6 1.4L13.4 12 4.2 2.6Z" />
      <path fill="#34A853" d="M16.6 8.8 6.1 2.7c-.7-.4-1.4-.4-1.9-.1L13.4 12l3.2-3.2Z" />
      <path fill="#EA4335" d="M4.2 21.4c.5.3 1.2.3 1.9-.1l10.5-6.1-3.2-3.2-9.2 9.4Z" />
      <path fill="#FBBC04" d="m16.6 8.8-3.2 3.2 3.2 3.2 3.4-2c1.2-.7 1.2-1.7 0-2.4l-3.4-2Z" />
    </svg>
  );
}

/** iPhone için kendi çizimimiz (Apple logosu ve App Store simgesi kullanılmaz). */
function TelefonSimgesi() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="magaza-simge telefon">
      <rect x="6.5" y="2" width="11" height="20" rx="3" />
      <path d="M10.5 4.6h3" />
    </svg>
  );
}

/**
 * Mağaza düğmeleri: Google Play'e bağlantı + "iPhone çok yakında" notu. Resmî rozetler değil;
 * markanın yumuşak tarzında, Play simgesi kendi renkleriyle.
 */
export function PlayDugmesi({ ortala = true }: { ortala?: boolean }) {
  return (
    <div className={`magaza-dugmeleri${ortala ? "" : " sola"}`}>
      <a
        href={PLAY_ADRESI}
        target="_blank"
        rel="noopener"
        className="magaza-dugme"
        aria-label="Android uygulamasını Google Play'den indir"
      >
        <PlaySimgesi />
        <span className="magaza-yazi">
          <small>Android uygulaması</small>
          <b>Google Play</b>
        </span>
      </a>
      <span className="magaza-dugme yakinda" aria-label="iPhone uygulaması çok yakında">
        <TelefonSimgesi />
        <span className="magaza-yazi">
          <small>iPhone uygulaması</small>
          <b>Çok yakında</b>
        </span>
      </span>
    </div>
  );
}
