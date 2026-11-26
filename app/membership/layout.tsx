
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Adhésion — Devenir membre du CTGC",
  description:
    "Rejoignez le Club Tunisien du Génie Civil. Découvrez les avantages de l'adhésion, la cotisation annuelle de 30 DT, la durée de 12 mois et les étapes pour devenir membre.",

  alternates: {
    canonical: "/membership",
  },

  openGraph: {
    title: "Adhésion au CTGC — Rejoignez notre communauté",
    description:
      "Devenez membre du Club Tunisien du Génie Civil : formation, réseau professionnel, projets, innovation, événements et développement personnel.",
    url: "https://ctgc.tn/membership",
    siteName: "Club Tunisien du Génie Civil",
    locale: "fr_TN",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        alt: "Adhésion au Club Tunisien du Génie Civil — CTGC",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Adhésion au CTGC — Devenir membre",
    description:
      "Rejoignez une communauté indépendante dédiée au génie civil en Tunisie.",
    images: ["/twitter-image.png"],
  },
};

export default function MembershipLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
