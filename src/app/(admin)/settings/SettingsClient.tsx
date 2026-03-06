"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { iconMap } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { FsAppDataDoc } from "@/lib/firestoreDb";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchAppData } from "@/store/slices/appDataSlice";
import SfykeaLoader from "@/components/ui/SfykeaLoader";

function formatValue(val: unknown): string {
  if (val === null || val === undefined) return "—";
  if (Array.isArray(val)) return val.join(", ");
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

function SettingRow({ label, value }: { label: string; value: unknown }) {
  const formatted = formatValue(value);
  const isBool = typeof value === "boolean";

  return (
    <div className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
      <p className="text-sm font-semibold text-text-main capitalize">{label.replace(/([A-Z])/g, " $1").trim()}</p>
      <div className="flex items-center gap-2">
        {isBool ? (
          <span className={cn(
            "px-2 py-0.5 text-[10px] font-bold rounded-full",
            value ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"
          )}>
            {value ? "Enabled" : "Disabled"}
          </span>
        ) : (
          <span className="text-sm text-slate-600 font-medium">{formatted}</span>
        )}
      </div>
    </div>
  );
}

export default function SettingsClient() {
  const dispatch = useAppDispatch();
  const { items: docs, loading, loaded } = useAppSelector((s) => s.appData);

  useEffect(() => {
    dispatch(fetchAppData());
  }, [dispatch]);

  const [activeDocId, setActiveDocId] = useState("");

  useEffect(() => {
    if (docs.length > 0 && !activeDocId) {
      setActiveDocId(docs[0].id);
    }
  }, [docs, activeDocId]);

  const SettingsIcon = iconMap["Settings"];

  if (loading && !loaded) return <SfykeaLoader />;

  const activeDoc = docs.find((d) => d.id === activeDocId);
  const docKeys = activeDoc ? Object.entries(activeDoc).filter(([k]) => k !== "id") : [];

  if (docs.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-text-main tracking-tight">Settings</h1>
            <p className="text-sm text-text-muted font-medium mt-1">Configure platform preferences and system settings</p>
          </div>
          <Button variant="primary" icon="Save">Save Changes</Button>
        </div>
        <Card>
          <div className="flex flex-col items-center gap-2 py-12 text-slate-400">
            <p className="font-medium">No AppData documents found in Firebase</p>
            <p className="text-xs">Add documents to the AppData collection in your Firebase console</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Settings</h1>
          <p className="text-sm text-text-muted font-medium mt-1">Live data from Firebase AppData collection</p>
        </div>
        <Button variant="primary" icon="Save">Save Changes</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3">
          <Card padding="sm">
            <div className="space-y-1">
              {docs.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => setActiveDocId(doc.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer text-left",
                    activeDocId === doc.id
                      ? "bg-primary text-white shadow-sm"
                      : "text-slate-500 hover:bg-slate-50 hover:text-primary"
                  )}
                >
                  {SettingsIcon && <SettingsIcon size={16} />}
                  <span className="truncate capitalize">{doc.id}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-9">
          {activeDoc && (
            <Card>
              <div className="flex items-center gap-3 mb-6">
                {SettingsIcon && <SettingsIcon size={20} className="text-slate-400" />}
                <div>
                  <h3 className="font-bold text-text-main text-lg capitalize">{activeDoc.id}</h3>
                  <p className="text-sm text-slate-500">{docKeys.length} setting{docKeys.length !== 1 ? "s" : ""} found</p>
                </div>
              </div>
              {docKeys.length === 0 ? (
                <p className="text-sm text-slate-400 italic">No fields in this document</p>
              ) : (
                <div>
                  {docKeys.map(([key, value]) => (
                    <SettingRow key={key} label={key} value={value} />
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
