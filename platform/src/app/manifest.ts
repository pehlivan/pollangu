import type { MetadataRoute } from "next";

/** Telefona "ana ekrana ekle" ile kurulduğunda kullanılan ad, renk ve simgeler. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pollangu",
    short_name: "Pollangu",
    description: "Çiçek Yöntemi ile ücretsiz dil öğren.",
    start_url: "/app",
    display: "standalone",
    background_color: "#428092",
    theme_color: "#428092",
    lang: "tr",
    icons: [
      { src: "/img/simge-192.png", sizes: "192x192", type: "image/png" },
      { src: "/img/simge-512.png", sizes: "512x512", type: "image/png" },
      { src: "/img/simge-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
