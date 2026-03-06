"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { UIRider } from "@/lib/transforms";
import AreaMultiSelect from "@/components/ui/AreaMultiSelect";

interface EditRiderDialogProps {
  isOpen: boolean;
  rider: UIRider;
  availableAreas: string[];
  onClose: () => void;
  onSave: (updates: { riderName: string; email: string; mobile: string; areas: string[]; town: string; city: string; address: string }) => Promise<void>;
}

export default function EditRiderDialog({
  isOpen,
  rider,
  availableAreas,
  onClose,
  onSave,
}: EditRiderDialogProps) {
  const [riderName, setRiderName] = useState(rider.name);
  const [email, setEmail] = useState(rider.detail.email === "\u2014" ? "" : rider.detail.email);
  const [mobile, setMobile] = useState(rider.phone === "\u2014" ? "" : rider.phone);
  const [selectedAreas, setSelectedAreas] = useState<string[]>(rider.areas);
  const [town, setTown] = useState(rider.detail.town || "");
  const [city, setCity] = useState(rider.detail.city || "");
  const [address, setAddress] = useState(rider.detail.address || "");
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await onSave({
        riderName: riderName.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        areas: selectedAreas,
        town: town.trim(),
        city: city.trim(),
        address: address.trim(),
      });
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={isLoading ? undefined : onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6">
        {!isLoading && (
          <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
            <X size={20} />
          </button>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <h3 className="text-lg font-bold text-text-main pr-8">Edit Rider</h3>
            <p className="text-sm text-text-muted mt-1">
              ID: <span className="font-semibold">{rider.id.slice(0, 12)}</span>
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Name</label>
              <input
                type="text"
                value={riderName}
                onChange={(e) => setRiderName(e.target.value)}
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Phone</label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Service Areas</label>
              <AreaMultiSelect
                availableAreas={availableAreas}
                selectedAreas={selectedAreas}
                onChange={setSelectedAreas}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Town</label>
              <input
                type="text"
                value={town}
                onChange={(e) => setTown(e.target.value)}
                placeholder="e.g. Gulshan-e-Iqbal"
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Karachi"
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Full Address</label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. House 12, Street 5, Block B"
                rows={2}
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
              />
            </div>
          </div>

          <p className="text-xs text-text-muted italic">
            Status can be changed using the Suspend/Activate button.
          </p>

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
              disabled={isLoading}
              className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl font-semibold text-sm hover:brightness-110 transition-all disabled:opacity-50 shadow-lg shadow-blue-500/20"
            >
              {isLoading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
