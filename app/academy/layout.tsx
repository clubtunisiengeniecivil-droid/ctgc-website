
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CTGC Academy — Formation en génie civil et outils techniques",
  description:
    "Découvrez CTGC Academy, l'initiative de formation du Club Tunisien du Génie Civil : AutoCAD, calcul des structures, béton armé, Covadis, Civil 3D, outils numériques et formation pratique.",

  alternates: {
    canonical: "/academy",
  },

  openGraph: {
    title: "CTGC Academy — Apprendre, pratiquer et progresser",
    description:
      "Explorez les domaines de formation en génie civil, les outils techniques et les approches pédagogiques de CTGC Academy.",
    url: "https://ctgc.tn/academy",
    siteName: "Club Tunisien du Génie Civil",
    locale: "fr_TN",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        alt: "CTGC Academy — Club Tunisien du Génie Civil",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "CTGC Academy — Formation en génie civil",
    description:
      "Développez vos compétences techniques avec CTGC Academy.",
    images: ["/twitter-image.png"],
  },
};

export default function AcademyLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
