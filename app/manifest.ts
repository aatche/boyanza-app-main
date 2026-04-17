import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Za Labs",
    short_name: "Za Labs",
    description: "Track, experiment, optimize your pizza dough.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#f5f5f7",
    icons: [
      {
        src: "/favicon-32x32.png",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
