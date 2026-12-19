import { notFound } from "next/navigation";
import { DashboardSection } from "@/components/dashboard/dashboard-content";
import { dashboardSections } from "@/components/dashboard/dashboard-config";

export default async function AdminSectionPage({ params }) {
  const { section } = await params;
  if (!dashboardSections.admin[section]) notFound();
  return <DashboardSection role="admin" section={section} />;
}
