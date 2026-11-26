
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact — Contacter le Club Tunisien du Génie Civil",
  description:
    "Contactez le Club Tunisien du Génie Civil (CTGC) pour vos demandes générales, propositions de partenariat, sponsoring, adhésion, recrutement et projets de collaboration.",

  alternates: {
    canonical: "/contact",
  },

  openGraph: {
    title: "Contact — Club Tunisien du Génie Civil",
    description:
      "Une question, un partenariat ou un projet de collaboration ? Contactez officiellement le CTGC.",
    url: "https://ctgc.tn/contact",
    siteName: "Club Tunisien du Génie Civil",
    locale: "fr_TN",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        alt: "Contacter le Club Tunisien du Génie Civil — CTGC",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Contact — CTGC",
    description:
      "Contactez le Club Tunisien du Génie Civil pour vos demandes et propositions.",
    images: ["/twitter-image.png"],
  },
};

export default function ContactLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}

