import React from 'react';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  total: number;
  isLoading?: boolean;
  onPageChange: (page: number) => void;
  pageSize?: number;
  itemLabel?: string;
}

const MAX_PAGE_BUTTONS = 5;

const navButtonClass =
  'px-2.5 py-1 rounded-[4px] border border-slate-200 dark:border-slate-700 text-xs font-semibold transition-colors text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:text-slate-400 disabled:opacity-60 disabled:hover:bg-transparent disabled:cursor-not-allowed';

const activePageClass = 'px-2.5 py-1 rounded-[4px] bg-blue-600 text-white text-xs font-semibold shadow-xs cursor-pointer';

const getVisiblePages = (page: number, totalPages: number): number[] => {
  const count = Math.min(MAX_PAGE_BUTTONS, totalPages);
  const start = Math.min(Math.max(1, page - Math.floor(count / 2)), totalPages - count + 1);
  return Array.from({ length: count }, (_, index) => start + index);
};

const Figure: React.FC<{ value: number }> = ({ value }) => (
  <span className="font-semibold text-slate-800 dark:text-slate-200">{value}</span>
);

export const PaginationBar: React.FC<PaginationBarProps> = ({
  page,
  totalPages,
  total,
  isLoading = false,
  onPageChange,
  pageSize,
  itemLabel = 'records',
}) => {
  const pageCount = Math.max(1, totalPages);
  const firstShown = pageSize && total > 0 ? (page - 1) * pageSize + 1 : 0;
  const lastShown = pageSize ? Math.min(page * pageSize, total) : 0;

  return (
    <div className="px-4 py-3 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-slate-50 border-slate-200 dark:bg-slate-900/90 dark:border-slate-800">
      <div className="text-slate-500 text-xs">
        {pageSize ? (
          <>
            Showing <Figure value={firstShown} /> to <Figure value={lastShown} /> of <Figure value={total} /> {itemLabel}
          </>
        ) : (
          <>
            Page <Figure value={page} /> of <Figure value={pageCount} /> · <Figure value={total} /> {itemLabel}
          </>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1 || isLoading}
          onClick={() => onPageChange(page - 1)}
          className={navButtonClass}
        >
          Previous
        </button>
        {getVisiblePages(page, pageCount).map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            disabled={isLoading}
            aria-current={pageNumber === page ? 'page' : undefined}
            onClick={() => onPageChange(pageNumber)}
            className={pageNumber === page ? activePageClass : navButtonClass}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= pageCount || isLoading}
          onClick={() => onPageChange(page + 1)}
          className={navButtonClass}
        >
          Next
        </button>
      </div>
    </div>
  );
};
