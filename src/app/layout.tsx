import type { Metadata } from "next";
import { Archivo, Barlow_Condensed } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { GoogleTagManager } from "@next/third-parties/google";
import { ToasterProvider } from "@/components/ToasterProvider";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-body",
});

const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "Torneo JR · Pádel",
  description: "Gestión de torneo de pádel por equipos",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;

  return (
    <html lang="es" data-scroll-behavior="smooth">
      {gtmId && <GoogleTagManager gtmId={gtmId} />}
      <body
        className={`${archivo.variable} ${display.variable} font-sans antialiased`}
      >
        {children}
        <ToasterProvider />
        <Analytics />
      </body>
    </html>
  );
}
