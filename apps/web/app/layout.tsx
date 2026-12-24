import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KajKori — কাজ হোক সহজে",
  description: "কাজ খুঁজুন, কাজ দিন, মানুষের সঙ্গে যুক্ত হোন। বাংলাদেশের কাজের সামাজিক মার্কেটপ্লেস।",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="bn"><body>{children}</body></html>;
}
