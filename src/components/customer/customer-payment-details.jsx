"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CreditCard, ReceiptText } from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiRequest } from "@/lib/api-client";
import {
  formatPaymentAmount,
  formatPaymentDate,
  formatPaymentReference,
  PaymentDetailsError,
  PaymentDetailsNotFound,
  PaymentDetailsSkeleton,
  PaymentRecordStatusBadge,
  PaymentBookingSummary,
} from "./customer-payment-components";
import { isPaymentRecord, PAYMENT_ID_PATTERN } from "./customer-payment-utils";

export default function CustomerPaymentDetails({ paymentId }) {
  const router = useRouter();
  const [retryCount, setRetryCount] = useState(0);
  const [loadResult, setLoadResult] = useState({
    key: "",
    status: PAYMENT_ID_PATTERN.test(paymentId) ? "loading" : "notFound",
  });
  const requestKey = `${paymentId}:${retryCount}`;
  const currentResult = loadResult.key === requestKey
    ? loadResult
    : { status: PAYMENT_ID_PATTERN.test(paymentId) ? "loading" : "notFound" };

  useEffect(() => {
    if (!PAYMENT_ID_PATTERN.test(paymentId)) return undefined;
    const controller = new AbortController();

    async function loadPayment() {
      try {
        const result = await apiRequest(
          `/customers/payments/${encodeURIComponent(paymentId)}`,
          { authenticated: true, signal: controller.signal },
        );
        if (
          !isPaymentRecord(result)
          || result.paymentId.toLowerCase() !== paymentId.toLowerCase()
        ) {
          throw new ApiError("The CaterPro API returned invalid payment details.");
        }
        setLoadResult({ key: requestKey, status: "success", data: result });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          toast.error("Your sign-in has expired. Please sign in again.");
          router.push(
            `/login?returnTo=${encodeURIComponent(`/dashboard/customer/payments/${paymentId}`)}`,
          );
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setLoadResult({ key: requestKey, status: "notFound" });
          return;
        }
        setLoadResult({
          key: requestKey,
          status: "error",
          message: error instanceof Error ? error.message : "Unable to load payment details.",
        });
      }
    }

    loadPayment();
    return () => controller.abort();
  }, [paymentId, requestKey, router]);

  if (currentResult.status === "notFound") {
    return <PaymentDetailsNotFound />;
  }
  if (currentResult.status === "error") {
    return (
      <PaymentDetailsError
        message={currentResult.message}
        onRetry={() => setRetryCount((count) => count + 1)}
      />
    );
  }
  if (currentResult.status !== "success") {
    return <PaymentDetailsSkeleton />;
  }

  const payment = currentResult.data;

  return (
    <div className="space-y-6 sm:space-y-7">
      <header className="space-y-4">
        <Link
          href="/dashboard/customer/payments"
          className="inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to payment history
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Payment details
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Payment record
            </h1>
            <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
              Payment ID: {payment.paymentId}
            </p>
          </div>
          <PaymentRecordStatusBadge status={payment.paymentStatus} />
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <section
          className="rounded-2xl border border-border/75 bg-card p-5 shadow-sm sm:p-6"
          aria-labelledby="payment-information-title"
        >
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/8 text-primary">
              <CreditCard size={17} aria-hidden="true" />
            </span>
            <h2 id="payment-information-title" className="text-base font-semibold text-foreground">
              Payment information
            </h2>
          </div>
          <dl className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Payment amount</dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                {formatPaymentAmount(payment.amount, payment.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Payment date</dt>
              <dd className="mt-1 text-sm font-semibold text-foreground">
                {formatPaymentDate(payment.paymentDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Payment method</dt>
              <dd className="mt-1 break-words text-sm font-medium text-foreground">
                {payment.paymentMethod || "Not recorded"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Payment status</dt>
              <dd className="mt-1">
                <PaymentRecordStatusBadge status={payment.paymentStatus} />
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted-foreground">Transaction reference</dt>
              <dd
                className="mt-1 break-all font-mono text-sm text-foreground"
                aria-label={payment.transactionId
                  ? `Transaction reference ${payment.transactionId}`
                  : "Transaction reference not recorded"}
              >
                {formatPaymentReference(payment.transactionId)}
              </dd>
            </div>
          </dl>
          <p className="mt-5 flex items-start gap-2 border-t border-border/60 pt-4 text-xs leading-5 text-muted-foreground">
            <ReceiptText size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            Payment status is provided by CaterPro&apos;s verified payment records. A checkout redirect alone does not confirm payment.
          </p>
        </section>

        <PaymentBookingSummary booking={payment.booking} bookingId={payment.bookingId} />
      </div>
    </div>
  );
}
