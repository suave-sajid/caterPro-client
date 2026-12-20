"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  ImageOff,
  RefreshCw,
  UsersRound,
  Utensils,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { apiRequest } from "@/lib/api-client";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

function getHttpImageUrl(value) {
  if (typeof value !== "string" || !value) return null;

  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function PackageLoadingSkeleton() {
  return (
    <div
      aria-label="Loading package details"
      aria-busy="true"
      className="mx-auto grid max-w-[1440px] gap-8 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.8fr)] lg:px-12"
    >
      <div className="space-y-6">
        <div className="aspect-[16/10] animate-pulse rounded-3xl bg-secondary" />
        <div className="space-y-4">
          <div className="h-4 w-28 animate-pulse rounded bg-secondary" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-secondary" />
          <div className="h-20 animate-pulse rounded bg-secondary" />
        </div>
        <div className="h-48 animate-pulse rounded-2xl bg-secondary" />
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-secondary" />
    </div>
  );
}

function PackageImage({ images, name }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const imageUrls = Array.isArray(images)
    ? images.map(getHttpImageUrl).filter(Boolean)
    : [];
  const imageUrl = imageUrls[selectedIndex] || imageUrls[0] || null;

  return (
    <div>
      <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-secondary shadow-[0_18px_50px_rgba(29,48,36,0.12)] sm:aspect-[16/9]">
        {imageUrl ? (
          <div
            role="img"
            aria-label={`${name} catering package`}
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${imageUrl}")` }}
          />
        ) : (
          <div
            role="img"
            aria-label={`No image available for ${name}`}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_top_right,var(--color-accent),transparent_65%),linear-gradient(145deg,var(--color-secondary),var(--color-background))] text-muted-foreground"
          >
            <ImageOff size={34} strokeWidth={1.4} aria-hidden="true" />
            <span className="text-sm font-medium">Image unavailable</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/25 to-transparent" />
      </div>
      {imageUrls.length > 1 && (
        <div
          role="group"
          aria-label={`${name} package photos`}
          className="mt-3 flex gap-3 overflow-x-auto pb-1"
        >
          {imageUrls.map((url, index) => (
            <button
              key={`${url}-${index}`}
              type="button"
              aria-label={`Show package photo ${index + 1}`}
              aria-pressed={selectedIndex === index}
              onClick={() => setSelectedIndex(index)}
              className={`relative size-16 shrink-0 overflow-hidden rounded-xl border-2 bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                selectedIndex === index ? "border-primary" : "border-transparent"
              }`}
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url("${url}")` }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function BookingSummary({ cateringPackage, bookingHref }) {
  const price = Number(cateringPackage.pricePerPerson);

  return (
    <section
      aria-labelledby="booking-summary-heading"
      className="rounded-2xl border border-border bg-card p-5 shadow-[0_12px_38px_rgba(29,48,36,0.08)] sm:p-6"
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300">
        Your package
      </p>
      <h2
        id="booking-summary-heading"
        className="mt-2 font-serif text-2xl font-medium leading-tight tracking-[-0.04em] text-card-foreground"
      >
        {cateringPackage.name}
      </h2>
      <div className="mt-5 border-y border-border py-5">
        <p className="text-xs font-medium text-muted-foreground">
          Price per person
        </p>
        <p className="mt-1 text-3xl font-semibold tracking-[-0.05em] text-foreground">
          {Number.isFinite(price)
            ? currencyFormatter.format(price)
            : "Price unavailable"}
        </p>
      </div>
      <div className="space-y-3 py-5 text-sm text-muted-foreground">
        <p className="flex items-center gap-2.5">
          <UsersRound
            size={17}
            aria-hidden="true"
            className="shrink-0 text-primary"
          />
          Minimum {Number(cateringPackage.minimumGuestCount).toLocaleString("en-BD")} guests
        </p>
        <p className="flex items-center gap-2.5">
          <Utensils
            size={17}
            aria-hidden="true"
            className="shrink-0 text-primary"
          />
          {Array.isArray(cateringPackage.menuItems)
            ? cateringPackage.menuItems.length
            : 0}{" "}
          included menu items
        </p>
      </div>
      <Link
        href={bookingHref}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Book This Package
      </Link>
      <p className="mt-3 text-center text-xs leading-5 text-muted-foreground">
        Submit an event request with no advance payment required.
      </p>
      <div className="mt-5 rounded-xl border border-border bg-muted/50 p-4">
        <h3 className="text-sm font-semibold text-foreground">
          Catering business
        </h3>
        <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
          Business profile and contact details are not provided by the current
          package API.
        </p>
      </div>
    </section>
  );
}

function MenuItemCard({ item }) {
  const imageUrl = getHttpImageUrl(item.image);

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-[0_14px_32px_rgba(29,48,36,0.09)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
        {imageUrl ? (
          <div
            role="img"
            aria-label={item.name}
            className="absolute inset-0 bg-cover bg-center transition-transform duration-500 hover:scale-105"
            style={{ backgroundImage: `url("${imageUrl}")` }}
          />
        ) : (
          <div
            role="img"
            aria-label={`No image available for ${item.name}`}
            className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_top_right,var(--color-accent),transparent_65%),linear-gradient(145deg,var(--color-secondary),var(--color-background))] text-muted-foreground"
          >
            <Utensils size={25} strokeWidth={1.5} aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="p-5">
        <span className="inline-flex rounded-full bg-accent/45 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground">
          {item.foodCategory}
        </span>
        <h3 className="mt-3 font-serif text-xl font-medium tracking-[-0.03em] text-card-foreground">
          {item.name}
        </h3>
        {item.description ? (
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
            {item.description}
          </p>
        ) : (
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            No description provided.
          </p>
        )}
      </div>
    </article>
  );
}

function PackageNotFound({ listingHref }) {
  return (
    <div className="mx-auto max-w-2xl px-5 py-24 text-center sm:px-8">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300">
        Package unavailable
      </p>
      <h1 className="mt-3 font-serif text-4xl font-medium tracking-[-0.05em] text-foreground">
        We couldn&apos;t find this package
      </h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        It may have been removed or is no longer available.
      </p>
      <Link
        href={listingHref}
        className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Browse packages
      </Link>
    </div>
  );
}

export default function PackageDetails({
  packageId,
  basePath = "/packages",
  listingHref = basePath,
}) {
  const shouldReduceMotion = useReducedMotion();
  const validPackageId = OBJECT_ID_PATTERN.test(packageId);
  const [retryNumber, setRetryNumber] = useState(0);
  const [state, setState] = useState(() => ({
    status: validPackageId ? "loading" : "notFound",
    cateringPackage: null,
    categoryName: "",
    error: "",
  }));

  useEffect(() => {
    if (!validPackageId) return undefined;

    const controller = new AbortController();

    async function loadPackage() {
      try {
        const [cateringPackage, categories] = await Promise.all([
          apiRequest(`/packages/${encodeURIComponent(packageId)}`, {
            signal: controller.signal,
          }),
          apiRequest("/categories", { signal: controller.signal }),
        ]);

        if (
          !cateringPackage
          || cateringPackage.status !== "published"
          || !Array.isArray(categories)
        ) {
          setState({
            status: "notFound",
            cateringPackage: null,
            categoryName: "",
            error: "",
          });
          return;
        }

        const categoryName = categories.find(
          (category) => String(category._id) === String(cateringPackage.categoryId),
        )?.name || "";

        setState({
          status: "success",
          cateringPackage,
          categoryName,
          error: "",
        });
      } catch (error) {
        if (error.name === "AbortError") return;
        if (error.status === 404) {
          setState({
            status: "notFound",
            cateringPackage: null,
            categoryName: "",
            error: "",
          });
          return;
        }

        setState({
          status: "error",
          cateringPackage: null,
          categoryName: "",
          error: error.message,
        });
      }
    }

    loadPackage();
    return () => controller.abort();
  }, [packageId, retryNumber, validPackageId]);

  if (state.status === "loading") return <PackageLoadingSkeleton />;
  if (state.status === "notFound") {
    return <PackageNotFound listingHref={listingHref} />;
  }

  if (state.status === "error") {
    return (
      <div
        role="alert"
        className="mx-auto max-w-2xl px-5 py-24 text-center sm:px-8"
      >
        <h1 className="font-serif text-3xl font-medium tracking-[-0.04em] text-foreground">
          Package details couldn&apos;t load
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {state.error} Please try again in a moment.
        </p>
        <button
          type="button"
          onClick={() => {
            setState((current) => ({ ...current, status: "loading", error: "" }));
            setRetryNumber((current) => current + 1);
          }}
          className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <RefreshCw size={15} aria-hidden="true" />
          Try again
        </button>
      </div>
    );
  }

  const cateringPackage = state.cateringPackage;
  const customerDashboard = basePath.startsWith("/dashboard/customer");
  const bookHref = `/packages/${encodeURIComponent(cateringPackage._id)}/book`;
  const menuItems = Array.isArray(cateringPackage.menuItems)
    ? cateringPackage.menuItems
    : [];
  const createdDate = cateringPackage.createdAt
    ? new Date(cateringPackage.createdAt)
    : null;
  const createdDateLabel = createdDate && !Number.isNaN(createdDate.valueOf())
    ? createdDate.toLocaleDateString("en-BD", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
    : null;

  return (
    <div className="min-h-[60vh] bg-background">
      <div className="mx-auto max-w-[1440px] px-5 pb-16 pt-7 sm:px-8 sm:pb-20 sm:pt-10 lg:px-12">
        <nav aria-label="Breadcrumb" className="mb-7 text-xs text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link
                href={customerDashboard ? "/dashboard/customer" : "/"}
                className="transition-colors hover:text-foreground"
              >
                {customerDashboard ? "Customer dashboard" : "Home"}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={listingHref}
                className="transition-colors hover:text-foreground"
              >
                {customerDashboard ? "Explore Packages" : "Catering Packages"}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-foreground">
              Package details
            </li>
          </ol>
        </nav>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.8fr)] lg:gap-10">
          <main className="min-w-0">
            <motion.div
              initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.4 }}
            >
              <PackageImage
                images={cateringPackage.images}
                name={cateringPackage.name}
              />
              <div className="mt-7">
                <span className="inline-flex rounded-full border border-amber-700/20 bg-accent/35 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground dark:border-amber-300/20">
                  {state.categoryName || "Category unavailable"}
                </span>
                <h1 className="mt-4 max-w-4xl font-serif text-4xl font-medium leading-[1.08] tracking-[-0.055em] text-foreground sm:text-5xl lg:text-[56px]">
                  {cateringPackage.name}
                </h1>
                <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
                  {cateringPackage.description}
                </p>
              </div>
            </motion.div>

            <section
              aria-labelledby="package-information-heading"
              className="mt-9 rounded-2xl border border-border bg-card p-5 sm:p-7"
            >
              <h2
                id="package-information-heading"
                className="font-serif text-2xl font-medium tracking-[-0.04em] text-card-foreground"
              >
                Package information
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-muted/60 p-4">
                  <p className="text-xs text-muted-foreground">Menu selection</p>
                  <p className="mt-1.5 font-semibold text-foreground">
                    {menuItems.length} included{" "}
                    {menuItems.length === 1 ? "item" : "items"}
                  </p>
                </div>
                <div className="rounded-xl bg-muted/60 p-4">
                  <p className="text-xs text-muted-foreground">Guest minimum</p>
                  <p className="mt-1.5 font-semibold text-foreground">
                    {Number(cateringPackage.minimumGuestCount).toLocaleString("en-BD")} guests
                  </p>
                </div>
                {createdDateLabel && (
                  <div className="rounded-xl bg-muted/60 p-4 sm:col-span-2">
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <CalendarDays size={15} aria-hidden="true" />
                      Package created
                    </p>
                    <p className="mt-1.5 font-semibold text-foreground">
                      {createdDateLabel}
                    </p>
                  </div>
                )}
              </div>
            </section>

            {cateringPackage.additionalInformation && (
              <section className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-7">
                <h2 className="font-serif text-2xl font-medium tracking-[-0.04em] text-card-foreground">
                  Additional information
                </h2>
                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted-foreground">
                  {cateringPackage.additionalInformation}
                </p>
              </section>
            )}

            <div className="mt-8 lg:hidden">
              <BookingSummary
                cateringPackage={cateringPackage}
                bookingHref={bookHref}
              />
            </div>

            <section
              aria-labelledby="menu-heading"
              className="mt-12 sm:mt-14"
            >
              <div className="mb-6">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300">
                  Carefully selected
                </p>
                <h2
                  id="menu-heading"
                  className="mt-2 font-serif text-3xl font-medium tracking-[-0.05em] text-foreground sm:text-4xl"
                >
                  Included menu
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Explore the dishes included with this catering package.
                </p>
              </div>
              {menuItems.length ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {menuItems.map((item, index) => (
                    <motion.div
                      key={item._id || `${item.name}-${index}`}
                      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.35,
                        delay: shouldReduceMotion ? 0 : Math.min(index * 0.04, 0.2),
                      }}
                    >
                      <MenuItemCard item={item} />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-10 text-center">
                  <Utensils
                    size={24}
                    aria-hidden="true"
                    className="mx-auto text-muted-foreground"
                  />
                  <p className="mt-3 text-sm text-muted-foreground">
                    Menu items have not been added to this package yet.
                  </p>
                </div>
              )}
            </section>
          </main>

          <aside className="sticky top-24 hidden space-y-5 lg:block">
            <BookingSummary
              cateringPackage={cateringPackage}
              bookingHref={bookHref}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
