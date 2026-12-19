"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import {
  getRoleDashboardPath,
  getSafeInternalPath,
} from "@/lib/auth-utils";

export default function AuthComplete() {
  const router = useRouter();
  const didRedirect = useRef(false);
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending || didRedirect.current) {
      return;
    }
    didRedirect.current = true;

    if (!session?.user) {
      toast.error("We couldn't complete Google sign-in. Please try again.");
      router.replace("/login");
      return;
    }

    const searchParams = new URLSearchParams(window.location.search);
    const returnTo = searchParams.get("returnTo");
    const flow = searchParams.get("flow");
    toast.success("You're signed in to CaterPro.");
    router.replace(
      getSafeInternalPath(returnTo) ||
        (flow === "register"
          ? getRoleDashboardPath(session.user.role)
          : "/"),
    );
    router.refresh();
  }, [isPending, router, session]);

  return (
    <main
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-[#f8f6ef] px-6 text-[#173d30]"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-[#e1dfd2] bg-white/80 px-6 py-5 shadow-sm">
        <LoaderCircle
          size={19}
          className="animate-spin text-[#315c45]"
          aria-hidden="true"
        />
        <p className="text-sm font-medium">Finishing your sign-in...</p>
      </div>
    </main>
  );
}
