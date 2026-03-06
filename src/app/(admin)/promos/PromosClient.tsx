"use client";

import { useState, useTransition, useEffect } from "react";
import Button from "@/components/ui/Button";
import MiniStatCard from "@/components/ui/MiniStatCard";
import Badge from "@/components/ui/Badge";
import ConfirmationDialog from "@/components/ui/ConfirmationDialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import { iconMap } from "@/lib/constants";
import type { FsPromo } from "@/lib/firestoreDb";
import { addPromo, updatePromo, deletePromo } from "./actions";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchPromos, invalidatePromos } from "@/store/slices/promosSlice";
import SfykeaLoader from "@/components/ui/SfykeaLoader";

const CATEGORY_LABELS: Record<string, string> = {
  basic: "Basic Wash",
  advanced: "Advanced Wash",
  premium: "Premium Wash",
  wax: "Wax",
  general: "General",
};

const CATEGORY_COLORS: Record<string, string> = {
  basic: "bg-blue-100 text-blue-700",
  advanced: "bg-violet-100 text-violet-700",
  premium: "bg-amber-100 text-amber-700",
  wax: "bg-emerald-100 text-emerald-700",
  general: "bg-slate-100 text-slate-600",
};

interface PromoFormState {
  code: string;
  discountRate: string;
  details: string;
  expiryDate: string;
  promoCategory: string;
  active: boolean;
}

