'use client'

interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
  disabled?: boolean
}

// Windowed list of page numbers: first, last, current ± 1, with ellipsis gaps.
function pageItems(current: number, total: number): (number | 'gap')[] {
  if (total <= 1) return [1]
  const items: (number | 'gap')[] = []
  const left = Math.max(2, current - 1)
  const right = Math.min(total - 1, current + 1)

  items.push(1)
  if (left > 2) items.push('gap')
  for (let i = left; i <= right; i++) items.push(i)
  if (right < total - 1) items.push('gap')
  items.push(total)
  return items
}

const baseBtn =
  'rounded border border-black/15 px-3 py-1 text-sm transition disabled:opacity-40'

export function Pagination({
  page,
  totalPages,
  onChange,
  disabled = false,
}: PaginationProps) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={disabled || page <= 1}
        className={baseBtn}
      >
        Prev
      </button>

      {pageItems(page, totalPages).map((item, i) =>
        item === 'gap' ? (
          <span key={`gap-${i}`} className="px-2 text-sm text-gray-400">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            disabled={disabled}
            className={
              item === page
                ? 'rounded border border-blue-600 bg-blue-600 px-3 py-1 text-sm font-medium text-white'
                : `${baseBtn} hover:bg-black/5`
            }
          >
            {item}
          </button>
        )
      )}

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={disabled || page >= totalPages}
        className={baseBtn}
      >
        Next
      </button>
    </div>
  )
}
