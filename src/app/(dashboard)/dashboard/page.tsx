import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ROLE_HOME_PATH } from "@/config/navigation";
import { getCurrentSession } from "@/lib/auth/session";

async function RoleRedirect(): Promise<React.ReactNode> {
  const user = await getCurrentSession();
  if (!user) {
    redirect("/login");
  }
  redirect(ROLE_HOME_PATH[user.role]);
}

export default function DashboardRedirectPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-slate-500">
          Mengalihkan ke dashboard peran Anda...
        </div>
      }
    >
      <RoleRedirect />
    </Suspense>
  );
}
