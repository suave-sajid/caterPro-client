import { notFound } from "next/navigation";
import { DashboardSection } from "@/components/dashboard/dashboard-content";
import { dashboardSections } from "@/components/dashboard/dashboard-config";

export default async function CustomerSectionPage({ params }) {
  const { section } = await params;
  if (!dashboardSections.customer[section]) notFound();
  return <DashboardSection role="customer" section={section} />;
}
