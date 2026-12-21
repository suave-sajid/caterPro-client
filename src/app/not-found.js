import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Utensils } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center bg-background px-5 py-16 sm:px-8 sm:py-24">
      <div className="w-full max-w-2xl text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full text-sm font-semibold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          aria-label="CaterPro home"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Utensils size={17} aria-hidden="true" />
          </span>
          CaterPro
        </Link>

        <p className="mt-12 font-serif text-[clamp(5rem,16vw,9rem)] font-medium leading-none tracking-[-0.08em] text-primary">
          404
        </p>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300">
          Page not found
        </p>
        <h1 className="mt-3 font-serif text-3xl font-medium tracking-[-0.05em] text-foreground sm:text-4xl">
          This page isn&apos;t on the menu.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-muted-foreground sm:text-base">
          The link may be out of date, or the page may have moved. Let&apos;s
          help you find your way back.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Return home
          </Link>
          <Link
            href="/packages"
            className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Explore packages
            <ArrowUpRight
              size={16}
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
        </div>
      </div>
    </main>
  );
}
