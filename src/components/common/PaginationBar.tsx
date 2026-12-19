import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  total: number;
  isLoading?: boolean;
  onPageChange: (page: number) => void;
}

const buttonClassName =
  'p-1.5 rounded-[4px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer';

export const PaginationBar: React.FC<PaginationBarProps> = ({
  page,
  totalPages,
  total,
  isLoading = false,
  onPageChange,
}) => (
  <div className="flex items-center justify-between gap-2 text-xs">
    <span className="text-slate-500">{total} records</span>
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        disabled={page <= 1 || isLoading}
        onClick={() => onPageChange(page - 1)}
        className={buttonClassName}
        title="Previous Page"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
      </button>
      <span className="font-semibold text-slate-700 dark:text-slate-300 px-1">
        Page {page} / {Math.max(1, totalPages)}
      </span>
      <button
        type="button"
        disabled={page >= totalPages || isLoading}
        onClick={() => onPageChange(page + 1)}
        className={buttonClassName}
        title="Next Page"
      >
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  </div>
);
