"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquareQuote, RefreshCw, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { ApiError, apiRequest } from "@/lib/api-client";

const RATING_OPTIONS = [1, 2, 3, 4, 5];

function isReview(value, bookingId) {
  return value !== null
    && typeof value === "object"
    && typeof value.id === "string"
    && value.bookingId === bookingId
    && Number.isInteger(value.rating)
    && value.rating >= 1
    && value.rating <= 5
    && typeof value.comment === "string"
    && typeof value.customerName === "string"
    && typeof value.packageName === "string"
    && typeof value.isHidden === "boolean";
}

function ReviewStars({ rating, label }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={label || `${rating} out of 5 stars`}>
      {RATING_OPTIONS.map((value) => (
        <Star
          key={value}
          size={16}
          aria-hidden="true"
          className={value <= rating
            ? "fill-amber-400 text-amber-500"
            : "text-muted-foreground/30"}
        />
      ))}
    </span>
  );
}

function ReviewSkeleton() {
  return (
    <section
      aria-label="Loading booking review"
      aria-busy="true"
      className="rounded-2xl border border-border/75 bg-card p-5 shadow-sm sm:p-6"
    >
      <div className="h-5 w-44 animate-pulse rounded bg-muted" />
      <div className="mt-4 h-10 animate-pulse rounded-xl bg-muted/70" />
      <div className="mt-3 h-24 animate-pulse rounded-xl bg-muted/70" />
    </section>
  );
}

