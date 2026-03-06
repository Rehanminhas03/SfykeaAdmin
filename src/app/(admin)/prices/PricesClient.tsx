"use client";

import { useState, useTransition, useEffect } from "react";
import MiniStatCard from "@/components/ui/MiniStatCard";
import Button from "@/components/ui/Button";
import ConfirmationDialog from "@/components/ui/ConfirmationDialog";
import { iconMap } from "@/lib/constants";
import type { FsWashPrice } from "@/lib/firestoreDb";
import { addPriceItem, updatePriceItem, deletePriceItem } from "./actions";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchWashPrices, invalidateWashPrices } from "@/store/slices/washPricesSlice";
import SfykeaLoader from "@/components/ui/SfykeaLoader";

interface PriceCategory {
  category: string;
  items: FsWashPrice[];
}

interface Props {
  priceCategories: PriceCategory[];
}

const CATEGORY_LABELS: Record<string, string> = {
  basicWashPrices: "Basic Wash",
  advancedWashPrices: "Advanced Wash",
  washPrices: "Wash",
  "wash&waxPrices": "Wash & Wax",
};

function getFieldKeys(items: FsWashPrice[]): string[] {
  const keys = new Set<string>();
  for (const item of items) {
    for (const key of Object.keys(item)) {
      keys.add(key);
    }
  }
  const arr = [...keys];
  const idIdx = arr.indexOf("id");
  if (idIdx > 0) { arr.splice(idIdx, 1); arr.unshift("id"); }
  return arr;
}

