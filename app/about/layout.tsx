
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "À propos du CTGC — Notre mission et notre vision",
  description:
    "Découvrez le Club Tunisien du Génie Civil : une organisation indépendante qui rassemble étudiants, techniciens, ingénieurs et professionnels autour de la formation, de la collaboration et de l'innovation.",

  alternates: {
    canonical: "/about",
  },

  openGraph: {
    title: "À propos du CTGC — Club Tunisien du Génie Civil",
    description:
      "Découvrez notre mission, notre vision, nos valeurs et nos six départements.",
    url: "https://ctgc.tn/about",
    siteName: "Club Tunisien du Génie Civil",
    locale: "fr_TN",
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
    title: "À propos du CTGC",
    description:
      "Notre mission, notre vision et notre organisation au service du génie civil en Tunisie.",
    images: ["/twitter-image.png"],
  },
};

export default function AboutLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
