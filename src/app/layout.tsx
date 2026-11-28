import type { Metadata } from "next";
import "./globals.css";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";

export const metadata: Metadata = {
  title: "ASHA Voice Register",
  description:
    "Voice-first digital register for ASHA workers – record household visits in Hindi, Hinglish, English or Marathi.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="hi-Latn">
      <body
        className="min-h-dvh"
        style={{ background: "#FAF7F2", color: "#1F2937" }}
      >
        {/* Disclaimer on every page */}
        <DisclaimerBanner />
        {children}
      </body>
    </html>
  );
}
