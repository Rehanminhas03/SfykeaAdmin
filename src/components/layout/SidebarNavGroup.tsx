"use client";

import SidebarNavItem from "./SidebarNavItem";
import type { NavGroup } from "@/types";

interface SidebarNavGroupProps {
  group: NavGroup;
  currentPath: string;
}

export default function SidebarNavGroup({ group, currentPath }: SidebarNavGroupProps) {
  return (
    <div>
      <p className="px-3 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
        {group.label}
      </p>
      <div className="space-y-0.5">
        {group.items.map((item) => (
          <SidebarNavItem
            key={item.id}
            item={item}
            isActive={currentPath === item.href}
            currentPath={currentPath}
          />
        ))}
      </div>
    </div>
  );
}
