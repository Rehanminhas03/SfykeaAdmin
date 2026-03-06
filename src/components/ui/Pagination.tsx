"use client";

import { cn } from "@/lib/utils";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange?: (page: number) => void;
}

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
}: PaginationProps) {
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const getPageNumbers = () => {
    const pages: (number | "...")[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push("...");
      for (
        let i = Math.max(2, currentPage - 1);
        i <= Math.min(totalPages - 1, currentPage + 1);
        i++
      ) {
        pages.push(i);
      }
      if (currentPage < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white">
      <span className="text-xs font-medium text-slate-500">
        Showing <span className="font-bold text-text-main">{startItem}-{endItem}</span> of{" "}
        <span className="font-bold text-text-main">{totalItems.toLocaleString()}</span> results
      </span>
      <div className="flex items-center gap-2">
        <button
          className="px-3 py-1.5 bg-white border border-border-light rounded-lg text-xs font-semibold text-slate-500 hover:text-primary hover:border-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={currentPage === 1}
          onClick={() => onPageChange?.(currentPage - 1)}
        >
          Previous
        </button>
        {getPageNumbers().map((page, i) =>
          page === "..." ? (
            <span key={`dots-${i}`} className="text-slate-300 text-xs">
              ...
            </span>
          ) : (
            <button
              key={page}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
                page === currentPage
                  ? "bg-primary text-white font-bold shadow-md shadow-blue-500/20"
                  : "bg-white border border-border-light text-slate-500 hover:text-primary hover:border-primary"
              )}
              onClick={() => onPageChange?.(page as number)}
            >
              {page}
            </button>
          )
        )}
        <button
          className="px-3 py-1.5 bg-white border border-border-light rounded-lg text-xs font-semibold text-slate-500 hover:text-primary hover:border-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange?.(currentPage + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
