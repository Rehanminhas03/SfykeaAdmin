"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { getInitials } from "@/lib/utils";
import type { UserProfile } from "@/types";

interface SidebarUserProfileProps {
  user: UserProfile;
}

export default function SidebarUserProfile({ user }: SidebarUserProfileProps) {
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem("adminAuth");
    router.replace("/login");
  };
  return (
    <div className="p-4 border-t border-border-light bg-slate-50/50">
      <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-white hover:shadow-sm transition-all cursor-pointer border border-transparent hover:border-slate-100 group">
        <div className="size-9 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs border border-white shadow-sm">
          {getInitials(user.name)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-text-main truncate group-hover:text-primary transition-colors">
            {user.name}
          </p>
          <p className="text-[10px] text-text-muted truncate">{user.email}</p>
        </div>
        <button onClick={handleLogout} title="Sign out" className="text-slate-400 hover:text-red-500 transition-colors cursor-pointer">
          <LogOut size={18} />
        </button>
      </div>
    </div>
  );
}
