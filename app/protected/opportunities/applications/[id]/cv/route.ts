import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims?.sub) {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_admin");

  if (adminError || isAdmin !== true) {
    return new NextResponse("Administrator access required.", {
      status: 403,
    });
  }

  const { data: application, error: applicationError } = await supabase
    .from("job_applications")
    .select("id, cv_path")
    .eq("id", id)
    .maybeSingle();

  if (applicationError) {
    return new NextResponse(
      `Application lookup failed: ${applicationError.message}`,
      { status: 500 },
    );
  }

  if (!application?.cv_path) {
    return new NextResponse(
      `Application or CV not found for ID: ${id}`,
      { status: 404 },
    );
  }

  const { data: signedUrlData, error: signedUrlError } =
    await supabase.storage
      .from("application-cvs")
      .createSignedUrl(application.cv_path, 60 * 5);

  if (signedUrlError || !signedUrlData?.signedUrl) {
    return new NextResponse(
      `CV signing failed: ${signedUrlError?.message ?? "No signed URL returned"}`,
      { status: 500 },
    );
  }

  return NextResponse.redirect(signedUrlData.signedUrl);
}