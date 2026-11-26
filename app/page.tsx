
import { connection } from "next/server";
import { AuthButton } from "@/components/auth-button";
import { HomeContent } from "@/components/public/home-content";

export const instant = false;

export default async function Home() {
  await connection();

  return <HomeContent authButton={<AuthButton />} />;
}
