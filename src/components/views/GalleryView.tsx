import React, { useState } from 'react'
import {
  UploadCloud,
  MapPin,
  Trash2,
  Maximize2,
  X,
  Edit2,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react'
import { DeleteConfirmModal } from '../common/DeleteConfirmModal'
import { ImageUploadField } from '../common/ImageUploadField'
import { PaginationBar } from '../common/PaginationBar'
import {
  useGalleryItemsQuery,
  useCreateGalleryItemMutation,
  useUpdateGalleryItemMutation,
  useToggleGalleryItemStatusMutation,
  useDeleteGalleryItemMutation,
  type AdminGalleryItem,
} from '../../api/gallery'
import { toUserMessage } from '../../lib/api-error'
import { formatDate } from '../../lib/format'

const PHOTOS_PER_PAGE = 24

const panelClassName = 'rounded-[4px] border bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800'
const inputClassName =
  'w-full p-2.5 text-sm rounded-[4px] border outline-none bg-slate-50 border-slate-200 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white'
const overlayButtonClassName = 'p-1.5 rounded-[4px] bg-black/60 hover:bg-black/80 text-white cursor-pointer transition-colors'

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
  const [title, setTitle] = useState(photo?.title ?? '')
  const [location, setLocation] = useState(photo?.location ?? '')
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
      title: title.trim() || null,
      location: location.trim() || null,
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
      <div className={`w-full max-w-md p-6 my-8 text-slate-900 dark:text-white ${panelClassName}`}>
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold text-base">{photo ? 'Edit Photo' : 'Upload Photo'}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-[4px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-[4px] bg-rose-50 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800 flex items-center gap-2.5 text-xs font-semibold"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="galleryTitle" className="block text-sm font-semibold mb-1">
              Title
            </label>
            <input
              id="galleryTitle"
              type="text"
              maxLength={200}
              placeholder="Photo Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClassName}
            />
          </div>

          <div>
            <label htmlFor="galleryLocation" className="block text-sm font-semibold mb-1">
              Location
            </label>
            <input
              id="galleryLocation"
              type="text"
              maxLength={200}
              placeholder="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className={inputClassName}
            />
          </div>

          <ImageUploadField
            label="Choose Photo *"
            value={imageUrl}
            purpose="gallery"
            onChange={(url, mediaId) => {
              setImageUrl(url)
              if (mediaId) setImageMediaId(mediaId)
            }}
            aspectRatio="16/9"
            placeholder="Choose Photo File or Drag & Drop"
          />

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
      <div
        className={`p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 ${panelClassName}`}
      >
        <div className="flex items-center gap-2 text-sm">
          <span className="font-semibold text-slate-800 dark:text-slate-200">Gallery Photos</span>
          <span className="text-slate-400">•</span>
          <span className="text-slate-500">
            {totalPhotos} photo{totalPhotos === 1 ? '' : 's'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setFormPhoto(null)}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-[4px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer"
        >
          <UploadCloud className="w-4 h-4" />
          <span>Upload New Photo</span>
        </button>
      </div>

      {isLoading ? (
        <div className={`flex items-center justify-center py-12 ${panelClassName}`}>
          <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
        </div>
      ) : photos.length === 0 ? (
        <div className={`py-12 text-center text-slate-400 ${panelClassName}`}>
          <ImageIcon className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
          <p className="font-semibold text-base text-slate-600 dark:text-slate-300">No gallery photos yet</p>
          <p className="text-xs text-slate-400 mt-1">Upload a photo to show it in the website gallery</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {photos.map((item) => (
            <div
              key={item.id}
              className="group relative rounded-[4px] overflow-hidden border border-slate-200 dark:border-slate-800"
            >
              <div className="relative h-56 w-full overflow-hidden">
                <img
                  src={item.imageUrl}
                  alt={photoLabel(item)}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                {!item.isActive && (
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded-[4px] text-xs font-semibold bg-amber-500 text-white">
                      Hidden
                    </span>
                  </div>
                )}

                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActivePreview(item)}
                    className={overlayButtonClassName}
                    title="Preview"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormPhoto(item)}
                    className={overlayButtonClassName}
                    title="Edit Photo"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStatusMutation.mutate({ id: item.id, isActive: !item.isActive })}
                    className={overlayButtonClassName}
                    title={item.isActive ? 'Hide from Website' : 'Show on Website'}
                  >
                    {item.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 rounded-[4px] bg-rose-600 hover:bg-rose-700 text-white cursor-pointer transition-colors"
                    title="Delete Photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="absolute bottom-3 left-3 right-3 text-white">
                  {item.title && <h4 className="font-semibold text-sm leading-snug">{item.title}</h4>}
                  <div className="flex items-center justify-between text-xs text-slate-300 mt-1">
                    {item.location ? (
                      <span className="flex items-center gap-1.5 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                        {item.location}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className="text-xs text-slate-400">{formatDate(item.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="rounded-[4px] border-x border-b border-slate-200 dark:border-slate-800 overflow-hidden">
          <PaginationBar
            page={page}
            totalPages={totalPages}
            total={totalPhotos}
            pageSize={PHOTOS_PER_PAGE}
            itemLabel="photos"
            isLoading={isLoading}
            onPageChange={setPage}
          />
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
            className="max-w-3xl max-h-[90vh] overflow-hidden rounded-[4px] border border-slate-700 bg-slate-900"
          >
            <img
              src={activePreview.imageUrl}
              alt={photoLabel(activePreview)}
              className="max-w-full max-h-[80vh] object-contain"
            />
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between gap-4 border-t border-slate-800">
              <div className="min-w-0">
                {activePreview.title && <h4 className="font-semibold text-sm">{activePreview.title}</h4>}
                {activePreview.location && <p className="text-xs text-slate-400 mt-0.5">{activePreview.location}</p>}
              </div>
              <button
                type="button"
                onClick={() => setActivePreview(null)}
                className="px-4 py-1.5 rounded-[4px] bg-slate-800 text-xs font-semibold hover:bg-slate-700 cursor-pointer shrink-0"
              >
                Close Preview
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
