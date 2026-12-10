import { NextRequest, NextResponse } from "next/server";
import type { ZodType, ZodTypeDef } from "zod";
import { getSessionUser, hasAllowedRole, type SessionPayload } from "@/lib/auth";
import type { AdminRole } from "@/lib/dto";
import { getClientIp, safeErrorResponse, verifySameOrigin } from "@/lib/security";

const MAX_JSON_BYTES = 150 * 1024; // 150KB cap to protect against JSON DoS

export interface AdminHandlerContext<TBody = unknown> {
  req: NextRequest;
  user: SessionPayload;
  body: TBody;
  ip: string;
  userAgent: string;
}

export async function parseJsonBodySafely<T>(
  req: NextRequest,
  schema?: ZodType<T, ZodTypeDef, unknown>
): Promise<{ data?: T; errorResponse?: NextResponse }> {
  const ct = req.headers.get("content-type") || "";
  if (!ct.toLowerCase().includes("application/json")) {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: "Content-Type must be application/json" },
        { status: 415 }
      ),
    };
  }

  const rawText = await req.text();
  if (Buffer.byteLength(rawText, "utf8") > MAX_JSON_BYTES) {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: "Request payload exceeds size limit" },
        { status: 413 }
      ),
    };
  }

  let parsed: unknown;
  try {
    parsed = rawText ? JSON.parse(rawText) : {};
  } catch {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: "Malformed JSON payload" },
        { status: 400 }
      ),
    };
  }

  if (schema) {
    const result = schema.safeParse(parsed);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      return {
        errorResponse: NextResponse.json(
          {
            success: false,
            error: firstIssue?.message || "Validation failed",
            issues: result.error.issues.map((i) => ({
              path: i.path.join("."),
              message: i.message,
            })),
          },
          { status: 400 }
        ),
      };
    }
    return { data: result.data };
  }

  return { data: parsed as T };
}

export function createAdminHandler<TBody = unknown>(options: {
  roles?: AdminRole[];
  schema?: ZodType<TBody, ZodTypeDef, unknown>;
  handler: (ctx: AdminHandlerContext<TBody>) => Promise<NextResponse>;
}) {
  return async (req: NextRequest): Promise<NextResponse> => {
    try {
      if (!verifySameOrigin(req)) {
        return NextResponse.json(
          { success: false, error: "Cross-origin request blocked" },
          { status: 403 }
        );
      }

      const user = await getSessionUser();
      if (!user) {
        return NextResponse.json(
          { success: false, error: "Authentication required" },
          { status: 401 }
        );
      }

      if (!hasAllowedRole(user.role, options.roles)) {
        return NextResponse.json(
          { success: false, error: "Forbidden: insufficient role permissions" },
          { status: 403 }
        );
      }

      let body = undefined as TBody;
      const method = req.method.toUpperCase();
      if (method === "POST" || method === "PUT" || method === "PATCH") {
        const parsed = await parseJsonBodySafely(req, options.schema);
        if (parsed.errorResponse) return parsed.errorResponse;
        body = parsed.data as TBody;
      }

      return await options.handler({
        req,
        user,
        body,
        ip: getClientIp(req),
        userAgent: req.headers.get("user-agent") || "unknown",
      });
    } catch (error) {
      return safeErrorResponse(error);
    }
  };
}
