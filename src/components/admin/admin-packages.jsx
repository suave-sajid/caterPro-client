"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Search,
  Utensils,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { apiRequest } from "@/lib/api-client";

const PAGE_SIZE = 10;
const NEW_PACKAGE_WINDOW_MS = 24 * 60 * 60 * 1000;

const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
});

const statusStyles = {
  draft: "bg-amber-500/15 text-amber-900 dark:text-amber-200",
  published: "bg-primary/10 text-primary",
  archived: "bg-muted text-muted-foreground",
};

function isCategory(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    (typeof value.id === "string" || typeof value._id === "string") &&
    typeof value.name === "string" &&
    typeof value.isActive === "boolean"
  );
}

function isManager(value) {
  return (
    value === null ||
    (value !== null &&
      typeof value === "object" &&
      typeof value.id === "string" &&
      (typeof value.name === "string" || value.name === null) &&
      (typeof value.email === "string" || value.email === null) &&
      (typeof value.image === "string" || value.image === null))
  );
}

function isPackage(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    Array.isArray(value.images) &&
    value.images.every((image) => typeof image === "string") &&
    (value.category === null || isCategory(value.category)) &&
    typeof value.pricePerPerson === "number" &&
    Number.isFinite(value.pricePerPerson) &&
    value.pricePerPerson > 0 &&
    isManager(value.manager) &&
    ["draft", "published", "archived"].includes(value.status) &&
    (typeof value.createdAt === "string" || value.createdAt === null)
  );
}

function isPagination(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    Number.isInteger(value.totalCount) &&
    Number.isInteger(value.currentPage) &&
    Number.isInteger(value.totalPages) &&
    Number.isInteger(value.pageSize)
  );
}

function isPackageList(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    Array.isArray(value.items) &&
    value.items.every(isPackage) &&
    isPagination(value.pagination)
  );
}

function isPackageDetails(value) {
  return (
    isPackage(value) &&
    typeof value.description === "string" &&
    typeof value.categoryId === "string" &&
    Number.isInteger(value.minimumGuestCount) &&
    Array.isArray(value.menuItems) &&
    typeof value.managerId === "string"
  );
}

function categoryId(category) {
  return String(category.id ?? category._id);
}

function getImageUrl(value) {
  if (typeof value !== "string" || !value) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function isNewPackage(createdAt, now = Date.now()) {
  const createdTime = Date.parse(createdAt);
  const age = now - createdTime;
  return Number.isFinite(createdTime) && age >= 0 && age <= NEW_PACKAGE_WINDOW_MS;
}

function formatStatus(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function PackageImage({ images, name, className = "" }) {
  const [failed, setFailed] = useState(false);
  const src = getImageUrl(images?.[0]);

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted text-muted-foreground ${className}`}
    >
      {src && !failed ? (
        // Package images are constrained to HTTP(S) URLs by the API.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <ImageOff size={18} aria-hidden="true" />
      )}
    </span>
  );
}

function PackageStatus({ status }) {
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${
        statusStyles[status] || statusStyles.draft
      }`}
    >
      {formatStatus(status)}
    </span>
  );
}

function NewPackageTag() {
  return (
    <span className="inline-flex min-h-7 items-center rounded-full bg-sky-500/10 px-2.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
      New
    </span>
  );
}

