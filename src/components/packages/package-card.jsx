"use client";

import Link from "next/link";
import { ImageOff, UsersRound } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const bdtFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

function getImageUrl(images) {
  if (!Array.isArray(images)) return null;

  const image = images.find((value) => typeof value === "string" && value);
  if (!image) return null;

  try {
    const url = new URL(image);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export default function PackageCard({
  cateringPackage,
  categoryName,
  index = 0,
  packageBasePath = "/packages",
  returnQuery = "",
}) {
  const shouldReduceMotion = useReducedMotion();
  const imageUrl = getImageUrl(cateringPackage.images);
  const packageId = String(cateringPackage._id);
  const price = Number(cateringPackage.pricePerPerson);
  const minimumGuests = Number(cateringPackage.minimumGuestCount);
  const detailsHref = `${packageBasePath}/${encodeURIComponent(packageId)}${
    returnQuery ? `?${returnQuery}` : ""
  }`;

  return (
    <motion.article
      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.45,
        delay: shouldReduceMotion ? 0 : index * 0.07,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={shouldReduceMotion ? undefined : { y: -4 }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_30px_rgba(29,48,36,0.045)] transition-shadow hover:shadow-[0_18px_40px_rgba(29,48,36,0.12)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
        {imageUrl ? (
          <div
            role="img"
            aria-label={`${cateringPackage.name} package`}
            className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
            style={{ backgroundImage: `url("${imageUrl}")` }}
          />
        ) : (
          <div
            role="img"
            aria-label={`No image available for ${cateringPackage.name}`}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_top_right,var(--color-accent),transparent_65%),linear-gradient(145deg,var(--color-secondary),var(--color-background))] text-muted-foreground"
          >
            <ImageOff size={25} strokeWidth={1.5} aria-hidden="true" />
            <span className="text-xs font-medium">Image unavailable</span>
          </div>
        )}
        <span className="absolute left-4 top-4 rounded-full border border-white/40 bg-background/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground shadow-sm backdrop-blur-sm">
          {categoryName || "Category unavailable"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="font-serif text-[22px] font-medium leading-tight tracking-[-0.035em] text-card-foreground">
          {cateringPackage.name}
        </h3>
        <p className="mt-2 line-clamp-2 min-h-10 text-[13px] leading-5 text-muted-foreground">
          {cateringPackage.description}
        </p>

        <div className="mt-5 flex items-end justify-between gap-3 border-t border-border pt-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.13em] text-muted-foreground">
              Price per person
            </p>
            <p className="mt-1 text-[19px] font-semibold tracking-[-0.035em] text-foreground">
              {Number.isFinite(price)
                ? bdtFormatter.format(price)
                : "Price unavailable"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 pb-0.5 text-xs text-muted-foreground">
            <UsersRound size={15} aria-hidden="true" />
            <span>
              {Number.isFinite(minimumGuests)
                ? `Min. ${minimumGuests.toLocaleString("en-BD")} guests`
                : "Guest minimum unavailable"}
            </span>
          </div>
        </div>

        <Link
          href={detailsHref}
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full border border-border text-sm font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          View Details
        </Link>
      </div>
    </motion.article>
  );
}
