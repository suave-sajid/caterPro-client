import PackageDetails from "@/components/packages/package-details";

const listingFilterKeys = [
  "search",
  "categoryId",
  "minPrice",
  "maxPrice",
  "sort",
  "page",
];

export default async function CustomerPackageDetailsPage({
  params,
  searchParams,
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const listingQuery = new URLSearchParams();

  for (const key of listingFilterKeys) {
    const value = Array.isArray(query?.[key]) ? query[key][0] : query?.[key];
    if (typeof value === "string" && value) listingQuery.set(key, value);
  }

  const queryString = listingQuery.toString();
  const listingHref = `/dashboard/customer/packages${
    queryString ? `?${queryString}` : ""
  }`;

  return (
    <PackageDetails
      key={id}
      packageId={id}
      basePath="/dashboard/customer/packages"
      listingHref={listingHref}
    />
  );
}
