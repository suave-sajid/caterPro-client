import ManagerBookings from "@/components/manager/manager-bookings";

const BOOKING_ID_PATTERN = /^[a-f\d]{24}$/i;

export default async function ManagerBookingsPage({ searchParams }) {
  const { bookingId } = await searchParams;
  const initialBookingId = typeof bookingId === "string"
    && BOOKING_ID_PATTERN.test(bookingId)
    ? bookingId
    : null;

  return <ManagerBookings initialBookingId={initialBookingId} />;
}
