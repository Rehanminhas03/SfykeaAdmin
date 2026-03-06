"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { iconMap } from "@/lib/constants";
import { ChevronDown } from "lucide-react";
import type { NavItem } from "@/types";

interface SidebarNavItemProps {
  item: NavItem;
  isActive: boolean;
  currentPath: string;
}

export default function SidebarNavItem({ item, isActive, currentPath }: SidebarNavItemProps) {
  const IconComponent = iconMap[item.icon];
  const hasChildren = item.children && item.children.length > 0;

  const childActive = hasChildren
    ? item.children!.some((c) => currentPath.startsWith(c.href.split("#")[0]))
    : false;

  const [expanded, setExpanded] = useState(childActive || isActive);

  if (hasChildren) {
    return (
      <div>
        <button
          onClick={() => setExpanded((e) => !e)}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all group cursor-pointer",
            (isActive || childActive)
              ? "active-nav-item font-semibold"
              : "text-slate-500 hover:text-primary hover:bg-slate-50"
          )}
        >
          {IconComponent && (
            <IconComponent
              size={20}
              className={cn(
                "transition-colors flex-shrink-0",
                (isActive || childActive) ? "text-primary-dark" : "group-hover:text-primary"
              )}
            />
          )}
          <span className="text-sm flex-1 text-left">{item.label}</span>
          <ChevronDown
            size={14}
            className={cn("transition-transform text-slate-400", expanded ? "rotate-180" : "")}
          />
        </button>

        {expanded && (
          <div className="ml-8 mt-0.5 space-y-0.5">
            {item.children!.map((child) => {
              const ChildIcon = iconMap[child.icon];
              const childIsActive = currentPath.startsWith(child.href.split("#")[0]);
              return (
                <Link
                  key={child.id}
                  href={child.href}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                    childIsActive
                      ? "text-primary bg-blue-50 font-semibold"
                      : "text-slate-400 hover:text-primary hover:bg-slate-50"
                  )}
                >
                  {ChildIcon && <ChildIcon size={15} className="flex-shrink-0" />}
                  <span>{child.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all group",
        isActive
          ? "active-nav-item font-semibold"
          : "text-slate-500 hover:text-primary hover:bg-slate-50"
      )}
    >
      {IconComponent && (
        <IconComponent
          size={20}
          className={cn(
            "transition-colors",
            isActive ? "text-primary-dark" : "group-hover:text-primary"
          )}
        />
      )}
      <span className="text-sm">{item.label}</span>
      {item.badge && (
        <span className="ml-auto text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
          {item.badge}
        </span>
      )}
    </Link>
  );
}