function PackageActions({ cateringPackage, pending, onDetails, onManage }) {
  return (
    <div className="flex items-center justify-end gap-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onDetails(cateringPackage)}
        disabled={pending}
      >
        Details
      </Button>
      {cateringPackage.status !== "archived" && (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onManage({
              type: "visibility",
              cateringPackage,
              status: cateringPackage.status === "published" ? "draft" : "published",
            })}
            disabled={pending}
          >
            {cateringPackage.status === "published" ? "Set to draft" : "Publish"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Archive ${cateringPackage.name}`}
            onClick={() => onManage({ type: "archive", cateringPackage })}
            disabled={pending}
          >
            <Archive size={16} aria-hidden="true" />
          </Button>
        </>
      )}
    </div>
  );
}

function PackageTableRows({
  packages,
  packageNumberOffset,
  loading,
  busyPackageId,
  onDetails,
  onManage,
}) {
  if (loading) {
    return Array.from({ length: 5 }, (_, index) => (
      <tr key={index} aria-hidden="true">
        <td colSpan={6} className="px-5 py-4">
          <div className="h-8 animate-pulse rounded bg-muted" />
        </td>
      </tr>
    ));
  }

  if (packages.length === 0) {
    return (
      <tr>
        <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-foreground">
          No packages found.
        </td>
      </tr>
    );
  }

  return packages.map((cateringPackage, index) => (
    <tr key={cateringPackage.id} className="border-t border-border/70">
      <td className="whitespace-nowrap px-5 py-4 font-medium text-muted-foreground">
        {packageNumberOffset + index + 1}
      </td>
      <td className="px-5 py-4">
        <div className="flex min-w-56 items-center gap-3">
          <PackageImage
            images={cateringPackage.images}
            name={cateringPackage.name}
            className="size-12"
          />
          <span className="min-w-0">
            <span className="block truncate font-medium text-foreground">
              {cateringPackage.name}
            </span>
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
              {cateringPackage.category?.name || "Category unavailable"}
            </span>
          </span>
        </div>
      </td>
      <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
        {cateringPackage.manager?.name || cateringPackage.manager?.email || "Unknown manager"}
      </td>
      <td className="whitespace-nowrap px-5 py-4 font-medium text-foreground">
        {currencyFormatter.format(cateringPackage.pricePerPerson)}
      </td>
      <td className="px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <PackageStatus status={cateringPackage.status} />
          {isNewPackage(cateringPackage.createdAt) && <NewPackageTag />}
        </div>
      </td>
      <td className="px-5 py-4">
        <PackageActions
          cateringPackage={cateringPackage}
          pending={busyPackageId === cateringPackage.id}
          onDetails={onDetails}
          onManage={onManage}
        />
      </td>
    </tr>
  ));
}

function PackageCards({
  packages,
  packageNumberOffset,
  loading,
  busyPackageId,
  onDetails,
  onManage,
}) {
  if (loading) {
    return (
      <div className="space-y-3 p-4 md:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-40 animate-pulse rounded-xl border border-border/70 bg-muted/50"
          />
        ))}
      </div>
    );
  }

  if (packages.length === 0) {
    return (
      <p className="border-t border-border/70 px-5 py-10 text-center text-sm text-muted-foreground md:hidden">
        No packages found.
      </p>
    );
  }

  return (
    <div className="space-y-3 border-t border-border/70 p-4 md:hidden">
      {packages.map((cateringPackage, index) => (
        <article
          key={cateringPackage.id}
          className="rounded-xl border border-border/70 bg-background/70 p-4"
        >
          <div className="flex items-center gap-3">
            <PackageImage
              images={cateringPackage.images}
              name={cateringPackage.name}
              className="size-14"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Package #{packageNumberOffset + index + 1}
              </p>
              <p className="truncate text-sm font-semibold text-foreground">
                {cateringPackage.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {cateringPackage.category?.name || "Category unavailable"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {cateringPackage.manager?.name || cateringPackage.manager?.email || "Unknown manager"}
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PackageStatus status={cateringPackage.status} />
              {isNewPackage(cateringPackage.createdAt) && <NewPackageTag />}
              <span className="text-sm font-semibold text-foreground">
                {currencyFormatter.format(cateringPackage.pricePerPerson)}
              </span>
            </div>
            <PackageActions
              cateringPackage={cateringPackage}
              pending={busyPackageId === cateringPackage.id}
              onDetails={onDetails}
              onManage={onManage}
            />
          </div>
        </article>
      ))}
    </div>
  );
}

function PackageDetails({ packageId, state, loading, onClose, onRetry }) {
  if (!packageId) return null;
  const cateringPackage = state.result;

  return (
    <Dialog.Root
      open={Boolean(packageId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/35 backdrop-blur-[2px]" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-5">
          <Dialog.Popup className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-border/80 bg-card p-5 shadow-2xl outline-none sm:max-w-4xl sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-base font-semibold text-foreground">
                  Package details
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                  Package, category, and manager information.
                </Dialog.Description>
              </div>
              <Dialog.Close
                type="button"
                aria-label="Close package details"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <X size={17} aria-hidden="true" />
              </Dialog.Close>
            </div>

            {loading ? (
              <div role="status" aria-label="Loading package details" className="mt-5 space-y-3">
                <div className="h-32 animate-pulse rounded-xl bg-muted" />
                <div className="h-24 animate-pulse rounded-xl bg-muted" />
              </div>
            ) : state.error ? (
              <div role="alert" className="mt-5 rounded-xl bg-destructive/5 p-4 text-sm text-destructive">
                <p>Package details could not be loaded: {state.error}</p>
                <Button type="button" variant="outline" className="mt-3" onClick={onRetry}>
                  Retry
                </Button>
              </div>
            ) : cateringPackage ? (
              <>
                <div className="mt-5 flex flex-col gap-5 rounded-xl border border-border/70 bg-background/70 p-4 sm:flex-row">
                  <PackageImage
                    images={cateringPackage.images}
                    name={cateringPackage.name}
                    className="h-44 w-full sm:w-56"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-foreground">
                        {cateringPackage.name}
                      </h3>
                      <PackageStatus status={cateringPackage.status} />
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                      {cateringPackage.description}
                    </p>
                    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-muted-foreground">Category</dt>
                        <dd className="mt-1 font-medium text-foreground">
                          {cateringPackage.category?.name || "Category unavailable"}
                          {cateringPackage.category && !cateringPackage.category.isActive
                            ? " (inactive)"
                            : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Price per person</dt>
                        <dd className="mt-1 font-medium text-foreground">
                          {currencyFormatter.format(cateringPackage.pricePerPerson)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Minimum guests</dt>
                        <dd className="mt-1 font-medium text-foreground">
                          {cateringPackage.minimumGuestCount}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Created</dt>
                        <dd className="mt-1 font-medium text-foreground">
                          {formatDate(cateringPackage.createdAt)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  <div className="rounded-xl border border-border/70 p-4">
                    <h3 className="text-sm font-semibold text-foreground">Catering manager</h3>
                    <p className="mt-2 text-sm text-foreground">
                      {cateringPackage.manager?.name || "Manager information unavailable"}
                    </p>
                    {cateringPackage.manager?.email && (
                      <p className="mt-1 break-all text-xs text-muted-foreground">
                        {cateringPackage.manager.email}
                      </p>
                    )}
                  </div>
                  <div className="rounded-xl border border-border/70 p-4">
                    <h3 className="text-sm font-semibold text-foreground">Menu items</h3>
                    {cateringPackage.menuItems.length > 0 ? (
                      <ul className="mt-2 space-y-2">
                        {cateringPackage.menuItems.map((item, index) => (
                          <li key={item._id || `${item.name}-${index}`} className="text-sm">
                            <p className="font-medium text-foreground">{item.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.foodCategory}
                              {item.description ? ` · ${item.description}` : ""}
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-muted-foreground">
                        No menu items listed.
                      </p>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function AdminPackages() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [categoryReloadKey, setCategoryReloadKey] = useState(0);
  const [categoryState, setCategoryState] = useState({
    key: null,
    categories: [],
    error: "",
  });
  const [requestState, setRequestState] = useState({
    key: null,
    result: null,
    error: "",
  });
  const [selectedPackageId, setSelectedPackageId] = useState(null);
  const [detailsReloadKey, setDetailsReloadKey] = useState(0);
  const [detailsState, setDetailsState] = useState({
    key: null,
    result: null,
    error: "",
  });
  const [confirmation, setConfirmation] = useState(null);
  const [busyPackageId, setBusyPackageId] = useState(null);

  const requestKey = `${page}:${search}:${category}:${status}:${reloadKey}`;
  const detailsKey = selectedPackageId
    ? `${selectedPackageId}:${detailsReloadKey}`
    : null;

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
      sort: "newest",
    });
    if (search) query.set("search", search);
    if (category) query.set("categoryId", category);
    if (status) query.set("status", status);

    apiRequest(`/packages/admin?${query.toString()}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isPackageList(result)) {
          throw new Error("The CaterPro API returned invalid package data.");
        }
        setRequestState({ key: requestKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setRequestState({
            key: requestKey,
            result: null,
            error: requestError.message || "Unable to load packages.",
          });
        }
      });

    return () => controller.abort();
  }, [page, search, category, status, reloadKey, requestKey]);

  useEffect(() => {
    const controller = new AbortController();

    apiRequest("/admin/categories", {
      authenticated: true,
      signal: controller.signal,
    })
      .then((categories) => {
        if (!Array.isArray(categories) || !categories.every(isCategory)) {
          throw new Error("The CaterPro API returned invalid category data.");
        }
        setCategoryState({
          key: categoryReloadKey,
          categories,
          error: "",
        });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setCategoryState({
            key: categoryReloadKey,
            categories: [],
            error: requestError.message || "Unable to load categories.",
          });
        }
      });

    return () => controller.abort();
  }, [categoryReloadKey]);

  useEffect(() => {
    if (!selectedPackageId) return undefined;
    const controller = new AbortController();

    apiRequest(`/packages/admin/${encodeURIComponent(selectedPackageId)}`, {
      authenticated: true,
      signal: controller.signal,
    })
      .then((result) => {
        if (!isPackageDetails(result)) {
          throw new Error("The CaterPro API returned invalid package details.");
        }
        setDetailsState({ key: detailsKey, result, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setDetailsState({
            key: detailsKey,
            result: null,
            error: requestError.message || "Unable to load package details.",
          });
        }
      });

    return () => controller.abort();
  }, [selectedPackageId, detailsReloadKey, detailsKey]);

  const isCurrentRequest = requestState.key === requestKey;
  const loading = !isCurrentRequest;
  const result = isCurrentRequest ? requestState.result : null;
  const error = isCurrentRequest ? requestState.error : "";
  const packages = result?.items || [];
  const pagination = result?.pagination;
  const packageNumberOffset = (page - 1) * PAGE_SIZE;
  const categories = categoryState.key === categoryReloadKey
    ? categoryState.categories
    : [];
  const categoryError = categoryState.key === categoryReloadKey
    ? categoryState.error
    : "";
  const isCurrentDetails = detailsState.key === detailsKey;
  const detailsLoading = Boolean(selectedPackageId) && !isCurrentDetails;
  const packageDetails = isCurrentDetails
    ? detailsState
    : { key: detailsKey, result: null, error: "" };

  function applyFilters(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setSelectedPackageId(null);
  }

  function changeFilter(setter, value) {
    setter(value);
    setPage(1);
    setSelectedPackageId(null);
  }

  function viewDetails(cateringPackage) {
    if (cateringPackage.id === selectedPackageId) {
      setSelectedPackageId(null);
      return;
    }
    setDetailsState({ key: null, result: null, error: "" });
    setDetailsReloadKey(0);
    setSelectedPackageId(cateringPackage.id);
  }

  async function confirmManagementAction() {
    if (!confirmation) return;
    const { type, cateringPackage } = confirmation;
    setBusyPackageId(cateringPackage.id);

    try {
      if (type === "archive") {
        await apiRequest(`/packages/admin/${encodeURIComponent(cateringPackage.id)}`, {
          method: "DELETE",
          authenticated: true,
        });
      } else {
        await apiRequest(
          `/packages/admin/${encodeURIComponent(cateringPackage.id)}/visibility`,
          {
            method: "PATCH",
            body: { status: confirmation.status },
            authenticated: true,
          },
        );
      }

      toast.success(
        type === "archive"
          ? "Package archived."
          : `Package ${confirmation.status === "published" ? "published" : "set to draft"}.`,
      );
      setConfirmation(null);
      setSelectedPackageId(null);
      setPage(1);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      toast.error(requestError.message || "The package update could not be completed.");
    } finally {
      setBusyPackageId(null);
    }
  }

  const confirmationTitle = confirmation?.type === "archive"
    ? "Archive package?"
    : confirmation?.status === "published"
      ? "Publish package?"
      : "Set package to draft?";
  const confirmationDescription = confirmation?.type === "archive"
    ? `${confirmation.cateringPackage.name} will be archived and removed from public listings.`
    : confirmation?.status === "published"
      ? `${confirmation.cateringPackage.name} will be visible to customers if its category is active.`
      : `${confirmation?.cateringPackage.name} will no longer appear in public listings.`;

  return (
    <div className="space-y-7">
      <header>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Administrator
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Catering Packages
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Review marketplace packages, their categories and managers, and control visibility.
        </p>
      </header>

      <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border/70 p-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <h2 className="font-semibold text-foreground">All packages</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {pagination ? `${pagination.totalCount} packages` : "Search and filter the marketplace"}
            </p>
          </div>
          <form
            onSubmit={applyFilters}
            className="grid gap-3 sm:grid-cols-[minmax(12rem,1fr)_minmax(10rem,auto)_9rem_auto]"
          >
            <label className="relative block">
              <span className="sr-only">Search packages by name</span>
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search packages"
                className="min-h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
              />
            </label>
            <label>
              <span className="sr-only">Filter by category</span>
              <select
                value={category}
                onChange={(event) => changeFilter(setCategory, event.target.value)}
                className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option key={categoryId(item)} value={categoryId(item)}>
                    {item.name}{item.isActive ? "" : " (inactive)"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by package status</span>
              <select
                value={status}
                onChange={(event) => changeFilter(setStatus, event.target.value)}
                className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                <option value="">All statuses</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <Button type="submit" className="min-h-10 gap-2">
              <Search size={15} aria-hidden="true" />
              Search
            </Button>
          </form>
        </div>

        {categoryError && (
          <div
            role="alert"
            className="flex flex-col gap-2 border-b border-border/70 px-5 py-3 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <p>Category filters could not be loaded: {categoryError}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCategoryReloadKey((key) => key + 1)}
            >
              Retry categories
            </Button>
          </div>
        )}

        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-3 px-5 py-8 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <p>Packages could not be loaded: {error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Retry
            </Button>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3">#</th>
                    <th scope="col" className="px-5 py-3">Package</th>
                    <th scope="col" className="px-5 py-3">Manager</th>
                    <th scope="col" className="px-5 py-3">Price / person</th>
                    <th scope="col" className="px-5 py-3">Status</th>
                    <th scope="col" className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody aria-busy={loading}>
                  <PackageTableRows
                    packages={packages}
                    packageNumberOffset={packageNumberOffset}
                    loading={loading}
                    busyPackageId={busyPackageId}
                    onDetails={viewDetails}
                    onManage={setConfirmation}
                  />
                </tbody>
              </table>
            </div>
            <PackageCards
              packages={packages}
              packageNumberOffset={packageNumberOffset}
              loading={loading}
              busyPackageId={busyPackageId}
              onDetails={viewDetails}
              onManage={setConfirmation}
            />
          </>
        )}

        {!error && pagination && pagination.totalPages > 0 && (
          <div className="flex items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
            <p className="text-sm text-muted-foreground">
              Page {pagination.currentPage} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={loading || page <= 1}
              >
                <ChevronLeft size={15} aria-hidden="true" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPage((current) => current + 1)}
                disabled={loading || page >= pagination.totalPages}
              >
                Next
                <ChevronRight size={15} aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </section>

      <PackageDetails
        packageId={selectedPackageId}
        state={packageDetails}
        loading={detailsLoading}
        onClose={() => setSelectedPackageId(null)}
        onRetry={() => setDetailsReloadKey((key) => key + 1)}
      />

      <ConfirmDialog
        open={Boolean(confirmation)}
        title={confirmationTitle}
        description={confirmationDescription}
        confirmLabel={
          confirmation?.type === "archive"
            ? "Archive package"
            : confirmation?.status === "published"
              ? "Publish package"
              : "Set to draft"
        }
        cancelLabel="Cancel"
        pendingLabel="Saving…"
        destructive={
          confirmation?.type === "archive" || confirmation?.status === "draft"
        }
        pending={Boolean(
          confirmation && busyPackageId === confirmation.cateringPackage.id,
        )}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
        onConfirm={confirmManagementAction}
      />
    </div>
  );
}
