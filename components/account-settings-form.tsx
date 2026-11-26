"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BadgeCheck, Mail, LockKeyhole } from "lucide-react";

export function AccountSettingsForm({ email, emailConfirmed }: { email: string; emailConfirmed: boolean }) {
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [emailMessage, setEmailMessage] = useState<string | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function changeEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailError(null);
    setEmailMessage(null);
    const normalizedEmail = newEmail.trim().toLowerCase();
    if (!normalizedEmail || normalizedEmail === email.toLowerCase()) {
      setEmailError("Enter a different email address.");
      return;
    }

    setEmailLoading(true);
    const redirectTo = `${window.location.origin}/auth/confirm?next=${encodeURIComponent("/account?email_changed=1")}`;
    const { error } = await supabase.auth.updateUser(
      { email: normalizedEmail },
      { emailRedirectTo: redirectTo },
    );
    setEmailLoading(false);

    if (error) {
      setEmailError(error.message);
      return;
    }

    setNewEmail("");
    setEmailMessage("Email change requested. Check your inbox (and spam folder) for the confirmation message. Depending on your Supabase security settings, confirmation may be required at both the current and new addresses.");
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordMessage(null);
    if (password.length < 8) {
      setPasswordError("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setPasswordError("The passwords do not match.");
      return;
    }

    setPasswordLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setPasswordLoading(false);
    if (error) {
      setPasswordError(error.message);
      return;
    }
    setPassword("");
    setConfirmPassword("");
    setPasswordMessage("Your password has been updated.");
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-[#102849]" />
            <CardTitle>Sign-in email</CardTitle>
          </div>
          <CardDescription>Your email is used to sign in and receive account notifications.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label>Current email</Label>
            <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-slate-50 px-3 py-2.5 text-sm">
              <span className="font-medium">{email}</span>
              {emailConfirmed ? <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700"><BadgeCheck size={14} /> Verified</span> : <span className="text-xs text-amber-700">Not verified</span>}
            </div>
          </div>
          <form onSubmit={changeEmail} className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="new-email">New email address</Label>
              <Input id="new-email" type="email" autoComplete="email" placeholder="name@example.com" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} required />
            </div>
            {emailError && <p role="alert" className="text-sm text-red-600">{emailError}</p>}
            {emailMessage && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{emailMessage}</p>}
            <Button type="submit" disabled={emailLoading}>{emailLoading ? "Sending request…" : "Change email"}</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <LockKeyhole className="h-5 w-5 text-[#102849]" />
            <CardTitle>Change password</CardTitle>
          </div>
          <CardDescription>Choose a strong password that you do not use on other websites.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <Input id="new-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input id="confirm-password" type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
            </div>
            {passwordError && <p role="alert" className="text-sm text-red-600">{passwordError}</p>}
            {passwordMessage && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{passwordMessage}</p>}
            <Button type="submit" disabled={passwordLoading}>{passwordLoading ? "Updating…" : "Update password"}</Button>
          </form>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="button" variant="outline" onClick={signOut}>Sign out</Button>
      </div>
    </div>
  );
}
