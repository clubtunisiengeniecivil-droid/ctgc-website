"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Document,
  Image,
  Page,
  PDFDownloadLink,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { Download, Loader2 } from "lucide-react";

type CertificateDownloadButtonProps = {
  certificateNumber: string;
  verificationCode: string;
  recipientName: string;
  certificateType: string;
  issuedAt: string;
  eventTitle: string;
  eventStart: string;
  eventEnd: string;
  eventLocation: string;
};

type CertificatePdfProps = CertificateDownloadButtonProps & {
  verificationUrl: string;
  qrCode: string;
};

const styles = StyleSheet.create({
  page: {
    padding: 34,
    backgroundColor: "#FFFFFF",
    color: "#10233F",
    fontFamily: "Helvetica",
  },
  outerBorder: {
    flex: 1,
    borderWidth: 3,
    borderColor: "#B68D38",
    padding: 10,
  },
  innerBorder: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#10233F",
    paddingTop: 26,
    paddingHorizontal: 34,
    paddingBottom: 20,
    alignItems: "center",
  },
  brand: {
    fontSize: 15,
    fontWeight: "bold",
    letterSpacing: 2,
    color: "#10233F",
    textAlign: "center",
  },
  subBrand: {
    marginTop: 5,
    fontSize: 8,
    letterSpacing: 1.5,
    color: "#9A762F",
    textAlign: "center",
  },
  divider: {
    width: 100,
    height: 2,
    backgroundColor: "#B68D38",
    marginTop: 15,
    marginBottom: 13,
  },
  kicker: {
    fontSize: 9,
    letterSpacing: 2,
    color: "#9A762F",
    marginBottom: 7,
  },
  heading: {
    fontSize: 22,
    fontWeight: "bold",
    letterSpacing: 1,
    textAlign: "center",
    color: "#10233F",
  },
  intro: {
    marginTop: 13,
    fontSize: 10,
    color: "#526174",
    textAlign: "center",
  },
  recipient: {
    marginTop: 9,
    fontSize: 27,
    fontWeight: "bold",
    color: "#10233F",
    textAlign: "center",
  },
  eventIntro: {
    marginTop: 12,
    fontSize: 10,
    color: "#526174",
    textAlign: "center",
  },
  eventTitle: {
    marginTop: 7,
    fontSize: 17,
    fontWeight: "bold",
    color: "#9A762F",
    textAlign: "center",
  },
  eventDetails: {
    marginTop: 7,
    fontSize: 9,
    color: "#526174",
    textAlign: "center",
  },
  footer: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: "auto",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#E6EAF0",
  },
  footerBlock: {
    width: "30%",
  },
  footerLabel: {
    fontSize: 7,
    color: "#7A8796",
    marginBottom: 5,
  },
  footerValue: {
    fontSize: 8,
    fontWeight: "bold",
    color: "#10233F",
  },
  verification: {
    width: "30%",
    alignItems: "flex-end",
  },
  qr: {
    width: 62,
    height: 62,
    marginBottom: 4,
  },
  verificationCode: {
    fontSize: 6,
    color: "#526174",
    textAlign: "right",
  },
  verifyUrl: {
    marginTop: 3,
    fontSize: 6,
    color: "#9A762F",
    textAlign: "right",
  },
});

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-TN", {
    dateStyle: "long",
    timeZone: "Africa/Tunis",
  }).format(new Date(value));
}

function certificateHeading(type: string) {
  switch (type) {
    case "completion":
      return "CERTIFICAT DE RÉUSSITE";
    case "achievement":
      return "CERTIFICAT DE DISTINCTION";
    case "speaker":
      return "CERTIFICAT D'INTERVENTION";
    default:
      return "CERTIFICAT DE PARTICIPATION";
  }
}

