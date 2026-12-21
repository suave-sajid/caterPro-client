import {
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import ContactForm from "@/components/contact/contact-form";

export const metadata = {
  title: "Contact CaterPro",
  description: "Contact CaterPro by email or phone, or find us in Chittagong.",
};

const contactDetails = [
  {
    icon: Mail,
    label: "Email",
    value: "admin@caterpro.com",
    href: "mailto:admin@caterpro.com",
    note: "Send us an email",
  },
  {
    icon: Phone,
    label: "Phone",
    value: "0111111111111",
    href: "tel:0111111111111",
    note: "Call CaterPro",
  },
  {
    icon: MapPin,
    label: "Location",
    value: "Chittagong",
    note: "Bangladesh",
  },
];

function ContactDetail({ icon: Icon, label, value, href, note }) {
  const content = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon size={19} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold uppercase tracking-[0.13em] text-muted-foreground">
          {label}
        </span>
        <span className="mt-1 block break-words text-sm font-semibold text-foreground">
          {value}
        </span>
        <span className="mt-1 block text-xs text-muted-foreground">{note}</span>
      </span>
    </>
  );

  return href ? (
    <a
      href={href}
      className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {content}
    </a>
  ) : (
    <div className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5">
      {content}
    </div>
  );
}

export default function ContactPage() {
  return (
    <main className="bg-background">
      <section className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-18 lg:px-12 lg:py-20">
        <header className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <MessageCircle
              size={13}
              aria-hidden="true"
              className="text-amber-700 dark:text-amber-300"
            />
            Contact CaterPro
          </p>
          <h1 className="mt-6 font-serif text-[clamp(2.5rem,5.5vw,4.5rem)] font-medium leading-[1.04] tracking-[-0.06em] text-foreground">
            Let&apos;s talk about
            <span className="mt-1 block font-normal italic text-emerald-800 dark:text-amber-300">
              your next gathering.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
            Reach out with a question about catering packages or event requests.
            You can contact us directly using the details below.
          </p>
        </header>

        <div className="mt-10 grid gap-8 lg:mt-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10">
          <section aria-labelledby="contact-details-heading">
            <div className="mb-5">
              <h2
                id="contact-details-heading"
                className="font-serif text-2xl font-medium tracking-[-0.04em] text-foreground"
              >
                Contact details
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Choose the option that works best for you.
              </p>
            </div>
            <div className="space-y-3">
              {contactDetails.map((detail) => (
                <ContactDetail key={detail.label} {...detail} />
              ))}
            </div>
            <div className="mt-5 rounded-2xl bg-emerald-950 p-6 text-[#f7f2e7] sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-amber-200">
                Prefer email?
              </p>
              <p className="mt-3 font-serif text-xl leading-snug">
                Tell us what you&apos;re planning.
              </p>
              <a
                href="mailto:admin@caterpro.com"
                className="mt-5 inline-flex min-h-11 items-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-emerald-950 transition-colors hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
              >
                Email CaterPro
              </a>
            </div>
          </section>

          <ContactForm />
        </div>
      </section>
    </main>
  );
}
