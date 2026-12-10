import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AdminStudio } from "@/components/admin/AdminStudio";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getSessionUser();
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <AdminStudio
      user={{
        id: Number(session.sub),
        username: session.username,
        fullName: session.fullName,
        role: session.role,
      }}
    />
  );
}
