import type { Metadata, Viewport } from "next";
import { AppFrame } from "@/components/app-frame";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { themeIds, getThemeDefinition } from "@/lib/theme";
import "./globals.css";
import "./semantic-status.css";
import "./focus-atlas.css";

export const metadata: Metadata = {
  title: "Personal Control Center",
  description: "Capture, organise, and reflect on what deserves attention.",
  applicationName: "Personal Control Center",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/api/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { url: "/api/pwa-icon/512", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/api/pwa-icon/180", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Control Center",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: getThemeDefinition("default").themeColor,
};

const themeBootScript = `(() => {
  const allowed = ${JSON.stringify(themeIds)};
  let theme = "default";
  try {
    const stored = window.localStorage.getItem("pcc-theme-v1");
    if (stored && allowed.includes(stored)) theme = stored;
  } catch {}
  document.documentElement.dataset.theme = theme;
})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="default" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <ServiceWorkerRegistration />
        <AppFrame>{children}</AppFrame>
      </body>
    </html>
  );
}
