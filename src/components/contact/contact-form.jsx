"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

export default function ContactForm() {
  const [notice, setNotice] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    setNotice(
      "This form is a preview and did not send your message. Please email admin@caterpro.com.",
    );
  }

  return (
    <section
      aria-labelledby="contact-form-heading"
      className="rounded-3xl border border-border bg-card p-5 shadow-[0_12px_40px_rgba(29,48,36,0.06)] sm:p-8 lg:p-9"
    >
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-amber-800 dark:text-amber-300">
          Send a note
        </p>
        <h2
          id="contact-form-heading"
          className="mt-2 font-serif text-2xl font-medium tracking-[-0.04em] text-foreground sm:text-3xl"
        >
          We&apos;d love to hear from you.
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          This form is a visual preview and is not connected to message
          submission. For now, please contact us by email or phone.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Your name</span>
            <input
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Name"
              required
              className="min-h-12 w-full rounded-xl border border-input bg-background px-4 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Email address</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              className="min-h-12 w-full rounded-xl border border-input bg-background px-4 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </label>
        </div>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-foreground">Subject</span>
          <input
            type="text"
            name="subject"
            placeholder="How can we help?"
            required
            className="min-h-12 w-full rounded-xl border border-input bg-background px-4 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-foreground">Message</span>
          <textarea
            name="message"
            rows={5}
            placeholder="Share a few details..."
            required
            className="w-full resize-y rounded-xl border border-input bg-background px-4 py-3 text-sm leading-6 text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        </label>
        <button
          type="submit"
          className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-auto"
        >
          Send a message
          <ArrowRight
            size={16}
            aria-hidden="true"
            className="transition-transform group-hover:translate-x-0.5"
          />
        </button>
        <p aria-live="polite" role="status" className="min-h-5 text-sm text-muted-foreground">
          {notice}
        </p>
      </form>
    </section>
  );
}
