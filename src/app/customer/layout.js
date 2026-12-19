import DashboardLayout from "@/components/dashboard/dashboard-layout";

export default function CustomerLayout({ children }) {
  return <DashboardLayout role="customer">{children}</DashboardLayout>;
}
