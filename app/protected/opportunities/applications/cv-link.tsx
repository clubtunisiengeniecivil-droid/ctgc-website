"use client";

import { FileText } from "lucide-react";

export function CvLink({
  applicationId,
}: {
  applicationId: string;
}) {
  return (
    <a
      href={`/protected/opportunities/applications/${applicationId}/cv`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
    >
      <FileText size={15} />
      View CV
    </a>
  );
}