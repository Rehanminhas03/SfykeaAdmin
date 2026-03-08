"use client";

import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import Image from "next/image";
import SidebarNavGroup from "./SidebarNavGroup";
import SidebarUserProfile from "./SidebarUserProfile";
import { useSidebar } from "@/contexts/SidebarContext";
import navigationData from "@/data/navigation.json";
import userData from "@/data/user.json";
import type { NavGroup, UserProfile } from "@/types";

export default function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen } = useSidebar();

  const groups = navigationData.groups as NavGroup[];
  const fallback = userData as UserProfile;

  const [user, setUser] = useState<UserProfile>(fallback);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("adminAuth");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.name || parsed.email) {
          setUser({
            name: parsed.name || fallback.name,
            email: parsed.email || fallback.email,
            role: parsed.role || fallback.role,
            avatarUrl: fallback.avatarUrl,
          });
        }
      }
    } catch { /* use fallback */ }
  }, [fallback.name, fallback.email, fallback.role, fallback.avatarUrl]);

  return (
    <>
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-full w-[260px] bg-white border-r border-border-light z-50 flex flex-col shadow-[4px_0_24px_-4px_rgba(0,0,0,0.02)] transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="p-6 flex items-center gap-3 border-b border-dashed border-slate-100">
          <Image
            src="/images/logo/logo.png"
            alt="SFYKEA Logo"
            width={36}
            height={36}
            className="object-contain"
          />
          <div>
            <h1 className="text-lg font-black tracking-tight text-text-main leading-tight">
              SFYKEA
            </h1>
            <p className="text-[9px] uppercase tracking-widest text-text-muted font-bold">
              Admin Panel
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-6 space-y-6 overflow-y-auto custom-scrollbar">
          {groups.map((group) => (
            <SidebarNavGroup
              key={group.id}
              group={group}
              currentPath={pathname}
            />
          ))}
        </nav>

        {/* User Profile */}
        <SidebarUserProfile user={user} />
      </aside>
    </>
  );
}
