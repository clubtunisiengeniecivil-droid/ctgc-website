
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Médiathèque — Photos et vidéos du CTGC",
  description:
    "Explorez la médiathèque du Club Tunisien du Génie Civil : photographies, vidéos, formations, visites techniques, événements et moments partagés par la communauté.",

  alternates: {
    canonical: "/media",
  },

  openGraph: {
    title: "Médiathèque — Club Tunisien du Génie Civil",
    description:
      "Retrouvez les moments forts, les activités et les expériences de la communauté CTGC à travers notre future galerie de photos et vidéos.",
    url: "https://ctgc.tn/media",
    siteName: "Club Tunisien du Génie Civil",
    locale: "fr_TN",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        alt: "Médiathèque du Club Tunisien du Génie Civil",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Médiathèque — CTGC",
    description:
      "Découvrez les activités et les moments partagés par la communauté du génie civil en Tunisie.",
    images: ["/twitter-image.png"],
  },
};

export default function MediaLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
