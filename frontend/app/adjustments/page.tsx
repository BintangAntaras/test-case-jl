'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AddAdjustmentModal } from '@/components/adjustments/AddAdjustmentModal'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { errorMessage } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { useAdjustmentsStore } from '@/store/adjustments'
import { useAuthStore } from '@/store/auth'

export default function AdjustmentsPage() {
  const router = useRouter()
  const initialized = useAuthStore((s) => s.initialized)
  const isAdmin = useAuthStore((s) => s.user?.role === 'admin')
  const items = useAdjustmentsStore((s) => s.items)
  const page = useAdjustmentsStore((s) => s.page)
  const total = useAdjustmentsStore((s) => s.total)
  const limit = useAdjustmentsStore((s) => s.limit)
  const loading = useAdjustmentsStore((s) => s.loading)
  const error = useAdjustmentsStore((s) => s.error)
  const load = useAdjustmentsStore((s) => s.load)
  const update = useAdjustmentsStore((s) => s.update)
  const remove = useAdjustmentsStore((s) => s.remove)

  const [addOpen, setAddOpen] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editQty, setEditQty] = useState('')
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Admin-only page: redirect non-admins once auth has been resolved.
  useEffect(() => {
    if (!initialized) return
    if (!isAdmin) router.replace('/products')
  }, [initialized, isAdmin, router])

  useEffect(() => {
    if (isAdmin) load(1)
  }, [isAdmin, load])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  if (!initialized || !isAdmin) {
    return <p className="py-16 text-center text-gray-500">Loading…</p>
  }

  function startEdit(id: number, qty: number) {
    setActionError(null)
    setEditingId(id)
    setEditQty(String(qty))
  }

  async function saveEdit(id: number) {
    setActionError(null)
    try {
      await update(id, Number(editQty))
      setEditingId(null)
    } catch (e) {
      setActionError(errorMessage(e))
    }
  }

  async function confirmDelete() {
    if (deleteId === null) return
    setActionError(null)
    setDeleting(true)
    try {
      await remove(deleteId)
      setDeleteId(null)
    } catch (e) {
      setActionError(errorMessage(e))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">
          Adjustments <span className="text-sm text-gray-500">({total})</span>
        </h1>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Add adjustment
        </button>
      </div>

      {actionError && (
        <p className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-600">
          {actionError}
        </p>
      )}
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      <div className="overflow-x-auto rounded-xl border border-black/10 bg-surface shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-black/10 bg-black/[0.02] text-left text-gray-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">ID</th>
              <th className="px-4 py-2.5 font-medium">SKU</th>
              <th className="px-4 py-2.5 font-medium">Qty</th>
              <th className="px-4 py-2.5 font-medium">Amount</th>
              <th className="px-4 py-2.5 font-medium">Created by</th>
              <th className="px-4 py-2.5 font-medium">Created at</th>
              <th className="px-4 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr
                key={a.id}
                className="border-b border-black/5 transition last:border-0 hover:bg-black/[0.02]"
              >
                <td className="px-4 py-2">{a.id}</td>
                <td className="px-4 py-2">{a.sku}</td>
                <td className="px-4 py-2">
                  {editingId === a.id ? (
                    <input
                      type="number"
                      step="1"
                      value={editQty}
                      onChange={(e) => setEditQty(e.target.value)}
                      className="w-24 rounded border border-black/15 bg-transparent px-2 py-1"
                    />
                  ) : (
                    a.qty
                  )}
                </td>
                <td className="px-4 py-2">${Math.abs(a.amount).toFixed(2)}</td>
                <td className="px-4 py-2 text-gray-500">{a.createdBy ?? '—'}</td>
                <td className="px-4 py-2 text-gray-500">
                  {formatDateTime(a.createdAt)}
                </td>
                <td className="px-4 py-2">
                  <div className="flex justify-end gap-2">
                    {editingId === a.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => saveEdit(a.id)}
                          className="rounded bg-blue-600 px-2 py-1 text-xs text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded border border-black/15 px-2 py-1 text-xs"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(a.id, a.qty)}
                          className="rounded border border-black/15 px-2 py-1 text-xs"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(a.id)}
                          className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && !loading && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                  No adjustments yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-gray-500">
          Page {page} of {totalPages}
          {loading && ' · loading…'}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => load(page - 1)}
            disabled={page <= 1 || loading}
            className="rounded border border-black/15 px-3 py-1 disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => load(page + 1)}
            disabled={page >= totalPages || loading}
            className="rounded border border-black/15 px-3 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      <AddAdjustmentModal open={addOpen} onClose={() => setAddOpen(false)} />
      <ConfirmDialog
        open={deleteId !== null}
        title="Delete adjustment"
        message={`Delete adjustment #${deleteId}? The product's stock will be recalculated. This cannot be undone.`}
        confirmLabel="Delete"
        danger
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  )
}
