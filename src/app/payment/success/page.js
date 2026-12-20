import Link from "next/link";

export default function PaymentSuccessPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-xl rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200 sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
          Checkout complete
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
          We&apos;re verifying your payment
        </h1>
        <p className="mt-4 leading-7 text-slate-600">
          Stripe has returned you to CaterPro. Your booking will show as paid
          after Stripe confirms the payment through its secure webhook. This may
          take a short time.
        </p>
        <Link
          href="/dashboard/customer/bookings"
          className="mt-8 inline-flex rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-700"
        >
          View my bookings
        </Link>
      </section>
    </main>
  );
}
