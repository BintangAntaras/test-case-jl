'use client'

import { type ChangeEvent, type FormEvent, useState } from 'react'
import { Modal } from '@/components/Modal'
import { errorMessage } from '@/lib/api'
import { useProductsStore } from '@/store/products'

const empty = {
  sku: '',
  title: '',
  image: '',
  price: '',
  category: '',
  description: '',
}

interface ProductFormModalProps {
  open: boolean
  onClose: () => void
}

export function ProductFormModal({ open, onClose }: ProductFormModalProps) {
  const create = useProductsStore((s) => s.create)
  const [form, setForm] = useState(empty)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const field =
    (key: keyof typeof empty) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await create({
        sku: form.sku.trim(),
        title: form.title.trim(),
        image: form.image.trim(),
        price: Number(form.price),
        category: form.category.trim() || null,
        description: form.description.trim() || null,
      })
      setForm(empty)
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add product">
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        {error && (
          <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <label className="flex flex-col gap-1 text-sm">
          SKU
          <input
            className="rounded border border-black/15 bg-transparent px-3 py-2"
            value={form.sku}
            onChange={field('sku')}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Title
          <input
            className="rounded border border-black/15 bg-transparent px-3 py-2"
            value={form.title}
            onChange={field('title')}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Image URL
          <input
            className="rounded border border-black/15 bg-transparent px-3 py-2"
            value={form.image}
            onChange={field('image')}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Price
          <input
            type="number"
            min="0"
            step="0.01"
            className="rounded border border-black/15 bg-transparent px-3 py-2"
            value={form.price}
            onChange={field('price')}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Category (optional)
          <input
            className="rounded border border-black/15 bg-transparent px-3 py-2"
            value={form.category}
            onChange={field('category')}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Description (optional)
          <textarea
            className="rounded border border-black/15 bg-transparent px-3 py-2"
            rows={3}
            value={form.description}
            onChange={field('description')}
          />
        </label>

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
