import DashboardLayout from "@/components/dashboard/dashboard-layout";

export default function AdminLayout({ children }) {
  return <DashboardLayout role="admin">{children}</DashboardLayout>;
}
