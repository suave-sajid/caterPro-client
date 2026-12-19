import PackageBrowser from "@/components/packages/package-browser";

export default async function PackagesPage({ searchParams }) {
  const params = await searchParams;
  const categoryId = Array.isArray(params?.categoryId)
    ? params.categoryId[0]
    : params?.categoryId;

  return <PackageBrowser initialCategoryId={categoryId || ""} />;
}
