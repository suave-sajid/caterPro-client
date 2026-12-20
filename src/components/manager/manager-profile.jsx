"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Camera,
  Check,
  LoaderCircle,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserRound,
  Utensils,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiError, apiRequest } from "@/lib/api-client";
import {
  isDisplayableProfileImage,
  MAX_PROFILE_IMAGE_PAYLOAD_LENGTH,
  resizeProfileImage,
  validateProfileImage,
} from "@/lib/profile-image";

const PROFILE_PATH = "/dashboard/manager/profile";
const BUSINESS_FIELDS = [
  "businessName",
  "businessDescription",
  "businessContactNumber",
  "businessAddress",
];

function isOptionalString(value) {
  return value === null || typeof value === "string";
}

function isManagerProfile(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.id === "string"
    && isOptionalString(value.name)
    && isOptionalString(value.email)
    && isOptionalString(value.image)
    && typeof value.role === "string"
    && typeof value.businessName === "string"
    && typeof value.businessDescription === "string"
    && typeof value.businessContactNumber === "string"
    && typeof value.businessAddress === "string"
    && isOptionalString(value.businessImage)
    && isOptionalString(value.createdAt)
    && isOptionalString(value.updatedAt);
}

function getDraft(profile) {
  return {
    name: profile.name || "",
    businessName: profile.businessName || "",
    businessDescription: profile.businessDescription || "",
    businessContactNumber: profile.businessContactNumber || "",
    businessAddress: profile.businessAddress || "",
  };
}

