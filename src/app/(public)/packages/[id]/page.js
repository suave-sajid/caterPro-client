import PackageDetails from "@/components/packages/package-details";

export default async function PackageDetailsPage({ params }) {
  const { id } = await params;

  return <PackageDetails key={id} packageId={id} />;
}
