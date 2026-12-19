"use client";

import {
  BadgeCheck,
  ClipboardList,
  PartyPopper,
  Search,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const steps = [
  {
    number: "01",
    title: "Explore Packages",
    description: "Browse catering packages and menus.",
    icon: Search,
  },
  {
    number: "02",
    title: "Submit Your Request",
    description:
      "Provide event date, location, guest count and requirements.",
    icon: ClipboardList,
  },
  {
    number: "03",
    title: "Get Confirmation",
    description: "Catering manager reviews and accepts your booking.",
    icon: BadgeCheck,
  },
  {
    number: "04",
    title: "Enjoy Your Event",
    description: "Receive catering service and pay after completion.",
    icon: PartyPopper,
  },
];

export default function HowCaterProWorks() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="how-caterpro-works-heading"
      className="overflow-hidden bg-background"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="mx-auto mb-12 max-w-2xl text-center sm:mb-16">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800 dark:text-amber-300">
            A thoughtful process, from start to finish
          </p>
          <h2
            id="how-caterpro-works-heading"
            className="mt-3 font-serif text-3xl font-medium tracking-[-0.05em] text-foreground sm:text-4xl lg:text-[44px]"
          >
            How CaterPro Works
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
            Four simple steps bring your celebration from the first menu
            search to the final, memorable moment.
          </p>
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute bottom-8 left-8 top-8 w-px bg-border sm:hidden"
          />
          <div
            aria-hidden="true"
            className="absolute left-[12.5%] right-[12.5%] top-8 hidden h-px bg-border lg:block"
          />

          <ol className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-0">
            {steps.map(({ number, title, description, icon: Icon }, index) => (
              <motion.li
                key={number}
                initial={{
                  opacity: 0,
                  y: shouldReduceMotion ? 0 : 14,
                }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.45,
                  delay: shouldReduceMotion ? 0 : index * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                className="relative min-w-0 pl-[92px] sm:pl-0 lg:px-2"
              >
                <div className="absolute left-0 top-0 flex size-[68px] items-center justify-center rounded-2xl border border-border bg-card text-primary shadow-[0_8px_24px_rgba(29,48,36,0.07)] sm:static sm:mx-auto sm:mb-6">
                  <Icon size={25} strokeWidth={1.6} aria-hidden="true" />
                  <span className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full border-2 border-background bg-primary text-[9px] font-bold tracking-wide text-primary-foreground">
                    {number}
                  </span>
                </div>

                <div className="min-h-[68px] sm:min-h-0 sm:text-center">
                  <h3 className="font-serif text-xl font-medium tracking-[-0.03em] text-foreground sm:text-[22px]">
                    {title}
                  </h3>
                  <p className="mt-2 max-w-xs text-[13px] leading-6 text-muted-foreground sm:mx-auto sm:text-sm">
                    {description}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