function initials(name) {
  return (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase() || "?";
}

function roleLabel(role) {
  const normalized = role.toLowerCase().replace(/[\s_-]/g, "");
  return normalized === "manager" || normalized === "cateringmanager"
    ? "Catering Manager"
    : role;
}

function ProfileImage({ src, name, size = "size-20", rounded = "rounded-2xl", business = false }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = (isDisplayableProfileImage(src) || src?.startsWith("blob:"))
    && !imageFailed;

  return (
    <span
      role="img"
      aria-label={showImage ? `${name || "Profile"} image` : `${name || "Profile"} image unavailable`}
      className={`flex ${size} shrink-0 items-center justify-center overflow-hidden ${rounded} bg-primary/10 font-semibold text-primary`}
    >
      {showImage ? (
        // Profile images may be externally hosted or browser previews.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          onError={() => setImageFailed(true)}
          className="size-full object-cover"
        />
      ) : business ? (
        <Utensils size={26} aria-hidden="true" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

function ProfileSkeleton() {
  return (
    <div aria-label="Loading manager profile" aria-busy="true" className="space-y-5">
      <div className="h-40 animate-pulse rounded-3xl bg-card" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-3xl bg-card" />
        <div className="h-72 animate-pulse rounded-3xl bg-card" />
      </div>
    </div>
  );
}

function LoadError({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 className="font-semibold text-foreground">Business profile couldn&apos;t load</h1>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{message}</p>
      </div>
      <Button type="button" variant="outline" onClick={onRetry} className="gap-2">
        <RefreshCw size={15} aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

function ProfileField({
  id,
  label,
  value,
  onChange,
  error,
  maxLength,
  multiline = false,
  type = "text",
  placeholder,
  disabled = false,
}) {
  const fieldClassName = `mt-1.5 min-h-11 w-full rounded-xl border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/15 ${
    error ? "border-destructive" : "border-input"
  } disabled:cursor-not-allowed disabled:bg-muted/50`;
  const commonProps = {
    id,
    name: id,
    value,
    onChange,
    maxLength,
    placeholder,
    disabled,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
    className: fieldClassName,
  };

  return (
    <div>
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {multiline ? (
        <textarea {...commonProps} rows={4} className={`${fieldClassName} resize-y`} />
      ) : (
        <input {...commonProps} type={type} />
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function InfoField({ label, value, icon: Icon }) {
  return (
    <div className="min-w-0 rounded-xl bg-muted/45 p-3.5">
      <dt className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        {Icon && <Icon size={14} aria-hidden="true" />}
        {label}
      </dt>
      <dd className="mt-1.5 break-words text-sm font-medium text-foreground">
        {value || "Not provided"}
      </dd>
    </div>
  );
}

function ProfileSectionHeader({ title, description, onEdit, editing }) {
  return (
    <div className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <p className="mt-1 text-sm leading-5 text-muted-foreground">{description}</p>
      </div>
      {!editing && (
        <Button type="button" variant="outline" onClick={onEdit} className="self-start">
          Edit
        </Button>
      )}
    </div>
  );
}

function ImageEditor({
  id,
  image,
  selectedImage,
  removeImage,
  error,
  onSelect,
  onRemove,
  disabled,
  label,
}) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-muted/35 p-4 sm:flex-row sm:items-center">
      <ProfileImage
        key={`${image || "no-image"}:${selectedImage?.previewUrl || ""}`}
        src={selectedImage?.previewUrl || (removeImage ? null : image)}
        name={label}
        size="size-16"
        rounded="rounded-xl"
        business={label === "Business"}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap gap-2">
          <label
            htmlFor={id}
            className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted ${
              disabled ? "pointer-events-none opacity-50" : ""
            }`}
          >
            <Camera size={14} aria-hidden="true" />
            Choose image
          </label>
          {(image || selectedImage) && !removeImage && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={onRemove}
              className="gap-1.5"
            >
              <X size={14} aria-hidden="true" />
              Remove
            </Button>
          )}
          {removeImage && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={onRemove}
            >
              Undo remove
            </Button>
          )}
        </div>
        <input
          id={id}
          type="file"
          accept="image/*"
          onChange={onSelect}
          disabled={disabled}
          className="sr-only"
        />
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          JPG, PNG, or WebP up to 5 MB. The image is resized in your browser before saving.
        </p>
        {selectedImage && (
          <p className="mt-1 truncate text-xs text-muted-foreground">
            Previewing {selectedImage.file.name}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-1 text-xs text-destructive">{error}</p>
        )}
      </div>
    </div>
  );
}

export default function ManagerProfile() {
  const router = useRouter();
  const previewUrlRef = useRef(null);
  const saveInFlightRef = useRef(false);
  const redirectingRef = useRef(false);
  const [retryCount, setRetryCount] = useState(0);
  const [loadResult, setLoadResult] = useState({ key: "", status: "loading" });
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState({
    name: "",
    businessName: "",
    businessDescription: "",
    businessContactNumber: "",
    businessAddress: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [editSection, setEditSection] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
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
        const result = await apiRequest("/manager/profile", {
          authenticated: true,
          signal: controller.signal,
        });
        if (!isManagerProfile(result)) {
          throw new ApiError("The CaterPro API returned invalid manager profile data.");
        }
        setProfile(result);
        setDraft(getDraft(result));
        setLoadResult({ key: requestKey, status: "success" });
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          if (!redirectingRef.current) {
            redirectingRef.current = true;
            toast.error("Your sign-in has expired. Please sign in again.");
            router.push(`/login?returnTo=${encodeURIComponent(PROFILE_PATH)}`);
          }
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

  function clearImageSelection() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setSelectedImage(null);
  }

  function beginEditing(section) {
    if (!profile) return;
    setDraft(getDraft(profile));
    setFieldErrors({});
    setImageError("");
    setRemoveImage(false);
    clearImageSelection();
    setEditSection(section);
  }

  function cancelEditing() {
    if (!profile) return;
    setDraft(getDraft(profile));
    setFieldErrors({});
    setImageError("");
    setRemoveImage(false);
    clearImageSelection();
    setEditSection(null);
  }

  function updateDraft(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  }

  function handleImageSelection(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setImageError("");
    if (!file) return;

    const validationError = validateProfileImage(file);
    if (validationError) {
      clearImageSelection();
      setRemoveImage(false);
      setImageError(validationError);
      return;
    }

    clearImageSelection();
    try {
      const previewUrl = URL.createObjectURL(file);
      previewUrlRef.current = previewUrl;
      setSelectedImage({ file, previewUrl });
      setRemoveImage(false);
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "Unable to preview this image.");
    }
  }

  function validateDraft() {
    const errors = {};
    if (editSection === "personal") {
      const name = draft.name.trim();
      if (name.length < 2) errors.name = "Enter a name with at least 2 characters.";
      else if (name.length > 100) errors.name = "Name must be 100 characters or fewer.";
    }
    if (editSection === "business") {
      const businessName = draft.businessName.trim();
      const description = draft.businessDescription.trim();
      const contactNumber = draft.businessContactNumber.trim();
      const address = draft.businessAddress.trim();
      if (businessName.length < 2) errors.businessName = "Enter a business name with at least 2 characters.";
      else if (businessName.length > 120) errors.businessName = "Business name must be 120 characters or fewer.";
      if (description.length > 2000) errors.businessDescription = "Description must be 2,000 characters or fewer.";
      if (!/^\+?[0-9][0-9\s().-]{5,24}$/.test(contactNumber)) {
        errors.businessContactNumber = "Enter a valid contact number.";
      } else {
        const digits = contactNumber.replace(/\D/g, "").length;
        if (digits < 7 || digits > 15) {
          errors.businessContactNumber = "Contact number must contain 7 to 15 digits.";
        }
      }
      if (address.length < 2) errors.businessAddress = "Enter a business address.";
      else if (address.length > 500) errors.businessAddress = "Address must be 500 characters or fewer.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0 && !imageError;
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (saveInFlightRef.current || !profile || !editSection || !validateDraft()) return;

    saveInFlightRef.current = true;
    setIsSaving(true);
    try {
      const changes = {};
      if (editSection === "personal") {
        const name = draft.name.trim();
        if (name !== (profile.name || "")) changes.name = name;
      } else {
        const normalized = {
          businessName: draft.businessName.trim(),
          businessDescription: draft.businessDescription.trim(),
          businessContactNumber: draft.businessContactNumber.trim(),
          businessAddress: draft.businessAddress.trim(),
        };
        if (BUSINESS_FIELDS.some((field) => normalized[field] !== (profile[field] || ""))) {
          Object.assign(changes, normalized);
        }
      }

      const imageField = editSection === "personal" ? "image" : "businessImage";
      if (selectedImage) {
        const image = await resizeProfileImage(selectedImage.file);
        if (image.length > MAX_PROFILE_IMAGE_PAYLOAD_LENGTH) {
          setImageError("The resized image is too large to upload. Choose another image.");
          return;
        }
        changes[imageField] = image;
      } else if (removeImage) {
        changes[imageField] = null;
      }

      if (Object.keys(changes).length === 0) {
        cancelEditing();
        return;
      }

      const result = await apiRequest("/manager/profile", {
        method: "PATCH",
        authenticated: true,
        body: changes,
      });
      if (!isManagerProfile(result)) {
        throw new ApiError("The CaterPro API returned invalid manager profile data.");
      }
      setProfile(result);
      setDraft(getDraft(result));
      setFieldErrors({});
      setImageError("");
      setRemoveImage(false);
      clearImageSelection();
      setEditSection(null);
      toast.success("Your profile has been updated.");
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Your sign-in has expired. Please sign in again.");
        router.push(`/login?returnTo=${encodeURIComponent(PROFILE_PATH)}`);
        return;
      }
      toast.error(error instanceof Error ? error.message : "Unable to save your profile.");
    } finally {
      saveInFlightRef.current = false;
      setIsSaving(false);
    }
  }

  function toggleImageRemoval() {
    if (removeImage) {
      setRemoveImage(false);
    } else {
      clearImageSelection();
      setRemoveImage(true);
    }
    setImageError("");
  }

  if (currentLoadResult.status === "loading") return <ProfileSkeleton />;
  if (currentLoadResult.status === "error") {
    return (
      <LoadError
        message={currentLoadResult.message}
        onRetry={() => setRetryCount((count) => count + 1)}
      />
    );
  }
  if (!profile) {
    return (
      <LoadError
        message="The manager profile is unavailable."
        onRetry={() => setRetryCount((count) => count + 1)}
      />
    );
  }

  const isBusinessEditing = editSection === "business";
  const isPersonalEditing = editSection === "personal";
  return (
    <div className="space-y-6 sm:space-y-7">
      <header>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Catering Manager
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Business profile
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Keep your business and contact details current for CaterPro customers.
        </p>
      </header>

      <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <ProfileImage
            key={`${profile.businessImage || "no-business-image"}:${profile.businessName}`}
            src={profile.businessImage}
            name={profile.businessName || "Business"}
            size="size-24 sm:size-28"
            rounded="rounded-2xl"
            business
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
              Business profile
            </p>
            <h2 className="mt-1 truncate text-xl font-semibold text-foreground sm:text-2xl">
              {profile.businessName || "Your business"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {profile.businessDescription || "Add a short introduction to your catering business."}
            </p>
          </div>
          {!isBusinessEditing && (
            <Button
              type="button"
              variant="outline"
              onClick={() => beginEditing("business")}
              className="self-start sm:self-center"
            >
              Edit business profile
            </Button>
          )}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="min-w-0 rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
          <ProfileSectionHeader
            title="Business information"
            description="The details customers use to learn about and contact your catering business."
            editing={isBusinessEditing}
            onEdit={() => beginEditing("business")}
          />
          {isBusinessEditing ? (
            <form onSubmit={saveProfile} className="mt-5 space-y-4">
              <ImageEditor
                id="manager-business-image"
                image={profile.businessImage}
                selectedImage={selectedImage}
                removeImage={removeImage}
                error={imageError}
                onSelect={handleImageSelection}
                onRemove={toggleImageRemoval}
                disabled={isSaving}
                label="Business"
              />
              <ProfileField
                id="manager-business-name"
                label="Business name"
                value={draft.businessName}
                onChange={(event) => updateDraft("businessName", event.target.value)}
                error={fieldErrors.businessName}
                maxLength={120}
                disabled={isSaving}
              />
              <ProfileField
                id="manager-business-description"
                label="Business description"
                value={draft.businessDescription}
                onChange={(event) => updateDraft("businessDescription", event.target.value)}
                error={fieldErrors.businessDescription}
                maxLength={2000}
                multiline
                disabled={isSaving}
                placeholder="Tell customers about your catering services."
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <ProfileField
                  id="manager-business-contact"
                  label="Contact number"
                  value={draft.businessContactNumber}
                  onChange={(event) => updateDraft("businessContactNumber", event.target.value)}
                  error={fieldErrors.businessContactNumber}
                  maxLength={32}
                  type="tel"
                  disabled={isSaving}
                />
                <ProfileField
                  id="manager-business-address"
                  label="Business address"
                  value={draft.businessAddress}
                  onChange={(event) => updateDraft("businessAddress", event.target.value)}
                  error={fieldErrors.businessAddress}
                  maxLength={500}
                  disabled={isSaving}
                />
              </div>
              <div className="flex flex-col-reverse gap-2 border-t border-border/70 pt-4 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={cancelEditing} disabled={isSaving}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving} className="gap-2">
                  {isSaving ? (
                    <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Check size={15} aria-hidden="true" />
                  )}
                  {isSaving ? "Saving..." : "Save business"}
                </Button>
              </div>
            </form>
          ) : (
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <InfoField label="Business name" value={profile.businessName} icon={Building2} />
              <InfoField label="Contact number" value={profile.businessContactNumber} icon={Phone} />
              <InfoField label="Business address" value={profile.businessAddress} icon={MapPin} />
              <div className="rounded-xl bg-muted/45 p-3.5 sm:col-span-2">
                <dt className="text-xs font-medium text-muted-foreground">Description</dt>
                <dd className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">
                  {profile.businessDescription || "Not provided"}
                </dd>
              </div>
            </dl>
          )}
        </section>

        <section className="min-w-0 rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
          <ProfileSectionHeader
            title="Manager information"
            description="Personal account details. Email and role are managed by CaterPro."
            editing={isPersonalEditing}
            onEdit={() => beginEditing("personal")}
          />
          {isPersonalEditing ? (
            <form onSubmit={saveProfile} className="mt-5 space-y-4">
              <ImageEditor
                id="manager-personal-image"
                image={profile.image}
                selectedImage={selectedImage}
                removeImage={removeImage}
                error={imageError}
                onSelect={handleImageSelection}
                onRemove={toggleImageRemoval}
                disabled={isSaving}
                label="Manager"
              />
              <ProfileField
                id="manager-personal-name"
                label="Full name"
                value={draft.name}
                onChange={(event) => updateDraft("name", event.target.value)}
                error={fieldErrors.name}
                maxLength={100}
                disabled={isSaving}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <InfoField label="Email (read-only)" value={profile.email} />
                <div className="rounded-xl bg-muted/45 p-3.5">
                  <dt className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <ShieldCheck size={14} aria-hidden="true" />
                    Role (read-only)
                  </dt>
                  <dd className="mt-2 inline-flex min-h-6 items-center rounded-full bg-primary/10 px-2.5 text-xs font-semibold text-primary">
                    {roleLabel(profile.role)}
                  </dd>
                </div>
              </div>
              <div className="flex flex-col-reverse gap-2 border-t border-border/70 pt-4 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={cancelEditing} disabled={isSaving}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving} className="gap-2">
                  {isSaving ? (
                    <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Check size={15} aria-hidden="true" />
                  )}
                  {isSaving ? "Saving..." : "Save personal profile"}
                </Button>
              </div>
            </form>
          ) : (
            <>
              <div className="mt-5 flex items-center gap-4 rounded-2xl bg-muted/35 p-4">
                <ProfileImage
                  key={`${profile.image || "no-profile-image"}:${profile.name || ""}`}
                  src={profile.image}
                  name={profile.name || "Manager"}
                  rounded="rounded-full"
                />
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-foreground">
                    {profile.name || "Manager"}
                  </h3>
                  <p className="mt-1 truncate text-sm text-muted-foreground">
                    {profile.email || "Email unavailable"}
                  </p>
                </div>
              </div>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                <InfoField label="Full name" value={profile.name} icon={UserRound} />
                <div className="rounded-xl bg-muted/45 p-3.5">
                  <dt className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <ShieldCheck size={14} aria-hidden="true" />
                    Account role
                  </dt>
                  <dd className="mt-2 inline-flex min-h-6 items-center rounded-full bg-primary/10 px-2.5 text-xs font-semibold text-primary">
                    {roleLabel(profile.role)}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <InfoField label="Email (read-only)" value={profile.email} />
                </div>
              </dl>
            </>
          )}
        </section>
      </div>

      {isSaving && (
        <p role="status" className="sr-only">
          Saving {isBusinessEditing ? "business" : "personal"} profile.
        </p>
      )}
    </div>
  );
}
