import React, { useState } from 'react'
import { AlertCircle, Edit2, Loader2, Trash2, X } from 'lucide-react'
import { toUserMessage } from '../../lib/api-error'
import type { ManagedCategory, ManagedCategoryInput } from '../../types'
import { DeleteConfirmModal } from './DeleteConfirmModal'

interface CategoryManagerModalProps {
  title: string
  itemLabel: string
  contentNoun: string
  namePlaceholder: string
  categories: ManagedCategory[]
  isSaving: boolean
  onClose: () => void
  onCreate: (input: ManagedCategoryInput) => Promise<unknown>
  onUpdate: (id: string, input: ManagedCategoryInput) => Promise<unknown>
  onDelete: (id: string) => Promise<unknown>
}

const inputClass =
  'w-full p-2.5 text-sm rounded-[4px] border outline-none bg-slate-50 border-slate-200 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white'

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  title,
  itemLabel,
  contentNoun,
  namePlaceholder,
  categories,
  isSaving,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}) => {
  const nextDisplayOrder = categories.length + 1
  const [editing, setEditing] = useState<ManagedCategory | null>(null)
  const [name, setName] = useState('')
  const [displayOrder, setDisplayOrder] = useState(nextDisplayOrder)
  const [error, setError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ManagedCategory | null>(null)

  const resetForm = () => {
    setEditing(null)
    setName('')
    setDisplayOrder(nextDisplayOrder)
  }

  const startEditing = (category: ManagedCategory) => {
    setEditing(category)
    setName(category.name)
    setDisplayOrder(category.displayOrder)
    setError(null)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Category name is required')
      return
    }
    try {
      const input = { name: trimmedName, displayOrder }
      if (editing) {
        await onUpdate(editing.id, input)
      } else {
        await onCreate(input)
      }
      resetForm()
    } catch (submitError: unknown) {
      setError(toUserMessage(submitError))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setError(null)
    try {
      await onDelete(deleteTarget.id)
      if (editing?.id === deleteTarget.id) {
        resetForm()
      }
    } catch (deleteError: unknown) {
      setError(toUserMessage(deleteError))
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-[4px] border p-6 my-8 bg-white border-slate-200 text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-white"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold text-base">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-[4px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3.5 rounded-[4px] bg-rose-50 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800 flex items-center gap-2.5 text-xs font-semibold"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 rounded-[4px] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
          {categories.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-400">No categories yet</p>
          )}
          {categories.map((category) => (
            <div
              key={category.id}
              className={`px-3 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                editing?.id === category.id ? 'bg-blue-50/60 dark:bg-slate-800/60' : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{category.name}</div>
                <div className="text-[11px] text-blue-600 dark:text-blue-400 font-mono truncate">{category.slug}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-[11px] text-slate-400 mr-1">Order {category.displayOrder}</span>
                <button
                  type="button"
                  onClick={() => startEditing(category)}
                  className="p-1.5 rounded-[4px] text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:bg-blue-50/50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Edit Category"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(category)}
                  className="p-1.5 rounded-[4px] text-rose-500 hover:text-rose-600 hover:bg-rose-50/50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Delete Category"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {editing ? `Edit: ${editing.name}` : 'Add New Category'}
          </h4>
          <div>
            <label htmlFor="category-name" className="block text-sm font-semibold mb-1">
              Category Name *
            </label>
            <input
              id="category-name"
              type="text"
              maxLength={100}
              placeholder={namePlaceholder}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="category-order" className="block text-sm font-semibold mb-1">
              Display Order
            </label>
            <input
              id="category-order"
              type="number"
              value={displayOrder}
              onChange={(event) => setDisplayOrder(Number(event.target.value) || 0)}
              className={inputClass}
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={editing ? resetForm : onClose}
              className="px-4 py-2 text-sm font-semibold rounded-[4px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {editing ? 'Cancel Edit' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-[4px] disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editing ? 'Update Category' : 'Add Category'}</span>
            </button>
          </div>
        </form>
      </div>

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        itemType={`${itemLabel} Category`}
        itemName={deleteTarget?.name}
        warningMessage={`Categories that still have ${contentNoun} cannot be deleted. Move or delete them first.`}
      />
    </div>
  )
}
