import { notFound } from "next/navigation";
import { DashboardSection } from "@/components/dashboard/dashboard-content";
import { dashboardSections } from "@/components/dashboard/dashboard-config";

export default async function CateringManagerSectionPage({ params }) {
  const { section } = await params;
  if (!dashboardSections.caterer[section]) notFound();
  return <DashboardSection role="caterer" section={section} />;
}
