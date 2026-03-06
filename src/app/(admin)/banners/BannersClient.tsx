"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import Button from "@/components/ui/Button";
import MiniStatCard from "@/components/ui/MiniStatCard";
import Badge from "@/components/ui/Badge";
import ConfirmationDialog from "@/components/ui/ConfirmationDialog";
import { iconMap } from "@/lib/constants";
import type { FsBanner } from "@/lib/firestoreDb";
import type { StatusType } from "@/types";
import { uploadBannerImage } from "@/lib/uploadBanner";
import { addBanner, updateBanner, deleteBanner } from "./actions";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchBanners, invalidateBanners } from "@/store/slices/bannersSlice";
import SfykeaLoader from "@/components/ui/SfykeaLoader";

function statusBadge(status?: string): StatusType {
  const s = (status || "").toLowerCase();
  if (s === "active") return "completed";
  if (s === "scheduled") return "pending";
  return "cancelled";
}

interface BannerFormState {
  imageUrl: string;
  file: File | null;
  preview: string;
  status: string;
  uploading: boolean;
}

function BannerFormModal({
  editBanner,
  onClose,
  isPending,
  onSubmit,
}: {
  editBanner: FsBanner | null;
  onClose: () => void;
  isPending: boolean;
  onSubmit: (imageUrl: string, status: string) => void;
}) {
  const existingUrl = (editBanner?.imageUrl as string) || (editBanner?.banner as string) || "";
  const [form, setForm] = useState<BannerFormState>({
    imageUrl: existingUrl,
    file: null,
    preview: existingUrl,
    status: (editBanner?.status as string) || "active",
    uploading: false,
  });
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setForm((f) => ({ ...f, file, preview, imageUrl: "" }));
  }

  async function handleSubmit() {
    let finalUrl = form.imageUrl;
    if (form.file) {
      setForm((f) => ({ ...f, uploading: true }));
      try {
        finalUrl = await uploadBannerImage(form.file);
      } catch (err) {
        console.error("Upload failed:", err);
        setForm((f) => ({ ...f, uploading: false }));
        return;
      }
      setForm((f) => ({ ...f, uploading: false }));
    }
    onSubmit(finalUrl, form.status);
  }

  const busy = isPending || form.uploading;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center overflow-y-auto py-12 px-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-black text-text-main">
            {editBanner ? "Edit Banner" : "New Banner"}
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
              Banner Image
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            {form.preview ? (
              <div className="relative rounded-xl overflow-hidden border border-border-light cursor-pointer group" onClick={() => fileRef.current?.click()}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.preview}
                  alt="Preview"
                  className="w-full h-44 object-cover"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-white text-sm font-bold">Click to change image</span>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full h-44 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-primary hover:bg-blue-50/30 transition-colors cursor-pointer"
              >
                <svg className="size-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 16v-8m0 0l-3 3m3-3l3 3M3 16.5V18a2.25 2.25 0 002.25 2.25h13.5A2.25 2.25 0 0021 18v-1.5m-18 0V7.5A2.25 2.25 0 015.25 5.25h13.5A2.25 2.25 0 0121 7.5v9" />
                </svg>
                <span className="text-sm text-slate-500 font-medium">Click to upload image</span>
                <span className="text-[10px] text-slate-400">JPG, PNG, WebP</span>
              </button>
            )}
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

        <div className="flex gap-3 mt-6">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSubmit} className="flex-1">
            {form.uploading ? "Uploading..." : isPending ? "Saving..." : editBanner ? "Save Changes" : "Create Banner"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function BannersClient() {
  const dispatch = useAppDispatch();
  const { items: banners, loading, loaded } = useAppSelector((s) => s.banners);

  useEffect(() => {
    dispatch(fetchBanners());
  }, [dispatch]);

  const [tab, setTab] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editBanner, setEditBanner] = useState<FsBanner | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FsBanner | null>(null);
  const [isPending, startTransition] = useTransition();

  const EditIcon = iconMap["Pencil"];
  const TrashIcon = iconMap["Trash2"];

  const filtered = banners.filter(
    (b) => tab === "all" || (b.status || "").toLowerCase() === tab
  );
  const total = banners.length;
  const active = banners.filter((b) => (b.status || "").toLowerCase() === "active").length;

  function openAdd() { setEditBanner(null); setShowForm(true); }
  function openEdit(b: FsBanner) { setEditBanner(b); setShowForm(true); }

  function handleFormSubmit(imageUrl: string, status: string) {
    const payload: Omit<FsBanner, "id"> = { imageUrl, status };
    startTransition(async () => {
      if (editBanner) {
        await updateBanner(editBanner.id, payload);
      } else {
        await addBanner(payload);
      }
      setShowForm(false);
      setEditBanner(null);
      dispatch(invalidateBanners());
      dispatch(fetchBanners());
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      await deleteBanner(deleteTarget.id);
      setDeleteTarget(null);
      dispatch(invalidateBanners());
      dispatch(fetchBanners());
    });
  }

  if (loading && !loaded) return <SfykeaLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Banners</h1>
          <p className="text-sm text-text-muted font-medium mt-1">
            Manage promotional banners shown in the app
          </p>
        </div>
        <Button variant="primary" icon="Plus" onClick={openAdd}>New Banner</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="ImageIcon" color="blue" label="Total Banners" value={total} />
        <MiniStatCard icon="CheckCircle" color="emerald" label="Active" value={active} />
        <MiniStatCard icon="Eye" color="purple" label="Inactive" value={total - active} />
        <MiniStatCard icon="TrendingUp" color="amber" label="In Database" value={total} />
      </div>

      <div className="flex gap-2">
        {["all", "active", "inactive"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
              tab === t
                ? "bg-primary text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-600 hover:border-primary hover:text-primary"
            }`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-2 bg-white rounded-2xl border border-border-light shadow-sm p-12 text-center">
            <p className="text-text-muted text-sm">No banners found</p>
          </div>
        ) : (
          filtered.map((b) => {
            const imgSrc = b.imageUrl || b.banner;

            return (
              <div
                key={b.id}
                className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden group hover:shadow-lg transition-shadow"
              >
                {imgSrc ? (
                  <div className="h-40 overflow-hidden border-b border-border-light relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgSrc as string}
                      alt={b.title || b.id}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEdit(b)}
                        className="p-1.5 rounded-lg bg-white/90 text-slate-500 hover:text-primary hover:bg-white shadow-sm transition-colors cursor-pointer"
                        title="Edit"
                      >
                        {EditIcon && <EditIcon size={14} />}
                      </button>
                      <button
                        onClick={() => setDeleteTarget(b)}
                        className="p-1.5 rounded-lg bg-white/90 text-slate-500 hover:text-red-500 hover:bg-white shadow-sm transition-colors cursor-pointer"
                        title="Delete"
                      >
                        {TrashIcon && <TrashIcon size={14} />}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="h-40 bg-gradient-to-br from-primary/10 to-blue-50 flex items-center justify-center border-b border-border-light relative">
                    <div className="text-center">
                      <div className="size-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="text-primary"
                        >
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                      </div>
                      <p className="text-xs text-text-muted">No Image</p>
                    </div>
                    <div className="absolute top-2 right-2 flex gap-1">
                      <button
                        onClick={() => openEdit(b)}
                        className="p-1.5 rounded-lg bg-white/90 text-slate-500 hover:text-primary hover:bg-white shadow-sm transition-colors cursor-pointer"
                        title="Edit"
                      >
                        {EditIcon && <EditIcon size={14} />}
                      </button>
                      <button
                        onClick={() => setDeleteTarget(b)}
                        className="p-1.5 rounded-lg bg-white/90 text-slate-500 hover:text-red-500 hover:bg-white shadow-sm transition-colors cursor-pointer"
                        title="Delete"
                      >
                        {TrashIcon && <TrashIcon size={14} />}
                      </button>
                    </div>
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-text-main text-sm">{b.title || b.id}</h3>
                    <Badge status={statusBadge(b.status)}>{b.status || "inactive"}</Badge>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showForm && (
        <BannerFormModal
          editBanner={editBanner}
          onClose={() => { setShowForm(false); setEditBanner(null); }}
          isPending={isPending}
          onSubmit={handleFormSubmit}
        />
      )}

      <ConfirmationDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Banner"
        message={`Remove "${deleteTarget?.title || deleteTarget?.id}"? This cannot be undone.`}
        confirmText="Delete"
        isLoading={isPending}
      />
    </div>
  );
}
