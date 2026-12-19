"use client";

import Link from "next/link";
import { ArrowDown, ArrowUpRight, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const eventPhoto =
  "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1800&q=85";

export default function Hero() {
  const shouldReduceMotion = useReducedMotion();
  const riseIn = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: shouldReduceMotion ? 0 : 0.65,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  return (
    <section className="relative overflow-hidden bg-background">
      <motion.div
        initial="hidden"
        animate="visible"
        variants={{
          visible: {
            transition: {
              staggerChildren: shouldReduceMotion ? 0 : 0.12,
            },
          },
        }}
        className="mx-auto grid min-h-[calc(100svh-76px)] max-w-[1440px] items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12 lg:px-12 lg:py-14"
      >
        <div className="relative z-10 py-3 lg:py-8">
          <motion.div
            variants={riseIn}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.19em] text-muted-foreground"
          >
            <Sparkles
              size={13}
              aria-hidden="true"
              className="text-amber-700 dark:text-amber-300"
            />
            Thoughtfully made moments
          </motion.div>

          <motion.h1
            variants={riseIn}
            className="mt-7 max-w-[680px] break-words font-serif text-[clamp(2.5rem,6.1vw,5.75rem)] font-medium leading-[0.99] tracking-[-0.065em] text-foreground"
          >
            Exceptional Catering
            <span className="mt-1 block font-normal italic text-emerald-800 dark:text-amber-300">
              for every celebration.
            </span>
          </motion.h1>

          <motion.p
            variants={riseIn}
            className="mt-7 max-w-[490px] text-[15px] leading-7 text-muted-foreground sm:text-base sm:leading-8"
          >
            From intimate gatherings to once-in-a-lifetime occasions, CaterPro
            brings you trusted culinary partners and beautifully considered
            menus made to bring people together.
          </motion.p>

          <motion.div
            variants={riseIn}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Link
              href="/packages"
              className="group inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary/90"
            >
              Explore Catering Services
              <ArrowUpRight
                size={17}
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-14 items-center justify-center rounded-full border border-border px-7 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              Become a Catering Partner
            </Link>
          </motion.div>

          <motion.div
            variants={riseIn}
            className="mt-12 flex items-center gap-4 border-t border-border pt-6 sm:mt-14"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border text-foreground">
              <ArrowDown size={16} aria-hidden="true" />
            </span>
            <p className="text-xs leading-5 text-muted-foreground">
              Good food. Good company.
              <span className="block font-medium text-foreground">
                The beginning of something memorable.
              </span>
            </p>
          </motion.div>
        </div>

        <motion.div
          variants={riseIn}
          className="relative min-h-[390px] overflow-hidden rounded-[1.75rem] bg-emerald-950 sm:min-h-[500px] lg:min-h-[min(70vh,700px)]"
        >
          <div
            role="img"
            aria-label="An elegant candlelit dinner reception prepared for a celebration"
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url("${eventPhoto}")`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/45 via-transparent to-emerald-950/10" />
          <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full border border-white/30 bg-black/20 px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.17em] text-white backdrop-blur-sm sm:left-7 sm:top-7">
            <span className="size-1.5 rounded-full bg-amber-300" />
            Made for gathering
          </div>
          <div className="absolute bottom-5 right-5 max-w-[245px] rounded-2xl border border-white/45 bg-[var(--background)]/95 p-4 shadow-xl backdrop-blur-md sm:bottom-7 sm:right-7 sm:max-w-[270px] sm:p-5">
            <p className="font-serif text-[22px] leading-tight tracking-[-0.03em] text-foreground sm:text-2xl">
              Every detail, a little more special.
            </p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Beautiful tables, thoughtful menus, and the people who make it
              all feel effortless.
            </p>
            <div
              aria-hidden="true"
              className="mt-4 h-px w-12 bg-amber-600 dark:bg-amber-300"
            />
          </div>
        </motion.div>
      </motion.div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 top-1/3 hidden size-56 rounded-full border border-emerald-900/5 dark:border-white/5 lg:block"
      />
    </section>
  );
}
