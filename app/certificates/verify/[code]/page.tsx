import { connection } from "next/server";
import CertificateVerificationClient from "./verification-client";

export const instant = false;

type PageProps = {
  params: Promise<{
    code: string;
  }>;
};

export default async function CertificateVerificationPage({
  params,
}: PageProps) {
  await connection();

  const { code } = await params;

  return <CertificateVerificationClient code={code} />;
}
