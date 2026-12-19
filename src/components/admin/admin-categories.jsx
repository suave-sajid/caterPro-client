"use client";

import { useEffect, useState } from "react";
import {
  ImageOff,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { apiRequest } from "@/lib/api-client";

function isCategory(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    (typeof value._id === "string" || typeof value.id === "string") &&
    typeof value.name === "string" &&
    (typeof value.description === "string" ||
      value.description === null ||
      value.description === undefined) &&
    (typeof value.image === "string" ||
      value.image === null ||
      value.image === undefined) &&
    typeof value.isActive === "boolean" &&
    isNonNegativeInteger(value.packageCount) &&
    (typeof value.createdAt === "string" ||
      value.createdAt === null ||
      value.createdAt === undefined)
  );
}

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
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

function CategoryImage({ category, className = "" }) {
  const [failed, setFailed] = useState(false);
  const image = getImageUrl(category.image);

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted text-muted-foreground ${className}`}
    >
      {image && !failed ? (
        // Category images are constrained to HTTP(S) URLs by the API.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt={category.name}
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <ImageOff size={17} aria-hidden="true" />
      )}
    </span>
  );
}

function CategoryStatus({ active }) {
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${
        active
          ? "bg-primary/10 text-primary"
          : "bg-muted text-muted-foreground"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function CategoryActions({ category, pending, onEdit, onDelete }) {
  const inUse = category.packageCount > 0;

  return (
    <div className="flex items-center justify-end gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1.5"
        onClick={() => onEdit(category)}
        disabled={pending}
      >
        <Pencil size={14} aria-hidden="true" />
        Edit
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={
          inUse
            ? `${category.name} cannot be deleted while referenced by packages`
            : `Delete ${category.name}`
        }
        title={inUse ? "Packages reference this category" : "Delete category"}
        onClick={() => onDelete(category)}
        disabled={pending || inUse}
        className="text-destructive hover:text-destructive"
      >
        <Trash2 size={16} aria-hidden="true" />
      </Button>
    </div>
  );
}

function CategoryTableRows({
  categories,
  loading,
  busyCategoryId,
  onEdit,
  onDelete,
}) {
  if (loading) {
    return Array.from({ length: 5 }, (_, index) => (
      <tr key={index} aria-hidden="true">
        <td colSpan={5} className="px-5 py-4">
          <div className="h-8 animate-pulse rounded bg-muted" />
        </td>
      </tr>
    ));
  }

  if (categories.length === 0) {
    return (
      <tr>
        <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-foreground">
          No categories yet. Create one to organize catering packages.
        </td>
      </tr>
    );
  }

  return categories.map((category) => (
    <tr key={categoryId(category)} className="border-t border-border/70">
      <td className="px-5 py-4">
        <div className="flex min-w-56 items-center gap-3">
          <CategoryImage category={category} className="size-12" />
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">{category.name}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {category.description || "No description"}
            </p>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
        {category.packageCount}
      </td>
      <td className="px-5 py-4">
        <CategoryStatus active={category.isActive} />
      </td>
      <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
        {formatDate(category.createdAt)}
      </td>
      <td className="px-5 py-4 text-right">
        {category.packageCount > 0 && (
          <span className="mr-3 hidden text-xs text-muted-foreground lg:inline">
            In use
          </span>
        )}
        <CategoryActions
          category={category}
          pending={busyCategoryId === categoryId(category)}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </td>
    </tr>
  ));
}

function CategoryCards({ categories, loading, busyCategoryId, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className="space-y-3 p-4 md:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-36 animate-pulse rounded-xl border border-border/70 bg-muted/50"
          />
        ))}
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <p className="border-t border-border/70 px-5 py-10 text-center text-sm text-muted-foreground md:hidden">
        No categories yet. Create one to organize catering packages.
      </p>
    );
  }

  return (
    <div className="space-y-3 border-t border-border/70 p-4 md:hidden">
      {categories.map((category) => (
        <article
          key={categoryId(category)}
          className="rounded-xl border border-border/70 bg-background/70 p-4"
        >
          <div className="flex items-start gap-3">
            <CategoryImage category={category} className="size-12" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {category.name}
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {category.description || "No description"}
              </p>
            </div>
            <CategoryStatus active={category.isActive} />
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-foreground">
                {category.packageCount}{" "}
                {category.packageCount === 1 ? "package" : "packages"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Created {formatDate(category.createdAt)}
              </p>
            </div>
            <CategoryActions
              category={category}
              pending={busyCategoryId === categoryId(category)}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </div>
          {category.packageCount > 0 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Delete unavailable while packages reference this category.
            </p>
          )}
        </article>
      ))}
    </div>
  );
}

function CategoryEditor({
  category,
  error,
  pending,
  onSave,
  onClose,
}) {
  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape" && !pending) onClose();
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose, pending]);

  function submit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const values = {
      name: String(formData.get("name") || "").trim(),
      description: String(formData.get("description") || "").trim(),
    };
    const image = String(formData.get("image") || "").trim();
    if (image) values.image = image;
    onSave(values);
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-foreground/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-editor-heading"
        className="max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-border bg-card p-5 shadow-2xl sm:rounded-3xl sm:p-7"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2
              id="category-editor-heading"
              className="text-xl font-semibold tracking-tight text-foreground"
            >
              {category ? "Edit category" : "Create category"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Categories help customers browse catering packages.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close category form"
            onClick={onClose}
            disabled={pending}
          >
            <X size={18} aria-hidden="true" />
          </Button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {error && (
            <p role="alert" className="rounded-xl bg-destructive/5 p-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Category name</span>
            <input
              name="name"
              defaultValue={category?.name || ""}
              minLength={2}
              maxLength={80}
              autoFocus
              required
              className="min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Description</span>
            <textarea
              name="description"
              defaultValue={category?.description || ""}
              maxLength={1000}
              rows={4}
              className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Image URL</span>
            <input
              name="image"
              type="url"
              defaultValue={category?.image || ""}
              maxLength={2048}
              placeholder="https://example.com/category.jpg"
              className="min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
            {category?.image && (
              <span className="block text-xs text-muted-foreground">
                Leave blank to keep the current image.
              </span>
            )}
          </label>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending} className="gap-2">
              {pending ? "Saving…" : category ? "Save changes" : "Create category"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function AdminCategories() {
  const [reloadKey, setReloadKey] = useState(0);
  const [listState, setListState] = useState({
    key: null,
    categories: [],
    error: "",
  });
  const [editor, setEditor] = useState(null);
  const [editorError, setEditorError] = useState("");
  const [savePending, setSavePending] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyCategoryId, setBusyCategoryId] = useState(null);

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
        setListState({ key: reloadKey, categories, error: "" });
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setListState({
            key: reloadKey,
            categories: [],
            error: requestError.message || "Unable to load categories.",
          });
        }
      });

    return () => controller.abort();
  }, [reloadKey]);

  const isCurrentRequest = listState.key === reloadKey;
  const loading = !isCurrentRequest;
  const error = isCurrentRequest ? listState.error : "";
  const categories = isCurrentRequest ? listState.categories : [];

  function openEditor(category = null) {
    setEditorError("");
    setEditor({ category });
  }

  async function saveCategory(values) {
    setSavePending(true);
    setEditorError("");

    try {
      const currentCategory = editor.category;
      await apiRequest(
        currentCategory
          ? `/categories/${encodeURIComponent(categoryId(currentCategory))}`
          : "/categories",
        {
          method: currentCategory ? "PATCH" : "POST",
          body: values,
          authenticated: true,
        },
      );
      toast.success(currentCategory ? "Category updated." : "Category created.");
      setEditor(null);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setEditorError(requestError.message || "The category could not be saved.");
    } finally {
      setSavePending(false);
    }
  }

  async function deleteCategory() {
    if (!deleteTarget || deleteTarget.packageCount > 0) return;
    const currentCategory = deleteTarget;
    const id = categoryId(currentCategory);
    setBusyCategoryId(id);

    try {
      await apiRequest(`/categories/${encodeURIComponent(id)}`, {
        method: "DELETE",
        authenticated: true,
      });
      toast.success("Category deleted.");
      setDeleteTarget(null);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      toast.error(requestError.message || "The category could not be deleted.");
    } finally {
      setBusyCategoryId(null);
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Administrator
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Categories
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Organize the categories used to browse catering packages.
          </p>
        </div>
        <Button type="button" onClick={() => openEditor()} className="gap-2 self-start sm:self-auto">
          <Plus size={16} aria-hidden="true" />
          Create category
        </Button>
      </header>

      <section className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-border/70 p-5 sm:px-6">
          <div>
            <h2 className="font-semibold text-foreground">Category directory</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {loading ? "Loading categories…" : `${categories.length} categories`}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-3 px-5 py-8 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <p>Categories could not be loaded: {error}</p>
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
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3">Category</th>
                    <th scope="col" className="px-5 py-3">Packages</th>
                    <th scope="col" className="px-5 py-3">Status</th>
                    <th scope="col" className="px-5 py-3">Created</th>
                    <th scope="col" className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody aria-busy={loading}>
                  <CategoryTableRows
                    categories={categories}
                    loading={loading}
                    busyCategoryId={busyCategoryId}
                    onEdit={openEditor}
                    onDelete={setDeleteTarget}
                  />
                </tbody>
              </table>
            </div>
            <CategoryCards
              categories={categories}
              loading={loading}
              busyCategoryId={busyCategoryId}
              onEdit={openEditor}
              onDelete={setDeleteTarget}
            />
          </>
        )}
      </section>

      {editor !== null && (
        <CategoryEditor
          key={editor.category ? categoryId(editor.category) : "new-category"}
          category={editor.category}
          error={editorError}
          pending={savePending}
          onSave={saveCategory}
          onClose={() => {
            if (!savePending) setEditor(null);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete category?"
        description={
          deleteTarget
            ? `Delete ${deleteTarget.name}? This action cannot be undone. Categories referenced by packages cannot be deleted.`
            : ""
        }
        confirmLabel="Delete category"
        cancelLabel="Cancel"
        pendingLabel="Deleting…"
        destructive
        pending={Boolean(
          deleteTarget && busyCategoryId === categoryId(deleteTarget),
        )}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={deleteCategory}
      />
    </div>
  );
}
