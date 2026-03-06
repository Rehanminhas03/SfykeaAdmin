"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, X, MapPin, Plus } from "lucide-react";

interface AreaMultiSelectProps {
  availableAreas: string[];
  selectedAreas: string[];
  onChange: (areas: string[]) => void;
}

export default function AreaMultiSelect({
  availableAreas,
  selectedAreas,
  onChange,
}: AreaMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const trimmed = search.trim();

  // Areas already selected that are NOT in availableAreas (custom / newly added)
  const customSelected = selectedAreas.filter((a) => !availableAreas.includes(a));

  // Build the full list: custom-selected first, then availableAreas
  const allAreas = [...customSelected, ...availableAreas.filter((a) => !customSelected.includes(a))];

  const filtered = trimmed
    ? allAreas.filter((a) => a.toLowerCase().includes(trimmed.toLowerCase()))
    : allAreas;

  // Whether the typed text can be added as a new area
  const exactExists = allAreas.some((a) => a.toLowerCase() === trimmed.toLowerCase());
  const alreadySelected = selectedAreas.some((a) => a.toLowerCase() === trimmed.toLowerCase());
  const canAddNew = trimmed.length > 0 && !exactExists && !alreadySelected;

  const toggleArea = (area: string) => {
    if (selectedAreas.includes(area)) {
      onChange(selectedAreas.filter((a) => a !== area));
    } else {
      onChange([...selectedAreas, area]);
    }
  };

  const addCustomArea = () => {
    if (!canAddNew) return;
    onChange([...selectedAreas, trimmed]);
    setSearch("");
  };

  const removeArea = (area: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(selectedAreas.filter((a) => a !== area));
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (canAddNew) {
        addCustomArea();
      } else if (filtered.length === 1) {
        toggleArea(filtered[0]);
        setSearch("");
      }
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-left focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 flex items-center gap-2 cursor-pointer"
      >
        <MapPin size={14} className="text-slate-400 shrink-0" />
        {selectedAreas.length === 0 ? (
          <span className="text-slate-400">Select or type to add areas...</span>
        ) : (
          <div className="flex flex-wrap gap-1 flex-1 min-w-0">
            {selectedAreas.slice(0, 3).map((area) => (
              <span
                key={area}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-bold rounded"
              >
                {area}
                <X
                  size={10}
                  className="cursor-pointer hover:text-red-500"
                  onClick={(e) => removeArea(area, e)}
                />
              </span>
            ))}
            {selectedAreas.length > 3 && (
              <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[10px] font-bold rounded">
                +{selectedAreas.length - 3}
              </span>
            )}
          </div>
        )}
        <ChevronDown
          size={14}
          className={`text-slate-400 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-border-light rounded-xl shadow-lg overflow-hidden">
          {/* Search / type new area */}
          <div className="p-2 border-b border-border-light">
            <input
              type="text"
              placeholder="Search or type a new area..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="w-full px-2.5 py-1.5 border border-border-light rounded-lg text-xs font-medium text-text-main bg-slate-50 focus:outline-none focus:border-primary"
              autoFocus
            />
          </div>

          {/* Add new area button */}
          {canAddNew && (
            <button
              type="button"
              onClick={addCustomArea}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-primary hover:bg-blue-50 transition-colors border-b border-border-light"
            >
              <Plus size={12} />
              Add &quot;{trimmed}&quot;
            </button>
          )}

          {/* Quick actions */}
          <div className="flex gap-2 px-3 py-1.5 border-b border-border-light bg-slate-50">
            <button
              type="button"
              onClick={() => onChange([...new Set([...selectedAreas, ...availableAreas])])}
              className="text-[10px] font-semibold text-primary hover:text-blue-700"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-[10px] font-semibold text-red-500 hover:text-red-700"
            >
              Clear
            </button>
          </div>

          {/* Options */}
          <div className="max-h-48 overflow-y-auto">
            {filtered.length === 0 && !canAddNew ? (
              <p className="px-3 py-3 text-xs text-slate-400 text-center">No areas found</p>
            ) : (
              filtered.map((area) => {
                const isSelected = selectedAreas.includes(area);
                const isCustom = !availableAreas.includes(area);
                return (
                  <label
                    key={area}
                    className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer transition-colors hover:bg-slate-50 ${
                      isSelected ? "bg-blue-50/50" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleArea(area)}
                      className="size-3.5 rounded border-slate-300 text-primary focus:ring-primary/20"
                    />
                    <span className="text-xs font-medium text-text-main flex-1">{area}</span>
                    {isCustom && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 bg-amber-50 text-amber-600 rounded">
                        custom
                      </span>
                    )}
                  </label>
                );
              })
            )}
          </div>

          {/* Footer count */}
          {selectedAreas.length > 0 && (
            <div className="px-3 py-1.5 border-t border-border-light bg-slate-50">
              <p className="text-[10px] font-semibold text-slate-500">
                {selectedAreas.length} area{selectedAreas.length !== 1 ? "s" : ""} selected
                {customSelected.length > 0 && ` · ${customSelected.length} custom`}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
