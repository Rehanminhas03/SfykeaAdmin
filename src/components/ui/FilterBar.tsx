"use client";

import { cn } from "@/lib/utils";

interface FilterTab {
  label: string;
  value: string;
}

interface FilterBarProps {
  tabs: FilterTab[];
  activeTab: string;
  onTabChange: (value: string) => void;
  children?: React.ReactNode;
}

export default function FilterBar({ tabs, activeTab, onTabChange, children }: FilterBarProps) {
  return (
    <div className="bg-white rounded-2xl border border-border-light shadow-sm p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
      <div className="flex items-center gap-2 flex-wrap">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onTabChange(tab.value)}
            className={cn(
              "px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
              activeTab === tab.value
                ? "bg-primary text-white shadow-md shadow-blue-500/20"
                : "bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </div>
  );
}
