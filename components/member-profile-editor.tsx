"use client";

import { useState, useTransition, type FormEvent } from "react";
import { updateMemberProfile } from "@/app/member/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { UserRound, Save } from "lucide-react";

type Props = {
  fullName: string;
  phone: string | null;
};

const messages = {
  invalid_name: "Le nom doit contenir entre 2 et 100 caractères.",
  invalid_phone: "Le numéro de téléphone est trop long.",
  unauthenticated: "Votre session a expiré. Veuillez vous reconnecter.",
  profile_not_found: "Votre profil n'a pas été trouvé.",
  save_failed: "Impossible d'enregistrer les modifications. Réessayez.",
} as const;

export function MemberProfileEditor({ fullName, phone }: Props) {
  const [name, setName] = useState(fullName);
  const [phoneNumber, setPhoneNumber] = useState(phone ?? "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    const formData = new FormData();
    formData.set("full_name", name);
    formData.set("phone", phoneNumber);

    startTransition(async () => {
      const result = await updateMemberProfile(formData);

      if (!result.success) {
        setError(result.error ? (messages[result.error as keyof typeof messages] ?? messages.save_failed) : messages.save_failed);
        return;
      }

      setName(result.fullName ?? name);
      setPhoneNumber(result.phone ?? "");
      setMessage("Votre profil a été mis à jour.");
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <UserRound className="h-5 w-5 text-[#102849]" />
          <CardTitle>Modifier mon profil</CardTitle>
        </div>
        <CardDescription>
          Mettez à jour vos informations personnelles. Votre adresse e-mail
          de connexion se gère dans les paramètres du compte.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="member-full-name">Nom complet</Label>
            <Input
              id="member-full-name"
              name="full_name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={100}
              autoComplete="name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="member-phone">Téléphone</Label>
            <Input
              id="member-phone"
              name="phone"
              type="tel"
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value)}
              maxLength={30}
              autoComplete="tel"
              placeholder="+216 ..."
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          {message && (
            <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
              {message}
            </p>
          )}

          <Button type="submit" disabled={isPending}>
            <Save className="mr-2 h-4 w-4" />
            {isPending ? "Enregistrement..." : "Enregistrer les modifications"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

