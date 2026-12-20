"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, LoaderCircle, RefreshCw, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiError, apiRequest } from "@/lib/api-client";
import {
  isDisplayableProfileImage,
  MAX_PROFILE_IMAGE_PAYLOAD_LENGTH,
  resizeProfileImage,
  validateProfileImage,
} from "@/lib/profile-image";

const DATE_FORMATTER = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const PROFILE_FIELDS = ["name", "phoneNumber", "address"];

function isCustomerProfile(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.id === "string"
    && (value.name === null || typeof value.name === "string")
    && (value.email === null || typeof value.email === "string")
    && (value.image === null || typeof value.image === "string")
    && typeof value.phoneNumber === "string"
    && typeof value.address === "string"
    && (value.createdAt === null || typeof value.createdAt === "string")
    && (value.updatedAt === null || typeof value.updatedAt === "string");
}

function getProfileDraft(profile) {
  return {
    name: profile.name || "",
    phoneNumber: profile.phoneNumber || "",
    address: profile.address || "",
  };
}

function formatCreatedDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : DATE_FORMATTER.format(date);
}

function getInitials(name) {
  return (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase() || "?";
}

function ProfileAvatar({ image, name }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = isDisplayableProfileImage(image) && !imageFailed;

  return (
    <span
      role="img"
      aria-label={showImage ? `${name || "Customer"} profile photo` : `${name || "Customer"} profile initials`}
      className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-2xl font-semibold text-primary ring-4 ring-background sm:size-24"
    >
      {showImage ? (
        // Better Auth profile images can be hosted by OAuth providers.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          onError={() => setImageFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}

function ProfileField({
  id,
  label,
  value,
  onChange,
  error,
  readOnly = false,
  multiline = false,
  maxLength,
  placeholder,
}) {
  const fieldClassName = `mt-1.5 min-h-11 w-full rounded-xl border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15 ${
    error ? "border-destructive" : "border-input"
  } ${readOnly ? "cursor-not-allowed bg-muted/50 text-muted-foreground" : ""}`;

  return (
    <div>
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          name={id}
          value={value}
          onChange={onChange}
          readOnly={readOnly}
          maxLength={maxLength}
          rows={4}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${fieldClassName} resize-y`}
        />
      ) : (
        <input
          id={id}
          name={id}
          type="text"
          value={value}
          onChange={onChange}
          readOnly={readOnly}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={fieldClassName}
        />
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div aria-label="Loading customer profile" aria-busy="true" className="space-y-6">
      <div className="h-28 animate-pulse rounded-3xl bg-card" />
      <div className="h-[26rem] animate-pulse rounded-3xl bg-card" />
    </div>
  );
}

function ProfileLoadError({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 className="text-base font-semibold text-foreground">Profile couldn&apos;t load</h1>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{message}</p>
      </div>
      <Button type="button" variant="outline" onClick={onRetry} className="gap-2">
        <RefreshCw size={15} aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

export default function CustomerProfile() {
  const router = useRouter();
  const previewUrlRef = useRef(null);
  const saveInFlightRef = useRef(false);
  const imageInFlightRef = useRef(false);
  const [retryCount, setRetryCount] = useState(0);
  const [loadResult, setLoadResult] = useState({ key: "", status: "loading" });
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState({ name: "", phoneNumber: "", address: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingImage, setIsSavingImage] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [imageError, setImageError] = useState("");

  useEffect(() => () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const requestKey = String(retryCount);

    async function loadProfile() {
      try {
        const result = await apiRequest("/customers/profile", {
          authenticated: true,
          signal: controller.signal,
        });
        if (!isCustomerProfile(result)) {
          throw new ApiError("The CaterPro API returned invalid profile data.");
        }
        setProfile(result);
        setDraft(getProfileDraft(result));
        setFieldErrors({});
        setLoadResult({ key: requestKey, status: "success" });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          toast.error("Your sign-in has expired. Please sign in again.");
          router.push(
            `/login?returnTo=${encodeURIComponent("/dashboard/customer/profile")}`,
          );
          return;
        }
        setLoadResult({
          key: requestKey,
          status: "error",
          message: error instanceof Error ? error.message : "Unable to load your profile.",
        });
      }
    }

    loadProfile();
    return () => controller.abort();
  }, [retryCount, router]);

  const currentLoadResult = loadResult.key === String(retryCount)
    ? loadResult
    : { status: "loading" };

  function updateDraft(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  }

  function clearImageSelection() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setSelectedImage(null);
  }

  function handleImageSelection(event) {
    const file = event.target.files?.[0];
    setImageError("");
    if (!file) return;

    const validationError = validateProfileImage(file);
    if (validationError) {
      clearImageSelection();
      setRemoveImage(false);
      setImageError(validationError);
      event.target.value = "";
      return;
    }

    clearImageSelection();
    try {
      const previewUrl = URL.createObjectURL(file);
      previewUrlRef.current = previewUrl;
      setSelectedImage({ file, previewUrl });
      setRemoveImage(false);
    } catch (error) {
      setImageError(
        error instanceof Error ? error.message : "Unable to preview this image.",
      );
      event.target.value = "";
    }
  }

  function validateDraft() {
    const errors = {};
    const name = draft.name.trim();
    const phoneNumber = draft.phoneNumber.trim();
    const address = draft.address.trim();

    if (name.length < 2) {
      errors.name = "Enter a name with at least 2 characters.";
    } else if (name.length > 100) {
      errors.name = "Name must be 100 characters or fewer.";
    }
    if (phoneNumber.length > 32) {
      errors.phoneNumber = "Phone number must be 32 characters or fewer.";
    }
    if (address.length > 500) {
      errors.address = "Address must be 500 characters or fewer.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (
      saveInFlightRef.current
      || !profile
      || selectedImage
      || removeImage
      || !validateDraft()
    ) return;

    const normalized = {
      name: draft.name.trim(),
      phoneNumber: draft.phoneNumber.trim(),
      address: draft.address.trim(),
    };
    const changes = Object.fromEntries(
      PROFILE_FIELDS
        .filter((field) => normalized[field] !== (profile[field] || ""))
        .map((field) => [field, normalized[field]]),
    );
    if (Object.keys(changes).length === 0) {
      setIsEditing(false);
      return;
    }

    saveInFlightRef.current = true;
    setIsSaving(true);
    try {
      const result = await apiRequest("/customers/profile", {
        method: "PATCH",
        authenticated: true,
        body: changes,
      });
      if (!isCustomerProfile(result)) {
        throw new ApiError("The CaterPro API returned invalid profile data.");
      }
      setProfile(result);
      setDraft(getProfileDraft(result));
      setFieldErrors({});
      setIsEditing(false);
      toast.success("Your profile has been updated.");
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Your sign-in has expired. Please sign in again.");
        router.push(
          `/login?returnTo=${encodeURIComponent("/dashboard/customer/profile")}`,
        );
        return;
      }
      toast.error(error instanceof Error ? error.message : "Unable to save your profile.");
    } finally {
      saveInFlightRef.current = false;
      setIsSaving(false);
    }
  }

  async function saveProfileImage() {
    if (imageInFlightRef.current || !profile || (!selectedImage && !removeImage)) return;
    imageInFlightRef.current = true;
    setIsSavingImage(true);
    try {
      const image = selectedImage
        ? await resizeProfileImage(selectedImage.file)
        : null;
      if (image && image.length > MAX_PROFILE_IMAGE_PAYLOAD_LENGTH) {
        throw new Error("The resized image is too large to upload. Choose another image.");
      }
      const result = await apiRequest("/customers/profile/image", {
        method: "PATCH",
        authenticated: true,
        body: { image },
      });
      if (!isCustomerProfile(result)) {
        throw new ApiError("The CaterPro API returned invalid profile data.");
      }
      setProfile(result);
      setRemoveImage(false);
      setImageError("");
      clearImageSelection();
      toast.success(image ? "Your profile photo has been updated." : "Your profile photo has been removed.");
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Your sign-in has expired. Please sign in again.");
        router.push(
          `/login?returnTo=${encodeURIComponent("/dashboard/customer/profile")}`,
        );
        return;
      }
      const message = error instanceof Error
        ? error.message
        : "Unable to update your profile photo.";
      setImageError(message);
      toast.error(message);
    } finally {
      imageInFlightRef.current = false;
      setIsSavingImage(false);
    }
  }

  function cancelEditing() {
    setDraft(getProfileDraft(profile));
    setFieldErrors({});
    setImageError("");
    setRemoveImage(false);
    clearImageSelection();
    setIsEditing(false);
  }

  if (currentLoadResult.status === "loading") {
    return <ProfileSkeleton />;
  }
  if (currentLoadResult.status === "error") {
    return (
      <ProfileLoadError
        message={currentLoadResult.message}
        onRetry={() => setRetryCount((count) => count + 1)}
      />
    );
  }
  if (!profile) {
    return (
      <ProfileLoadError
        message="The customer profile is unavailable."
        onRetry={() => setRetryCount((count) => count + 1)}
      />
    );
  }

  const image = selectedImage?.previewUrl || (removeImage ? null : profile.image);
  const imageHasChange = Boolean(selectedImage || removeImage);

  return (
    <div className="space-y-6 sm:space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Customer workspace
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            My profile
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Keep your contact information up to date for your CaterPro bookings.
          </p>
        </div>
        <Link
          href="/dashboard/customer"
          className="inline-flex min-h-10 items-center gap-2 self-start rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
        >
          <UserRound size={15} aria-hidden="true" />
          Dashboard
        </Link>
      </header>

      <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-5 border-b border-border/70 pb-5 sm:flex-row sm:items-center">
          <div className="relative w-fit">
            <ProfileAvatar
              key={`${image || "no-image"}:${profile.name || ""}`}
              image={image}
              name={profile.name}
            />
            {isEditing && (
              <span className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground">
                <Camera size={14} aria-hidden="true" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-semibold text-foreground">
              {profile.name || "CaterPro customer"}
            </h2>
            <p className="mt-1 truncate text-sm text-muted-foreground">
              {profile.email || "Email unavailable"}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Customer account since {formatCreatedDate(profile.createdAt)}
            </p>
          </div>
          {!isEditing && (
            <Button type="button" variant="outline" onClick={() => setIsEditing(true)}>
              Edit profile
            </Button>
          )}
        </div>

        {isEditing && (
          <div className="mt-5 grid gap-3 rounded-2xl bg-muted/35 p-4 sm:grid-cols-[auto_1fr] sm:items-center sm:p-5">
            <label
              htmlFor="profile-image"
              className="inline-flex min-h-10 w-fit cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <Camera size={15} aria-hidden="true" />
              Choose photo
            </label>
            <input
              id="profile-image"
              type="file"
              accept="image/*"
              onChange={handleImageSelection}
              disabled={isSavingImage}
              aria-describedby={imageError ? "profile-image-error" : "profile-image-help"}
              className="sr-only"
            />
            <p id="profile-image-help" className="text-xs leading-5 text-muted-foreground">
              JPG, PNG, WebP or another supported image up to 5 MB. Images are resized before upload.
            </p>
            {selectedImage && (
              <p className="min-w-0 truncate text-xs text-muted-foreground sm:col-start-2">
                Previewing {selectedImage.file.name}
              </p>
            )}
            {imageError && (
              <p id="profile-image-error" role="alert" className="text-xs text-destructive sm:col-start-2">
                {imageError}
              </p>
            )}
            {imageHasChange && (
              <p role="status" className="text-xs text-muted-foreground sm:col-start-2">
                Save or cancel this photo change before saving your profile information.
              </p>
            )}
            <div className="flex flex-wrap gap-2 sm:col-start-2">
              {imageHasChange && (
                <Button
                  type="button"
                  onClick={saveProfileImage}
                  disabled={isSavingImage}
                  className="gap-2"
                >
                  {isSavingImage && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />}
                  {isSavingImage ? "Saving photo…" : "Save photo"}
                </Button>
              )}
              {selectedImage && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearImageSelection}
                  disabled={isSavingImage}
                >
                  Cancel photo change
                </Button>
              )}
              {!selectedImage && profile.image && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setRemoveImage((current) => !current)}
                  disabled={isSavingImage}
                  className="gap-1.5"
                >
                  <X size={14} aria-hidden="true" />
                  {removeImage ? "Keep current photo" : "Remove photo"}
                </Button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={saveProfile}>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <ProfileField
              id="name"
              label="Full name"
              value={isEditing ? draft.name : profile.name || "Not provided"}
              onChange={(event) => updateDraft("name", event.target.value)}
              error={fieldErrors.name}
              readOnly={!isEditing}
              maxLength={100}
              placeholder={isEditing ? "Your full name" : undefined}
            />
            <ProfileField
              id="email"
              label="Email address"
              value={profile.email || "Not provided"}
              readOnly
            />
            <ProfileField
              id="phoneNumber"
              label="Phone number"
              value={isEditing ? draft.phoneNumber : profile.phoneNumber || "Not provided"}
              onChange={(event) => updateDraft("phoneNumber", event.target.value)}
              error={fieldErrors.phoneNumber}
              readOnly={!isEditing}
              maxLength={32}
              placeholder={isEditing ? "Add a phone number" : undefined}
            />
            <div className="md:col-span-2">
              <ProfileField
                id="address"
                label="Address or location"
                value={isEditing ? draft.address : profile.address || "Not provided"}
                onChange={(event) => updateDraft("address", event.target.value)}
                error={fieldErrors.address}
                readOnly={!isEditing}
                multiline
                maxLength={500}
                placeholder={isEditing ? "Add your preferred address or location" : undefined}
              />
            </div>
          </div>

          {isEditing && (
            <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-border/60 pt-5">
              <Button
                type="button"
                variant="outline"
                onClick={cancelEditing}
                disabled={isSaving || isSavingImage}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving || isSavingImage || imageHasChange}
                className="gap-2"
              >
                {isSaving && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />}
                {isSaving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          )}
        </form>

        <p className="mt-5 text-xs leading-5 text-muted-foreground">
          Email address and account access settings are managed by your sign-in provider and cannot be changed here.
        </p>
      </section>
    </div>
  );
}
