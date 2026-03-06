"use client";

import { useState } from "react";
import { X } from "lucide-react";

interface ApproveRejectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
  partnerName: string;
  action: "approve" | "reject";
  isLoading?: boolean;
}

export default function ApproveRejectDialog({
  isOpen,
  onClose,
  onConfirm,
  partnerName,
  action,
  isLoading = false,
}: ApproveRejectDialogProps) {
  const [reason, setReason] = useState("");

  if (!isOpen) return null;

  const isApprove = action === "approve";

  const handleConfirm = () => {
    if (!isApprove && !reason.trim()) return;
    onConfirm(isApprove ? undefined : reason);
    setReason("");
  };

  const handleClose = () => {
    setReason("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={isLoading ? undefined : handleClose}
      />

      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6">
        {!isLoading && (
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X size={20} />
          </button>
        )}

        <div className="space-y-4">
          <h3 className="text-lg font-bold text-text-main pr-8">
            {isApprove ? "Approve Partner" : "Reject Partner"}
          </h3>

          <p className="text-sm text-text-muted">
            {isApprove
              ? `Are you sure you want to approve "${partnerName}"? They will be able to access their partner panel and start operations.`
              : `Are you sure you want to reject "${partnerName}"? Please provide a reason for the rejection.`}
          </p>

          {!isApprove && (
            <div>
              <label className="block text-xs font-semibold text-text-main mb-1.5">
                Rejection Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter the reason for rejection..."
                rows={3}
                className="w-full px-4 py-2.5 border border-border-light rounded-xl text-sm text-text-main placeholder:text-slate-300 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors resize-none"
              />
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={isLoading || (!isApprove && !reason.trim())}
              className={`flex-1 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
                isApprove
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-red-600 hover:bg-red-700 text-white"
              }`}
            >
              {isLoading
                ? "Processing..."
                : isApprove
                  ? "Approve"
                  : "Reject"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
