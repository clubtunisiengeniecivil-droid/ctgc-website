
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Recrutement — Rejoindre le Club Tunisien du Génie Civil",
  description:
    "Rejoignez le CTGC : consultez les campagnes de recrutement ouvertes et soumettez votre candidature en ligne avec vos informations, votre motivation et votre CV au format PDF.",

  alternates: {
    canonical: "/recruitment",
  },

  openGraph: {
    title: "Recrutement — Rejoindre le CTGC",
    description:
      "Candidatez pour rejoindre le Club Tunisien du Génie Civil et contribuer à ses activités, projets, formations et initiatives.",
    url: "https://ctgc.tn/recruitment",
    siteName: "Club Tunisien du Génie Civil",
    locale: "fr_TN",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        alt: "Recrutement — Club Tunisien du Génie Civil",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Recrutement — CTGC",
    description:
      "Découvrez les campagnes de recrutement du CTGC et soumettez votre candidature en ligne.",
    images: ["/twitter-image.png"],
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function RecruitmentLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
