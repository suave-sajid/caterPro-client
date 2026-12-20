import CustomerPaymentDetails from "@/components/customer/customer-payment-details";

export default async function CustomerPaymentDetailsPage({ params }) {
  const { id } = await params;
  return <CustomerPaymentDetails paymentId={id} />;
}
