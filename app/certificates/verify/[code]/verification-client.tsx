"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type VerificationResult = {
  certificate_number: string;
  recipient_name: string;
  certificate_type: string | null;
  certificate_status: string | null;
  issued_at: string;
  event_title_fr: string;
  event_title_en: string;
  event_start_date: string;
  event_end_date: string;
  event_location_fr: string | null;
  event_location_en: string | null;
  event_is_online: boolean;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-TN", {
    dateStyle: "long",
    timeZone: "Africa/Tunis",
  }).format(new Date(value));
}

function certificateTypeLabel(value: string | null) {
  switch (value) {
    case "completion":
      return "Certificat de réussite";
    case "achievement":
      return "Certificat de distinction";
    case "speaker":
      return "Certificat d'intervention";
    default:
      return "Certificat de participation";
  }
}

export default function CertificateVerificationClient({ code }: { code: string }) {
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [lookupError, setLookupError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function verify() {
      setLoading(true);
      setLookupError(false);
      setResult(null);

      try {
        const supabase = createClient();
        const { data, error } = await supabase.rpc(
          "verify_event_certificate",
          { p_verification_code: code },
        );

        if (error) {
          console.error("Certificate verification:", error);
          if (!cancelled) setLookupError(true);
          return;
        }

        const rows = Array.isArray(data)
          ? (data as VerificationResult[])
          : [];

        if (!cancelled) {
          setResult(rows[0] ?? null);
        }
      } catch (error) {
        console.error("Certificate verification error:", error);
        if (!cancelled) setLookupError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (code) {
      void verify();
    } else {
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [code]);

  const isIssued = result?.certificate_status === "issued";
  const eventTitle = result?.event_title_fr || result?.event_title_en || "";
  const eventLocation = result?.event_is_online
    ? "En ligne"
    : result?.event_location_fr || result?.event_location_en || "";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-[#10233F] px-6 py-8 text-center text-white sm:px-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#B68D38]/60 bg-white/10">
            <ShieldCheck className="text-[#D7B66D]" size={28} />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-[#D7B66D]">
            CTGC · CERTIFICATE VERIFICATION
          </p>
          <h1 className="mt-2 text-2xl font-black sm:text-3xl">
            Vérification du certificat
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Official certificate status · Statut officiel du certificat
          </p>
        </div>

        <div className="p-6 sm:p-10">
          {loading ? (
            <div className="py-10 text-center text-slate-500">
              <Loader2 className="mx-auto animate-spin text-[#B68D38]" size={32} />
              <p className="mt-3 text-sm">Vérification en cours…</p>
            </div>
          ) : lookupError ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-center text-amber-900">
              <AlertTriangle className="mx-auto" size={30} />
              <p className="mt-3 font-bold">
                Service de vérification temporairement indisponible
              </p>
              <p className="mt-2 text-sm">
                The verification service could not be reached. Please try again later.
              </p>
            </div>
          ) : !result ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-800">
              <XCircle className="mx-auto" size={34} />
              <p className="mt-3 text-lg font-black">
                Certificat introuvable
              </p>
              <p className="mt-2 text-sm">
                No certificate matches this verification code. This document
                could not be authenticated by the CTGC.
              </p>
            </div>
          ) : (
            <>
              <div
                className={`rounded-xl border p-5 ${
                  isIssued
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-red-200 bg-red-50 text-red-900"
                }`}
              >
                <div className="flex items-center gap-3">
                  {isIssued ? (
                    <CheckCircle2 size={30} className="shrink-0" />
                  ) : (
                    <XCircle size={30} className="shrink-0" />
                  )}
                  <div>
                    <p className="font-black">
                      {isIssued
                        ? "CERTIFICAT VALIDE · VALID CERTIFICATE"
                        : "CERTIFICAT RÉVOQUÉ · REVOKED CERTIFICATE"}
                    </p>
                    <p className="mt-1 text-sm">
                      {isIssued
                        ? "Ce certificat est authentique et actuellement valide."
                        : "Ce certificat a été révoqué par le CTGC et n'est plus valide."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-7 flex items-center gap-3">
                <Award className="text-[#B68D38]" size={24} />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {certificateTypeLabel(result.certificate_type)}
                  </p>
                  <h2 className="mt-1 text-xl font-black text-[#10233F]">
                    {result.recipient_name}
                  </h2>
                </div>
              </div>

              <dl className="mt-7 divide-y divide-slate-100 rounded-xl border border-slate-200">
                <div className="grid gap-1 p-4 sm:grid-cols-[180px_1fr]">
                  <dt className="text-xs font-bold uppercase text-slate-500">
                    Certificate number
                  </dt>
                  <dd className="font-mono text-sm font-bold text-[#10233F]">
                    {result.certificate_number}
                  </dd>
                </div>
                <div className="grid gap-1 p-4 sm:grid-cols-[180px_1fr]">
                  <dt className="text-xs font-bold uppercase text-slate-500">
                    Event
                  </dt>
                  <dd className="text-sm font-semibold text-slate-800">
                    {eventTitle}
                  </dd>
                </div>
                <div className="grid gap-1 p-4 sm:grid-cols-[180px_1fr]">
                  <dt className="text-xs font-bold uppercase text-slate-500">
                    Event date
                  </dt>
                  <dd className="text-sm text-slate-700">
                    {formatDate(result.event_start_date)}
                    {new Date(result.event_start_date).toDateString() !==
                      new Date(result.event_end_date).toDateString() &&
                      ` – ${formatDate(result.event_end_date)}`}
                  </dd>
                </div>
                {eventLocation && (
                  <div className="grid gap-1 p-4 sm:grid-cols-[180px_1fr]">
                    <dt className="text-xs font-bold uppercase text-slate-500">
                      Location
                    </dt>
                    <dd className="text-sm text-slate-700">
                      {eventLocation}
                    </dd>
                  </div>
                )}
                <div className="grid gap-1 p-4 sm:grid-cols-[180px_1fr]">
                  <dt className="text-xs font-bold uppercase text-slate-500">
                    Issued on
                  </dt>
                  <dd className="text-sm text-slate-700">
                    {formatDate(result.issued_at)}
                  </dd>
                </div>
              </dl>
            </>
          )}

          <p className="mt-8 text-center text-xs leading-5 text-slate-400">
            Club Tunisien du Génie Civil · CTGC
            <br />
            This page is the official online verification record.
          </p>
        </div>
      </div>
    </main>
  );
}
