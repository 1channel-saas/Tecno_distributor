import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/utils/auth";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await getAuthenticatedUser();

  if (!profile || (profile.role !== "admin" && profile.role !== "super_admin")) {
    redirect("/login");
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <AdminSidebar user={profile} />
      <main className="flex-1 overflow-y-auto p-6">{children}</main>
    </div>
  );
}
