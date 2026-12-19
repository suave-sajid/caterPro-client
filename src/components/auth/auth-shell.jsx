"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";

const eventPhoto =
  "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1800&q=85";

function BrandMark() {
  return (
    <Link
      href="/"
      aria-label="CaterPro home"
      className="inline-flex items-center gap-2.5 text-white"
    >
      <span className="flex size-10 items-center justify-center rounded-full border border-white/30 bg-white/10">
        <svg
          aria-hidden="true"
          viewBox="0 0 32 32"
          fill="none"
          className="size-6"
        >
          <path
            d="M16 26V13m0 7c-5.7 0-9-3.1-9-8.5C12.8 11.5 16 14.5 16 20Zm0-3c0-5.1 3.2-8.1 9-8.5 0 5.4-3.3 8.5-9 8.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11 26h10"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="text-xl font-semibold tracking-[-0.06em]">
        Cater<span className="font-normal">Pro</span>
      </span>
    </Link>
  );
}

export default function AuthShell({ mode, children }) {
  const reduceMotion = useReducedMotion();
  const isRegister = mode === "register";

  return (
    <main className="grid min-h-screen place-items-center bg-[#f8f6ef] px-4 py-5 text-[#183a2d] sm:px-8 sm:py-8">
      <div className="mx-auto grid w-full min-w-0 max-w-[1120px] overflow-hidden rounded-[26px] border border-white/80 bg-[#fffdf8] shadow-[0_24px_70px_rgba(29,73,53,0.13)] lg:grid-cols-[1.04fr_0.96fr]">
        <section className="order-1 flex min-w-0 items-center justify-center px-5 py-7 sm:px-10 sm:py-9 lg:min-h-[700px] lg:px-12 lg:py-12">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: reduceMotion ? 0 : 0.08 }}
            className="w-full min-w-0 max-w-[420px]"
          >
            {children}
          </motion.div>
        </section>

        <section
          aria-label="CaterPro catering"
          className="relative isolate order-2 flex min-h-[250px] min-w-0 overflow-hidden bg-[#173d30] px-6 py-6 sm:min-h-[300px] sm:px-9 sm:py-8 lg:m-4 lg:min-h-[680px] lg:rounded-[20px] lg:px-9 lg:py-9"
        >
          <div
            role="img"
            aria-label="An elegant candlelit catering reception"
            className="absolute inset-0 -z-20 bg-cover bg-center"
            style={{
              backgroundImage: `url("${eventPhoto}")`,
            }}
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#0d2b21]/85 via-[#173d30]/55 to-[#122c21]/80" />
          <div className="absolute -bottom-28 -right-20 -z-10 size-80 rounded-full border border-[#dfbd70]/20" />
          <div className="absolute -bottom-16 -right-8 -z-10 size-56 rounded-full border border-[#dfbd70]/25" />

          <BrandMark />

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="mt-auto min-w-0 max-w-xl pb-1 pt-12 text-white lg:pb-8 lg:pt-0"
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#f0d998]">
              Gather beautifully
            </p>
            <h1 className="max-w-lg font-serif text-3xl leading-tight tracking-[-0.035em] sm:text-4xl">
              {isRegister
                ? "Make every gathering feel extraordinary."
                : "The right meal makes a moment memorable."}
            </h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-white/80">
              Discover thoughtful catering, trusted local talent, and menus
              made for the moments that bring people together.
            </p>
            <div className="mt-5 hidden items-center gap-3 text-sm text-white/90 sm:flex">
              <span className="flex -space-x-2" aria-hidden="true">
                <span className="size-8 rounded-full border-2 border-[#234536] bg-[#d49e72]" />
                <span className="size-8 rounded-full border-2 border-[#234536] bg-[#e7d5aa]" />
                <span className="size-8 rounded-full border-2 border-[#234536] bg-[#a8b7a0]" />
              </span>
              <span>
                <span className="font-semibold text-[#f0d998]">Made for</span>{" "}
                good company
              </span>
            </div>
          </motion.div>

          <p className="absolute bottom-5 right-6 hidden text-[11px] tracking-wide text-white/60 lg:block">
            CaterPro · Thoughtful food, beautifully served
          </p>
        </section>
      </div>
    </main>
  );
}
