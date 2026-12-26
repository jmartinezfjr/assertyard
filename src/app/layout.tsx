import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import { Header } from "@/components/header";
import { BRAND } from "@/lib/brand";
import { VERSION } from "@/lib/version";
import { currentVisitor } from "@/server/current-user";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], variable: "--font", axes: ["wdth"] });

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: `${BRAND.name}: ${BRAND.tagline.toLowerCase()}`, template: `%s | ${BRAND.name}` },
  description: BRAND.description,
  openGraph: { siteName: BRAND.name, type: "website" },
};

export const viewport: Viewport = { themeColor: BRAND.graphite };

export default async function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <Header user={(await currentVisitor()).user} />
        <main>{children}</main>
        <footer className="band">
          <p>Practice environment. Do not enter personal data. What you change is deleted two hours after your last visit.</p>
          {process.env.NEXT_PUBLIC_REPO_URL ? <a href={`${process.env.NEXT_PUBLIC_REPO_URL}/releases`}>Version {VERSION}</a> : <span>Version {VERSION}</span>}
          {process.env.NEXT_PUBLIC_REPO_URL && <a href={process.env.NEXT_PUBLIC_REPO_URL}>Source code</a>}
          {process.env.NEXT_PUBLIC_REPORT_URL && <a href={process.env.NEXT_PUBLIC_REPORT_URL}>Latest test report</a>}
        </footer>
      </body>
    </html>
  );
}
