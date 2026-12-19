import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getRoleDashboardPath, getUserRoleKey } from "@/lib/auth-utils";
import BookingRequest from "@/components/bookings/booking-request";

export default async function BookingRequestPage({ params }) {
  const { id } = await params;
  const session = await getAuth().api.getSession({ headers: await headers() });
  const user = session?.user;

  if (!user) {
    redirect(`/login?returnTo=${encodeURIComponent(`/packages/${id}/book`)}`);
  }

  if (getUserRoleKey(user.role) !== "customer") {
    redirect(getRoleDashboardPath(user.role));
  }

  return <BookingRequest packageId={id} />;
}
