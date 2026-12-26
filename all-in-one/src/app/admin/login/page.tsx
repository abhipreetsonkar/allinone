import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/modules/auth/session";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const admin = await getCurrentAdmin();
  if (admin) {
    redirect("/admin/dashboard");
  }
  return <AdminLoginForm />;
}
