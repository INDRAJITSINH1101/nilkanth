import { NextRequest, NextResponse } from "next/server";
import { parseJsonBodySafely } from "@/lib/api-handler";
import { checkRateLimit, getClientIp, safeErrorResponse } from "@/lib/security";
import { contactSchema } from "@/lib/validation";
import { createInquiry } from "@/server/services/admin.service";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`contact:${ip}`, 8, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          status: "error",
          error: "Too many inquiry submissions. Please wait a few minutes.",
          message: "Too many inquiry submissions. Please wait a few minutes.",
        },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    const parsed = await parseJsonBodySafely(req, contactSchema);
    if (parsed.errorResponse) return parsed.errorResponse;

    const data = parsed.data!;
    const id = await createInquiry({
      full_name: data.full_name,
      phone: data.phone,
      email: data.email || undefined,
      service_interest: data.service_interest,
      project_location: data.project_location || undefined,
      message: data.message,
      ip_address: ip,
    });

    return NextResponse.json(
      {
        success: true,
        status: "success",
        id,
        message: "Thank you. Our architectural team has received your inquiry and will connect shortly.",
      },
      { status: 201 }
    );
  } catch (error) {
    return safeErrorResponse(error, "Unable to submit your inquiry right now.");
  }
}
