import PackageBrowser from "@/components/packages/package-browser";

export default async function PackagesPage({ searchParams }) {
  const params = await searchParams;
  const firstValue = (value) => (Array.isArray(value) ? value[0] : value) || "";

  return (
    <PackageBrowser
      initialFilters={{
        search: firstValue(params?.search),
        categoryId: firstValue(params?.categoryId),
        minPrice: firstValue(params?.minPrice),
        maxPrice: firstValue(params?.maxPrice),
        sort: firstValue(params?.sort),
        page: firstValue(params?.page),
      }}
    />
  );
}
