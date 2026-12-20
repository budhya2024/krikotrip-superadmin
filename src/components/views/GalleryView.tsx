import React, { useState } from 'react'
import {
  UploadCloud,
  Trash2,
  Maximize2,
  X,
  Edit2,
  Eye,
  EyeOff,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { DeleteConfirmModal } from '../common/DeleteConfirmModal'
import { ImageUploadField } from '../common/ImageUploadField'
import {
  useGalleryItemsQuery,
  useCreateGalleryItemMutation,
  useUpdateGalleryItemMutation,
  useToggleGalleryItemStatusMutation,
  useDeleteGalleryItemMutation,
  type AdminGalleryItem,
} from '../../api/gallery'
import { toUserMessage } from '../../lib/api-error'

const PHOTOS_PER_PAGE = 24

const panelClassName =
  'rounded-[4px] border bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800'
const inputClassName =
  'w-full px-3 py-2 text-sm rounded-[4px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
const iconButtonClassName = 'p-1.5 rounded-[4px] text-white transition-colors cursor-pointer'

const photoLabel = (item: AdminGalleryItem): string => item.title ?? item.location ?? 'Gallery photo'

interface PhotoFormProps {
  photo: AdminGalleryItem | null
  onClose: () => void
}

const PhotoForm: React.FC<PhotoFormProps> = ({ photo, onClose }) => {
  const createMutation = useCreateGalleryItemMutation()
  const updateMutation = useUpdateGalleryItemMutation()
  const [imageUrl, setImageUrl] = useState(photo?.imageUrl ?? '')
  const [imageMediaId, setImageMediaId] = useState(photo?.imageMediaId ?? '')
  const [caption, setCaption] = useState(photo?.title ?? '')
  const [place, setPlace] = useState(photo?.location ?? '')
  const [error, setError] = useState<string | null>(null)
  const isSaving = createMutation.isPending || updateMutation.isPending

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!imageMediaId) {
      setError('Please choose a photo')
      return
    }
    const input = {
      imageMediaId,
      title: caption.trim() || null,
      location: place.trim() || null,
      isActive: photo?.isActive ?? true,
    }
    try {
      if (photo) {
        await updateMutation.mutateAsync({ id: photo.id, input })
      } else {
        await createMutation.mutateAsync(input)
      }
      onClose()
    } catch (err: unknown) {
      setError(toUserMessage(err))
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 overflow-y-auto">
      <div className={`w-full max-w-lg p-6 my-8 text-slate-900 dark:text-white ${panelClassName}`}>
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold text-base">{photo ? 'Change Photo' : 'Add Photo'}</h3>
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
          <div className="mt-3 p-3 rounded-[4px] bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <ImageUploadField
            label="Photo *"
            value={imageUrl}
            purpose="gallery"
            onChange={(url, mediaId) => {
              setImageUrl(url)
              if (mediaId) setImageMediaId(mediaId)
            }}
            aspectRatio="4/3"
            placeholder="Choose a photo or drag it here"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="galleryCaption" className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-400">
                Caption (optional)
              </label>
              <input
                id="galleryCaption"
                type="text"
                maxLength={200}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="e.g. Sunrise at Tiger Hill"
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="galleryPlace" className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-400">
                Place (optional)
              </label>
              <input
                id="galleryPlace"
                type="text"
                maxLength={200}
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                placeholder="e.g. Darjeeling"
                className={inputClassName}
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            The caption and place show only when a visitor opens the photo full screen.
          </p>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-[4px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-[4px] disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Photo</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export const GalleryView: React.FC = () => {
  const [page, setPage] = useState(1)
  const { data: galleryResult, isLoading } = useGalleryItemsQuery({ page, limit: PHOTOS_PER_PAGE })
  const toggleStatusMutation = useToggleGalleryItemStatusMutation()
  const deleteItemMutation = useDeleteGalleryItemMutation()

  const [formPhoto, setFormPhoto] = useState<AdminGalleryItem | null | undefined>(undefined)
  const [activePreview, setActivePreview] = useState<AdminGalleryItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminGalleryItem | null>(null)

  const photos = galleryResult?.data ?? []
  const totalPhotos = galleryResult?.meta.total ?? 0
  const totalPages = galleryResult?.meta.totalPages ?? 1

  return (
    <div className="space-y-5">
      <div className={`p-4 flex flex-wrap items-center justify-between gap-3 ${panelClassName}`}>
        <div>
          <h2 className="font-semibold text-sm text-slate-900 dark:text-white">Gallery photos</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {totalPhotos} photo{totalPhotos === 1 ? '' : 's'}. Newest photos appear first on the website.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormPhoto(null)}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-[4px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer shrink-0"
        >
          <UploadCloud className="w-4 h-4" />
          <span>Add Photo</span>
        </button>
      </div>

      {isLoading ? (
        <div className={`flex items-center justify-center p-16 ${panelClassName}`}>
          <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
        </div>
      ) : photos.length === 0 ? (
        <div className={`p-16 text-center text-slate-500 dark:text-slate-400 ${panelClassName}`}>
          <UploadCloud className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <h3 className="text-base font-semibold text-slate-700 dark:text-slate-300">No photos yet</h3>
          <p className="text-xs mt-1">Click Add Photo to put the first photo on the website gallery.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {photos.map((item) => (
            <div
              key={item.id}
              className="group relative aspect-[4/3] rounded-[4px] overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800"
            >
              <img
                src={item.imageUrl}
                alt={photoLabel(item)}
                loading="lazy"
                className={`w-full h-full object-cover ${!item.isActive ? 'opacity-50 grayscale' : ''}`}
              />
              {!item.isActive && (
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase bg-amber-500 text-white">
                  Hidden
                </span>
              )}
              <div className="absolute top-2 right-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleStatusMutation.mutate({ id: item.id, isActive: !item.isActive })}
                  className={`${iconButtonClassName} ${item.isActive ? 'bg-black/60 hover:bg-emerald-600' : 'bg-amber-600 hover:bg-amber-700'}`}
                  title={item.isActive ? 'Hide from website' : 'Show on website'}
                >
                  {item.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setActivePreview(item)}
                  className={`${iconButtonClassName} bg-black/60 hover:bg-black/80`}
                  title="View full screen"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setFormPhoto(item)}
                  className={`${iconButtonClassName} bg-black/60 hover:bg-blue-600`}
                  title="Change photo or caption"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  className={`${iconButtonClassName} bg-rose-600 hover:bg-rose-700`}
                  title="Delete photo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
            aria-label="Previous page"
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages}
            aria-label="Next page"
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {formPhoto !== undefined && (
        <PhotoForm key={formPhoto?.id ?? 'new'} photo={formPhoto} onClose={() => setFormPhoto(undefined)} />
      )}

      {activePreview && (
        <div
          onClick={() => setActivePreview(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl max-h-[90vh] overflow-hidden rounded-[4px] border border-slate-700 bg-slate-900"
          >
            <img
              src={activePreview.imageUrl}
              alt={photoLabel(activePreview)}
              className="max-w-full max-h-[80vh] object-contain"
            />
            <div className="p-4 text-white flex items-center justify-between gap-4 border-t border-slate-800">
              <div className="min-w-0">
                {activePreview.title && <h4 className="font-semibold text-sm">{activePreview.title}</h4>}
                {activePreview.location && <p className="text-xs text-slate-400 mt-0.5">{activePreview.location}</p>}
              </div>
              <button
                type="button"
                onClick={() => setActivePreview(null)}
                className="px-4 py-1.5 rounded-[4px] bg-slate-800 text-xs font-semibold hover:bg-slate-700 cursor-pointer shrink-0"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmModal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteItemMutation.mutate(deleteTarget.id, {
              onSuccess: () => {
                if (photos.length === 1 && page > 1) setPage(page - 1)
              },
            })
          }
        }}
        itemType="Gallery Photo"
        itemName={deleteTarget ? photoLabel(deleteTarget) : undefined}
        warningMessage="This photo will be removed from the website gallery."
      />
    </div>
  )
}
