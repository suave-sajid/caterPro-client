const roleDashboardPaths = {
  admin: "/dashboard/admin",
  manager: "/dashboard/manager",
  customer: "/dashboard/customer",
};

export function getUserRoleKey(role) {
  if (typeof role !== "string") {
    return null;
  }

  const normalizedRole = role.toLowerCase().replace(/[\s_-]+/g, "");
  if (normalizedRole === "admin") {
    return "admin";
  }
  if (
    normalizedRole === "manager" ||
    normalizedRole === "cateringmanager"
  ) {
    return "manager";
  }
  if (normalizedRole === "customer") {
    return "customer";
  }

  return null;
}

export function getRoleDashboardPath(role) {
  const roleKey = getUserRoleKey(role);
  return roleDashboardPaths[roleKey] || "/";
}

export function getSafeInternalPath(path, origin = window.location.origin) {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) {
    return null;
  }

  try {
    const url = new URL(path, origin);
    if (url.origin !== origin) {
      return null;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
