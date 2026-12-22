import {
  Boxes,
  BriefcaseBusiness,
  CalendarDays,
  ChefHat,
  ClipboardList,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  LifeBuoy,
  PackageSearch,
  Settings,
  ShieldCheck,
  Star,
  UsersRound,
  Utensils,
  UserRound,
} from "lucide-react";

export const dashboardRoles = {
  admin: {
    label: "Administrator",
    path: "/dashboard/admin",
    title: "Platform overview",
    description:
      "A central workspace for keeping CaterPro's catering marketplace organized.",
    navigation: [
      { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
      { label: "Catering Managers", href: "/dashboard/admin/managers", icon: UsersRound },
      { label: "Customers", href: "/dashboard/admin/customers", icon: UsersRound },
      { label: "Catering Packages", href: "/dashboard/admin/packages", icon: ChefHat },
      { label: "Categories", href: "/dashboard/admin/categories", icon: Boxes },
      { label: "All Bookings", href: "/dashboard/admin/bookings", icon: ClipboardList },
      { label: "Booking Issues", href: "/dashboard/admin/booking-issues", icon: LifeBuoy },
      { label: "Transactions", href: "/dashboard/admin/transactions", icon: CreditCard },
      { label: "Visit Website", href: "/", icon: ExternalLink, external: true },
    ],
  },
  manager: {
    label: "Catering Manager",
    path: "/dashboard/manager",
    title: "Overview",
    description:
      "A dedicated workspace for managing your catering business on CaterPro.",
    navigation: [
      { label: "Overview", href: "/dashboard/manager", icon: LayoutDashboard },
      { label: "My Packages", href: "/dashboard/manager/packages", icon: Utensils },
      { label: "Booking Requests", href: "/dashboard/manager/bookings", icon: ClipboardList },
      { label: "Event Management", href: "/dashboard/manager/events", icon: CalendarDays },
      { label: "Payments & Revenue", href: "/dashboard/manager/payments", icon: CreditCard },
      { label: "Business Profile", href: "/dashboard/manager/profile", icon: UserRound },
    ],
  },
  customer: {
    label: "Customer",
    path: "/dashboard/customer",
    title: "Overview",
    description:
      "Explore catering options and keep your event planning in one place.",
    navigation: [
      { label: "Overview", href: "/dashboard/customer", icon: LayoutDashboard },
      { label: "Explore Packages", href: "/dashboard/customer/packages", icon: PackageSearch },
      { label: "My Bookings", href: "/dashboard/customer/bookings", icon: ClipboardList },
      { label: "My Issues", href: "/dashboard/customer/issues", icon: LifeBuoy },
      { label: "Payment History", href: "/dashboard/customer/payments", icon: CreditCard },
      { label: "My Profile", href: "/dashboard/customer/profile", icon: UserRound },
      { label: "Apply as Manager", href: "/dashboard/customer/apply-manager", icon: BriefcaseBusiness },
    ],
  },
};

export const dashboardSections = {
  admin: {
    categories: {
      title: "Categories",
      description: "Organize the catering options customers can discover.",
      icon: Boxes,
    },
    packages: {
      title: "Packages",
      description: "Review catering packages across the marketplace.",
      icon: Utensils,
    },
    customers: {
      title: "Customers",
      description: "Manage customer accounts and marketplace access.",
      icon: UsersRound,
    },
    settings: {
      title: "Settings",
      description: "Configure your CaterPro administration preferences.",
      icon: Settings,
    },
  },
  manager: {
    packages: {
      title: "My Packages",
      description: "Keep your catering packages up to date.",
      icon: Utensils,
    },
    bookings: {
      title: "Booking Requests",
      description: "Review incoming requests from customers.",
      icon: ClipboardList,
    },
    events: {
      title: "Event Management",
      description: "Track preparation and progress for confirmed events.",
      icon: CalendarDays,
    },
    payments: {
      title: "Payments & Revenue",
      description: "Review payment records and verified revenue.",
      icon: CreditCard,
    },
    profile: {
      title: "Business Profile",
      description: "Manage the details customers see about your business.",
      icon: UserRound,
    },
  },
  customer: {
    orders: {
      title: "My orders",
      description: "Keep track of catering for your upcoming events.",
      icon: ClipboardList,
    },
    saved: {
      title: "Saved packages",
      description: "Return to catering options you have saved.",
      icon: Star,
    },
    account: {
      title: "My Profile",
      description: "Review your CaterPro account details.",
      icon: UserRound,
    },
    payments: {
      title: "Payment History",
      description: "Review payments for your CaterPro bookings.",
      icon: CreditCard,
    },
  },
};

export const roleIcons = {
  admin: ShieldCheck,
  manager: Utensils,
  customer: UserRound,
};
