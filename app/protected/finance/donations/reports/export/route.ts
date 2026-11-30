
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function csvEscape(value: unknown) {
  let text = String(value ?? "");

  // Prevent spreadsheet formula injection.
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.getClaims();

  if (authError || !authData?.claims) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const params = request.nextUrl.searchParams;

  const campaign = params.get("campaign");
  const start = params.get("start");
  const end = params.get("end");

  if (
    (start && !/^\d{4}-\d{2}-\d{2}$/.test(start)) ||
    (end && !/^\d{4}-\d{2}-\d{2}$/.test(end))
  ) {
    return new NextResponse("Invalid date filter", { status: 400 });
  }

  if (start && end && start > end) {
    return new NextResponse(
      "Start date must be before end date",
      { status: 400 }
    );
  }

  const { data, error } = await supabase.rpc(
    "admin_fundraising_contribution_report",
    {
      p_campaign_id: campaign || null,
      p_start_date: start || null,
      p_end_date: end || null,
      p_status: null,
      p_limit: 5000,
      p_offset: 0,
    }
  );

  if (error) {
    return new NextResponse(error.message, { status: 500 });
  }

  const headers = [
    "Transaction ID",
    "Campaign",
    "Date",
    "Amount",
    "Currency",
    "Verification status",
    "Donor type",
    "Recognition",
    "Donor display",
    "Payment method",
    "Reference",
    "Description",
  ];

  const rows = (data ?? []).map(
    (item: Record<string, unknown>) =>
      [
        item.transaction_id,
        item.campaign_title,
        item.transaction_date,
        item.amount,
        item.currency,
        item.verification_status,
        item.donor_type,
        item.recognition_type,
        item.donor_display,
        item.payment_method,
        item.reference_number,
        item.description,
      ]
        .map(csvEscape)
        .join(",")
  );

  const csv = [
    headers.map(csvEscape).join(","),
    ...rows,
  ].join("\r\n");

  return new NextResponse("\uFEFF" + csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="ctgc-fundraising-contributions.csv"',
      "Cache-Control": "no-store",
    },
  });
}
