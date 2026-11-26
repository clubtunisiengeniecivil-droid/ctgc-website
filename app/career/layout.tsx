
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Espace carrière — Emploi et évolution professionnelle en génie civil",
  description:
    "Préparez votre avenir professionnel avec le CTGC : conseils CV, portfolio, recherche de stage et d'emploi, préparation aux entretiens et orientation dans les métiers du génie civil en Tunisie.",

  alternates: {
    canonical: "/career",
  },

  openGraph: {
    title: "Espace carrière — Club Tunisien du Génie Civil",
    description:
      "Découvrez des ressources pour préparer votre carrière, développer vos compétences et construire votre réseau professionnel dans le génie civil.",
    url: "https://ctgc.tn/career",
    siteName: "Club Tunisien du Génie Civil",
    locale: "fr_TN",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        alt: "Espace carrière — CTGC",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Espace carrière — CTGC",
    description:
      "Préparez votre avenir professionnel dans le secteur du génie civil.",
    images: ["/twitter-image.png"],
  },
};

export default function CareerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
