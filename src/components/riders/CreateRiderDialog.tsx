"use client";

import { useState, useRef } from "react";
import { X, Camera, Trash2, RefreshCw, Eye, EyeOff } from "lucide-react";
import Image from "next/image";
import AreaMultiSelect from "@/components/ui/AreaMultiSelect";

function generateAppPassword(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

interface ApprovedPartner {
  id: string;
  name: string;
}

interface CreateRiderDialogProps {
  isOpen: boolean;
  availableAreas: string[];
  approvedPartners: ApprovedPartner[];
  onClose: () => void;
  onSave: (data: {
    riderName: string;
    email: string;
    mobile: string;
    password: string;
    status: string;
    imageUrl: string;
    areas: string[];
    riderType: "self" | "partner";
    partnerId?: string;
    town: string;
    city: string;
    address: string;
  }) => Promise<void>;
}

export default function CreateRiderDialog({
  isOpen,
  availableAreas,
  approvedPartners,
  onClose,
  onSave,
}: CreateRiderDialogProps) {
  const [riderName, setRiderName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("free");
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [riderType, setRiderType] = useState<"self" | "partner">("self");
  const [selectedPartnerId, setSelectedPartnerId] = useState("");
  const [town, setTown] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [partnerPassword, setPartnerPassword] = useState(generateAppPassword);
  const [showPartnerPassword, setShowPartnerPassword] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Image must be less than 2MB");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImagePreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (riderType === "partner" && !selectedPartnerId) {
      alert("Please select a partner");
      return;
    }
    setIsLoading(true);
    try {
      await onSave({
        riderName: riderName.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        password: riderType === "partner" ? partnerPassword : password.trim(),
        status,
        imageUrl: imagePreview,
        areas: selectedAreas,
        riderType,
        partnerId: riderType === "partner" ? selectedPartnerId : undefined,
        town: town.trim(),
        city: city.trim(),
        address: address.trim(),
      });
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

      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6 max-h-[90vh] overflow-y-auto">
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
            <h3 className="text-lg font-bold text-text-main pr-8">
              Add New Rider
            </h3>
            <p className="text-sm text-text-muted mt-1">
              Fill in the details to assign a new rider
            </p>
          </div>

          {/* Rider Type */}
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-2">
              Rider Type
            </label>
            <div className="flex gap-3">
              <label className={`flex-1 flex items-center gap-2 px-3 py-2.5 border rounded-xl cursor-pointer transition-colors ${riderType === "self" ? "border-primary bg-blue-50" : "border-border-light bg-white hover:bg-slate-50"}`}>
                <input
                  type="radio"
                  name="riderType"
                  value="self"
                  checked={riderType === "self"}
                  onChange={() => { setRiderType("self"); setSelectedPartnerId(""); }}
                  className="text-primary"
                />
                <div>
                  <p className="text-xs font-bold text-text-main">Self Rider</p>
                  <p className="text-[10px] text-slate-400">Company-managed</p>
                </div>
              </label>
              <label className={`flex-1 flex items-center gap-2 px-3 py-2.5 border rounded-xl cursor-pointer transition-colors ${riderType === "partner" ? "border-primary bg-blue-50" : "border-border-light bg-white hover:bg-slate-50"}`}>
                <input
                  type="radio"
                  name="riderType"
                  value="partner"
                  checked={riderType === "partner"}
                  onChange={() => setRiderType("partner")}
                  className="text-primary"
                />
                <div>
                  <p className="text-xs font-bold text-text-main">Partner Rider</p>
                  <p className="text-[10px] text-slate-400">Assigned to partner</p>
                </div>
              </label>
            </div>
          </div>

          {/* Partner Dropdown */}
          {riderType === "partner" && (
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Assign to Partner <span className="text-red-500">*</span>
              </label>
              {approvedPartners.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">No approved partners available</p>
              ) : (
                <select
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                  className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer"
                >
                  <option value="">Select a partner...</option>
                  {approvedPartners.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Profile Image Upload */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative group">
              {imagePreview ? (
                <div className="relative">
                  <Image
                    src={imagePreview}
                    alt="Rider preview"
                    width={80}
                    height={80}
                    className="size-20 rounded-full object-cover border-2 border-border-light shadow-sm"
                    unoptimized
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute -top-1 -right-1 size-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors shadow-md"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="size-20 rounded-full border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center hover:border-primary hover:bg-blue-50 transition-colors cursor-pointer"
                >
                  <Camera size={20} className="text-slate-400" />
                  <span className="text-[9px] font-semibold text-slate-400 mt-0.5">Upload</span>
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
            {imagePreview ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-medium text-primary hover:text-blue-700 transition-colors"
              >
                Change Photo
              </button>
            ) : (
              <p className="text-[10px] text-slate-400">
                JPG, PNG up to 2MB
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={riderName}
                onChange={(e) => setRiderName(e.target.value)}
                placeholder="e.g. Ahmad Hassan"
                required
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Email {riderType === "self" && <span className="text-red-500">*</span>}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. rider@sfykea.com"
                required={riderType === "self"}
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Phone <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="e.g. 03001234567"
                required
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            {riderType === "self" ? (
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  App Login Password <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showPartnerPassword ? "text" : "password"}
                      value={partnerPassword}
                      onChange={(e) => setPartnerPassword(e.target.value)}
                      className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-mono font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 pr-10"
                      placeholder="Auto-generated"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPartnerPassword((p) => !p)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPartnerPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPartnerPassword(generateAppPassword())}
                    className="px-3 py-2 border border-border-light rounded-xl text-slate-500 hover:border-primary hover:text-primary transition-colors"
                    title="Generate new password"
                  >
                    <RefreshCw size={16} />
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">The rider will use this password to log into the app.</p>
              </div>
            )}
            {riderType === "self" && (
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  Initial Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer"
                >
                  <option value="free">Free (Online)</option>
                  <option value="offline">Offline</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Service Areas
              </label>
              <AreaMultiSelect
                availableAreas={availableAreas}
                selectedAreas={selectedAreas}
                onChange={setSelectedAreas}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Town
              </label>
              <input
                type="text"
                value={town}
                onChange={(e) => setTown(e.target.value)}
                placeholder="e.g. Gulshan-e-Iqbal"
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Karachi"
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Full Address
              </label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. House 12, Street 5, Block B"
                rows={2}
                className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
              />
            </div>
          </div>

          {riderType === "self" ? (
            <p className="text-xs text-text-muted italic">
              The rider will be able to login with their email and password on the mobile app.
            </p>
          ) : (
            <p className="text-xs text-text-muted italic">
              This rider will be automatically approved and assigned to the selected partner. Credentials will be saved for app login.
            </p>
          )}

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
              {isLoading ? "Creating..." : "Add Rider"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
