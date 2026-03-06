"use client";

import { useState, useRef } from "react";
import { X, Eye, EyeOff, Camera } from "lucide-react";
import Image from "next/image";
import AreaMultiSelect from "@/components/ui/AreaMultiSelect";

// Re-used for CNIC front/back uploads
function CnicBox({
  label,
  preview,
  inputRef,
  onChange,
  onRemove,
}: {
  label: string;
  preview: string | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex-1">
      <p className="text-[10px] font-semibold text-text-muted mb-1">{label}</p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="relative w-full h-20 rounded-xl border-2 border-dashed border-border-light hover:border-primary/50 transition-colors overflow-hidden bg-slate-50 flex items-center justify-center cursor-pointer group"
      >
        {preview ? (
          <Image src={preview} alt={label} fill className="object-cover" unoptimized />
        ) : (
          <span className="flex flex-col items-center gap-1 text-slate-300 group-hover:text-primary/60 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            <span className="text-[9px] font-medium">Upload</span>
          </span>
        )}
        {preview && (
          <span className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Camera size={16} className="text-white" />
          </span>
        )}
      </button>
      {preview && (
        <button type="button" onClick={onRemove} className="text-[9px] text-red-500 hover:underline mt-0.5 cursor-pointer">
          Remove
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onChange} />
    </div>
  );
}

interface CreatePartnerDialogProps {
  isOpen: boolean;
  availableAreas: string[];
  onClose: () => void;
  onSave: (data: {
    email: string;
    password: string;
    businessName: string;
    contactPerson: string;
    phone: string;
    cnic: string;
    businessAddress: string;
    areas: string[];
    vehicleCount: number;
    experienceYears: number;
    commissionRate: string;
    imageUrl?: string;
    cnicFrontUrl?: string;
    cnicBackUrl?: string;
  }) => Promise<void>;
}

export default function CreatePartnerDialog({
  isOpen,
  availableAreas,
  onClose,
  onSave,
}: CreatePartnerDialogProps) {
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [cnic, setCnic] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [areas, setAreas] = useState<string[]>([]);
  const [vehicleCount, setVehicleCount] = useState("1");
  const [experienceYears, setExperienceYears] = useState("0");
  const [commissionRate, setCommissionRate] = useState("15%");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [cnicFrontPreview, setCnicFrontPreview] = useState<string | null>(null);
  const [cnicBackPreview, setCnicBackPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cnicFrontRef = useRef<HTMLInputElement>(null);
  const cnicBackRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const readImageFile = (file: File, setter: (v: string | null) => void) => {
    if (!file.type.startsWith("image/")) return;
    if (file.size > 2 * 1024 * 1024) { alert("Image must be smaller than 2MB"); return; }
    const reader = new FileReader();
    reader.onload = () => setter(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readImageFile(file, setImagePreview);
  };

  const handleCnicFrontChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readImageFile(file, setCnicFrontPreview);
  };

  const handleCnicBackChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readImageFile(file, setCnicBackPreview);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await onSave({
        email: email.trim(),
        password: password.trim(),
        businessName: contactPerson.trim(),
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        cnic: cnic.trim(),
        businessAddress: businessAddress.trim(),
        areas,
        vehicleCount: Number(vehicleCount) || 1,
        experienceYears: Number(experienceYears) || 0,
        commissionRate: commissionRate.trim() || "15%",
        imageUrl: imagePreview || undefined,
        cnicFrontUrl: cnicFrontPreview || undefined,
        cnicBackUrl: cnicBackPreview || undefined,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass = "w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={isLoading ? undefined : onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 p-6 max-h-[90vh] overflow-y-auto">
        {!isLoading && (
          <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
            <X size={20} />
          </button>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <h3 className="text-lg font-bold text-text-main pr-8">Add New Partner</h3>
            <p className="text-sm text-text-muted mt-1">
              Partner will be created as approved and can log in immediately.
            </p>
          </div>

          {/* Logo / Photo upload */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="relative size-20 rounded-2xl border-2 border-dashed border-border-light hover:border-primary/50 transition-colors overflow-hidden bg-slate-50 flex-shrink-0 cursor-pointer group"
            >
              {imagePreview ? (
                <Image src={imagePreview} alt="Partner logo" fill className="object-cover" unoptimized />
              ) : (
                <span className="flex flex-col items-center justify-center gap-1 text-slate-300 group-hover:text-primary/60 transition-colors">
                  <Camera size={22} />
                  <span className="text-[9px] font-semibold">Add Logo</span>
                </span>
              )}
              {imagePreview && (
                <span className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Camera size={18} className="text-white" />
                </span>
              )}
            </button>
            <div>
              <p className="text-xs font-semibold text-text-main">Partner Logo / Photo</p>
              <p className="text-[10px] text-text-muted mt-0.5">Optional · JPG, PNG · Max 2MB</p>
              {imagePreview && (
                <button
                  type="button"
                  onClick={() => { setImagePreview(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                  className="text-[10px] text-red-500 hover:underline mt-1 cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
          </div>

          <div className="space-y-3">
            <p className="text-xs font-bold text-text-muted uppercase tracking-wider">Business Info</p>

            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Contact Person <span className="text-red-500">*</span>
              </label>
              <input type="text" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)}
                placeholder="e.g. Ahmad Rashid" required className={inputClass} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">
                  Phone <span className="text-red-500">*</span>
                </label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 03001234567" required className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">CNIC</label>
                <input type="text" value={cnic} onChange={(e) => setCnic(e.target.value)}
                  placeholder="e.g. 42101-1234567-1" className={inputClass} />
              </div>
            </div>

            {/* CNIC Images */}
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">CNIC Photos <span className="font-normal">(optional)</span></label>
              <div className="flex gap-2">
                <CnicBox
                  label="Front Side"
                  preview={cnicFrontPreview}
                  inputRef={cnicFrontRef}
                  onChange={handleCnicFrontChange}
                  onRemove={() => { setCnicFrontPreview(null); if (cnicFrontRef.current) cnicFrontRef.current.value = ""; }}
                />
                <CnicBox
                  label="Back Side"
                  preview={cnicBackPreview}
                  inputRef={cnicBackRef}
                  onChange={handleCnicBackChange}
                  onRemove={() => { setCnicBackPreview(null); if (cnicBackRef.current) cnicBackRef.current.value = ""; }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Address</label>
              <input type="text" value={businessAddress} onChange={(e) => setBusinessAddress(e.target.value)}
                placeholder="e.g. Office 12, Block B, DHA" className={inputClass} />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Vehicles</label>
                <input type="number" min="1" value={vehicleCount} onChange={(e) => setVehicleCount(e.target.value)}
                  className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Exp. Years</label>
                <input type="number" min="0" value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)}
                  className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1">Commission</label>
                <input type="text" value={commissionRate} onChange={(e) => setCommissionRate(e.target.value)}
                  placeholder="15%" className={inputClass} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Service Areas <span className="text-red-500">*</span>
              </label>
              <AreaMultiSelect availableAreas={availableAreas} selectedAreas={areas} onChange={setAreas} />
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-bold text-text-muted uppercase tracking-wider">Login Credentials</p>

            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. partner@business.com" required className={inputClass} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  required
                  minLength={6}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Partner will use this email and password to log in to the partner panel.
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} disabled={isLoading}
              className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-200 transition-colors disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={isLoading}
              className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl font-semibold text-sm hover:brightness-110 transition-all disabled:opacity-50 shadow-lg shadow-blue-500/20">
              {isLoading ? "Creating..." : "Create Partner"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
