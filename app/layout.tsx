
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { LanguageProvider } from "@/components/i18n/language-provider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://ctgc.tn"),
  title: {
    default: "CTGC — Club Tunisien du Génie Civil",
    template: "%s | CTGC",
  },
  description:
    "Plateforme officielle du Club Tunisien du Génie Civil. Découvrez nos activités, formations, événements et opportunités.",
  openGraph: {
    title: "CTGC — Club Tunisien du Génie Civil",
    description:
      "La plateforme officielle du Club Tunisien du Génie Civil.",
    url: "https://ctgc.tn",
    siteName: "CTGC",
    locale: "fr_TN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CTGC — Club Tunisien du Génie Civil",
    description:
      "La plateforme officielle du Club Tunisien du Génie Civil.",
  },
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  display: "swap",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" dir="ltr" suppressHydrationWarning>
      <body className={`${geistSans.className} antialiased`}>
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
