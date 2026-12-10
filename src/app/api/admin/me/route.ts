import { NextResponse } from "next/server";
import { createAdminHandler } from "@/lib/api-handler";

export const GET = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR", "VIEWER"],
  handler: async ({ user }) => {
    return NextResponse.json({
      success: true,
      user: {
        id: Number(user.sub),
        username: user.username,
        fullName: user.fullName,
        role: user.role,
      },
    });
  },
});
