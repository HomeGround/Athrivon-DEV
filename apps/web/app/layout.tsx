import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

// Client-provided brand fonts: Thunder (primary/display, used for headings)
// and Outfit (secondary, used for body copy and UI text).
const thunder = localFont({
  src: [
    { path: "./fonts/thunder/Thunder-LC.ttf", weight: "400", style: "normal" },
    { path: "./fonts/thunder/Thunder-MediumLC.ttf", weight: "500", style: "normal" },
    { path: "./fonts/thunder/Thunder-SemiBoldLC.ttf", weight: "600", style: "normal" },
    { path: "./fonts/thunder/Thunder-BoldLC.ttf", weight: "700", style: "normal" },
    { path: "./fonts/thunder/Thunder-ExtraBoldLC.ttf", weight: "800", style: "normal" },
    { path: "./fonts/thunder/Thunder-BlackLC.ttf", weight: "900", style: "normal" },
  ],
  variable: "--font-heading",
  display: "swap",
});

const outfit = localFont({
  src: [
    { path: "./fonts/outfit/Outfit-Thin.ttf", weight: "100", style: "normal" },
    { path: "./fonts/outfit/Outfit-ExtraLight.ttf", weight: "200", style: "normal" },
    { path: "./fonts/outfit/Outfit-Light.ttf", weight: "300", style: "normal" },
    { path: "./fonts/outfit/Outfit-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/outfit/Outfit-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/outfit/Outfit-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/outfit/Outfit-Bold.ttf", weight: "700", style: "normal" },
    { path: "./fonts/outfit/Outfit-ExtraBold.ttf", weight: "800", style: "normal" },
    { path: "./fonts/outfit/Outfit-Black.ttf", weight: "900", style: "normal" },
  ],
  variable: "--font-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Athrivon",
  description: "Your Complete Sports Journey. Discover facilities, train with elite coaches, and elevate your game.t",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${thunder.variable} ${outfit.variable} ${geistMono.variable} dark h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
