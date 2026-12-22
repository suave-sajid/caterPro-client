import AdminBookingIssueDetails from "@/components/admin/admin-booking-issue-details";

export default async function AdminBookingIssueDetailsPage({ params }) {
  const { id } = await params;
  return <AdminBookingIssueDetails issueId={id} />;
}
