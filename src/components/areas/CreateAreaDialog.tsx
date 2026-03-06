"use client";

import { useState } from "react";
import { X } from "lucide-react";

const COLOR_OPTIONS = [
  { label: "Blue", value: "from-blue-400 to-blue-600", bg: "bg-gradient-to-br from-blue-400 to-blue-600" },
  { label: "Emerald", value: "from-emerald-400 to-emerald-600", bg: "bg-gradient-to-br from-emerald-400 to-emerald-600" },
  { label: "Purple", value: "from-purple-400 to-purple-600", bg: "bg-gradient-to-br from-purple-400 to-purple-600" },
  { label: "Cyan", value: "from-cyan-400 to-cyan-600", bg: "bg-gradient-to-br from-cyan-400 to-cyan-600" },
  { label: "Amber", value: "from-amber-400 to-amber-600", bg: "bg-gradient-to-br from-amber-400 to-amber-600" },
  { label: "Rose", value: "from-rose-400 to-rose-600", bg: "bg-gradient-to-br from-rose-400 to-rose-600" },
  { label: "Indigo", value: "from-indigo-400 to-indigo-600", bg: "bg-gradient-to-br from-indigo-400 to-indigo-600" },
  { label: "Teal", value: "from-teal-400 to-teal-600", bg: "bg-gradient-to-br from-teal-400 to-teal-600" },
];

interface CreateAreaDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { name: string; status: string; color: string }) => Promise<void>;
}

export default function CreateAreaDialog({
  isOpen,
  onClose,
  onSave,
}: CreateAreaDialogProps) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState("active");
  const [color, setColor] = useState(COLOR_OPTIONS[0].value);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsLoading(true);
    try {
      await onSave({ name: name.trim(), status, color });
      // Reset form
      setName("");
      setStatus("active");
      setColor(COLOR_OPTIONS[0].value);
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={isLoading ? undefined : onClose}
      />

      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6">
        {!isLoading && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
          >
            <X size={20} />
          </button>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <h3 className="text-lg font-bold text-text-main pr-8">Add New Area</h3>
            <p className="text-sm text-text-muted mt-1">
              Create a new service coverage zone
            </p>
          </div>

          <div className="space-y-3">
            {/* Area Name */}
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Area Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. DHA Phase 5"
                required
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main placeholder:text-slate-300 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer bg-white"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {/* Color Picker */}
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-2">
                Color Theme
              </label>
              <div className="flex gap-2 flex-wrap">
                {COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setColor(opt.value)}
                    className={`size-10 rounded-full ${opt.bg} transition-all cursor-pointer ${
                      color === opt.value
                        ? "ring-2 ring-offset-2 ring-primary scale-110"
                        : "hover:scale-105 opacity-70 hover:opacity-100"
                    }`}
                    title={opt.label}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Preview */}
          <div className={`h-2 rounded-full bg-gradient-to-r ${color}`} />

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-200 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !name.trim()}
              className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl font-semibold text-sm hover:brightness-110 transition-all disabled:opacity-50 shadow-lg shadow-blue-500/20"
            >
              {isLoading ? "Creating..." : "Create Area"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
