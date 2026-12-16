import { bildirimCronu } from "../cron";

/** Akşam hatırlatması: her gün 16:00 UTC (19:00 Türkiye; Hobby planda 19:00–19:59 arası). Zamanlama: platform/vercel.json. */
export const GET = bildirimCronu("aksam");
