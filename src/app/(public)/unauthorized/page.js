import Link from "next/link";
import { ArrowUpRight, House, ShieldAlert } from "lucide-react";

export const metadata = {
  title: "Access denied | CaterPro",
  description: "This CaterPro workspace is not available to your account.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function UnauthorizedPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-background px-5 py-16 sm:px-8 sm:py-24">
      <section
        aria-labelledby="access-denied-heading"
        className="w-full max-w-2xl rounded-3xl border border-border bg-card p-7 text-center shadow-[0_12px_40px_rgba(29,48,36,0.06)] sm:p-10"
      >
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200">
          <ShieldAlert size={25} aria-hidden="true" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.17em] text-amber-800 dark:text-amber-300">
          Access restricted
        </p>
        <h1
          id="access-denied-heading"
          className="mt-3 font-serif text-3xl font-medium tracking-[-0.05em] text-foreground sm:text-4xl"
        >
          This workspace isn&apos;t available to your account.
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-muted-foreground sm:text-base">
          Your account doesn&apos;t have the role needed to view this dashboard.
          You can return to CaterPro or explore the catering packages available
          to everyone.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <House size={16} aria-hidden="true" />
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
      </section>
    </main>
  );
}
