'use client'

import { type FormEvent, useState } from 'react'
import { Modal } from '@/components/Modal'
import { errorMessage } from '@/lib/api'
import { useAdjustmentsStore } from '@/store/adjustments'

interface AddAdjustmentModalProps {
  open: boolean
  onClose: () => void
}

export function AddAdjustmentModal({ open, onClose }: AddAdjustmentModalProps) {
  const create = useAdjustmentsStore((s) => s.create)
  const [sku, setSku] = useState('')
  const [qty, setQty] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await create(sku.trim(), Number(qty))
      setSku('')
      setQty('')
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add adjustment">
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        {error && (
          <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <label className="flex flex-col gap-1 text-sm">
          <span>
            SKU <span className="text-red-500">*</span>
          </span>
          <input
            className="rounded border border-black/15 bg-transparent px-3 py-2"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span>
            Quantity <span className="text-red-500">*</span>
          </span>
          <input
            type="number"
            step="1"
            className="rounded border border-black/15 bg-transparent px-3 py-2"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            required
          />
        </label>
        <p className="text-xs text-gray-500">
          Positive = stock in, negative = stock out.
        </p>

        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-black/15 px-4 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