function renderValue(v: unknown): string {
  if (v == null) return "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

interface PriceFormState {
  carName: string;
  price: string;
}

function PriceFormModal({
  editItem,
  category,
  onClose,
  isPending,
  onSubmit,
}: {
  editItem: FsWashPrice | null;
  category: string;
  onClose: () => void;
  isPending: boolean;
  onSubmit: (data: PriceFormState) => void;
}) {
  const [form, setForm] = useState<PriceFormState>({
    carName: (editItem?.carName as string) || "",
    price: editItem?.price != null ? String(editItem.price) : "",
  });

  const isEdit = !!editItem;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-black text-text-main">
            {isEdit ? "Edit Price" : `Add Price — ${CATEGORY_LABELS[category] || category}`}
          </h2>
          <button
            onClick={onClose}
            className="size-8 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <span className="text-slate-500 font-bold leading-none">×</span>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
              Car Name
            </label>
            <input
              type="text"
              value={form.carName}
              onChange={(e) => setForm((f) => ({ ...f, carName: e.target.value }))}
              placeholder="e.g. Sedan, SUV, Hatchback"
              className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-text-muted uppercase tracking-wide mb-1.5">
              Price (PKR)
            </label>
            <input
              type="number"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              placeholder="e.g. 500"
              min={0}
              className="w-full px-3 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={() => onSubmit(form)}
            className="flex-1"
          >
            {isPending ? "Saving..." : isEdit ? "Save Changes" : "Add Price"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function PricesClient() {
  const dispatch = useAppDispatch();
  const { items: priceCategories, loading, loaded } = useAppSelector((s) => s.washPrices);

  useEffect(() => {
    dispatch(fetchWashPrices());
  }, [dispatch]);

  const allCategories = priceCategories.filter((c) => c.items.length > 0);
  const [tab, setTab] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<FsWashPrice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FsWashPrice | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (allCategories.length > 0 && !tab) {
      setTab(allCategories[0].category);
    }
  }, [allCategories, tab]);

  const totalItems = priceCategories.reduce((sum, c) => sum + c.items.length, 0);
  const active = priceCategories.find((c) => c.category === tab);

  const EditIcon = iconMap["Pencil"];
  const TrashIcon = iconMap["Trash2"];

  function openAdd() {
    setEditItem(null);
    setShowForm(true);
  }

  function openEdit(item: FsWashPrice) {
    setEditItem(item);
    setShowForm(true);
  }

  function handleFormSubmit(data: PriceFormState) {
    const payload = { carName: data.carName, price: parseFloat(data.price) || 0 };
    startTransition(async () => {
      if (editItem) {
        await updatePriceItem(tab, editItem.id, payload);
      } else {
        await addPriceItem(tab, payload);
      }
      setShowForm(false);
      setEditItem(null);
      dispatch(invalidateWashPrices());
      dispatch(fetchWashPrices());
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      await deletePriceItem(tab, deleteTarget.id);
      setDeleteTarget(null);
      dispatch(invalidateWashPrices());
      dispatch(fetchWashPrices());
    });
  }

  if (loading && !loaded) return <SfykeaLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Manage Prices</h1>
          <p className="text-sm text-text-muted font-medium mt-1">Service pricing from Firebase</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="DollarSign" color="blue" label="Total Price Items" value={totalItems} />
        <MiniStatCard icon="Wrench" color="emerald" label="Categories" value={allCategories.length} />
        <MiniStatCard
          icon="Tag"
          color="purple"
          label="Basic Wash"
          value={priceCategories.find((c) => c.category === "basicWashPrices")?.items.length ?? 0}
        />
        <MiniStatCard
          icon="Star"
          color="amber"
          label="Advanced Wash"
          value={priceCategories.find((c) => c.category === "advancedWashPrices")?.items.length ?? 0}
        />
      </div>

      {allCategories.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border-light shadow-sm p-12 text-center">
          <p className="text-text-muted text-sm">No pricing data found in Firebase</p>
        </div>
      ) : (
        <>
          <div className="flex gap-2 flex-wrap">
            {allCategories.map((c) => (
              <button
                key={c.category}
                onClick={() => setTab(c.category)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                  tab === c.category
                    ? "bg-primary text-white shadow-sm"
                    : "bg-white border border-slate-200 text-slate-600 hover:border-primary hover:text-primary"
                }`}
              >
                {CATEGORY_LABELS[c.category] || c.category}
                <span className="ml-1.5 text-[10px] font-bold opacity-70">{c.items.length}</span>
              </button>
            ))}
          </div>

          {active && (
            <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border-light">
                <p className="text-sm font-semibold text-text-muted">
                  {CATEGORY_LABELS[tab] || tab} — {active.items.length} items
                </p>
                <Button variant="primary" icon="Plus" size="sm" onClick={openAdd}>
                  Add Price
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border-light bg-slate-50">
                      {getFieldKeys(active.items).map((key) => (
                        <th
                          key={key}
                          className="text-left px-5 py-3 text-xs font-bold text-text-muted uppercase tracking-wider"
                        >
                          {key}
                        </th>
                      ))}
                      <th className="text-right px-5 py-3 text-xs font-bold text-text-muted uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {active.items.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-slate-50 hover:bg-slate-50 transition-colors"
                      >
                        {getFieldKeys(active.items).map((key) => (
                          <td key={key} className="px-5 py-3 text-sm text-text-main">
                            {renderValue(item[key])}
                          </td>
                        ))}
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEdit(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer"
                              title="Edit"
                            >
                              {EditIcon && <EditIcon size={15} />}
                            </button>
                            <button
                              onClick={() => setDeleteTarget(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete"
                            >
                              {TrashIcon && <TrashIcon size={15} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {showForm && (
        <PriceFormModal
          editItem={editItem}
          category={tab}
          onClose={() => { setShowForm(false); setEditItem(null); }}
          isPending={isPending}
          onSubmit={handleFormSubmit}
        />
      )}

      <ConfirmationDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Price Item"
        message={`Remove "${(deleteTarget?.carName as string) || deleteTarget?.id}" from ${CATEGORY_LABELS[tab] || tab}? This cannot be undone.`}
        confirmText="Delete"
        isLoading={isPending}
      />
    </div>
  );
}
