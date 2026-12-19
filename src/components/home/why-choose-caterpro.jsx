"use client";

import {
  BadgeCheck,
  CalendarCheck,
  CircleDollarSign,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const benefits = [
  {
    title: "Verified Catering Partners",
    description:
      "Discover catering partners reviewed by the CaterPro team.",
    icon: BadgeCheck,
  },
  {
    title: "Flexible Catering Packages",
    description:
      "Find menus and options that fit your occasion and guest list.",
    icon: PackageCheck,
  },
  {
    title: "Transparent Pricing",
    description:
      "Compare clear per-person prices as you plan your event.",
    icon: CircleDollarSign,
  },
  {
    title: "Easy Booking Management",
    description:
      "Keep your requests, confirmations and event details organized.",
    icon: CalendarCheck,
  },
  {
    title: "Secure Online Payments",
    description:
      "Complete your catering experience through a secure payment flow.",
    icon: ShieldCheck,
  },
];

const photo =
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=85";

export default function WhyChooseCaterPro() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="why-choose-caterpro-heading"
      className="overflow-hidden border-y border-border bg-background"
    >
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:px-12 lg:py-24">
        <motion.div
          initial={{ opacity: 0, x: shouldReduceMotion ? 0 : -18 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.55 }}
          className="relative min-h-[360px] overflow-hidden rounded-[1.75rem] bg-emerald-950 sm:min-h-[460px] lg:min-h-[570px]"
        >
          <div
            role="img"
            aria-label="A warmly lit dining room set for a catered celebration"
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${photo}")` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/60 via-transparent to-emerald-950/10" />
          <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/35 bg-emerald-950/40 p-5 text-white backdrop-blur-md sm:bottom-7 sm:left-7 sm:right-7 sm:p-6">
            <p className="font-serif text-2xl tracking-[-0.03em] sm:text-[28px]">
              Thoughtful service makes every moment feel special.
            </p>
            <div className="mt-4 h-px w-12 bg-amber-300" />
          </div>
        </motion.div>

        <div className="py-2 lg:py-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300">
            A better way to bring people together
          </p>
          <h2
            id="why-choose-caterpro-heading"
            className="mt-3 max-w-xl font-serif text-3xl font-medium leading-tight tracking-[-0.05em] text-foreground sm:text-4xl lg:text-[44px]"
          >
            Why Choose CaterPro?
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
            Plan with confidence, discover trusted catering options, and keep
            the details of your celebration in one considered place.
          </p>

          <ul className="mt-8 divide-y divide-border border-y border-border">
            {benefits.map(({ title, description, icon: Icon }, index) => (
              <motion.li
                key={title}
                initial={{
                  opacity: 0,
                  x: shouldReduceMotion ? 0 : 12,
                }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.4,
                  delay: shouldReduceMotion ? 0 : index * 0.06,
                }}
                className="flex items-start gap-4 py-4 sm:gap-5"
              >
                <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-700/10 text-amber-800 dark:bg-amber-300/10 dark:text-amber-300">
                  <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-foreground sm:text-[15px]">
                    {title}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-muted-foreground sm:text-[13px]">
                    {description}
                  </span>
                </span>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
