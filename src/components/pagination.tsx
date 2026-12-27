import { cn } from '#/lib/utils.ts'
import { pageNumbers } from '#/lib/pagination.ts'
import type { PageToken } from '#/lib/pagination.ts'

interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between pt-8 text-sm"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="rounded-md border border-border px-3.5 py-1.5 transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
      >
        ← Prev
      </button>
      <div className="flex items-center gap-1">
        {pageNumbers(page, totalPages).map((p, i) =>
          p === '…' ? (
            <span
              key={`ellipsis-${i}`}
              className="px-1.5 text-muted-foreground"
            >
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === page ? 'page' : undefined}
              className={cn(
                'h-8 min-w-8 rounded-md px-1.5 text-xs font-medium tabular-nums transition-colors',
                p === page
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {p}
            </button>
          ),
        )}
      </div>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="rounded-md border border-border px-3.5 py-1.5 transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next →
      </button>
    </nav>
  )
}

export type { PageToken }
