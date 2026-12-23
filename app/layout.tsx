import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { DIZINE_ACIK, SITE_URL } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin", "latin-ext"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Koltuğundan sahayı gör", template: "%s | Koltuğundan sahayı gör" },
  description: "Şükrü Saracoğlu Stadyumu'nda bir koltuk seç, sahayı oradan 3B olarak gör. Resmî site değildir.",
  openGraph: { type: "website", locale: "tr_TR", siteName: "Koltuğundan sahayı gör" },
  robots: DIZINE_ACIK ? undefined : { index: false },
};

export const viewport: Viewport = { themeColor: "#0d2257" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${archivo.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
