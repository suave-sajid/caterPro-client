import DashboardLayout from "@/components/dashboard/dashboard-layout";

export default function ManagerDashboardLayout({ children }) {
  return <DashboardLayout role="manager">{children}</DashboardLayout>;
}
