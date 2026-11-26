
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Événements — Formations, visites techniques et rencontres",
  description:
    "Découvrez les activités du Club Tunisien du Génie Civil : formations, ateliers, conférences, séminaires, visites techniques et rencontres professionnelles en Tunisie.",

  alternates: {
    canonical: "/events",
  },

  openGraph: {
    title: "Événements et activités — Club Tunisien du Génie Civil",
    description:
      "Explorez les formats d'activités du CTGC : apprentissage, échanges professionnels, visites de terrain et développement des compétences en génie civil.",
    url: "https://ctgc.tn/events",
    siteName: "Club Tunisien du Génie Civil",
    locale: "fr_TN",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        alt: "Événements et activités du CTGC",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Événements — CTGC",
    description:
      "Formations, conférences, visites techniques et rencontres professionnelles autour du génie civil.",
    images: ["/twitter-image.png"],
  },
};

export default function EventsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
