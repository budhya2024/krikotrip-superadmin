import React, { useState } from 'react'
import { Edit2, Loader2, Trash2, X } from 'lucide-react'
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
  'w-full p-2 text-sm rounded-[4px] border outline-none bg-white border-slate-200 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white'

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
        className="w-full max-w-xl rounded-[4px] border p-6 my-8 bg-white border-slate-200 text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-white"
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
            className="mt-3 p-3 rounded-[4px] bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold"
          >
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-4 p-4 rounded-[4px] border bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 space-y-3"
        >
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {editing ? `Edit: ${editing.name}` : 'Add New Category'}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="category-name" className="block text-xs font-semibold mb-1">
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
              <label htmlFor="category-order" className="block text-xs font-semibold mb-1">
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
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-1.5 text-xs font-semibold rounded-[4px] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-[4px] disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{editing ? 'Update Category' : 'Add Category'}</span>
            </button>
          </div>
        </form>

        <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800 max-h-60 overflow-y-auto">
          {categories.length === 0 && (
            <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">No categories yet.</p>
          )}
          {categories.map((category) => (
            <div key={category.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{category.name}</span>
                <span className="text-xs text-slate-400 ml-2">({category.slug})</span>
                <span className="text-xs text-slate-400 ml-2">order: {category.displayOrder}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => startEditing(category)}
                  className="p-1 rounded text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                  title="Edit Category"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(category)}
                  className="p-1 rounded text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  title="Delete Category"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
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
