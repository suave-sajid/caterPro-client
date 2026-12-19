"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw } from "lucide-react";
import PackageCard from "@/components/packages/package-card";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");
const PACKAGE_LIMIT = 4;

async function fetchApiData(url, signal) {
  let response;
  let payload;

  try {
    response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal,
    });
    payload = await response.json();
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Unable to connect to the catering service.");
  }

  if (!response.ok || payload?.success !== true) {
    throw new Error(payload?.message || "The catering service returned an error.");
  }

  return payload.data;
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

export default function FeaturedPackages() {
  const [requestNumber, setRequestNumber] = useState(0);
  const [state, setState] = useState({
    status: "loading",
    packages: [],
    categories: [],
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadPackages() {
      const query = new URLSearchParams({
        sort: "newest",
        limit: String(PACKAGE_LIMIT),
      });

      try {
        const [packageData, categories] = await Promise.all([
          fetchApiData(
            `${API_BASE_URL}/packages?${query.toString()}`,
            controller.signal,
          ),
          fetchApiData(`${API_BASE_URL}/categories`, controller.signal),
        ]);

        if (!Array.isArray(packageData?.items) || !Array.isArray(categories)) {
          throw new Error("The catering service returned an unexpected response.");
        }

        setState({
          status: packageData.items.length ? "success" : "empty",
          packages: packageData.items.slice(0, PACKAGE_LIMIT),
          categories,
          error: "",
        });
      } catch (error) {
        if (error.name === "AbortError") return;
        setState({
          status: "error",
          packages: [],
          categories: [],
          error: error.message,
        });
      }
    }

    loadPackages();
    return () => controller.abort();
  }, [requestNumber]);

  function retryLoading() {
    setState({
      status: "loading",
      packages: [],
      categories: [],
      error: "",
    });
    setRequestNumber((current) => current + 1);
  }

  const categoriesById = new Map(
    state.categories.map((category) => [String(category._id), category.name]),
  );

  return (
    <section
      aria-labelledby="featured-packages-heading"
      className="border-y border-border bg-muted/35"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="mb-9 flex flex-col gap-6 sm:mb-11 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300">
              Made for your kind of gathering
            </p>
            <h2
              id="featured-packages-heading"
              className="mt-3 font-serif text-3xl font-medium tracking-[-0.05em] text-foreground sm:text-4xl lg:text-[44px]"
            >
              Featured catering packages
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              Explore thoughtfully prepared menus for the moments worth
              bringing everyone together.
            </p>
          </div>
          <Link
            href="/packages"
            className="group inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            Explore All Packages
            <ArrowRight
              size={16}
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>

        {state.status === "loading" && (
          <div
            aria-label="Loading featured catering packages"
            aria-busy="true"
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
          >
            {Array.from({ length: PACKAGE_LIMIT }, (_, index) => (
              <PackageSkeleton key={index} />
            ))}
          </div>
        )}

        {state.status === "success" && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {state.packages.map((cateringPackage, index) => (
              <PackageCard
                key={cateringPackage._id}
                cateringPackage={cateringPackage}
                categoryName={categoriesById.get(
                  String(cateringPackage.categoryId),
                )}
                index={index}
              />
            ))}
          </div>
        )}

        {state.status === "empty" && (
          <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
            <h3 className="font-serif text-2xl text-foreground">
              New menus are on their way
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              There are no published catering packages to feature just yet.
              Please check back soon.
            </p>
          </div>
        )}

        {state.status === "error" && (
          <div
            role="alert"
            className="rounded-2xl border border-border bg-card px-6 py-10 text-center"
          >
            <h3 className="font-serif text-2xl text-foreground">
              Packages couldn&apos;t load
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              {state.error} Please try again in a moment.
            </p>
            <button
              type="button"
              onClick={retryLoading}
              className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <RefreshCw size={15} aria-hidden="true" />
              Try again
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
