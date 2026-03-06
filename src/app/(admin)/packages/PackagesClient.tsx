"use client";

import { useState, useTransition, useEffect } from "react";
import Button from "@/components/ui/Button";
import MiniStatCard from "@/components/ui/MiniStatCard";
import Badge from "@/components/ui/Badge";
import ConfirmationDialog from "@/components/ui/ConfirmationDialog";
import { iconMap } from "@/lib/constants";
import type { FsPackage } from "@/lib/firestoreDb";
import { addPackage, updatePackage, deletePackage } from "./actions";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchPackages, invalidatePackages } from "@/store/slices/packagesSlice";
import SfykeaLoader from "@/components/ui/SfykeaLoader";

const COLORS = [
  "from-blue-500 to-indigo-600",
  "from-violet-500 to-purple-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
  "from-cyan-500 to-sky-600",
  "from-red-500 to-rose-600",
];

interface PackageFormState {
  name: string;
  tag: string;
  description: string;
  price: string;
  originalPrice: string;
  duration: string;
  status: string;
  features: string;
  category: string;
}

function PackageFormModal({
  editPkg,
  onClose,
  isPending,
  onSubmit,
}: {
  editPkg: FsPackage | null;
  onClose: () => void;
  isPending: boolean;
  onSubmit: (data: PackageFormState) => void;
}) {
  const [form, setForm] = useState<PackageFormState>({
    name: (editPkg?.name as string) || "",
    tag: (editPkg?.tag as string) || "",
    description: (editPkg?.description as string) || "",
    price: editPkg?.price != null ? String(editPkg.price) : "",
    originalPrice: (editPkg as Record<string, unknown>)?.originalPrice != null
      ? String((editPkg as Record<string, unknown>).originalPrice)
      : "",
    duration: (editPkg?.duration as string) || "",
    status: (editPkg?.status as string) || "active",
    category: (editPkg?.category as string) || "basic",
    features: Array.isArray(editPkg?.features)
      ? (editPkg.features as string[]).join("\n")
      : "",
  });

  const field = (
    key: keyof PackageFormState,
    label: string,
    type: string = "text",
    placeholder: string = ""
  ) => (
    <div>
      <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
        {label}
      </label>
      <input
        type={type}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary"
      />
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center overflow-y-auto py-12 px-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-black text-text-main">
            {editPkg ? "Edit Package" : "New Package"}
          </h2>
          <button
            onClick={onClose}
            className="size-8 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <span className="text-slate-500 font-bold leading-none">×</span>
          </button>
        </div>

        <div className="space-y-4">
          {field("name", "Package Name", "text", "e.g. Basic Monthly")}
          <div className="grid grid-cols-2 gap-4">
            {field("tag", "Tag (optional)", "text", "e.g. Most Popular, VIP")}
            {field("description", "Description (optional)", "text", "Short description")}
          </div>
          <div className="grid grid-cols-2 gap-4">
            {field("price", "Price (PKR)", "number", "e.g. 500")}
            {field("originalPrice", "Original Price (optional)", "number", "e.g. 800")}
          </div>
          {field("duration", "Duration", "text", "e.g. 1 Month, 1 Year")}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary bg-white cursor-pointer"
              >
                <option value="basic">Basic Wash</option>
                <option value="premium">Premium Wash</option>
                <option value="washwax">Wash &amp; Wax</option>
                <option value="wash">Wash</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary bg-white cursor-pointer"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
              Features (one per line)
            </label>
            <textarea
              value={form.features}
              onChange={(e) => setForm((f) => ({ ...f, features: e.target.value }))}
              placeholder={"Basic Wash x4\nFree Dry\nInterior Vacuum"}
              rows={4}
              className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary resize-none"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => onSubmit(form)} className="flex-1">
            {isPending ? "Saving..." : editPkg ? "Save Changes" : "Create Package"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function PackagesClient() {
  const dispatch = useAppDispatch();
  const { items: packages, loading, loaded } = useAppSelector((s) => s.packages);

  useEffect(() => {
    dispatch(fetchPackages());
  }, [dispatch]);

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editPkg, setEditPkg] = useState<FsPackage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FsPackage | null>(null);
  const [isPending, startTransition] = useTransition();

  const CATEGORY_LABELS: Record<string, string> = {
    basic: "Basic Wash",
    premium: "Premium Wash",
    washwax: "Wash & Wax",
    wash: "Wash",
  };

  const filtered = packages.filter((p) => {
    if (search && !(p.name || "").toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === "all") return true;
    if (filter === "active" || filter === "inactive") return (p.status || "").toLowerCase() === filter;
    return (p.category || "") === filter;
  });
  const total = packages.length;
  const active = packages.filter((p) => (p.status || "").toLowerCase() === "active").length;

  const EditIcon = iconMap["Pencil"];
  const TrashIcon = iconMap["Trash2"];

  function openAdd() { setEditPkg(null); setShowForm(true); }
  function openEdit(pkg: FsPackage) { setEditPkg(pkg); setShowForm(true); }

  function handleFormSubmit(data: PackageFormState) {
    const payload: Omit<FsPackage, "id"> = {
      name: data.name,
      price: parseFloat(data.price) || 0,
      duration: data.duration,
      status: data.status,
      category: data.category as FsPackage["category"],
      features: data.features ? data.features.split("\n").map((s) => s.trim()).filter(Boolean) : [],
      ...(data.originalPrice ? { originalPrice: parseFloat(data.originalPrice) } : {}),
      ...(data.tag ? { tag: data.tag } : {}),
      ...(data.description ? { description: data.description } : {}),
    };
    startTransition(async () => {
      if (editPkg) {
        await updatePackage(editPkg.id, payload);
      } else {
        await addPackage(payload);
      }
      setShowForm(false);
      setEditPkg(null);
      dispatch(invalidatePackages());
      dispatch(fetchPackages());
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      await deletePackage(deleteTarget.id, deleteTarget.category as string);
      setDeleteTarget(null);
      dispatch(invalidatePackages());
      dispatch(fetchPackages());
    });
  }


  if (loading && !loaded) return <SfykeaLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Packages</h1>
          <p className="text-sm text-text-muted font-medium mt-1">
            Manage service bundles and subscription packages
          </p>
        </div>
        <Button variant="primary" icon="Plus" onClick={openAdd}>New Package</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="Package" color="blue" label="Total Packages" value={total} />
        <MiniStatCard icon="CheckCircle" color="emerald" label="Active" value={active} />
        <MiniStatCard icon="TrendingUp" color="purple" label="Inactive" value={total - active} />
        <MiniStatCard icon="DollarSign" color="amber" label="In Database" value={total} />
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-xs">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search packages..."
            className="w-full pl-9 pr-3 py-2 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary bg-white"
          />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
          </svg>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: "All" },
          { key: "basic", label: "Basic Wash" },
          { key: "premium", label: "Premium Wash" },
          { key: "washwax", label: "Wash & Wax" },
          { key: "wash", label: "Wash" },
          { key: "active", label: "Active" },
          { key: "inactive", label: "Inactive" },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
              filter === key
                ? "bg-primary text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-600 hover:border-primary hover:text-primary"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.length === 0 ? (
          <div className="col-span-3 bg-white rounded-2xl border border-border-light shadow-sm p-12 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-dashed border-slate-200">
              <span className="text-3xl">📦</span>
            </div>
            <h3 className="text-base font-bold text-slate-700 mb-1">No Packages Yet</h3>
            <p className="text-sm text-text-muted mb-6">
              {filter === "all"
                ? "Your Packages collection is empty. Load the default packages to get started."
                : `No ${filter} packages found.`}
            </p>
            {filter === "all" && (
              <button
                onClick={openAdd}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-blue-600 transition-all shadow-md shadow-primary/20 cursor-pointer"
              >
                <span className="text-base">+</span>
                Add First Package
              </button>
            )}
          </div>
        ) : (
          filtered.map((pkg, idx) => (
            <div
              key={`${pkg.category}-${pkg.id}`}
              className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden hover:shadow-lg transition-shadow group"
            >
              <div className={`h-2 bg-gradient-to-r ${COLORS[idx % COLORS.length]}`} />
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-text-main">{pkg.name || "—"}</h3>
                      {(pkg.tag as string) && (
                        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-gradient-to-r ${COLORS[idx % COLORS.length]} text-white`}>
                          {pkg.tag as string}
                        </span>
                      )}
                    </div>
                    {(pkg.description as string) && (
                      <p className="text-xs text-text-muted mt-0.5">{pkg.description as string}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => openEdit(pkg)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer"
                      title="Edit"
                    >
                      {EditIcon && <EditIcon size={14} />}
                    </button>
                    <button
                      onClick={() => setDeleteTarget(pkg)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                      title="Delete"
                    >
                      {TrashIcon && <TrashIcon size={14} />}
                    </button>
                    <Badge
                      status={
                        (pkg.status || "").toLowerCase() === "active" ? "completed" : "cancelled"
                      }
                    >
                      {pkg.status || "inactive"}
                    </Badge>
                  </div>
                </div>

                <div className="flex items-baseline gap-2 mb-3">
                  <span className="text-2xl font-black text-text-main">
                    PKR {pkg.price ?? "—"}
                  </span>
                  {(pkg.originalPrice as number) > 0 && (
                    <>
                      <span className="text-sm text-slate-400 line-through">
                        PKR {pkg.originalPrice as number}
                      </span>
                      {Number(pkg.price) < Number(pkg.originalPrice) && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-red-100 text-red-600 rounded-full">
                          -{Math.round(((Number(pkg.originalPrice) - Number(pkg.price)) / Number(pkg.originalPrice)) * 100)}% OFF
                        </span>
                      )}
                    </>
                  )}
                </div>

                {Array.isArray(pkg.features) && pkg.features.length > 0 && (
                  <div className="space-y-1 mb-4">
                    {(pkg.features as string[]).map((s, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-slate-600">
                        <span className="size-1.5 rounded-full bg-primary flex-shrink-0" />
                        {s}
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    {pkg.duration && (
                      <>
                        <p className="text-[10px] text-text-muted uppercase font-bold">Duration</p>
                        <p className="text-xs font-semibold text-text-main">{pkg.duration as string}</p>
                      </>
                    )}
                  </div>
                  {pkg.category && (
                    <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-1 bg-slate-100 text-slate-500 rounded-full">
                      {CATEGORY_LABELS[pkg.category] || pkg.category}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showForm && (
        <PackageFormModal
          editPkg={editPkg}
          onClose={() => { setShowForm(false); setEditPkg(null); }}
          isPending={isPending}
          onSubmit={handleFormSubmit}
        />
      )}

      <ConfirmationDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Package"
        message={`Remove "${deleteTarget?.name || deleteTarget?.id}"? This cannot be undone.`}
        confirmText="Delete"
        isLoading={isPending}
      />
    </div>
  );
}
