"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  ChefHat,
  LoaderCircle,
  Send,
  Sparkles,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";

const welcomeMessage = {
  role: "assistant",
  content: "Hi, I’m CaterPro Assistant. Tell me about your event and I’ll help you explore packages, menus, booking, and payment.",
};

function formatBdt(amount) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(amount);
}

function RecommendationCard({ recommendation }) {
  return (
    <article className="rounded-2xl border border-primary/20 bg-background p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-foreground">{recommendation.name}</h3>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {recommendation.description}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          Min. {recommendation.minimumGuestCount} guests
        </span>
      </div>

      <dl className="mt-4 grid gap-3 border-t border-border pt-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Price per person</dt>
          <dd className="mt-0.5 font-semibold text-foreground">
            {formatBdt(recommendation.pricePerPerson)}
          </dd>
        </div>
        {recommendation.estimatedTotal !== null && (
          <div>
            <dt className="text-muted-foreground">Estimated package total</dt>
            <dd className="mt-0.5 font-semibold text-foreground">
              {formatBdt(recommendation.estimatedTotal)}
            </dd>
          </div>
        )}
      </dl>

      {recommendation.menuItems.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Menu ideas from this package
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {recommendation.menuItems.map((item) => (
              <li
                key={item.id}
                className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground"
              >
                {item.name} · {item.foodCategory}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Link
        href={`/packages/${encodeURIComponent(recommendation.id)}`}
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        View package
      </Link>
    </article>
  );
}

function AssistantMessage({ message }) {
  const isAssistant = message.role === "assistant";

  return (
    <div className={`flex gap-3 ${isAssistant ? "" : "flex-row-reverse"}`}>
      <span
        aria-hidden="true"
        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
          isAssistant
            ? "bg-primary/10 text-primary"
            : "bg-secondary text-secondary-foreground"
        }`}
      >
        {isAssistant ? <Bot size={18} /> : <span className="text-xs font-bold">You</span>}
      </span>
      <div
        className={`min-w-0 max-w-[88%] space-y-3 ${
          isAssistant ? "" : "text-right"
        }`}
      >
        <p
          className={`whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
            isAssistant
              ? "rounded-tl-sm bg-secondary text-secondary-foreground"
              : "rounded-tr-sm bg-primary text-primary-foreground"
          }`}
        >
          {message.content}
        </p>
        {isAssistant && message.recommendations?.length > 0 && (
          <div className="space-y-3 text-left">
            {message.recommendations.map((recommendation) => (
              <RecommendationCard
                key={recommendation.id}
                recommendation={recommendation}
              />
            ))}
            <p className="text-xs leading-5 text-muted-foreground">
              Totals use the current listed price per person × guest count. Confirm event-date availability with the catering manager.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AssistantChat() {
  const [messages, setMessages] = useState([welcomeMessage]);
  const [eventType, setEventType] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [budget, setBudget] = useState("");
  const [foodPreferences, setFoodPreferences] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const bottomRef = useRef(null);
  const busy = status === "sending";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy, error]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    const text = message.trim();
    const details = {
      eventType: eventType.trim(),
      guestCount: guestCount === "" ? undefined : Number(guestCount),
      budget: budget === "" ? undefined : Number(budget),
      foodPreferences: foodPreferences.trim(),
    };
    const detailsText = [
      details.eventType && `Event type: ${details.eventType}`,
      details.guestCount !== undefined && `Estimated guests: ${details.guestCount}`,
      details.budget !== undefined && `Budget (BDT): ${details.budget}`,
      details.foodPreferences && `Food preferences: ${details.foodPreferences}`,
    ].filter(Boolean);
    if (!text && detailsText.length === 0) return;

    const userMessage = [...detailsText, text].filter(Boolean).join("\n");
    const nextMessages = [...messages, { role: "user", content: userMessage }].slice(-12);
    setMessages(nextMessages);
    setError("");
    setStatus("sending");

    try {
      const eventDetails = {
        ...(details.eventType ? { eventType: details.eventType } : {}),
        ...(details.guestCount !== undefined ? { guestCount: details.guestCount } : {}),
        ...(details.budget !== undefined ? { budget: details.budget } : {}),
        ...(details.foodPreferences ? { foodPreferences: details.foodPreferences } : {}),
      };
      const response = await apiRequest("/assistant/chat", {
        method: "POST",
        body: {
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
          eventDetails,
        },
      });

      if (
        typeof response?.reply !== "string"
        || !Array.isArray(response.recommendations)
      ) {
        throw new Error("The assistant returned an unexpected response. Please try again.");
      }

      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: response.reply,
          recommendations: response.recommendations,
        },
      ]);
      setMessage("");
      setStatus("idle");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "We couldn’t reach CaterPro Assistant. Please try again.",
      );
      setStatus("error");
    }
  }

  return (
    <main className="min-h-[calc(100vh-76px)] bg-muted/30 px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <Sparkles size={25} aria-hidden="true" />
          </span>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Your event, thoughtfully catered
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            CaterPro Assistant
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Share your event details, guest count, budget, and food preferences. I’ll compare them with currently published CaterPro packages.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section
            aria-label="Chat with CaterPro Assistant"
            className="flex min-h-[620px] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
          >
            <div className="flex items-center gap-3 border-b border-border px-5 py-4">
              <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <ChefHat size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-semibold text-card-foreground">CaterPro Assistant</h2>
                <p className="text-xs text-muted-foreground">Package guidance based on live listings</p>
              </div>
            </div>

            <div
              aria-live="polite"
              className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6"
            >
              {messages.map((chatMessage, index) => (
                <AssistantMessage
                  key={`${chatMessage.role}-${index}`}
                  message={chatMessage}
                />
              ))}
              {busy && (
                <div role="status" className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
                  </span>
                  CaterPro Assistant is checking the package listings…
                </div>
              )}
              {error && (
                <p role="alert" className="ml-12 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {error}
                </p>
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSubmit} className="border-t border-border bg-background p-4 sm:p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
                  Event type
                  <input
                    value={eventType}
                    onChange={(event) => setEventType(event.target.value)}
                    maxLength={80}
                    placeholder="Birthday, wedding, corporate…"
                    className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
                  Estimated guests
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    step="1"
                    value={guestCount}
                    onChange={(event) => setGuestCount(event.target.value)}
                    placeholder="e.g. 80"
                    className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
                  Budget (BDT)
                  <input
                    type="number"
                    min="0"
                    max="1000000000"
                    step="any"
                    value={budget}
                    onChange={(event) => setBudget(event.target.value)}
                    placeholder="e.g. 40000"
                    className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
                  Food preferences
                  <input
                    value={foodPreferences}
                    onChange={(event) => setFoodPreferences(event.target.value)}
                    maxLength={500}
                    placeholder="Vegetarian, spicy, allergy notes…"
                    className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </label>
              </div>

              <label className="sr-only" htmlFor="assistant-message">
                Ask CaterPro Assistant a question
              </label>
              <div className="mt-4 flex items-end gap-2 rounded-2xl border border-input bg-card p-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                <textarea
                  id="assistant-message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={2000}
                  rows={2}
                  placeholder="Ask about packages, menus, booking, or payment…"
                  className="max-h-32 min-h-12 flex-1 resize-y bg-transparent px-2 py-2 text-sm leading-6 text-foreground outline-none placeholder:text-muted-foreground"
                />
                <button
                  type="submit"
                  disabled={busy || (!message.trim() && !eventType.trim() && !guestCount && !budget && !foodPreferences.trim())}
                  aria-label="Send message"
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy ? (
                    <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Send size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Package details come from current listings. Event-date availability must be confirmed with the catering manager.
              </p>
            </form>
          </section>

          <aside className="space-y-4">
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <h2 className="font-semibold text-card-foreground">What can I help with?</h2>
              <ul className="mt-4 space-y-3 text-sm leading-5 text-muted-foreground">
                <li>Compare packages with your guest count and budget</li>
                <li>Explore menu items and food combinations</li>
                <li>Understand booking and payment steps</li>
                <li>Learn about CaterPro’s catering services</li>
              </ul>
            </div>
            <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <h2 className="font-semibold text-card-foreground">Browse packages directly</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Explore published menus, per-person pricing, and package details.
              </p>
              <Link
                href="/packages"
                className="mt-4 inline-flex rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                View catering services
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
