import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getRoleDashboardPath, getUserRoleKey } from "@/lib/auth-utils";
import { dashboardRoles } from "./dashboard-config";
import DashboardShell from "./dashboard-shell";

export default async function DashboardLayout({ children, role }) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  const user = session?.user;

  if (!user) {
    redirect(`/login?returnTo=${encodeURIComponent(dashboardRoles[role].path)}`);
  }

  if (getUserRoleKey(user.role) !== role) {
    redirect(getRoleDashboardPath(user.role));
  }

  return (
    <DashboardShell
      role={role}
      user={{
        name: user.name || "CaterPro member",
        email: user.email || "",
        image: user.image || null,
      }}
    >
      {children}
    </DashboardShell>
  );
}
