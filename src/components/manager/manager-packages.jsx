"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  Eye,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";

const PAGE_SIZE = 20;
const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
});

const statusStyles = {
  published: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  draft: "bg-amber-500/15 text-amber-900 dark:text-amber-200",
  archived: "bg-muted text-muted-foreground",
};

function getPrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? currencyFormatter.format(amount) : "—";
}

function ErrorNotice({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm leading-6 text-foreground">{message}</p>
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="shrink-0 gap-2"
        >
          <RefreshCw size={14} aria-hidden="true" />
          Retry
        </Button>
      )}
    </div>
  );
}

function PackageSkeleton() {
  return (
    <div aria-label="Loading packages" aria-busy="true" className="space-y-4">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-36 animate-pulse rounded-2xl border border-border bg-card"
        />
      ))}
    </div>
  );
}

function DialogFrame({ title, children, onClose, wide = false }) {
  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-foreground/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-dialog-title"
        className={`max-h-[94vh] w-full overflow-y-auto rounded-t-3xl border border-border bg-card p-5 shadow-2xl sm:rounded-3xl sm:p-7 ${
          wide ? "max-w-3xl" : "max-w-xl"
        }`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2
            id="manager-dialog-title"
            className="text-xl font-semibold tracking-tight text-foreground"
          >
            {title}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </Button>
        </div>
        {children}
      </section>
    </div>
  );
}

function TextField({ label, className = "", ...props }) {
  const id = props.id || `manager-field-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <label htmlFor={id} className={`block space-y-1.5 ${className}`}>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <input
        {...props}
        id={id}
        className="min-h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-60"
      />
    </label>
  );
}

function TextAreaField({ label, className = "", ...props }) {
  const id = props.id || `manager-field-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <label htmlFor={id} className={`block space-y-1.5 ${className}`}>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <textarea
        {...props}
        id={id}
        className="min-h-24 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-60"
      />
    </label>
  );
}

