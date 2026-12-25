'use client'

import { type ChangeEvent, type FormEvent, useState } from 'react'
import { Modal } from '@/components/Modal'
import { errorMessage } from '@/lib/api'
import type { Product } from '@/lib/types'
import { useProductsStore } from '@/store/products'

interface ProductFormModalProps {
  open: boolean
  onClose: () => void
  // When set, the form edits this product; otherwise it creates a new one.
  product?: Product | null
}

export function ProductFormModal({
  open,
  onClose,
  product,
}: ProductFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={product ? 'Edit product' : 'Add product'}
    >
      {/* Keyed so the form resets to the right initial values each time it opens. */}
      {open && <FormBody key={product?.sku ?? 'new'} product={product} onClose={onClose} />}
    </Modal>
  )
}

const inputClass =
  'rounded-lg border border-black/15 bg-transparent px-3 py-2 outline-none focus:border-blue-500'

function FormBody({
  product,
  onClose,
}: {
  product?: Product | null
  onClose: () => void
}) {
  const create = useProductsStore((s) => s.create)
  const update = useProductsStore((s) => s.update)
  const isEdit = !!product

  const [form, setForm] = useState({
    sku: product?.sku ?? '',
    title: product?.title ?? '',
    image: product?.image ?? '',
    price: product ? String(product.price) : '',
    category: product?.category ?? '',
    description: product?.description ?? '',
  })
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const field =
    (key: keyof typeof form) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        image: form.image.trim(),
        price: Number(form.price),
        category: form.category.trim() || null,
        description: form.description.trim() || null,
      }
      if (isEdit && product) {
        await update(product.sku, payload)
      } else {
        await create({ sku: form.sku.trim(), ...payload })
      }
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      )}

      <label className="flex flex-col gap-1 text-sm">
        <span>
          SKU <span className="text-red-500">*</span>
        </span>
        <input
          className={`${inputClass} disabled:opacity-60`}
          value={form.sku}
          onChange={field('sku')}
          required
          // sku is immutable; shown read-only when editing.
          disabled={isEdit}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span>
          Title <span className="text-red-500">*</span>
        </span>
        <input className={inputClass} value={form.title} onChange={field('title')} required />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span>
          Image URL <span className="text-red-500">*</span>
        </span>
        <input className={inputClass} value={form.image} onChange={field('image')} required />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span>
          Price <span className="text-red-500">*</span>
        </span>
        <input
          type="number"
          min="0"
          step="0.01"
          className={inputClass}
          value={form.price}
          onChange={field('price')}
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Category
        <input className={inputClass} value={form.category} onChange={field('category')} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Description
        <textarea
          className={inputClass}
          rows={3}
          value={form.description}
          onChange={field('description')}
        />
      </label>

      <div className="mt-2 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-black/15 px-4 py-2 text-sm transition hover:bg-black/5"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create'}
        </button>
      </div>
    </form>
  )
}
