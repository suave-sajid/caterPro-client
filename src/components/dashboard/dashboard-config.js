import {
  Boxes,
  ClipboardList,
  LayoutDashboard,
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
    path: "/admin/dashboard",
    title: "Platform overview",
    description:
      "A central workspace for keeping CaterPro's catering marketplace organized.",
    navigation: [
      { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Categories", href: "/admin/categories", icon: Boxes },
      { label: "Packages", href: "/admin/packages", icon: Utensils },
      { label: "Customers", href: "/admin/customers", icon: UsersRound },
      { label: "Settings", href: "/admin/settings", icon: Settings },
    ],
  },
  caterer: {
    label: "Catering Manager",
    path: "/caterer/dashboard",
    title: "Manager workspace",
    description:
      "Manage your catering presence and keep your packages ready for customers.",
    navigation: [
      { label: "Dashboard", href: "/caterer/dashboard", icon: LayoutDashboard },
      { label: "My packages", href: "/caterer/packages", icon: Utensils },
      { label: "Orders", href: "/caterer/orders", icon: ClipboardList },
      { label: "Profile", href: "/caterer/profile", icon: UserRound },
    ],
  },
  customer: {
    label: "Customer",
    path: "/customer/dashboard",
    title: "Your CaterPro",
    description:
      "Explore catering options and keep your event planning in one place.",
    navigation: [
      { label: "Dashboard", href: "/customer/dashboard", icon: LayoutDashboard },
      { label: "My orders", href: "/customer/orders", icon: ClipboardList },
      { label: "Saved packages", href: "/customer/saved", icon: Star },
      { label: "Account", href: "/customer/account", icon: UserRound },
      { label: "Browse catering", href: "/packages", icon: PackageSearch },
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
  caterer: {
    packages: {
      title: "My packages",
      description: "Keep your catering packages up to date.",
      icon: Utensils,
    },
    orders: {
      title: "Orders",
      description: "Review the latest activity for your catering business.",
      icon: ClipboardList,
    },
    profile: {
      title: "Business profile",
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
      title: "Account",
      description: "Review your CaterPro account details.",
      icon: UserRound,
    },
  },
};

export const roleIcons = {
  admin: ShieldCheck,
  caterer: Utensils,
  customer: UserRound,
};
