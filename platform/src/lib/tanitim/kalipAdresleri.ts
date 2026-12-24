import ar from "../../../icerik/kalip-adresleri-tr-ar.json";
import de from "../../../icerik/kalip-adresleri-tr-de.json";
import en from "../../../icerik/kalip-adresleri-tr-en.json";
import es from "../../../icerik/kalip-adresleri-tr-es.json";
import fr from "../../../icerik/kalip-adresleri-tr-fr.json";
import it from "../../../icerik/kalip-adresleri-tr-it.json";
import ru from "../../../icerik/kalip-adresleri-tr-ru.json";
import type { KalipAdresDosyasi } from "./kaliplar";

/** Kalıp sayfalarının kalıcı adresleri, dil başına (`npm run kalip:adres` üretir). */
export const KALIP_ADRESLERI: Record<string, KalipAdresDosyasi> = { en, es, de, fr, it, ru, ar };

/**
 * Kalıp sayfaları yayında olan diller. Her dil önce önizlemede denenir; Search Console'da dizine girmesi
 * izlendikten sonra sıradaki eklenir (dil klasöründe `kaliplar/` rotası da olmalı).
 */
export const KALIP_SAYFALI_DILLER = ["en", "es", "de", "fr", "it"];
