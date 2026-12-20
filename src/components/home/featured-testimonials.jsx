"use client";

import { useEffect, useState } from "react";
import { MessageSquareQuote, RefreshCw, Star } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { ApiError, apiRequest } from "@/lib/api-client";

const DATE_FORMATTER = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const RATING_VALUES = [1, 2, 3, 4, 5];

function isTestimonial(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.id === "string"
    && Number.isInteger(value.rating)
    && value.rating >= 4
    && value.rating <= 5
    && typeof value.comment === "string"
    && typeof value.customerName === "string"
    && typeof value.packageName === "string";
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : DATE_FORMATTER.format(date);
}

function TestimonialStars({ rating }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {RATING_VALUES.map((value) => (
        <Star
          key={value}
          size={15}
          aria-hidden="true"
          className={value <= rating ? "fill-amber-400 text-amber-500" : "text-muted-foreground/30"}
        />
      ))}
    </span>
  );
}

function TestimonialSkeleton() {
  return (
    <article aria-hidden="true" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="h-4 w-28 animate-pulse rounded bg-muted" />
      <div className="mt-5 h-20 animate-pulse rounded bg-muted/70" />
      <div className="mt-6 h-4 w-36 animate-pulse rounded bg-muted" />
      <div className="mt-2 h-3 w-24 animate-pulse rounded bg-muted/70" />
    </article>
  );
}

export default function FeaturedTestimonials() {
  const shouldReduceMotion = useReducedMotion();
  const [requestNumber, setRequestNumber] = useState(0);
  const [state, setState] = useState({
    status: "loading",
    testimonials: [],
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadTestimonials() {
      try {
        const result = await apiRequest("/reviews/featured", {
          signal: controller.signal,
        });
        if (!Array.isArray(result) || !result.every(isTestimonial)) {
          throw new ApiError("The CaterPro API returned invalid testimonial data.");
        }
        setState({
          status: result.length ? "success" : "empty",
          testimonials: result,
          error: "",
        });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        setState({
          status: "error",
          testimonials: [],
          error: error instanceof Error
            ? error.message
            : "Unable to load customer testimonials.",
        });
      }
    }

    loadTestimonials();
    return () => controller.abort();
  }, [requestNumber]);

  function retryLoading() {
    setState({ status: "loading", testimonials: [], error: "" });
    setRequestNumber((current) => current + 1);
  }

  return (
    <section
      aria-labelledby="featured-testimonials-heading"
      className="border-y border-border bg-muted/35"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="mx-auto mb-9 max-w-2xl text-center sm:mb-11">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300">
            From completed CaterPro events
          </p>
          <h2
            id="featured-testimonials-heading"
            className="mt-3 font-serif text-3xl font-medium tracking-[-0.05em] text-foreground sm:text-4xl lg:text-[44px]"
          >
            Customer stories
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
            Read feedback shared by customers after their events.
          </p>
        </div>

        {state.status === "loading" && (
          <div
            aria-label="Loading customer testimonials"
            aria-busy="true"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {[0, 1, 2].map((item) => <TestimonialSkeleton key={item} />)}
          </div>
        )}

        {state.status === "success" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {state.testimonials.map((testimonial, index) => (
              <motion.article
                key={testimonial.id}
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.4,
                  delay: shouldReduceMotion ? 0 : index * 0.06,
                }}
                className="flex min-w-0 flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <TestimonialStars rating={testimonial.rating} />
                  <MessageSquareQuote size={18} className="shrink-0 text-primary/70" aria-hidden="true" />
                </div>
                <blockquote className="mt-4 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">
                  “{testimonial.comment}”
                </blockquote>
                <div className="mt-5 border-t border-border/70 pt-4">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {testimonial.customerName}
                  </p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {testimonial.packageName}
                    {formatDate(testimonial.createdAt) ? ` · ${formatDate(testimonial.createdAt)}` : ""}
                  </p>
                </div>
              </motion.article>
            ))}
          </div>
        )}

        {state.status === "empty" && (
          <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
            <h3 className="font-serif text-2xl text-foreground">
              Customer stories are coming soon
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              There are no featured reviews to show right now.
            </p>
          </div>
        )}

        {state.status === "error" && (
          <div role="alert" className="rounded-2xl border border-border bg-card px-6 py-10 text-center">
            <h3 className="font-serif text-2xl text-foreground">
              Testimonials couldn&apos;t load
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              {state.error}
            </p>
            <Button type="button" onClick={retryLoading} className="mt-5 gap-2">
              <RefreshCw size={15} aria-hidden="true" />
              Try again
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
