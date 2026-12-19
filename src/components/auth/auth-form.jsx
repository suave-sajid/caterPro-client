"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, LoaderCircle, Upload } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import {
  getRoleDashboardPath,
  getSafeInternalPath,
} from "@/lib/auth-utils";
import AuthShell from "@/components/auth/auth-shell";
import PasswordInput from "@/components/auth/password-input";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const maxProfileImageSize = 5 * 1024 * 1024;
const passwordRules = [
  { label: "At least 8 characters", test: (value) => value.length >= 8 },
  { label: "One uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { label: "One lowercase letter", test: (value) => /[a-z]/.test(value) },
  { label: "One number", test: (value) => /\d/.test(value) },
];

function getRequestedReturnTo() {
  const value = new URLSearchParams(window.location.search).get("returnTo");
  return getSafeInternalPath(value);
}

function getAuthErrorMessage(error, isRegister) {
  const details = `${error?.code || ""} ${error?.message || ""}`.toLowerCase();

  if (
    isRegister &&
    (details.includes("already") ||
      details.includes("exists") ||
      details.includes("duplicate"))
  ) {
    return "An account with this email already exists. Try logging in instead.";
  }

  if (
    !isRegister &&
    (details.includes("invalid_email_or_password") ||
      details.includes("invalid email or password") ||
      details.includes("invalid credentials"))
  ) {
    return "That email and password combination does not match our records.";
  }

  return error?.message || "We couldn't complete your request. Please try again.";
}

function validateProfileImage(file) {
  if (!file.type.startsWith("image/")) {
    return "Choose an image file.";
  }
  if (file.size > maxProfileImageSize) {
    return "Choose an image smaller than 5 MB.";
  }
  return "";
}

async function resizeProfileImage(file) {
  const bitmap = await createImageBitmap(file);
  const maxDimension = 512;
  const scale = Math.min(
    1,
    maxDimension / Math.max(bitmap.width, bitmap.height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  try {
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Image processing is unavailable in this browser.");
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    bitmap.close();
  }
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-[18px]">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
        transform="translate(0 5)"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.72 5.99c4.5-4.15 7.06-10.26 7.06-17.64Z"
        transform="translate(0 0)"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z"
        transform="translate(0 0)"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.9-5.81l-7.72-5.99c-2.13 1.43-4.85 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
        transform="translate(0 0)"
      />
    </svg>
  );
}

export default function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileImage, setProfileImage] = useState(null);
  const [profileImageError, setProfileImageError] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (sessionPending || isSubmitting || !session?.user) {
      return;
    }

    const destination =
      getRequestedReturnTo() ||
      (isRegister ? getRoleDashboardPath(session.user.role) : "/");
    router.replace(destination);
  }, [isRegister, isSubmitting, router, session, sessionPending]);

  function clearError(field) {
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function validateForm() {
    const nextErrors = {};
    if (isRegister && !fullName.trim()) {
      nextErrors.fullName = "Enter your full name.";
    }
    if (!email.trim()) {
      nextErrors.email = "Enter your email address.";
    } else if (!emailPattern.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!password) {
      nextErrors.password = "Enter a password.";
    } else if (isRegister && !passwordRules.every((rule) => rule.test(password))) {
      nextErrors.password = "Choose a password that meets all the strength rules.";
    }
    if (isRegister && !confirmPassword) {
      nextErrors.confirmPassword = "Confirm your password.";
    } else if (isRegister && password !== confirmPassword) {
      nextErrors.confirmPassword = "Your passwords do not match.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (isRegister) {
        const image = profileImage
          ? await resizeProfileImage(profileImage)
          : undefined;
        const result = await authClient.signUp.email({
          name: fullName.trim(),
          email: email.trim(),
          password,
          ...(image ? { image } : {}),
        });

        if (result.error) {
          toast.error(getAuthErrorMessage(result.error, true));
          return;
        }

        const { data: signedInSession } = await authClient.getSession();
        toast.success("Your CaterPro account is ready.");
        router.replace(
          signedInSession?.user
            ? getRoleDashboardPath(signedInSession.user.role)
            : "/",
        );
        router.refresh();
        return;
      }

      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe: true,
      });

      if (result.error) {
        toast.error(getAuthErrorMessage(result.error, false));
        return;
      }

      const { data: signedInSession, error: sessionError } =
        await authClient.getSession();
      if (sessionError || !signedInSession?.user) {
        toast.error("Your sign-in succeeded, but we couldn't verify the session. Please try again.");
        return;
      }

      toast.success(`Welcome back, ${signedInSession.user.name || "there"}.`);
      router.replace(
        getRequestedReturnTo() || "/",
      );
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We couldn't complete your request. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setIsSubmitting(true);
    try {
      const callbackURL = new URL("/auth/complete", window.location.origin);
      callbackURL.searchParams.set("flow", mode);
      const returnTo = getRequestedReturnTo();
      if (returnTo) {
        callbackURL.searchParams.set("returnTo", returnTo);
      }

      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: callbackURL.toString(),
      });

      if (result.error) {
        toast.error(getAuthErrorMessage(result.error, isRegister));
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Google sign-in couldn't be started. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleProfileImageChange(event) {
    const file = event.target.files?.[0];
    setProfileImageError("");
    if (!file) {
      setProfileImage(null);
      return;
    }

    const validationError = validateProfileImage(file);
    if (validationError) {
      setProfileImage(null);
      setProfileImageError(validationError);
      event.target.value = "";
      return;
    }
    setProfileImage(file);
  }

  const passedPasswordRules = passwordRules.filter((rule) =>
    rule.test(password),
  ).length;
  const strengthLabel =
    passedPasswordRules === passwordRules.length
      ? "Strong"
      : passedPasswordRules >= 2
        ? "Getting stronger"
        : "Needs more strength";

  return (
    <AuthShell mode={mode}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <Link
          href="/"
          className="text-xs font-semibold uppercase tracking-[0.16em] text-[#718074] transition hover:text-[#173d30]"
        >
          CaterPro
        </Link>
        <span         className="min-w-0 text-right text-sm text-[#68796c]">
          {isRegister ? "Already a member?" : "New to CaterPro?"}{" "}
          <Link
            href={isRegister ? "/login" : "/register"}
            className="font-semibold text-[#214a36] underline decoration-[#c4a55c]/70 underline-offset-4 transition hover:text-[#9b7530]"
          >
            {isRegister ? "Log in" : "Create account"}
          </Link>
        </span>
      </div>

      <div className="mb-5">
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.19em] text-[#9b7530]">
          {isRegister ? "Join the table" : "Welcome back"}
        </p>
        <h2 className="max-w-full break-words font-serif text-3xl tracking-[-0.035em] text-[#173d30] sm:text-[2.15rem]">
          {isRegister ? "Create your account" : "Sign in to CaterPro"}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-[#68796c]">
          {isRegister
            ? "A few details and you're ready to plan something memorable."
            : "Your next memorable gathering is just around the corner."}
        </p>
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={isSubmitting || (sessionPending && Boolean(session?.user))}
        className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-[#d9d9cc] bg-white text-sm font-semibold text-[#273d32] shadow-sm transition hover:border-[#9aab9d] hover:bg-[#fffefa] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315c45] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <GoogleMark />
        {isSubmitting ? "Connecting..." : "Continue with Google"}
      </button>

      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-[#deded2]" />
        <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#8a968c]">
          or continue with email
        </span>
        <span className="h-px flex-1 bg-[#deded2]" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        {isRegister && (
          <div>
            <label
              htmlFor="fullName"
              className="mb-1.5 block text-sm font-medium text-[#254437]"
            >
              Full name
            </label>
            <input
              id="fullName"
              name="name"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                clearError("fullName");
              }}
              required
              maxLength={128}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? "fullName-error" : undefined}
              placeholder="Your name"
              className={`h-11 w-full rounded-xl border bg-white/90 px-4 text-sm text-[#203c30] shadow-sm outline-none transition placeholder:text-[#8c968d] focus:ring-2 focus:ring-[#315c45]/25 ${
                errors.fullName
                  ? "border-red-500 focus:border-red-600"
                  : "border-[#d9d9cc] focus:border-[#315c45]"
              }`}
            />
            {errors.fullName && (
              <p
                id="fullName-error"
                role="alert"
                className="mt-1.5 text-xs text-red-700"
              >
                {errors.fullName}
              </p>
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-medium text-[#254437]"
          >
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearError("email");
            }}
            required
            maxLength={254}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            placeholder="you@example.com"
            className={`h-11 w-full rounded-xl border bg-white/90 px-4 text-sm text-[#203c30] shadow-sm outline-none transition placeholder:text-[#8c968d] focus:ring-2 focus:ring-[#315c45]/25 ${
              errors.email
                ? "border-red-500 focus:border-red-600"
                : "border-[#d9d9cc] focus:border-[#315c45]"
            }`}
          />
          {errors.email && (
            <p id="email-error" role="alert" className="mt-1.5 text-xs text-red-700">
              {errors.email}
            </p>
          )}
        </div>

        <PasswordInput
          id="password"
          label="Password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearError("password");
            if (isRegister && confirmPassword) {
              clearError("confirmPassword");
            }
          }}
          autoComplete={isRegister ? "new-password" : "current-password"}
          error={errors.password}
        />

        {isRegister && password && (
          <div className="-mt-2" aria-live="polite">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-[#68796c]">Password strength</span>
              <span
                className={`font-semibold ${
                  passedPasswordRules === passwordRules.length
                    ? "text-[#2e6849]"
                    : passedPasswordRules >= 2
                      ? "text-[#9b7530]"
                      : "text-[#8b5545]"
                }`}
              >
                {strengthLabel}
              </span>
            </div>
            <div className="mb-2 flex gap-1" aria-hidden="true">
              {passwordRules.map((rule) => (
                <span
                  key={rule.label}
                  className={`h-1 flex-1 rounded-full ${
                    rule.test(password)
                      ? "bg-[#477952]"
                      : "bg-[#deded2]"
                  }`}
                />
              ))}
            </div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
              {passwordRules.map((rule) => {
                const passed = rule.test(password);
                return (
                  <li
                    key={rule.label}
                    className={`flex items-center gap-1 text-[11px] ${
                      passed ? "text-[#477952]" : "text-[#879188]"
                    }`}
                  >
                    <Check
                      size={12}
                      aria-hidden="true"
                      className={passed ? "opacity-100" : "opacity-30"}
                    />
                    {rule.label}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {isRegister && (
          <>
            <PasswordInput
              id="confirmPassword"
              label="Confirm password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                clearError("confirmPassword");
              }}
              autoComplete="new-password"
              error={errors.confirmPassword}
              placeholder="Re-enter your password"
            />

            <div>
              <label
                htmlFor="profileImage"
                className="mb-2 block text-sm font-medium text-[#254437]"
              >
                Profile image{" "}
                <span className="font-normal text-[#8a968c]">(optional)</span>
              </label>
              <div className="flex min-h-11 items-center gap-3 rounded-xl border border-dashed border-[#c9cebf] bg-white/55 px-3 py-2">
                <input
                  id="profileImage"
                  name="profileImage"
                  type="file"
                  accept="image/*"
                  onChange={handleProfileImageChange}
                  aria-describedby={
                    profileImageError ? "profileImage-error" : "profileImage-help"
                  }
                  className="sr-only"
                />
                <label
                  htmlFor="profileImage"
                  className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-2 text-xs font-semibold text-[#315c45] transition hover:bg-[#eef1e8] focus-within:outline focus-within:outline-2 focus-within:outline-[#315c45]"
                >
                  <Upload size={15} aria-hidden="true" />
                  Choose photo
                </label>
                <span className="min-w-0 flex-1 truncate text-xs text-[#7b887e]">
                  {profileImage ? profileImage.name : "JPG, PNG or WebP, up to 5 MB"}
                </span>
              </div>
              {profileImageError && (
                <p
                  id="profileImage-error"
                  role="alert"
                  className="mt-1.5 text-xs text-red-700"
                >
                  {profileImageError}
                </p>
              )}
              <p id="profileImage-help" className="sr-only">
                Optional profile photo. Images are resized before saving.
              </p>
            </div>
          </>
        )}

        {!isRegister && (
          <div className="flex justify-end">
            <Link
              href="/register"
              className="text-xs font-medium text-[#55705d] underline-offset-4 hover:text-[#173d30] hover:underline"
            >
              Need an account?
            </Link>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="group mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1d4935] px-5 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(29,73,53,0.16)] transition hover:bg-[#143b2a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315c45] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isSubmitting ? (
            <>
              <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
              {isRegister ? "Creating your account..." : "Signing you in..."}
            </>
          ) : (
            <>
              {isRegister ? "Create account" : "Sign in"}
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-0.5"
              />
            </>
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-[11px] leading-5 text-[#849087]">
        By continuing, you agree to CaterPro&apos;s terms and privacy policy.
      </p>
    </AuthShell>
  );
}
