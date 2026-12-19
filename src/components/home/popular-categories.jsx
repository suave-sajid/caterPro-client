"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, RefreshCw, UtensilsCrossed } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

const fallbackImage =
  "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=85";

function getCategoryImage(category) {
  if (typeof category.image !== "string") return fallbackImage;

  try {
    const url = new URL(category.image);
    return ["http:", "https:"].includes(url.protocol) ? url.href : fallbackImage;
  } catch {
    return fallbackImage;
  }
}

async function fetchCategories(signal) {
  let response;
  let payload;

  try {
    response = await fetch(`${API_BASE_URL}/categories`, {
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

  if (!Array.isArray(payload.data)) {
    throw new Error("The catering service returned an unexpected response.");
  }

  return payload.data;
}

function CategorySkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="aspect-[4/3] animate-pulse bg-secondary" />
      <div className="space-y-3 p-5">
        <div className="h-6 w-3/4 animate-pulse rounded bg-secondary" />
        <div className="h-10 animate-pulse rounded bg-secondary" />
      </div>
    </div>
  );
}

function CategoryCard({ category, index }) {
  const shouldReduceMotion = useReducedMotion();
  const categoryId = String(category._id);
  const categoryName = category.name;
  const description = category.description?.trim()
    || `Explore ${categoryName.toLowerCase()} menus for your next event.`;
  const query = new URLSearchParams({ categoryId }).toString();

  return (
    <motion.article
      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.45,
        delay: shouldReduceMotion ? 0 : index * 0.07,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={shouldReduceMotion ? undefined : { y: -4 }}
      className="group overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_30px_rgba(29,48,36,0.045)] transition-shadow hover:shadow-[0_18px_40px_rgba(29,48,36,0.12)]"
    >
      <Link
        href={`/packages?${query}`}
        aria-label={`View packages in ${categoryName}`}
        className="block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
          <div
            role="img"
            aria-label={`${categoryName} catering`}
            className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
            style={{
              backgroundImage: `url("${getCategoryImage(category)}")`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/65 via-emerald-950/5 to-transparent" />
          <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-white/35 bg-black/20 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-white backdrop-blur-sm">
            <UtensilsCrossed size={12} aria-hidden="true" />
            Catering
          </span>
          <span
            aria-hidden="true"
            className="absolute bottom-4 right-4 flex size-9 items-center justify-center rounded-full bg-background/90 text-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          >
            <ArrowUpRight size={17} />
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <h3 className="font-serif text-[21px] font-medium leading-tight tracking-[-0.035em] text-card-foreground">
            {categoryName}
          </h3>
          <p className="mt-2 line-clamp-2 min-h-10 text-[13px] leading-5 text-muted-foreground">
            {description}
          </p>
        </div>
      </Link>
    </motion.article>
  );
}

export default function PopularCategories() {
  const shouldReduceMotion = useReducedMotion();
  const [requestNumber, setRequestNumber] = useState(0);
  const [state, setState] = useState({
    status: "loading",
    categories: [],
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const categories = await fetchCategories(controller.signal);
        setState({
          status: categories.length ? "success" : "empty",
          categories,
          error: "",
        });
      } catch (error) {
        if (error.name === "AbortError") return;
        setState({
          status: "error",
          categories: [],
          error: error.message,
        });
      }
    }

    loadCategories();
    return () => controller.abort();
  }, [requestNumber]);

  function retryLoading() {
    setState({ status: "loading", categories: [], error: "" });
    setRequestNumber((current) => current + 1);
  }

  return (
    <section
      aria-labelledby="popular-categories-heading"
      className="border-y border-border bg-muted/35"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="mb-9 flex flex-col gap-6 sm:mb-11 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300">
              Find a menu for every moment
            </p>
            <h2
              id="popular-categories-heading"
              className="mt-3 font-serif text-3xl font-medium tracking-[-0.05em] text-foreground sm:text-4xl lg:text-[44px]"
            >
              Popular Catering Categories
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              Explore catering styles made for your gathering, your guests, and
              the moments you want to make memorable.
            </p>
          </div>
          <Link
            href="/packages"
            className="group inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            View All Packages
            <ArrowUpRight
              size={16}
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
        </div>

        {state.status === "loading" && (
          <div
            aria-label="Loading catering categories"
            aria-busy="true"
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <CategorySkeleton key={index} />
            ))}
          </div>
        )}

        {state.status === "success" && (
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.35 }}
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          >
            {state.categories.map((category, index) => (
              <CategoryCard
                key={category._id}
                category={category}
                index={index}
              />
            ))}
          </motion.div>
        )}

        {state.status === "empty" && (
          <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
            <h3 className="font-serif text-2xl text-foreground">
              Categories are coming soon
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              There are no active catering categories to show right now. Please
              check back soon.
            </p>
          </div>
        )}

        {state.status === "error" && (
          <div
            role="alert"
            className="rounded-2xl border border-border bg-card px-6 py-10 text-center"
          >
            <h3 className="font-serif text-2xl text-foreground">
              Categories couldn&apos;t load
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
