import CustomerBookingDetails from "@/components/customer/customer-booking-details";

export default async function CustomerBookingDetailsPage({ params }) {
  const { id } = await params;
  return <CustomerBookingDetails bookingId={id} />;
}
