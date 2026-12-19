export const adminOverviewData = {
  metrics: [
    {
      label: "Total Customers",
      value: 4286,
      detail: "Registered across the platform",
      icon: "customers",
    },
    {
      label: "Total Catering Managers",
      value: 128,
      detail: "Active marketplace partners",
      icon: "managers",
    },
    {
      label: "Total Packages",
      value: 342,
      detail: "Published catering packages",
      icon: "packages",
    },
    {
      label: "Total Bookings",
      value: 1284,
      detail: "Bookings across all statuses",
      icon: "bookings",
    },
    {
      label: "Completed Events",
      value: 734,
      detail: "Events marked as completed",
      icon: "completed",
    },
    {
      label: "Total Revenue Received",
      value: 4280500,
      detail: "Payments recorded in BDT",
      icon: "revenue",
      format: "currency",
    },
  ],
  monthlyRevenue: [
    { month: "Jul", revenue: 570000 },
    { month: "Aug", revenue: 612000 },
    { month: "Sep", revenue: 685000 },
    { month: "Oct", revenue: 710000 },
    { month: "Nov", revenue: 828000 },
    { month: "Dec", revenue: 875000 },
  ],
  bookingStatuses: [
    { status: "Completed", count: 734 },
    { status: "Confirmed", count: 288 },
    { status: "Pending", count: 166 },
    { status: "Cancelled", count: 96 },
  ],
  recentBookings: [
    {
      id: "CP-2481",
      customer: "Nabila Rahman",
      packageName: "The Garden Feast",
      eventDate: "2026-12-28",
      amount: 185000,
      bookingStatus: "Confirmed",
      paymentStatus: "Paid",
    },
    {
      id: "CP-2480",
      customer: "Tanvir Ahmed",
      packageName: "Bengal Heritage Buffet",
      eventDate: "2026-12-22",
      amount: 96000,
      bookingStatus: "Pending",
      paymentStatus: "Unpaid",
    },
    {
      id: "CP-2479",
      customer: "Farzana Islam",
      packageName: "Golden Hour Celebration",
      eventDate: "2026-12-15",
      amount: 162500,
      unpaidAmount: 162500,
      bookingStatus: "Completed",
      paymentStatus: "Unpaid",
    },
    {
      id: "CP-2478",
      customer: "Rafi Chowdhury",
      packageName: "The Garden Feast",
      eventDate: "2026-12-12",
      amount: 220000,
      bookingStatus: "Completed",
      paymentStatus: "Paid",
    },
    {
      id: "CP-2477",
      customer: "Nusrat Jahan",
      packageName: "Bengal Heritage Buffet",
      eventDate: "2026-12-30",
      amount: 135000,
      bookingStatus: "Confirmed",
      paymentStatus: "Partial",
    },
    {
      id: "CP-2476",
      customer: "Samiul Hasan",
      packageName: "Golden Hour Celebration",
      eventDate: "2026-12-11",
      amount: 184000,
      unpaidAmount: 184000,
      bookingStatus: "Completed",
      paymentStatus: "Unpaid",
    },
  ],
  popularPackages: [
    {
      id: "garden-feast",
      name: "The Garden Feast",
      manager: "Rahim Catering Co.",
      bookings: 182,
      image:
        "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=320&q=80",
    },
    {
      id: "bengal-heritage",
      name: "Bengal Heritage Buffet",
      manager: "Nusrat's Table",
      bookings: 146,
      image:
        "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=320&q=80",
    },
    {
      id: "golden-hour",
      name: "Golden Hour Celebration",
      manager: "Mezban House",
      bookings: 121,
      image:
        "https://images.unsplash.com/photo-1515003197210-e0cd7184f8d3?auto=format&fit=crop&w=320&q=80",
    },
  ],
};

export const awaitingPaymentBookings = adminOverviewData.recentBookings.filter(
  (booking) =>
    booking.bookingStatus === "Completed" &&
    booking.paymentStatus === "Unpaid",
);
