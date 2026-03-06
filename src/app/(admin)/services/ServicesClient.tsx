"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import MiniStatCard from "@/components/ui/MiniStatCard";
import { cn } from "@/lib/utils";
import type { FsAppDataDoc } from "@/lib/firestoreDb";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchAppData } from "@/store/slices/appDataSlice";
import SfykeaLoader from "@/components/ui/SfykeaLoader";

function isServiceDoc(doc: FsAppDataDoc): boolean {
  return !!(doc.name || doc.serviceName) && !!(doc.basePrice || doc.price);
}

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  WASH: { bg: "bg-blue-50", text: "text-blue-600" },
  INTERIOR: { bg: "bg-purple-50", text: "text-purple-600" },
  DETAILING: { bg: "bg-emerald-50", text: "text-emerald-600" },
  PREMIUM: { bg: "bg-amber-50", text: "text-amber-600" },
};

const GRADIENT_COLORS = [
  "from-blue-400 to-blue-600",
  "from-purple-400 to-purple-600",
  "from-emerald-400 to-emerald-600",
  "from-amber-400 to-amber-600",
  "from-cyan-400 to-cyan-600",
  "from-rose-400 to-rose-600",
];

function formatValue(val: unknown): string {
  if (val === null || val === undefined) return "—";
  if (Array.isArray(val)) return val.join(", ");
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

export default function ServicesClient() {
  const dispatch = useAppDispatch();
  const { items: docs, loading, loaded } = useAppSelector((s) => s.appData);

  useEffect(() => {
    dispatch(fetchAppData());
  }, [dispatch]);

  const [activeTab, setActiveTab] = useState("all");

  const serviceDocs = docs.filter(isServiceDoc);
  const rawDocs = docs.filter((d) => !isServiceDoc(d));
  const displayDocs = serviceDocs.length > 0 ? serviceDocs : docs;

  const categories = Array.from(
    new Set(displayDocs.map((d) => String(d.category || "")).filter(Boolean))
  );
  const tabs = [
    { label: "All", value: "all" },
    ...categories.map((c) => ({ label: c, value: c })),
  ];

  const filtered = activeTab === "all" ? displayDocs : displayDocs.filter((d) => String(d.category || "") === activeTab);

  const activeCount = displayDocs.filter((d) => String(d.status || "").toLowerCase() === "active").length;

  if (loading && !loaded) return <SfykeaLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Services Catalog</h1>
          <p className="text-sm text-text-muted font-medium mt-1">Live data from Firebase AppData collection</p>
        </div>
        <Button variant="primary" icon="Plus">Add Service</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="Wrench" color="blue" label="Total Services" value={docs.length} />
        <MiniStatCard icon="CheckCircle" color="emerald" label="Active" value={activeCount} />
        <MiniStatCard icon="Database" color="purple" label="Service Docs" value={serviceDocs.length} />
        <MiniStatCard icon="FileText" color="cyan" label="Config Docs" value={rawDocs.length} />
      </div>

      {tabs.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer",
                activeTab === tab.value
                  ? "bg-primary text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-600 hover:border-primary hover:text-primary"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {serviceDocs.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((doc, i) => {
            const name = String(doc.name || doc.serviceName || doc.id);
            const category = String(doc.category || "").toUpperCase();
            const catColor = CATEGORY_COLORS[category] || { bg: "bg-slate-50", text: "text-slate-600" };
            const price = doc.basePrice || doc.price;
            const duration = doc.duration;
            const status = String(doc.status || "active").toLowerCase();
            const features = Array.isArray(doc.features) ? doc.features as string[] : [];

            return (
              <div
                key={doc.id}
                className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden hover:shadow-lg transition-shadow"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`size-12 rounded-xl bg-gradient-to-br ${GRADIENT_COLORS[i % GRADIENT_COLORS.length]} flex items-center justify-center`}>
                        <span className="text-white font-black text-lg">{name[0]?.toUpperCase()}</span>
                      </div>
                      <div>
                        <h3 className="font-bold text-text-main">{name}</h3>
                        {category && (
                          <span className={`px-2 py-0.5 ${catColor.bg} ${catColor.text} text-[10px] font-bold rounded`}>
                            {category}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className={cn(
                      "px-2 py-1 text-[10px] font-bold rounded-full border",
                      status === "active"
                        ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                        : "bg-slate-50 text-slate-500 border-slate-200"
                    )}>
                      {status === "active" ? "Active" : status || "—"}
                    </span>
                  </div>

                  {!!doc.description && (
                    <p className="text-sm text-slate-500 mb-4">{String(doc.description)}</p>
                  )}

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="p-3 bg-slate-50 rounded-lg">
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Price</p>
                      <p className="text-xl font-black text-text-main">{price ? String(price) : "—"}</p>
                    </div>
                    {!!duration && (
                      <div className="p-3 bg-slate-50 rounded-lg">
                        <p className="text-[10px] text-slate-400 uppercase font-bold">Duration</p>
                        <p className="text-xl font-black text-text-main">{String(duration)}</p>
                      </div>
                    )}
                  </div>

                  {features.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {features.slice(0, 4).map((f, fi) => (
                        <span key={fi} className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-medium rounded">
                          {String(f)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
          {docs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-slate-400">
              <p className="font-medium">No AppData documents found in Firebase</p>
              <p className="text-xs">Add documents to the AppData collection in your Firebase console</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {docs.map((doc) => (
                <div key={doc.id} className="p-4">
                  <p className="font-semibold text-sm text-text-main mb-2">{doc.id}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(doc).filter(([k]) => k !== "id").map(([key, val]) => (
                      <div key={key} className="text-xs">
                        <span className="text-slate-400 font-semibold">{key}: </span>
                        <span className="text-slate-700">{formatValue(val)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
