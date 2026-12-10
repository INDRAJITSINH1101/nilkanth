import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { recordAuditLog } from "@/lib/audit";
import { createAdminHandler } from "@/lib/api-handler";
import { blogInputSchema } from "@/lib/validation";
import {
  createBlog,
  deleteBlog,
  listBlogs,
  updateBlog,
} from "@/server/services/catalog.service";

export const GET = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR", "VIEWER"],
  handler: async () => {
    const blogs = await listBlogs(true);
    return NextResponse.json({ success: true, blogs });
  },
});

export const POST = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR"],
  schema: blogInputSchema,
  handler: async ({ user, body, ip, userAgent }) => {
    const blog = await createBlog(body);
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "BLOG_CREATE",
      entityType: "blog",
      entityId: blog.id,
      summary: `Created blog "${blog.title}" (${blog.status})`,
      ipAddress: ip,
      userAgent,
    });
    revalidateTag("blogs");
    revalidatePath("/blog");
    revalidatePath(`/blog/${blog.slug}`);
    return NextResponse.json({ success: true, id: blog.id, blog }, { status: 201 });
  },
});

export const PUT = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR"],
  schema: blogInputSchema,
  handler: async ({ user, body, ip, userAgent }) => {
    if (!body.id) {
      return NextResponse.json({ success: false, error: "Blog id is required" }, { status: 400 });
    }
    const blog = await updateBlog(body.id, body);
    if (!blog) {
      return NextResponse.json({ success: false, error: "Blog post not found" }, { status: 404 });
    }
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "BLOG_UPDATE",
      entityType: "blog",
      entityId: blog.id,
      summary: `Updated blog "${blog.title}" (${blog.status})`,
      ipAddress: ip,
      userAgent,
    });
    revalidateTag("blogs");
    revalidatePath("/blog");
    revalidatePath(`/blog/${blog.slug}`);
    return NextResponse.json({ success: true, id: blog.id, blog });
  },
});

export const DELETE = createAdminHandler({
  roles: ["SUPER_ADMIN"],
  handler: async ({ req, user, ip, userAgent }) => {
    const idParam = req.nextUrl.searchParams.get("id");
    const id = Number(idParam);
    if (!idParam || !Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "Valid blog id is required" }, { status: 400 });
    }
    const deleted = await deleteBlog(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: "Blog post not found" }, { status: 404 });
    }
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "BLOG_DELETE",
      entityType: "blog",
      entityId: id,
      summary: `Deleted blog #${id}`,
      ipAddress: ip,
      userAgent,
    });
    revalidateTag("blogs");
    revalidatePath("/blog");
    return NextResponse.json({ success: true });
  },
});
