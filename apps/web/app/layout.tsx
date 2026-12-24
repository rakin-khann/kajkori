import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "../components/providers";

export const metadata: Metadata = {
  title: {
    default: "KajKori — কাজ হোক সহজে",
    template: "%s · KajKori",
  },
  description:
    "কাজ খুঁজুন, কাজ দিন, মানুষের সঙ্গে সরাসরি যুক্ত হোন। বাংলাদেশের সামাজিক জব মার্কেটপ্লেস।",
  applicationName: "KajKori",
  keywords: ["কাজ", "job", "Bangladesh", "মার্কেটপ্লেস", "কাজকরি"],
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#2B54F6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="bn">
      <body>
        <a href="#main" className="skipLink">
          মূল কন্টেন্টে যান
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
