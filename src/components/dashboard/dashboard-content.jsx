import Link from "next/link";
import { ArrowRight, CircleDashed } from "lucide-react";
import { dashboardRoles, dashboardSections } from "./dashboard-config";

export function DashboardHome({ role }) {
  const roleDetails = dashboardRoles[role];

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          {roleDetails.label} dashboard
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {roleDetails.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          {roleDetails.description}
        </p>
      </div>

      <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-[0_12px_42px_rgba(29,48,36,0.06)]">
        <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-accent/70 text-accent-foreground">
              <CircleDashed size={22} aria-hidden="true" />
            </div>
            <h2 className="text-xl font-semibold text-foreground">
              Your workspace is ready
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Live activity will appear here as CaterPro workflows become available.
              This dashboard does not display sample statistics or placeholder records.
            </p>
          </div>
          {role === "customer" && (
            <Link
              href="/dashboard/customer/packages"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85 sm:w-auto"
            >
              Explore catering
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}

export function DashboardSection({ role, section }) {
  const content = dashboardSections[role]?.[section];
  if (!content) return null;
  const Icon = content.icon;

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          {dashboardRoles[role].label}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {content.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          {content.description}
        </p>
      </div>

      <section className="rounded-3xl border border-border/80 bg-card p-6 shadow-[0_12px_42px_rgba(29,48,36,0.06)] sm:p-9">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-primary">
          <Icon size={22} aria-hidden="true" />
        </div>
        <h2 className="mt-5 text-lg font-semibold text-foreground">
          This area is ready for live CaterPro data
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {role === "customer"
            ? "This section is ready for your live CaterPro data. No sample records are shown."
            : `The current API does not provide ${content.title.toLowerCase()} records, so no sample data or invented statistics are shown.`}
        </p>
      </section>
    </div>
  );
}
