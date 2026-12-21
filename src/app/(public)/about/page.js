import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck,
  Compass,
  Utensils,
} from "lucide-react";

export const metadata = {
  title: "About CaterPro",
  description:
    "Learn how CaterPro helps people explore catering packages and plan their events.",
};

const eventPhoto =
  "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1800&q=85";

const waysCaterProHelps = [
  {
    icon: Compass,
    title: "Explore catering options",
    description:
      "Browse packages by occasion, compare menus, and review pricing before choosing what fits your gathering.",
  },
  {
    icon: CalendarCheck,
    title: "Send a booking request",
    description:
      "Share the event details with a catering manager and keep the request connected to the package you selected.",
  },
  {
    icon: Utensils,
    title: "Manage packages and events",
    description:
      "Catering managers can present their menus and review booking requests from their CaterPro dashboard.",
  },
];

export default function AboutPage() {
  return (
    <main className="overflow-hidden">
      <section className="relative bg-background">
        <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-14 sm:px-8 sm:py-18 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14 lg:px-12 lg:py-20">
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-amber-600 dark:bg-amber-300" />
              About CaterPro
            </p>
            <h1 className="mt-7 max-w-2xl font-serif text-[clamp(2.7rem,6vw,5rem)] font-medium leading-[1.02] tracking-[-0.06em] text-foreground">
              Good food brings us
              <span className="mt-1 block font-normal italic text-emerald-800 dark:text-amber-300">
                together.
              </span>
            </h1>
            <p className="mt-7 max-w-xl text-[15px] leading-7 text-muted-foreground sm:text-base sm:leading-8">
              CaterPro helps people explore catering packages, compare menus
              and prices, and send booking requests for their events. Catering
              managers can present their offerings and keep event requests
              organized in one place.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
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
              <Link
                href="/contact"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-border px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Get in touch
              </Link>
            </div>
          </div>

          <div className="relative min-h-[330px] overflow-hidden rounded-[1.75rem] bg-emerald-950 sm:min-h-[440px] lg:min-h-[510px]">
            <div
              role="img"
              aria-label="A dinner table prepared for a celebration"
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url("${eventPhoto}")` }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-emerald-950/55 via-transparent to-emerald-950/10"
            />
            <p className="absolute bottom-5 left-5 max-w-xs rounded-2xl border border-white/35 bg-background/95 px-4 py-3 font-serif text-lg leading-snug text-foreground shadow-lg backdrop-blur-sm sm:bottom-7 sm:left-7 sm:px-5 sm:py-4 sm:text-xl">
              A little easier to plan, a lot more meaningful to share.
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="how-caterpro-helps-heading"
        className="border-y border-border/70 bg-card"
      >
        <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-18 lg:px-12 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300">
              A simpler way to plan
            </p>
            <h2
              id="how-caterpro-helps-heading"
              className="mt-3 font-serif text-3xl font-medium tracking-[-0.045em] text-foreground sm:text-4xl"
            >
              From menu discovery to event requests
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">
              Find the details you need to make a thoughtful choice, then
              connect with the catering manager about your event.
            </p>
          </div>

          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {waysCaterProHelps.map(({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                className="rounded-2xl border border-border bg-background p-6 sm:p-7"
              >
                <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-amber-800 dark:text-amber-300">
                  0{index + 1}
                </p>
                <h3 className="mt-2 font-serif text-xl font-medium tracking-[-0.03em] text-foreground">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-background">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 py-12 sm:px-8 sm:py-16 md:flex-row md:items-center md:justify-between lg:px-12">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-300">
              Your next gathering starts here
            </p>
            <h2 className="mt-2 font-serif text-2xl font-medium tracking-[-0.04em] text-foreground sm:text-3xl">
              Find a menu that brings everyone to the table.
            </h2>
          </div>
          <Link
            href="/packages"
            className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Browse packages
          </Link>
        </div>
      </section>
    </main>
  );
}
