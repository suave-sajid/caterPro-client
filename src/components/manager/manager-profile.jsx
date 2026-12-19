"use client";

import { authClient } from "@/lib/auth-client";

function ProfileField({ label, value }) {
  return (
    <div className="rounded-xl bg-muted/55 p-4">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1.5 break-words text-sm font-medium text-foreground">
        {value || "Not provided"}
      </dd>
    </div>
  );
}

export default function ManagerProfile() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  if (isPending) {
    return (
      <div aria-label="Loading profile" aria-busy="true" className="space-y-5">
        <div className="h-10 w-64 animate-pulse rounded bg-muted" />
        <div className="h-64 animate-pulse rounded-3xl bg-muted" />
      </div>
    );
  }

  if (!user) {
    return (
      <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
        <h1 className="font-semibold text-foreground">Profile couldn&apos;t load</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your Better Auth session is no longer available. Refresh the page to sign in again.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Catering Manager
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Profile
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Personal account information comes from your authenticated Better Auth
          session. Business profile management is not available in the current API.
        </p>
      </div>

      <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
        <div className="flex items-center gap-4 border-b border-border pb-5">
          <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-lg font-semibold text-primary">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.image} alt="" className="size-full object-cover" />
            ) : (
              user.name?.slice(0, 1).toUpperCase() || "?"
            )}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-foreground">
              {user.name || "CaterPro member"}
            </h2>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2">
          <ProfileField label="Name" value={user.name} />
          <ProfileField label="Email" value={user.email} />
          <ProfileField label="Account role" value="Catering Manager" />
          <ProfileField label="Personal profile image" value={user.image ? "Image set" : "Not provided"} />
        </dl>
      </section>

      <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm sm:p-7">
        <h2 className="text-lg font-semibold text-foreground">Business profile</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Business name, description, phone number, address, and business image
          cannot be read or changed because no business-profile endpoint or model
          exists in the current API.
        </p>
      </section>
    </div>
  );
}
