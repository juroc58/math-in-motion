import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import SWRegistration from "@/components/sw-registration";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Math in Motion",
  description:
    "Free, ad-free, mobile-first vertical swipe lessons for STEM students. Waves, oscillation, calculus, and more — no login, no database.",
  metadataBase: new URL("https://mathinmotion.app"),
  openGraph: {
    title: "Math in Motion",
    description: "Free, ad-free STEM lessons you can swipe through.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, viewport-fit=cover"
        />
        <meta name="theme-color" content="#0b1320" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Math in Motion" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="stylesheet" href="/katex/katex.min.css" />
      </head>
      <body className="min-h-[100dvh] min-h-full flex flex-col">
        {children}
        <SWRegistration />
        <Analytics />
      </body>
    </html>
  );
}