function PackageEditor({
  cateringPackage,
  categories,
  error,
  pending,
  onClose,
  onSave,
}) {
  const [images, setImages] = useState(
    (cateringPackage?.images || []).join("\n"),
  );
  const [menuItems, setMenuItems] = useState(
    (cateringPackage?.menuItems || []).map((item) => ({
      ...item,
      name: item.name || "",
      description: item.description || "",
      foodCategory: item.foodCategory || "",
      image: item.image || "",
    })),
  );

  async function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const imageList = images
      .split(/\r?\n/)
      .map((image) => image.trim())
      .filter(Boolean);

    await onSave({
      name: String(formData.get("name") || "").trim(),
      description: String(formData.get("description") || "").trim(),
      additionalInformation: String(formData.get("additionalInformation") || "").trim(),
      categoryId: String(formData.get("categoryId") || ""),
      pricePerPerson: Number(formData.get("pricePerPerson")),
      minimumGuestCount: Number(formData.get("minimumGuestCount")),
      images: imageList,
      menuItems: menuItems.map((item) => ({
        name: item.name.trim(),
        description: item.description.trim(),
        foodCategory: item.foodCategory.trim(),
        ...(item.image.trim() ? { image: item.image.trim() } : {}),
      })),
      status: String(formData.get("status") || "draft"),
    });
  }

  function updateMenuItem(index, field, value) {
    setMenuItems((current) => current.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [field]: value } : item
    )));
  }

  return (
    <DialogFrame
      title={cateringPackage ? "Edit package" : "Create package"}
      onClose={onClose}
      wide
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <ErrorNotice message={error} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Package name"
            name="name"
            defaultValue={cateringPackage?.name || ""}
            minLength={2}
            maxLength={120}
            required
            autoFocus
            className="sm:col-span-2"
          />
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Category</span>
            <select
              name="categoryId"
              defaultValue={String(cateringPackage?.categoryId || "")}
              required
              className="min-h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <option value="" disabled>
                Choose an active category
              </option>
              {categories.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <TextField
            label="Price per person (BDT)"
            name="pricePerPerson"
            type="number"
            min="0.01"
            step="0.01"
            defaultValue={cateringPackage?.pricePerPerson ?? ""}
            required
          />
          <TextField
            label="Minimum guests"
            name="minimumGuestCount"
            type="number"
            min="1"
            step="1"
            defaultValue={cateringPackage?.minimumGuestCount ?? ""}
            required
          />
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Availability status</span>
            <select
              name="status"
              defaultValue={cateringPackage?.status === "published" ? "published" : "draft"}
              className="min-h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <option value="draft">Draft — hidden from customers</option>
              <option value="published">Published — visible to customers</option>
            </select>
          </label>
          <TextAreaField
            label="Description"
            name="description"
            defaultValue={cateringPackage?.description || ""}
            minLength={10}
            maxLength={5000}
            required
            className="sm:col-span-2"
          />
          <TextAreaField
            label="Additional information"
            name="additionalInformation"
            defaultValue={cateringPackage?.additionalInformation || ""}
            maxLength={5000}
            className="sm:col-span-2"
          />
          <TextAreaField
            label="Package image URLs"
            value={images}
            onChange={(event) => setImages(event.target.value)}
            placeholder="Add one HTTPS image URL per line"
            className="sm:col-span-2"
          />
        </div>
        <section className="space-y-4 rounded-2xl border border-border/80 bg-background p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Included menu items</h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                These items are stored inside this package.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMenuItems((current) => [
                ...current,
                { name: "", description: "", foodCategory: "", image: "" },
              ])}
              disabled={pending || menuItems.length >= 100}
              className="gap-2 self-start"
            >
              <Plus size={14} aria-hidden="true" />
              Add menu item
            </Button>
          </div>
          {menuItems.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
              No menu items added yet.
            </p>
          ) : (
            <div className="space-y-4">
              {menuItems.map((item, index) => (
                <div
                  key={item._id || index}
                  className="grid gap-4 rounded-xl border border-border/70 bg-card p-4 sm:grid-cols-2"
                >
                  <TextField
                    id={`package-menu-item-${index}-name`}
                    label={`Item ${index + 1} name`}
                    value={item.name}
                    onChange={(event) => updateMenuItem(index, "name", event.target.value)}
                    minLength={2}
                    maxLength={100}
                    required
                  />
                  <TextField
                    id={`package-menu-item-${index}-category`}
                    label="Food category"
                    value={item.foodCategory}
                    onChange={(event) => updateMenuItem(index, "foodCategory", event.target.value)}
                    placeholder="Main, side, dessert"
                    minLength={2}
                    maxLength={80}
                    required
                  />
                  <TextAreaField
                    id={`package-menu-item-${index}-description`}
                    label="Short description"
                    value={item.description}
                    onChange={(event) => updateMenuItem(index, "description", event.target.value)}
                    maxLength={1000}
                    required
                    className="sm:col-span-2"
                  />
                  <TextField
                    id={`package-menu-item-${index}-image`}
                    label="Item image URL (optional)"
                    type="url"
                    value={item.image}
                    onChange={(event) => updateMenuItem(index, "image", event.target.value)}
                    placeholder="https://…"
                  />
                  <div className="flex items-end justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setMenuItems((current) => current.filter(
                        (_menuItem, itemIndex) => itemIndex !== index,
                      ))}
                      disabled={pending}
                      className="gap-2 text-destructive hover:text-destructive"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Remove item
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        <p className="text-xs leading-5 text-muted-foreground">
          Images are entered as HTTP or HTTPS URLs; file uploads are not available.
        </p>
        {categories.length === 0 && (
          <p role="status" className="text-sm text-amber-800 dark:text-amber-200">
            An active category is required before a package can be saved.
          </p>
        )}
        <div className="flex flex-col-reverse justify-end gap-2 border-t border-border pt-4 sm:flex-row">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending || categories.length === 0} className="gap-2">
            {pending && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />}
            {pending ? "Saving…" : cateringPackage ? "Save changes" : "Create package"}
          </Button>
        </div>
      </form>
    </DialogFrame>
  );
}

function MenuItemEditor({ item, error, pending, onClose, onSave }) {
  async function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const image = String(formData.get("image") || "").trim();
    await onSave({
      name: String(formData.get("name") || "").trim(),
      description: String(formData.get("description") || "").trim(),
      foodCategory: String(formData.get("foodCategory") || "").trim(),
      ...(image ? { image } : {}),
    });
  }

  return (
    <DialogFrame
      title={item ? "Edit menu item" : "Add menu item"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <ErrorNotice message={error} />}
        <TextField
          label="Item name"
          name="name"
          defaultValue={item?.name || ""}
          minLength={2}
          maxLength={100}
          required
          autoFocus
        />
        <TextField
          label="Food category"
          name="foodCategory"
          defaultValue={item?.foodCategory || ""}
          minLength={2}
          maxLength={80}
          placeholder="For example: Main, Side, Dessert"
          required
        />
        <TextAreaField
          label="Short description"
          name="description"
          defaultValue={item?.description || ""}
          maxLength={1000}
          required
        />
        <TextField
          label="Image URL (optional)"
          name="image"
          type="url"
          defaultValue={item?.image || ""}
          placeholder="https://…"
        />
        <div className="flex flex-col-reverse justify-end gap-2 border-t border-border pt-4 sm:flex-row">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending} className="gap-2">
            {pending && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />}
            {pending ? "Saving…" : item ? "Save item" : "Add item"}
          </Button>
        </div>
      </form>
    </DialogFrame>
  );
}