function CertificatePdfDocument({
  certificateNumber,
  verificationCode,
  recipientName,
  certificateType,
  issuedAt,
  eventTitle,
  eventStart,
  eventEnd,
  eventLocation,
  verificationUrl,
  qrCode,
}: CertificatePdfProps) {
  const dateLabel =
    new Date(eventStart).toDateString() === new Date(eventEnd).toDateString()
      ? formatDate(eventStart)
      : `${formatDate(eventStart)} – ${formatDate(eventEnd)}`;

  return (
    <Document
      title={`${certificateHeading(certificateType)} - ${recipientName}`}
      author="Club Tunisien du Génie Civil"
      subject={`Certificate ${certificateNumber}`}
      creator="CTGC Digital Headquarters"
    >
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.outerBorder}>
          <View style={styles.innerBorder}>
            <Text style={styles.brand}>CLUB TUNISIEN DU GÉNIE CIVIL</Text>
            <Text style={styles.subBrand}>
              TUNISIAN CIVIL ENGINEERING CLUB · CTGC
            </Text>
            <View style={styles.divider} />
            <Text style={styles.kicker}>CERTIFICATE · ATTESTATION</Text>
            <Text style={styles.heading}>
              {certificateHeading(certificateType)}
            </Text>
            <Text style={styles.intro}>
              Le Club Tunisien du Génie Civil certifie que
            </Text>
            <Text style={styles.recipient}>{recipientName}</Text>
            <Text style={styles.eventIntro}>
              a participé à l'activité suivante / has participated in
            </Text>
            <Text style={styles.eventTitle}>{eventTitle}</Text>
            <Text style={styles.eventDetails}>
              {dateLabel}
              {eventLocation ? ` · ${eventLocation}` : ""}
            </Text>

            <View style={styles.footer}>
              <View style={styles.footerBlock}>
                <Text style={styles.footerLabel}>
                  NUMÉRO DU CERTIFICAT / CERTIFICATE NO.
                </Text>
                <Text style={styles.footerValue}>{certificateNumber}</Text>
              </View>

              <View style={styles.footerBlock}>
                <Text style={styles.footerLabel}>
                  DATE D'ÉMISSION / ISSUED ON
                </Text>
                <Text style={styles.footerValue}>{formatDate(issuedAt)}</Text>
              </View>

              <View style={styles.verification}>
                <Image src={qrCode} style={styles.qr} />
                <Text style={styles.verificationCode}>
                  Code: {verificationCode}
                </Text>
                <Text style={styles.verifyUrl}>{verificationUrl}</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export default function CertificateDownloadButton(
  props: CertificateDownloadButtonProps,
) {
  const [origin, setOrigin] = useState("");
  const [qrCode, setQrCode] = useState("");
  const verificationUrl = useMemo(
    () =>
      origin
        ? `${origin}/certificates/verify/${encodeURIComponent(
            props.verificationCode,
          )}`
        : "",
    [origin, props.verificationCode],
  );

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!verificationUrl) {
      setQrCode("");
      return;
    }

    void QRCode.toDataURL(verificationUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: "M",
    })
      .then((value) => {
        if (!cancelled) setQrCode(value);
      })
      .catch((error: unknown) => {
        console.error("Certificate QR generation:", error);
        if (!cancelled) setQrCode("");
      });

    return () => {
      cancelled = true;
    };
  }, [verificationUrl]);

  if (!props.verificationCode) {
    return (
      <span className="text-xs text-amber-700">
        Verification code missing
      </span>
    );
  }

  if (!qrCode || !verificationUrl) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-bold text-slate-500">
        <Loader2 size={13} className="animate-spin" />
        Preparing PDF
      </span>
    );
  }

  return (
    <PDFDownloadLink
      document={
        <CertificatePdfDocument
          {...props}
          verificationUrl={verificationUrl}
          qrCode={qrCode}
        />
      }
      fileName={`${props.certificateNumber}.pdf`}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[#B68D38] bg-amber-50 px-2.5 py-2 text-xs font-bold text-[#10233F] hover:bg-amber-100"
    >
      {({ loading, error }: { loading: boolean; error: Error | null }) =>
        loading ? (
          <>
            <Loader2 size={13} className="animate-spin" />
            Generating
          </>
        ) : error ? (
          "PDF unavailable"
        ) : (
          <>
            <Download size={13} />
            Download PDF
          </>
        )
      }
    </PDFDownloadLink>
  );
}
