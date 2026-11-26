
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nos départements — Organisation et équipes du CTGC",
  description:
    "Découvrez les six départements du Club Tunisien du Génie Civil : Événementiel, Ressources humaines, Marketing et Communication, Partenariats, Projets et Innovation, Technique et Formation.",

  alternates: {
    canonical: "/departments",
  },

  openGraph: {
    title: "Les six départements — Club Tunisien du Génie Civil",
    description:
      "Découvrez l'organisation du CTGC, les missions de ses six départements et leurs responsabilités dans le développement du génie civil en Tunisie.",
    url: "https://ctgc.tn/departments",
    siteName: "Club Tunisien du Génie Civil",
    locale: "fr_TN",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        alt: "Les départements du CTGC",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Les départements du CTGC",
    description:
      "Six départements complémentaires au service du génie civil en Tunisie.",
    images: ["/twitter-image.png"],
  },
};

export default function DepartmentsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