function PromoFormModal({
  editPromo,
  onClose,
  isPending,
  onSubmit,
}: {
  editPromo: FsPromo | null;
  onClose: () => void;
  isPending: boolean;
  onSubmit: (data: PromoFormState) => void;
}) {
  const [form, setForm] = useState<PromoFormState>({
    code: (editPromo?.code as string) || (editPromo?.title as string) || "",
    discountRate: editPromo?.discount != null
      ? String(editPromo.discount)
      : editPromo?.discountRate != null
      ? String(editPromo.discountRate)
      : "",
    details: (editPromo?.details as string) || "",
    expiryDate: (editPromo?.expiryDate as string)?.split("T")[0] || "",
    promoCategory: (editPromo?.promoCategory as string) || "general",
    active:
      editPromo?.status === "active" ||
      editPromo?.active === true ||
      editPromo == null,
  });

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center overflow-y-auto py-12 px-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-black text-text-main">
            {editPromo ? "Edit Promo" : "New Promo"}
          </h2>
          <button
            onClick={onClose}
            className="size-8 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <span className="text-slate-500 font-bold leading-none">&times;</span>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
              Promo Code / Title
            </label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="e.g. 30OFF, SUMMER50"
              className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
                Discount Rate (%)
              </label>
              <input
                type="number"
                value={form.discountRate}
                onChange={(e) => setForm((f) => ({ ...f, discountRate: e.target.value }))}
                placeholder="e.g. 20"
                className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
                Expiry Date
              </label>
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
                className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
              Details
            </label>
            <textarea
              value={form.details}
              onChange={(e) => setForm((f) => ({ ...f, details: e.target.value }))}
              placeholder="Description of this promo..."
              rows={3}
              className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
                Category
              </label>
              <select
                value={form.promoCategory}
                onChange={(e) => setForm((f) => ({ ...f, promoCategory: e.target.value }))}
                className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary bg-white cursor-pointer"
              >
                <option value="basic">Basic Wash</option>
                <option value="advanced">Advanced Wash</option>
                <option value="premium">Premium Wash</option>
                <option value="wax">Wax</option>
                <option value="general">General</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
                Status
              </label>
              <select
                value={form.active ? "active" : "inactive"}
                onChange={(e) => setForm((f) => ({ ...f, active: e.target.value === "active" }))}
                className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary bg-white cursor-pointer"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => onSubmit(form)} className="flex-1">
            {isPending ? "Saving..." : editPromo ? "Save Changes" : "Create Promo"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function fmtDate(ts?: string) {
  if (!ts) return "\u2014";
  try {
    const d = new Date(ts);
    if (isNaN(d.getTime())) return ts.split("T")[0] || ts;
    return d.toLocaleDateString("en-PK", { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return ts.split("T")[0] || ts;
  }
}

export default function PromosClient() {
  const dispatch = useAppDispatch();
  const { items: promos, loading, loaded } = useAppSelector((s) => s.promos);

  useEffect(() => {
    dispatch(fetchPromos());
  }, [dispatch]);

  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editPromo, setEditPromo] = useState<FsPromo | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FsPromo | null>(null);
  const [isPending, startTransition] = useTransition();

  const EditIcon = iconMap["Pencil"];
  const TrashIcon = iconMap["Trash2"];

  const filtered = promos.filter((p) => {
    if (filter === "all") return true;
    if (filter === "active") return p.status === "active" || p.active === true;
    if (filter === "inactive") return p.status === "inactive" || p.active === false;
    return (p.promoCategory || "") === filter;
  });

  const total = promos.length;
  const active = promos.filter((p) => p.status === "active" || p.active === true).length;
  const usedTotal = promos.reduce(
    (sum, p) => sum + (Number(p.usedCount) || Number(p.usage) || 0),
    0
  );

  function openAdd() { setEditPromo(null); setShowForm(true); }
  function openEdit(promo: FsPromo) { setEditPromo(promo); setShowForm(true); }

  function handleFormSubmit(data: PromoFormState) {
    const payload: Omit<FsPromo, "id"> = {
      code: data.code,
      discount: parseFloat(data.discountRate) || 0,
      details: data.details,
      expiryDate: data.expiryDate || undefined,
      status: data.active ? "active" : "inactive",
      promoCategory: data.promoCategory as FsPromo["promoCategory"],
    };
    startTransition(async () => {
      if (editPromo) {
        await updatePromo(editPromo.id, payload);
      } else {
        await addPromo(payload);
      }
      setShowForm(false);
      setEditPromo(null);
      dispatch(invalidatePromos());
      dispatch(fetchPromos());
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      await deletePromo(deleteTarget.id, deleteTarget.promoCategory as string);
      setDeleteTarget(null);
      dispatch(invalidatePromos());
      dispatch(fetchPromos());
    });
  }

  const TABS = [
    { key: "all", label: "All" },
    { key: "basic", label: "Basic Wash" },
    { key: "advanced", label: "Advanced Wash" },
    { key: "premium", label: "Premium Wash" },
    { key: "wax", label: "Wax" },
    { key: "general", label: "General" },
    { key: "active", label: "Active" },
    { key: "inactive", label: "Inactive" },
  ];

  if (loading && !loaded) return <SfykeaLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Promos</h1>
          <p className="text-sm text-text-muted font-medium mt-1">
            Manage discount codes and promotional offers
          </p>
        </div>
        <Button variant="primary" icon="Plus" onClick={openAdd}>New Promo</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="Tag" color="blue" label="Total Promos" value={total} />
        <MiniStatCard icon="CheckCircle" color="emerald" label="Active" value={active} />
        <MiniStatCard icon="TrendingUp" color="purple" label="Times Used" value={usedTotal} />
        <MiniStatCard icon="DollarSign" color="amber" label="Inactive" value={total - active} />
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map(({ key, label }) => (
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

      <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Category</TableHead>
              <TableHead align="center">Discount</TableHead>
              <TableHead align="center">Usage</TableHead>
              <TableHead>Details</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead>Status</TableHead>
              <TableHead align="center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell>
                  <span className="text-text-muted">No promos found</span>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((p) => {
                const code = p.code || p.title || p.id;
                const disc = p.discount ?? p.discountRate;
                const used = p.usedCount ?? p.usage ?? 0;
                const expiry = p.expiryDate || p.expiry;
                const isActive = p.status === "active" || p.active === true;
                const cat = p.promoCategory || "general";

                return (
                  <TableRow key={`${cat}-${p.id}`}>
                    <TableCell>
                      <span className="font-mono font-bold text-primary text-sm">
                        {code}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full ${CATEGORY_COLORS[cat] || CATEGORY_COLORS.general}`}>
                        {CATEGORY_LABELS[cat] || cat}
                      </span>
                    </TableCell>
                    <TableCell align="center">
                      <span className="font-bold text-text-main">
                        {disc != null ? `${disc}%` : "\u2014"}
                      </span>
                    </TableCell>
                    <TableCell align="center">
                      <span className="text-sm font-semibold text-text-main">
                        {used}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-muted truncate max-w-[200px] block">
                        {p.details || "\u2014"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-muted">{fmtDate(expiry as string)}</span>
                    </TableCell>
                    <TableCell>
                      <Badge status={isActive ? "completed" : "cancelled"}>
                        {isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell align="center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => openEdit(p)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer"
                          title="Edit"
                        >
                          {EditIcon && <EditIcon size={14} />}
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          {TrashIcon && <TrashIcon size={14} />}
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {showForm && (
        <PromoFormModal
          editPromo={editPromo}
          onClose={() => { setShowForm(false); setEditPromo(null); }}
          isPending={isPending}
          onSubmit={handleFormSubmit}
        />
      )}

      <ConfirmationDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Promo"
        message={`Remove "${deleteTarget?.code || deleteTarget?.title || deleteTarget?.id}"? This cannot be undone.`}
        confirmText="Delete"
        isLoading={isPending}
      />
    </div>
  );
}
