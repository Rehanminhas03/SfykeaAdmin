"use client";

import { useState } from "react";
import { X } from "lucide-react";
import Badge from "@/components/ui/Badge";
import type { UIBooking } from "@/lib/transforms";
import type { StatusType } from "@/types";

interface EditStatusDialogProps {
  isOpen: boolean;
  booking: UIBooking;
  onClose: () => void;
  onSave: (newStatus: string) => Promise<void>;
}

export default function EditStatusDialog({
  isOpen,
  booking,
  onClose,
  onSave,
}: EditStatusDialogProps) {
  const [selectedStatus, setSelectedStatus] = useState<string>(booking.status);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedStatus === booking.status) {
      onClose(); // No change
      return;
    }

    setIsLoading(true);
    try {
      await onSave(selectedStatus);
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  const statusOptions: { value: string; label: string; color: StatusType }[] = [
    { value: "pending", label: "Pending", color: "pending" },
    { value: "in-progress", label: "In Progress", color: "in-progress" },
    { value: "completed", label: "Completed", color: "completed" },
    { value: "cancelled", label: "Cancelled", color: "cancelled" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={isLoading ? undefined : onClose} />

      {/* Dialog */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6">
        {/* Close button */}
        {!isLoading && (
          <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
            <X size={20} />
          </button>
        )}

        {/* Content */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <h3 className="text-lg font-bold text-text-main pr-8">Edit Booking Status</h3>
            <p className="text-sm text-text-muted mt-1">
              Booking ID: <span className="font-semibold">{booking.id.slice(0, 10)}</span>
            </p>
            <p className="text-sm text-text-muted">
              Customer: <span className="font-semibold">{booking.customer.name}</span>
            </p>
          </div>

          {/* Status Selection */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-text-main">New Status</label>
            {statusOptions.map((option) => (
              <label
                key={option.value}
                className={`flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer transition-all ${
                  selectedStatus === option.value
                    ? "border-primary bg-blue-50"
                    : "border-border-light hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="status"
                  value={option.value}
                  checked={selectedStatus === option.value}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="size-4"
                />
                <span className="flex-1 font-medium text-text-main">{option.label}</span>
                <Badge status={option.color} />
              </label>
            ))}
          </div>

          {/* Actions */}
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
              disabled={isLoading || selectedStatus === booking.status}
              className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl font-semibold text-sm hover:brightness-110 transition-all disabled:opacity-50 shadow-lg shadow-blue-500/20"
            >
              {isLoading ? "Saving..." : "Update Status"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
