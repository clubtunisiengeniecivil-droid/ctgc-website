
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Partenariats & Sponsoring — Collaborer avec le CTGC",
  description:
    "Découvrez les possibilités de partenariat avec le Club Tunisien du Génie Civil : sponsoring d'événements, coopération institutionnelle, partenariats techniques, formation et projets d'innovation.",

  alternates: {
    canonical: "/partners",
  },

  openGraph: {
    title: "Partenariats & Sponsoring — Club Tunisien du Génie Civil",
    description:
      "Construisons des collaborations durables avec les entreprises, institutions et professionnels pour soutenir le développement du génie civil en Tunisie.",
    url: "https://ctgc.tn/partners",
    siteName: "Club Tunisien du Génie Civil",
    locale: "fr_TN",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        alt: "Partenariats et sponsoring — CTGC",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Partenariats & Sponsoring — CTGC",
    description:
      "Collaborez avec le CTGC autour de la formation, de l'innovation et des événements en génie civil.",
    images: ["/twitter-image.png"],
  },
};

export default function PartnersLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
