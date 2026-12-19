"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const photo =
  "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1400&q=85";

export default function CateringPartnerCta() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="catering-partner-heading"
      className="overflow-hidden bg-emerald-950 text-white"
    >
      <div className="mx-auto grid max-w-[1440px] lg:min-h-[540px] lg:grid-cols-[1.02fr_0.98fr]">
        <motion.div
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.5 }}
          className="flex flex-col justify-center px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24"
        >
          <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-amber-300/30 bg-white/5 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-200">
            <Sparkles size={13} aria-hidden="true" />
            For catering professionals
          </span>
          <h2
            id="catering-partner-heading"
            className="max-w-[620px] font-serif text-3xl font-medium leading-[1.08] tracking-[-0.05em] sm:text-4xl lg:text-[52px]"
          >
            Grow Your Catering Business with{" "}
            <span className="text-amber-300">CaterPro</span>
          </h2>
          <p className="mt-5 max-w-xl text-sm leading-6 text-white/75 sm:text-base sm:leading-7">
            Showcase your catering packages, reach more customers, and manage
            your bookings from one platform.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/register"
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-amber-300 px-6 text-sm font-semibold text-emerald-950 transition-colors hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            >
              Become a Catering Partner
              <ArrowUpRight
                size={16}
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
            <Link
              href="/packages"
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/30 px-6 text-sm font-semibold text-white transition-colors hover:border-amber-200/70 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            >
              Explore Packages
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>

          <p className="mt-5 max-w-lg text-xs leading-5 text-white/60">
            Partner applications are reviewed by an admin. Manager access is
            granted only after approval.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 1.015 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.65 }}
          className="relative min-h-[280px] overflow-hidden bg-emerald-900 sm:min-h-[380px] lg:min-h-full"
        >
          <div
            role="img"
            aria-label="An outdoor catered celebration with a beautifully arranged table"
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${photo}")` }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/45 via-emerald-950/10 to-transparent lg:from-emerald-950/65" />
          <span className="absolute bottom-5 left-5 rounded-full border border-white/35 bg-emerald-950/35 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-sm sm:bottom-7 sm:left-7">
            Good food brings us together
          </span>
        </motion.div>
      </div>
    </section>
  );
}
