import { getThemeDefinition } from "@/lib/theme";
import type { MetadataRoute } from "next";

// Installation/launch fallback only; per-device theme is applied by the page.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Personal Control Center",
    short_name: "Control Center",
    description: "Capture, reflect, and decide what deserves attention.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: getThemeDefinition("default").themeColor,
    theme_color: getThemeDefinition("default").themeColor,
    orientation: "portrait-primary",
    categories: ["productivity", "utilities"],
    prefer_related_applications: false,
    icons: [
      {
        src: "/api/pwa-icon/192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/api/pwa-icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/api/pwa-icon/512?purpose=maskable",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
