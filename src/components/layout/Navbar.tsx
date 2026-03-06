"use client";

import { useRef, useState, useEffect } from "react";
import { Search, Menu, Bell, /* Globe, */ ChevronRight, LogOut } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import NotificationPopup from "@/components/ui/NotificationPopup";
import { useAppSelector } from "@/store/hooks";
import { useSidebar } from "@/contexts/SidebarContext";

const pageNames: Record<string, string> = {
  "/": "Dashboard",
  "/bookings": "Bookings",
  "/partners": "Partners",
  "/riders": "Riders",
  "/customers": "Customers",
  "/areas": "Areas",
  "/services": "Services",
  "/payments": "Payments",
  "/analytics": "Analytics",
  "/settings": "Settings",
  "/security": "Security",
};

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleSidebar } = useSidebar();
  const currentPage = pageNames[pathname] || "Dashboard";
  const [notifOpen, setNotifOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  const unreadCount = useAppSelector(
    (s) => s.notifications.items.filter((n) => !n.read).length
  );

  const handleLogout = () => {
    localStorage.removeItem("adminAuth");
    router.replace("/login");
  };

  // Close popup when clicking outside
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [notifOpen]);

  return (
    <header className="fixed left-0 lg:left-[260px] top-0 right-0 h-16 bg-white/90 backdrop-blur-md border-b border-border-light z-40 flex items-center justify-between px-4 sm:px-6 shadow-sm">
      {/* Left: Breadcrumbs */}
      <div className="flex items-center gap-4">
        <button
          className="text-slate-400 hover:text-primary transition-colors cursor-pointer lg:hidden"
          onClick={toggleSidebar}
        >
          <Menu size={24} />
        </button>
        <nav className="flex items-center gap-2 text-sm">
          <span className="text-text-muted font-medium">{currentPage}</span>
          <ChevronRight size={14} className="text-slate-300" />
          <span className="text-text-main font-semibold">Overview</span>
        </nav>
      </div>

      {/* Center: Search */}
      <div className="flex-1 max-w-xl px-2 sm:px-8 hidden sm:block">
        <div className="relative group">
          <Search
            size={20}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors"
          />
          <input
            className="w-full bg-slate-50/80 border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-sm text-text-main placeholder:text-slate-400 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm outline-none"
            placeholder="Search bookings, riders..."
            type="text"
          />
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Globe (language) — commented out for now */}
        {/* <button className="size-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-primary transition-all cursor-pointer">
          <Globe size={20} />
        </button> */}

        <div className="w-px h-5 bg-slate-200 mx-1" />

        {/* Bell with notification popup */}
        <div ref={bellRef} className="relative">
          <button
            onClick={() => setNotifOpen((o) => !o)}
            className="relative size-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-primary transition-all cursor-pointer"
            title="Notifications"
          >
            <Bell size={20} />
            {unreadCount > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 border-2 border-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : (
              <span className="absolute top-2 right-2 size-2 bg-red-500 rounded-full border-2 border-white" />
            )}
          </button>
          {notifOpen && <NotificationPopup onClose={() => setNotifOpen(false)} />}
        </div>

        <div className="w-px h-5 bg-slate-200 mx-1" />
        <button
          onClick={handleLogout}
          title="Sign out"
          className="size-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-red-50 hover:text-red-500 transition-all cursor-pointer"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
