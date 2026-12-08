import type { MetadataRoute } from "next";

/** Web App Manifest – lets ASHA workers install ASHA Saathi to the home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ASHA Saathi",
    short_name: "ASHA Saathi",
    description:
      "Voice-first visit register for ASHA workers – Hindi, Hinglish, English, Marathi. Works offline once installed.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F4F5F7",
    theme_color: "#1B3B6F",
    lang: "hi",
    categories: ["health", "medical", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Nayi visit", short_name: "Visit", url: "/visit" },
      { name: "Aaj ki due list", short_name: "Due list", url: "/due" },
    ],
  };
}
