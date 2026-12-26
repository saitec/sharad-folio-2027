import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Sound } from "@/components/Sound";
import { site } from "@/content/site";
import "./globals.css";

const head = localFont({ src: "./fonts/funnel-display.woff2", variable: "--head", weight: "300 800", display: "swap" });
const text = localFont({ src: "./fonts/funnel-sans.woff2", variable: "--text", weight: "300 800", display: "swap" });
const home = process.env.NEXT_PUBLIC_URL || site.url; // the share picture has to come from wherever the site is

export const metadata: Metadata = {
  metadataBase: new URL(home), title: site.title, description: site.description,
  openGraph: { title: site.title, description: site.description, url: home, type: "website", images: [{ url: `${home}/og.jpg`, width: 1200, height: 630, alt: "Six glass letters that spell Sharad, full of white balls and one orange one" }] },
  twitter: { card: "summary_large_image", images: [`${home}/og.jpg`] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1f46ff" };

// Runs before anything paints. Light unless this person picked dark last time.
const boot = `(()=>{const d=document.documentElement;let t;try{t=localStorage.getItem("theme")}catch{}d.dataset.theme=t||d.dataset.theme||"light"})()`;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${head.variable} ${text.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: boot }} /></head>
      <body>{children}<Sound /></body>
    </html>
  );
}
