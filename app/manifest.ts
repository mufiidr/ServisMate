import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ServisMate",
    short_name: "ServisMate",
    description: "Rekan AI untuk pembukuan teknisi servis elektronik",
    lang: "id",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f6ff",
    theme_color: "#10375c",
    icons: [
      { src: "/ikon/ikon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/ikon/ikon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/ikon/ikon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
