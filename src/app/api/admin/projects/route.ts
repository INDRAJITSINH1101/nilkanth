import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { recordAuditLog } from "@/lib/audit";
import { createAdminHandler } from "@/lib/api-handler";
import { projectInputSchema } from "@/lib/validation";
import {
  createProject,
  deleteProject,
  listProjects,
  updateProject,
} from "@/server/services/catalog.service";

export const GET = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR", "VIEWER"],
  handler: async ({ req }) => {
    const sp = req.nextUrl.searchParams;
    const result = await listProjects({
      category: sp.get("category") || undefined,
      search: sp.get("search") || undefined,
      page: sp.get("page") ? Number(sp.get("page")) : undefined,
      limit: sp.get("limit") ? Number(sp.get("limit")) : undefined,
      full: true,
    });
    return NextResponse.json({ success: true, ...result });
  },
});

export const POST = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR"],
  schema: projectInputSchema,
  handler: async ({ user, body, ip, userAgent }) => {
    const project = await createProject(body);
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "PROJECT_CREATE",
      entityType: "project",
      entityId: project.id,
      summary: `Created project "${project.title}" (${project.slug})`,
      ipAddress: ip,
      userAgent,
    });
    revalidateTag("projects");
    revalidatePath("/");
    revalidatePath("/portfolio");
    revalidatePath(`/portfolio/${project.slug}`);
    return NextResponse.json({ success: true, id: project.id, project }, { status: 201 });
  },
});

export const PUT = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR"],
  schema: projectInputSchema,
  handler: async ({ user, body, ip, userAgent }) => {
    if (!body.id) {
      return NextResponse.json({ success: false, error: "Project id is required" }, { status: 400 });
    }
    const project = await updateProject(body.id, body);
    if (!project) {
      return NextResponse.json({ success: false, error: "Project not found" }, { status: 404 });
    }
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "PROJECT_UPDATE",
      entityType: "project",
      entityId: project.id,
      summary: `Updated project "${project.title}" (${project.slug})`,
      ipAddress: ip,
      userAgent,
    });
    revalidateTag("projects");
    revalidatePath("/");
    revalidatePath("/portfolio");
    revalidatePath(`/portfolio/${project.slug}`);
    return NextResponse.json({ success: true, id: project.id, project });
  },
});

export const DELETE = createAdminHandler({
  roles: ["SUPER_ADMIN"],
  handler: async ({ req, user, ip, userAgent }) => {
    const idParam = req.nextUrl.searchParams.get("id");
    const id = Number(idParam);
    if (!idParam || !Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "Valid project id is required" }, { status: 400 });
    }
    const deleted = await deleteProject(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: "Project not found" }, { status: 404 });
    }
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "PROJECT_DELETE",
      entityType: "project",
      entityId: id,
      summary: `Deleted project #${id}`,
      ipAddress: ip,
      userAgent,
    });
    revalidateTag("projects");
    revalidatePath("/");
    revalidatePath("/portfolio");
    return NextResponse.json({ success: true });
  },
});
