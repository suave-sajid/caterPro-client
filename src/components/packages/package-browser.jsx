"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import PackageCard from "@/components/packages/package-card";
import { apiRequest } from "@/lib/api-client";

const PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 350;

function isInvalidPriceRange(minPrice, maxPrice) {
  return (
    (minPrice !== "" && Number(minPrice) < 0)
    || (maxPrice !== "" && Number(maxPrice) < 0)
    || (
      minPrice !== ""
      && maxPrice !== ""
      && Number(minPrice) > Number(maxPrice)
    )
  );
}

function PackageSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="aspect-[4/3] animate-pulse bg-secondary" />
      <div className="space-y-4 p-5 sm:p-6">
        <div className="h-6 w-3/4 animate-pulse rounded bg-secondary" />
        <div className="h-10 animate-pulse rounded bg-secondary" />
        <div className="border-t border-border pt-4">
          <div className="h-8 w-1/2 animate-pulse rounded bg-secondary" />
        </div>
        <div className="h-11 animate-pulse rounded-full bg-secondary" />
      </div>
    </div>
  );
}

export default function PackageBrowser({
  initialFilters = {},
  packageBasePath = "/packages",
  customerDashboard = false,
}) {
  const shouldReduceMotion = useReducedMotion();
  const initialSort = ["price_asc", "price_desc", "newest"].includes(
    initialFilters.sort,
  ) ? initialFilters.sort : "price_asc";
  const parsedPage = Number(initialFilters.page);
  const initialPage = Number.isInteger(parsedPage) && parsedPage > 0
    ? parsedPage
    : 1;
  const [search, setSearch] = useState(initialFilters.search || "");
  const [debouncedSearch, setDebouncedSearch] = useState(
    initialFilters.search || "",
  );
  const [categoryId, setCategoryId] = useState(initialFilters.categoryId || "");
  const [minPrice, setMinPrice] = useState(initialFilters.minPrice || "");
  const [maxPrice, setMaxPrice] = useState(initialFilters.maxPrice || "");
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(initialPage);
  const [retryNumber, setRetryNumber] = useState(0);
  const [categoriesState, setCategoriesState] = useState({
    status: "loading",
    categories: [],
    error: "",
  });
  const [packagesState, setPackagesState] = useState({
    status: "loading",
    packages: [],
    pagination: null,
    error: "",
  });

  const invalidPriceRange = isInvalidPriceRange(minPrice, maxPrice);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      SEARCH_DEBOUNCE_MS,
    );

    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const categories = await apiRequest("/categories", {
          signal: controller.signal,
        });
        if (!Array.isArray(categories)) {
          throw new Error("The catering service returned an unexpected response.");
        }

        setCategoriesState({
          status: "success",
          categories,
          error: "",
        });
      } catch (error) {
        if (error.name === "AbortError") return;
        setCategoriesState({
          status: "error",
          categories: [],
          error: error.message,
        });
      }
    }

    loadCategories();
    return () => controller.abort();
  }, [retryNumber]);

  useEffect(() => {
    if (invalidPriceRange) return undefined;

    const controller = new AbortController();

    async function loadPackages() {
      const query = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        sort,
      });

      if (debouncedSearch) query.set("search", debouncedSearch);
      if (categoryId) query.set("categoryId", categoryId);
      if (minPrice !== "") query.set("minPrice", minPrice);
      if (maxPrice !== "") query.set("maxPrice", maxPrice);

      try {
        const result = await apiRequest(`/packages?${query.toString()}`, {
          signal: controller.signal,
        });

        if (
          !Array.isArray(result?.items)
          || !result.pagination
          || !Number.isFinite(result.pagination.totalCount)
          || !Number.isFinite(result.pagination.totalPages)
        ) {
          throw new Error("The catering service returned an unexpected response.");
        }

        const publishedPackages = result.items.filter(
          (cateringPackage) => cateringPackage.status === "published",
        );
        setPackagesState({
          status: publishedPackages.length ? "success" : "empty",
          packages: publishedPackages,
          pagination: result.pagination,
          error: "",
        });
      } catch (error) {
        if (error.name === "AbortError") return;
        setPackagesState({
          status: "error",
          packages: [],
          pagination: null,
          error: error.message,
        });
      }
    }

    loadPackages();
    return () => controller.abort();
  }, [
    categoryId,
    debouncedSearch,
    invalidPriceRange,
    maxPrice,
    minPrice,
    page,
    retryNumber,
    sort,
  ]);

  const categoriesById = new Map(
    categoriesState.categories.map((category) => [
      String(category._id),
      category.name,
    ]),
  );
  const totalCount = packagesState.pagination?.totalCount ?? 0;
  const totalPages = packagesState.pagination?.totalPages ?? 0;
  const returnQueryParams = new URLSearchParams();
  if (search.trim()) returnQueryParams.set("search", search.trim());
  if (categoryId) returnQueryParams.set("categoryId", categoryId);
  if (minPrice !== "") returnQueryParams.set("minPrice", minPrice);
  if (maxPrice !== "") returnQueryParams.set("maxPrice", maxPrice);
  if (sort !== "price_asc") returnQueryParams.set("sort", sort);
  if (page > 1) returnQueryParams.set("page", String(page));
  const returnQuery = returnQueryParams.toString();

  function updateFilterUrl(nextFilters) {
    const url = new URL(window.location.href);
    const filterValues = {
      search,
      categoryId,
      minPrice,
      maxPrice,
      sort,
      page,
      ...nextFilters,
    };

    for (const key of ["search", "categoryId", "minPrice", "maxPrice"]) {
      const value = String(filterValues[key] || "").trim();
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }

    if (filterValues.sort && filterValues.sort !== "price_asc") {
      url.searchParams.set("sort", filterValues.sort);
    } else {
      url.searchParams.delete("sort");
    }
    if (Number(filterValues.page) > 1) {
      url.searchParams.set("page", String(filterValues.page));
    } else {
      url.searchParams.delete("page");
    }

    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }

  function markLoading(rangeIsInvalid = invalidPriceRange) {
    setPackagesState((current) => ({
      ...current,
      status: rangeIsInvalid ? current.status : "loading",
      error: "",
    }));
  }

  function setCategoryFilter(value) {
    setCategoryId(value);
    setPage(1);
    markLoading();
    updateFilterUrl({ categoryId: value, page: 1 });
  }

  function setMinimumPrice(value) {
    const nextInvalid = isInvalidPriceRange(value, maxPrice);
    setMinPrice(value);
    setPage(1);
    updateFilterUrl({ minPrice: value, page: 1 });
    if (!nextInvalid) markLoading(false);
  }

  function setMaximumPrice(value) {
    const nextInvalid = isInvalidPriceRange(minPrice, value);
    setMaxPrice(value);
    setPage(1);
    updateFilterUrl({ maxPrice: value, page: 1 });
    if (!nextInvalid) markLoading(false);
  }

  function clearFilters() {
    setSearch("");
    setDebouncedSearch("");
    setCategoryId("");
    setMinPrice("");
    setMaxPrice("");
    setSort("price_asc");
    setPage(1);
    updateFilterUrl({
      search: "",
      categoryId: "",
      minPrice: "",
      maxPrice: "",
      sort: "price_asc",
      page: 1,
    });
    setPackagesState((current) => ({
      ...current,
      status: "loading",
      error: "",
    }));
  }

  function retryLoading() {
    setPackagesState((current) => ({
      ...current,
      status: "loading",
      error: "",
    }));
    setCategoriesState((current) => ({
      ...current,
      status: "loading",
      error: "",
    }));
    setRetryNumber((current) => current + 1);
  }

  return (
    <div className="min-h-[60vh] bg-background">
      <div className="border-b border-border bg-muted/35">
        <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 sm:py-14 lg:px-12 lg:py-16">
          <nav aria-label="Breadcrumb" className="mb-5 text-xs text-muted-foreground">
            <ol className="flex items-center gap-2">
              <li>
                <Link
                  href={customerDashboard ? "/dashboard/customer" : "/"}
                  className="transition-colors hover:text-foreground"
                >
                  {customerDashboard ? "Customer dashboard" : "Home"}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-foreground">
                {customerDashboard ? "Explore Packages" : "Catering Packages"}
              </li>
            </ol>
          </nav>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300">
            Thoughtfully prepared for your gathering
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium tracking-[-0.055em] text-foreground sm:text-5xl">
            {customerDashboard ? "Explore Packages" : "Catering Packages"}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Find a menu that fits your occasion, guest list, and budget.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-5 py-9 sm:px-8 sm:py-12 lg:px-12 lg:py-14">
        <section
          aria-label="Package filters"
          className="rounded-2xl border border-border bg-card p-4 shadow-[0_8px_30px_rgba(29,48,36,0.045)] sm:p-6"
        >
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-foreground">
            <SlidersHorizontal
              size={17}
              aria-hidden="true"
              className="text-amber-700 dark:text-amber-300"
            />
            Refine your search
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_0.8fr_0.8fr_1fr_auto] lg:items-end">
            <div className="sm:col-span-2 lg:col-span-1">
              <label
                htmlFor="package-search"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Search packages
              </label>
              <div className="relative">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  id="package-search"
                  type="search"
                  value={search}
                  maxLength={100}
                  onChange={(event) => {
                    const value = event.target.value;
                    setSearch(value);
                    setPage(1);
                    markLoading();
                    updateFilterUrl({ search: value, page: 1 });
                  }}
                  placeholder="Search package names"
                  className="min-h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/75 focus:border-ring focus:ring-2 focus:ring-ring/20"
                />
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <label
                htmlFor="package-category"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Catering category
              </label>
              <select
                id="package-category"
                value={categoryId}
                onChange={(event) => setCategoryFilter(event.target.value)}
                disabled={categoriesState.status !== "success"}
                className="min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">All categories</option>
                {categoriesState.categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="package-min-price"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Minimum price (BDT)
              </label>
              <input
                id="package-min-price"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={minPrice}
                onChange={(event) => setMinimumPrice(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/75 focus:border-ring focus:ring-2 focus:ring-ring/20"
                placeholder="Any"
              />
            </div>

            <div>
              <label
                htmlFor="package-max-price"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Maximum price (BDT)
              </label>
              <input
                id="package-max-price"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={maxPrice}
                onChange={(event) => setMaximumPrice(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/75 focus:border-ring focus:ring-2 focus:ring-ring/20"
                placeholder="Any"
              />
            </div>

            <div>
              <label
                htmlFor="package-sort"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Sort results
              </label>
              <select
                id="package-sort"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                  markLoading();
                  updateFilterUrl({ sort: event.target.value, page: 1 });
                }}
                className="min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
              >
                <option value="price_asc">Low to High</option>
                <option value="price_desc">High to Low</option>
                <option value="newest">Newest</option>
              </select>
            </div>

            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X size={15} aria-hidden="true" />
              Clear Filters
            </button>
          </div>
          {invalidPriceRange && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              Prices must be zero or more, and minimum price cannot exceed
              maximum price.
            </p>
          )}
          {categoriesState.status === "error" && (
            <div role="alert" className="mt-3 flex flex-wrap items-center gap-2 text-sm text-destructive">
              <span>Categories couldn&apos;t load: {categoriesState.error}</span>
              <button
                type="button"
                onClick={retryLoading}
                className="font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          )}
        </section>

        <div className="mb-5 mt-8 flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {invalidPriceRange
              ? "Correct the price range to see matching packages."
              : packagesState.status === "loading"
                ? "Loading available packages…"
                : packagesState.status === "error"
                  ? "Package count unavailable"
                  : `${totalCount.toLocaleString("en-BD")} packages available`}
          </p>
          {!invalidPriceRange && packagesState.status === "success" && (
            <p className="text-xs text-muted-foreground">
              Showing {packagesState.packages.length} of{" "}
              {totalCount.toLocaleString("en-BD")}
            </p>
          )}
        </div>

        {invalidPriceRange && (
          <div
            role="status"
            className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center"
          >
            <h2 className="font-serif text-2xl text-foreground">
              Adjust your price range
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              Set a minimum price that is no greater than the maximum to view
              matching packages.
            </p>
          </div>
        )}

        {!invalidPriceRange && packagesState.status === "loading" && (
          <div
            aria-label="Loading catering packages"
            aria-busy="true"
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {Array.from({ length: 6 }, (_, index) => (
              <PackageSkeleton key={index} />
            ))}
          </div>
        )}

        {!invalidPriceRange && packagesState.status === "success" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {packagesState.packages.map((cateringPackage, index) => (
              <PackageCard
                key={cateringPackage._id}
                cateringPackage={cateringPackage}
                categoryName={categoriesById.get(
                  String(cateringPackage.categoryId),
                )}
                index={index}
                packageBasePath={packageBasePath}
                returnQuery={returnQuery}
              />
            ))}
          </motion.div>
        )}

        {!invalidPriceRange && packagesState.status === "empty" && (
          <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
            <h2 className="font-serif text-2xl text-foreground">
              No catering packages found
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              Try a different search or clear some filters to see more options.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Clear Filters
            </button>
          </div>
        )}

        {!invalidPriceRange && packagesState.status === "error" && (
          <div
            role="alert"
            className="rounded-2xl border border-border bg-card px-6 py-12 text-center"
          >
            <h2 className="font-serif text-2xl text-foreground">
              Packages couldn&apos;t load
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              {packagesState.error} Please try again in a moment.
            </p>
            <button
              type="button"
              onClick={retryLoading}
              className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <RefreshCw size={15} aria-hidden="true" />
              Try again
            </button>
          </div>
        )}

        {!invalidPriceRange
          && packagesState.status === "success"
          && totalPages > 1 && (
          <nav
            aria-label="Package results pages"
            className="mt-10 flex items-center justify-center gap-4"
          >
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setPage((current) => current - 1);
                updateFilterUrl({ page: page - 1 });
                markLoading();
              }}
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Previous
            </button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((current) => current + 1);
                updateFilterUrl({ page: page + 1 });
                markLoading();
              }}
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
