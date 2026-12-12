import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/inter-tight";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/500.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "@fontsource/noto-sans-kannada/400.css";
import "@fontsource/noto-sans-kannada/500.css";
import "@fontsource/noto-sans-kannada/600.css";
import "@fontsource/noto-sans-kannada/700.css";
import "./globals.css";
import { LocalDataProvider } from "@/components/LocalDataProvider";

export const metadata: Metadata = {
  title: "ASHA Saathi – Voice-First Household Continuity",
  description:
    "Voice-first digital companion for ASHA workers – record household visits in Hindi, Hinglish, English or Marathi.",
  applicationName: "ASHA Saathi",
  appleWebApp: { capable: true, title: "ASHA Saathi", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F9F8F4" },
    { media: "(prefers-color-scheme: dark)", color: "#0B0B0D" },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('asha.theme');if(t!=='light'&&t!=='dark'){t='dark';}var r=document.documentElement;r.dataset.theme=t;if(t==='dark')r.classList.add('dark');else r.classList.remove('dark');r.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="hi-Latn" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-bg text-ink font-sans antialiased">
        <LocalDataProvider>{children}</LocalDataProvider>
      </body>
    </html>
  );
}
