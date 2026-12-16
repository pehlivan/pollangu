import { bildirimCronu } from "../cron";

/** Özel gün bildirimi: her gün 07:00 UTC (10:00 Türkiye; Hobby planda 10:00–10:59 arası). Zamanlama: platform/vercel.json. */
export const GET = bildirimCronu("sabah");
