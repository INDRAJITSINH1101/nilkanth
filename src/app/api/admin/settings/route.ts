import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { recordAuditLog } from "@/lib/audit";
import { createAdminHandler } from "@/lib/api-handler";
import { ALLOWED_SETTING_KEYS, settingsUpdateSchema } from "@/lib/validation";
import { getSiteSettings, updateSiteSettings } from "@/server/services/catalog.service";

export const GET = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR", "VIEWER"],
  handler: async () => {
    const settings = await getSiteSettings();
    return NextResponse.json({ success: true, settings });
  },
});

export const POST = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR"],
  schema: settingsUpdateSchema,
  handler: async ({ user, body, ip, userAgent }) => {
    const invalidKeys = Object.keys(body.settings).filter((k) => !ALLOWED_SETTING_KEYS.has(k));
    if (invalidKeys.length > 0) {
      return NextResponse.json(
        { success: false, error: `Unsupported setting key(s): ${invalidKeys.join(", ")}` },
        { status: 400 }
      );
    }

    const settings = await updateSiteSettings(body.settings);
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "SETTINGS_UPDATE",
      entityType: "site_settings",
      summary: `Updated ${Object.keys(body.settings).length} site setting keys`,
      ipAddress: ip,
      userAgent,
    });

    revalidateTag("settings");
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/contact");
    return NextResponse.json({ success: true, settings });
  },
});
