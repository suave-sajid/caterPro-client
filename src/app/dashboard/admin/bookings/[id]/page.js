import { AdminBookingDetailsPage } from "@/components/admin/admin-bookings";

export default async function AdminBookingRoute({ params }) {
  const { id } = await params;
  return <AdminBookingDetailsPage bookingId={id} />;
}