export default function CustomerReviewForm({ bookingId, bookingStatus }) {
  const router = useRouter();
  const submitInFlightRef = useRef(false);
  const [retryCount, setRetryCount] = useState(0);
  const [loadState, setLoadState] = useState({ status: "loading", error: "" });
  const [review, setReview] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (bookingStatus !== "completed") return undefined;
    const controller = new AbortController();

    async function loadReview() {
      try {
        const result = await apiRequest(
          `/reviews/booking/${encodeURIComponent(bookingId)}`,
          { authenticated: true, signal: controller.signal },
        );
        if (result !== null && !isReview(result, bookingId)) {
          throw new ApiError("The CaterPro API returned invalid review data.");
        }
        setReview(result);
        setRating(result?.rating || 0);
        setComment(result?.comment || "");
        setLoadState({ status: result ? "success" : "empty", error: "" });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          toast.error("Your sign-in has expired. Please sign in again.");
          router.push(
            `/login?returnTo=${encodeURIComponent(`/dashboard/customer/bookings/${bookingId}`)}`,
          );
          return;
        }
        setLoadState({
          status: "error",
          error: error instanceof Error ? error.message : "Unable to load your review.",
        });
      }
    }

    loadReview();
    return () => controller.abort();
  }, [bookingId, bookingStatus, retryCount, router]);

  if (bookingStatus !== "completed") return null;
  if (loadState.status === "loading") return <ReviewSkeleton />;

  function retryLoading() {
    setLoadState({ status: "loading", error: "" });
    setRetryCount((current) => current + 1);
  }

  function beginEditing() {
    setRating(review?.rating || 0);
    setComment(review?.comment || "");
    setErrors({});
    setIsEditing(true);
  }

  function cancelEditing() {
    setRating(review?.rating || 0);
    setComment(review?.comment || "");
    setErrors({});
    setIsEditing(false);
  }

  async function saveReview(event) {
    event.preventDefault();
    if (submitInFlightRef.current) return;
    const nextErrors = {};
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      nextErrors.rating = "Choose a rating from 1 to 5 stars.";
    }
    const normalizedComment = comment.trim();
    if (normalizedComment.length < 3) {
      nextErrors.comment = "Write at least 3 characters about your experience.";
    } else if (normalizedComment.length > 2000) {
      nextErrors.comment = "Review comments must be 2,000 characters or fewer.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    submitInFlightRef.current = true;
    setIsSubmitting(true);
    try {
      const body = review
        ? { rating, comment: normalizedComment }
        : { bookingId, rating, comment: normalizedComment };
      const result = await apiRequest(
        review ? `/reviews/${encodeURIComponent(review.id)}` : "/reviews",
        {
          method: review ? "PATCH" : "POST",
          authenticated: true,
          body,
        },
      );
      if (!isReview(result, bookingId)) {
        throw new ApiError("The CaterPro API returned invalid review data.");
      }
      setReview(result);
      setRating(result.rating);
      setComment(result.comment);
      setIsEditing(false);
      setLoadState({ status: "success", error: "" });
      toast.success(review ? "Your review has been updated." : "Thank you for sharing your review.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Your sign-in has expired. Please sign in again.");
        router.push(
          `/login?returnTo=${encodeURIComponent(`/dashboard/customer/bookings/${bookingId}`)}`,
        );
        return;
      }
      toast.error(error instanceof Error ? error.message : "Unable to save your review.");
    } finally {
      submitInFlightRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function deleteReview() {
    if (!review || isDeleting) return;
    setIsDeleting(true);
    try {
      await apiRequest(`/reviews/${encodeURIComponent(review.id)}`, {
        method: "DELETE",
        authenticated: true,
      });
      setReview(null);
      setRating(0);
      setComment("");
      setIsEditing(false);
      setIsDeleteOpen(false);
      setLoadState({ status: "empty", error: "" });
      toast.success("Your review has been deleted.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Your sign-in has expired. Please sign in again.");
        router.push(
          `/login?returnTo=${encodeURIComponent(`/dashboard/customer/bookings/${bookingId}`)}`,
        );
        return;
      }
      toast.error(error instanceof Error ? error.message : "Unable to delete your review.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <section
        className="rounded-2xl border border-border/75 bg-card p-5 shadow-sm sm:p-6"
        aria-labelledby="booking-review-title"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <MessageSquareQuote size={17} className="text-primary" aria-hidden="true" />
              <h2 id="booking-review-title" className="text-base font-semibold text-foreground">
                Your review
              </h2>
            </div>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              Share feedback about your completed booking.
            </p>
          </div>
          {review && !isEditing && (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={beginEditing}>
                Edit review
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsDeleteOpen(true)}
                className="gap-1.5 text-destructive hover:text-destructive"
              >
                <Trash2 size={14} aria-hidden="true" />
                Delete
              </Button>
            </div>
          )}
        </div>

        {loadState.status === "error" ? (
          <div role="alert" className="mt-4 rounded-xl border border-destructive/25 bg-destructive/5 p-4">
            <p className="text-sm text-muted-foreground">{loadState.error}</p>
            <Button type="button" variant="outline" size="sm" onClick={retryLoading} className="mt-3 gap-2">
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : review && !isEditing ? (
          <div className="mt-5 rounded-xl bg-muted/35 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ReviewStars rating={review.rating} />
              {review.isHidden && (
                <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-900 dark:text-amber-200">
                  Hidden from public view
                </span>
              )}
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-foreground">
              {review.comment}
            </p>
          </div>
        ) : (
          <form onSubmit={saveReview} className="mt-5 space-y-4">
            {loadState.status === "empty" && (
              <p className="rounded-xl bg-muted/35 p-3 text-sm text-muted-foreground">
                You haven&apos;t reviewed this booking yet. Your feedback helps other customers.
              </p>
            )}
            <fieldset disabled={isSubmitting} className="min-w-0">
              <legend className="text-xs font-medium text-muted-foreground">
                Rating <span aria-hidden="true" className="text-destructive">*</span>
              </legend>
              <div className="mt-2 flex items-center gap-1">
                {RATING_OPTIONS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-label={`Rate ${value} out of 5 stars`}
                    aria-pressed={rating === value}
                    onClick={() => {
                      setRating(value);
                      setErrors((current) => ({ ...current, rating: "" }));
                    }}
                    className="flex size-10 items-center justify-center rounded-lg text-amber-500 transition-colors hover:bg-amber-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <Star
                      size={22}
                      aria-hidden="true"
                      className={value <= rating ? "fill-amber-400" : "text-muted-foreground/40"}
                    />
                  </button>
                ))}
                {rating > 0 && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    {rating} of 5
                  </span>
                )}
              </div>
              {errors.rating && (
                <p role="alert" className="mt-1 text-xs text-destructive">{errors.rating}</p>
              )}
            </fieldset>
            <div>
              <label htmlFor={`review-comment-${bookingId}`} className="text-xs font-medium text-muted-foreground">
                Comment
              </label>
              <textarea
                id={`review-comment-${bookingId}`}
                value={comment}
                onChange={(event) => {
                  setComment(event.target.value);
                  setErrors((current) => ({ ...current, comment: "" }));
                }}
                maxLength={2000}
                rows={4}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.comment)}
                aria-describedby={errors.comment ? `review-comment-error-${bookingId}` : undefined}
                placeholder="What did you enjoy about the catering experience?"
                className={`mt-1.5 min-h-28 w-full resize-y rounded-xl border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15 disabled:cursor-not-allowed disabled:bg-muted/50 ${
                  errors.comment ? "border-destructive" : "border-input"
                }`}
              />
              <div className="mt-1 flex justify-between gap-3">
                {errors.comment ? (
                  <p id={`review-comment-error-${bookingId}`} role="alert" className="text-xs text-destructive">
                    {errors.comment}
                  </p>
                ) : (
                  <span className="text-xs text-muted-foreground">3-2,000 characters</span>
                )}
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {comment.length}/2,000
                </span>
              </div>
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-border/70 pt-4 sm:flex-row sm:justify-end">
              {review && (
                <Button type="button" variant="outline" onClick={cancelEditing} disabled={isSubmitting}>
                  Cancel
                </Button>
              )}
              <Button type="submit" disabled={isSubmitting} className="gap-2">
                {isSubmitting && (
                  <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                )}
                {isSubmitting ? "Saving..." : review ? "Save changes" : "Submit review"}
              </Button>
            </div>
          </form>
        )}
      </section>

      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete your review?"
        description="This removes your review from the booking and public testimonials. You can submit another review later."
        confirmLabel="Delete review"
        pending={isDeleting}
        pendingLabel="Deleting..."
        destructive
        onOpenChange={setIsDeleteOpen}
        onConfirm={deleteReview}
      />
    </>
  );
}
