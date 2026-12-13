import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://pollangu.com/", changeFrequency: "weekly", priority: 1 },
    { url: "https://pollangu.com/app", changeFrequency: "weekly", priority: 0.8 },
    { url: "https://pollangu.com/giris", changeFrequency: "yearly", priority: 0.3 },
    { url: "https://pollangu.com/gizlilik", changeFrequency: "yearly", priority: 0.2 },
  ];
}
