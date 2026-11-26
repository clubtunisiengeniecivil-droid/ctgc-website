
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { LanguageProvider } from "@/components/i18n/language-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  display: "swap",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ctgc.tn"),

  applicationName: "CTGC",

  title: {
    default: "CTGC — Club Tunisien du Génie Civil",
    template: "%s | CTGC",
  },

  description:
    "Découvrez le Club Tunisien du Génie Civil (CTGC), une organisation indépendante dédiée au génie civil, à la formation technique, aux événements, aux partenariats et au développement professionnel.",

  keywords: [
    "CTGC",
    "Club Tunisien du Génie Civil",
    "Génie Civil Tunisie",
    "Civil Engineering Tunisia",
    "Formation génie civil",
    "Ingénierie",
    "Construction",
    "Événements génie civil",
    "Étudiants génie civil",
    "Professionnels génie civil",
  ],

  authors: [
    {
      name: "Club Tunisien du Génie Civil",
      url: "https://ctgc.tn",
    },
  ],

  creator: "Club Tunisien du Génie Civil",
  publisher: "Club Tunisien du Génie Civil",

  category: "Education",

  referrer: "origin-when-cross-origin",

  formatDetection: {
    email: true,
    telephone: false,
    address: false,
  },

  openGraph: {
    title: "CTGC — Club Tunisien du Génie Civil",
    description:
      "La plateforme officielle du Club Tunisien du Génie Civil. Découvrez nos départements, activités, formations, événements et opportunités.",
    url: "https://ctgc.tn",
    siteName: "Club Tunisien du Génie Civil",
    locale: "fr_TN",
    alternateLocale: ["en_US", "ar_TN"],
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        alt: "Club Tunisien du Génie Civil — CTGC",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "CTGC — Club Tunisien du Génie Civil",
    description:
      "La plateforme officielle du Club Tunisien du Génie Civil.",
    images: ["/opengraph-image.png"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="fr" dir="ltr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistSans.className} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          scriptProps={{ suppressHydrationWarning: true }}
        >
          <LanguageProvider>{children}</LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