function ConfirmAction({
  title,
  description,
  confirmLabel,
  error,
  pending,
  onCancel,
  onConfirm,
}) {
  return (
    <DialogFrame title={title} onClose={onCancel}>
      {error && <ErrorNotice message={error} />}
      <p className="text-sm leading-6 text-muted-foreground">{description}</p>
      <div className="mt-6 flex flex-col-reverse justify-end gap-2 border-t border-border pt-4 sm:flex-row">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={onConfirm}
          disabled={pending}
          className="gap-2"
        >
          {pending && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />}
          {pending ? "Working…" : confirmLabel}
        </Button>
      </div>
    </DialogFrame>
  );
}

function MenuItems({ cateringPackage, pending, onAdd, onEdit, onRemove }) {
  const items = Array.isArray(cateringPackage.menuItems) ? cateringPackage.menuItems : [];
  const isArchived = cateringPackage.status === "archived";

  return (
    <details className="mt-4 rounded-xl border border-border/80 bg-background">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
        <Utensils size={16} className="text-primary" aria-hidden="true" />
        Menu items <span className="text-muted-foreground">({items.length})</span>
        <ChevronDown size={15} className="ml-auto text-muted-foreground" aria-hidden="true" />
      </summary>
      <div className="space-y-3 border-t border-border p-4">
        {items.length > 0 ? (
          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li
                key={item._id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {item.foodCategory}{item.description ? ` · ${item.description}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit(item)}
                    disabled={pending || isArchived}
                    className="gap-1.5"
                  >
                    <Pencil size={13} aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemove(item)}
                    disabled={pending || isArchived}
                    className="gap-1.5 text-destructive hover:text-destructive"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-2 text-sm text-muted-foreground">
            No menu items have been added to this package.
          </p>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAdd}
          disabled={pending || isArchived}
          className="gap-2"
        >
          <Plus size={14} aria-hidden="true" />
          Add menu item
        </Button>
        {isArchived && (
          <p className="text-xs text-muted-foreground">
            Archived packages are read-only.
          </p>
        )}
      </div>
    </details>
  );
}

function PackageDetails({ cateringPackage, categoryName, onClose }) {
  const image = cateringPackage.images?.[0];
  const menuItems = Array.isArray(cateringPackage.menuItems)
    ? cateringPackage.menuItems
    : [];
  const statusClass = statusStyles[cateringPackage.status] || statusStyles.draft;

  return (
    <DialogFrame title="Package details" onClose={onClose} wide>
      <div className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt={cateringPackage.name} className="size-full object-cover" />
            ) : (
              <ImagePlus size={24} className="text-muted-foreground" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-foreground">{cateringPackage.name}</h3>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${statusClass}`}>
                {cateringPackage.status}
              </span>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
              {cateringPackage.description}
            </p>
          </div>
        </div>
        <dl className="grid gap-3 rounded-xl bg-muted/50 p-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted-foreground">Category</dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {categoryName || "Category unavailable"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Price per person</dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {getPrice(cateringPackage.pricePerPerson)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Minimum guests</dt>
            <dd className="mt-1 text-sm font-medium text-foreground">
              {Number(cateringPackage.minimumGuestCount).toLocaleString("en-BD")}
            </dd>
          </div>
        </dl>
        {cateringPackage.additionalInformation && (
          <section className="space-y-2">
            <h4 className="text-sm font-semibold text-foreground">Additional information</h4>
            <p className="whitespace-pre-line rounded-xl border border-border/80 p-4 text-sm leading-6 text-muted-foreground">
              {cateringPackage.additionalInformation}
            </p>
          </section>
        )}
        <section className="space-y-3">
          <h4 className="text-sm font-semibold text-foreground">
            Included menu items ({menuItems.length})
          </h4>
          {menuItems.length ? (
            <ul className="divide-y divide-border rounded-xl border border-border/80 px-4">
              {menuItems.map((item, index) => (
                <li key={item._id || `${item.name}-${index}`} className="py-3 first:pt-4 last:pb-4">
                  <div className="flex items-start gap-3">
                    {item.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt="" className="size-12 shrink-0 rounded-lg object-cover" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{item.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{item.foodCategory}</p>
                      <p className="mt-1 text-sm leading-5 text-muted-foreground">
                        {item.description || "No item description provided."}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">
              No menu items have been added to this package.
            </p>
          )}
        </section>
        <div className="flex justify-end border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </DialogFrame>
  );
}

function PackageCard({
  cateringPackage,
  categoryName,
  pending,
  onDetails,
  onEdit,
  onDelete,
  onMenu,
}) {
  const image = cateringPackage.images?.[0];
  const statusClass = statusStyles[cateringPackage.status] || statusStyles.draft;

  return (
    <article className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="size-full object-cover" />
          ) : (
            <ImagePlus size={22} className="text-muted-foreground" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-1 text-base font-semibold text-foreground">
              {cateringPackage.name}
            </h2>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${statusClass}`}>
              {cateringPackage.status}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground">
            {cateringPackage.description}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <span>{categoryName || "Category unavailable"}</span>
            <span>{getPrice(cateringPackage.pricePerPerson)} / person</span>
            <span>Minimum {Number(cateringPackage.minimumGuestCount).toLocaleString("en-BD")} guests</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-start gap-2 sm:flex-col sm:items-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onDetails}
            className="gap-1.5"
          >
            <Eye size={13} aria-hidden="true" />
            View details
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onEdit}
            disabled={pending || cateringPackage.status === "archived"}
            className="gap-1.5"
          >
            <Pencil size={13} aria-hidden="true" />
            Edit
          </Button>
          {cateringPackage.status !== "archived" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onDelete}
              disabled={pending}
              className="gap-1.5 text-destructive hover:text-destructive"
            >
              <Trash2 size={13} aria-hidden="true" />
              Delete
            </Button>
          )}
        </div>
      </div>
      <MenuItems
        cateringPackage={cateringPackage}
        pending={pending}
        onAdd={() => onMenu(null)}
        onEdit={(item) => onMenu(item)}
        onRemove={(item) => onMenu({ action: "remove", item })}
      />
    </article>
  );
}

export default function ManagerPackages() {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [packageState, setPackageState] = useState({
    status: "loading",
    items: [],
    pagination: null,
    error: "",
  });
  const [categoryState, setCategoryState] = useState({
    status: "loading",
    categories: [],
    error: "",
  });
  const [packageEditor, setPackageEditor] = useState(null);
  const [detailPackage, setDetailPackage] = useState(null);
  const [menuEditor, setMenuEditor] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [mutationState, setMutationState] = useState({
    pending: false,
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadPackages() {
      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
          sort: "newest",
        });
        if (search) query.set("search", search);
        if (categoryFilter) query.set("categoryId", categoryFilter);
        const result = await apiRequest(
          `/packages/mine?${query.toString()}`,
          { signal: controller.signal, authenticated: true },
        );
        if (!Array.isArray(result?.items) || !result?.pagination) {
          throw new Error("The API returned an unexpected package list.");
        }
        setPackageState({
          status: "success",
          items: result.items,
          pagination: result.pagination,
          error: "",
        });
      } catch (error) {
        if (error?.name === "AbortError") return;
        setPackageState({
          status: "error",
          items: [],
          pagination: null,
          error: error.message,
        });
      }
    }

    loadPackages();
    return () => controller.abort();
  }, [page, retry, search, categoryFilter]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const categories = await apiRequest("/categories", {
          signal: controller.signal,
        });
        if (!Array.isArray(categories)) {
          throw new Error("The API returned an unexpected category list.");
        }
        setCategoryState({ status: "success", categories, error: "" });
      } catch (error) {
        if (error?.name === "AbortError") return;
        setCategoryState({
          status: "error",
          categories: [],
          error: error.message,
        });
      }
    }

    loadCategories();
    return () => controller.abort();
  }, [retry]);

  const categoryNames = useMemo(
    () => new Map(categoryState.categories.map((category) => [String(category._id), category.name])),
    [categoryState.categories],
  );

  function reload() {
    setPackageState((current) => ({ ...current, status: "loading", error: "" }));
    setRetry((current) => current + 1);
  }

  function applyFilters(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  }

  function clearFilters() {
    setSearchDraft("");
    setSearch("");
    setCategoryFilter("");
    setPage(1);
  }

  async function savePackage(values) {
    setMutationState({ pending: true, error: "" });
    try {
      const current = packageEditor?.cateringPackage;
      await apiRequest(
        current ? `/packages/${encodeURIComponent(current._id)}` : "/packages",
        {
          method: current ? "PATCH" : "POST",
          body: values,
          authenticated: true,
        },
      );
      toast.success(current ? "Package updated." : "Package created.");
      setPackageEditor(null);
      setPage(1);
      reload();
    } catch (error) {
      setMutationState({ pending: false, error: error.message });
      return;
    }
    setMutationState({ pending: false, error: "" });
  }

  async function saveMenuItem(values) {
    if (!menuEditor) return;
    setMutationState({ pending: true, error: "" });
    try {
      const { cateringPackage, item } = menuEditor;
      const path = `/packages/${encodeURIComponent(cateringPackage._id)}/menu-items${
        item ? `/${encodeURIComponent(item._id)}` : ""
      }`;
      await apiRequest(path, {
        method: item ? "PATCH" : "POST",
        body: values,
        authenticated: true,
      });
      toast.success(item ? "Menu item updated." : "Menu item added.");
      setMenuEditor(null);
      reload();
    } catch (error) {
      setMutationState({ pending: false, error: error.message });
      return;
    }
    setMutationState({ pending: false, error: "" });
  }

  async function runConfirmation() {
    if (!confirmation) return;
    setMutationState({ pending: true, error: "" });
    try {
      if (confirmation.type === "delete-package") {
        await apiRequest(`/packages/${encodeURIComponent(confirmation.cateringPackage._id)}`, {
          method: "DELETE",
          authenticated: true,
        });
        toast.success("Package deleted. Booking history is preserved.");
      } else {
        await apiRequest(
          `/packages/${encodeURIComponent(confirmation.cateringPackage._id)}/menu-items/${encodeURIComponent(confirmation.item._id)}`,
          { method: "DELETE", authenticated: true },
        );
        toast.success("Menu item removed.");
      }
      setConfirmation(null);
      setPage(1);
      reload();
    } catch (error) {
      setMutationState({ pending: false, error: error.message });
      return;
    }
    setMutationState({ pending: false, error: "" });
  }

  const pagination = packageState.pagination;
  const totalPages = Math.max(1, Number(pagination?.totalPages) || 1);
  const hasFilters = Boolean(search || categoryFilter);

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Catering Manager
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            My Packages
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Create and manage your catering packages, availability, and included menu items.
          </p>
        </div>
        <div className="flex gap-2 self-start sm:self-auto">
          <Button
            type="button"
            variant="outline"
            onClick={reload}
            disabled={packageState.status === "loading"}
            aria-label="Refresh packages"
          >
            <RefreshCw size={15} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            onClick={() => {
              setMutationState({ pending: false, error: "" });
              setPackageEditor({ cateringPackage: null });
            }}
            disabled={categoryState.status !== "success"}
            className="gap-2"
          >
            <CirclePlus size={16} aria-hidden="true" />
            Create package
          </Button>
        </div>
      </div>

      {categoryState.status === "error" && (
        <ErrorNotice
          message={`Categories could not be loaded: ${categoryState.error}`}
          onRetry={reload}
        />
      )}
      {categoryState.status === "loading" && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading active categories…
        </p>
      )}
      <form
        onSubmit={applyFilters}
        className="grid gap-3 rounded-2xl border border-border/80 bg-card p-4 sm:grid-cols-[minmax(0,1fr)_minmax(180px,0.65fr)_auto_auto] sm:items-end"
      >
        <TextField
          label="Search packages"
          type="search"
          value={searchDraft}
          onChange={(event) => setSearchDraft(event.target.value)}
          placeholder="Search by package name"
          maxLength={100}
        />
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-foreground">Category</span>
          <select
            value={categoryFilter}
            onChange={(event) => {
              setCategoryFilter(event.target.value);
              setPage(1);
            }}
            disabled={categoryState.status !== "success"}
            className="min-h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-60"
          >
            <option value="">All categories</option>
            {categoryState.categories.map((category) => (
              <option key={category._id} value={category._id}>{category.name}</option>
            ))}
          </select>
        </label>
        <Button type="submit" className="gap-2">
          <Search size={15} aria-hidden="true" />
          Search
        </Button>
        <Button type="button" variant="outline" onClick={clearFilters}>
          Clear filters
        </Button>
      </form>
      {mutationState.error && !packageEditor && !menuEditor && !confirmation && (
        <ErrorNotice message={mutationState.error} />
      )}

      {packageState.status === "loading" && <PackageSkeleton />}
      {packageState.status === "error" && (
        <ErrorNotice message={packageState.error} onRetry={reload} />
      )}
      {packageState.status === "success" && packageState.items.length === 0 && (
        <section className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-muted text-primary">
            <Utensils size={22} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-foreground">
            {hasFilters ? "No packages match these filters" : "No packages yet"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            {hasFilters
              ? "Try another search or category to find a package."
              : "Create your first package to make it available for customers to discover."}
          </p>
          {hasFilters ? (
            <Button type="button" variant="outline" onClick={clearFilters} className="mt-5">
              Clear filters
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => setPackageEditor({ cateringPackage: null })}
              disabled={categoryState.status !== "success"}
              className="mt-5 gap-2"
            >
              <CirclePlus size={16} aria-hidden="true" />
              Create package
            </Button>
          )}
        </section>
      )}

      {packageState.status === "success" && packageState.items.length > 0 && (
        <>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <p>
              {Number(pagination?.totalCount || 0).toLocaleString("en-BD")}{" "}
              {Number(pagination?.totalCount) === 1 ? "package" : "packages"}
            </p>
            <p>Showing only your packages</p>
          </div>
          {mutationState.pending && (
            <p role="status" className="text-sm text-muted-foreground">
              Saving package changes…
            </p>
          )}
          <div className="space-y-4">
            {packageState.items.map((cateringPackage) => (
              <PackageCard
                key={cateringPackage._id}
                cateringPackage={cateringPackage}
                categoryName={categoryNames.get(String(cateringPackage.categoryId))}
                pending={mutationState.pending}
                onDetails={() => setDetailPackage(cateringPackage)}
                onEdit={() => {
                  setMutationState({ pending: false, error: "" });
                  setPackageEditor({ cateringPackage });
                }}
                onDelete={() => {
                  setMutationState({ pending: false, error: "" });
                  setConfirmation({ type: "delete-package", cateringPackage });
                }}
                onMenu={(item) => {
                  if (item?.action === "remove") {
                    setConfirmation({
                      type: "remove-menu-item",
                      cateringPackage,
                      item: item.item,
                    });
                    return;
                  }
                  setMutationState({ pending: false, error: "" });
                  setMenuEditor({ cateringPackage, item });
                }}
              />
            ))}
          </div>
          <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Page {pagination?.currentPage || page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || packageState.status === "loading"}
                className="gap-1"
              >
                <ChevronLeft size={15} aria-hidden="true" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page >= totalPages || packageState.status === "loading"}
                className="gap-1"
              >
                Next
                <ChevronRight size={15} aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}

      {packageEditor && (
        <PackageEditor
          key={packageEditor.cateringPackage?._id || "create-package"}
          cateringPackage={packageEditor.cateringPackage}
          categories={categoryState.categories}
          error={mutationState.error}
          pending={mutationState.pending}
          onClose={() => {
            if (!mutationState.pending) setPackageEditor(null);
          }}
          onSave={savePackage}
        />
      )}

      {menuEditor && (
        <MenuItemEditor
          key={`${menuEditor.cateringPackage._id}-${menuEditor.item?._id || "new"}`}
          item={menuEditor.item}
          error={mutationState.error}
          pending={mutationState.pending}
          onClose={() => {
            if (!mutationState.pending) setMenuEditor(null);
          }}
          onSave={saveMenuItem}
        />
      )}

      {confirmation && (
        <ConfirmAction
          title={
            confirmation.type === "delete-package"
              ? "Delete this package?"
              : "Remove this menu item?"
          }
          description={
            confirmation.type === "delete-package"
              ? "This package will be archived instead of permanently erased, so historical booking records remain intact. Customers will no longer see it."
              : `Remove “${confirmation.item.name}” from “${confirmation.cateringPackage.name}”?`
          }
          confirmLabel={confirmation.type === "delete-package" ? "Delete package" : "Remove item"}
          error={mutationState.error}
          pending={mutationState.pending}
          onCancel={() => {
            if (!mutationState.pending) setConfirmation(null);
          }}
          onConfirm={runConfirmation}
        />
      )}
      {detailPackage && (
        <PackageDetails
          cateringPackage={detailPackage}
          categoryName={categoryNames.get(String(detailPackage.categoryId))}
          onClose={() => setDetailPackage(null)}
        />
      )}
    </div>
  );
}
