import React, { useDeferredValue, useState } from 'react'
import {
  UploadCloud,
  MapPin,
  Trash2,
  Maximize2,
  X,
  Edit2,
  FolderPlus,
  Eye,
  EyeOff,
  Loader2,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useTheme } from '../../context/use-theme'
import { DeleteConfirmModal } from '../common/DeleteConfirmModal'
import { ImageUploadField } from '../common/ImageUploadField'
import { CategoryManagerModal } from '../common/CategoryManagerModal'
import {
  useGalleryCategoriesQuery,
  useCreateGalleryCategoryMutation,
  useUpdateGalleryCategoryMutation,
  useDeleteGalleryCategoryMutation,
  useGalleryItemsQuery,
  useCreateGalleryItemMutation,
  useUpdateGalleryItemMutation,
  useToggleGalleryItemStatusMutation,
  useDeleteGalleryItemMutation,
  type AdminGalleryItem,
} from '../../api/gallery'
import { toUserMessage } from '../../lib/api-error'

const PHOTOS_PER_PAGE = 24

export const GalleryView: React.FC = () => {
  const { theme } = useTheme()

  const { data: categories = [], isLoading: isLoadingCategories } = useGalleryCategoriesQuery()
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const deferredSearch = useDeferredValue(searchQuery.trim())

  const activeCategory = categories.find((c) => c.slug === selectedCategorySlug)

  const { data: galleryResult, isLoading: isLoadingPhotos } = useGalleryItemsQuery({
    categoryId: activeCategory?.id,
    q: deferredSearch || undefined,
    page,
    limit: PHOTOS_PER_PAGE,
  })

  const photos = galleryResult?.data ?? []
  const totalPhotos = galleryResult?.meta.total ?? 0
  const totalPages = Math.max(1, galleryResult?.meta.totalPages ?? 1)

  const selectCategory = (slug: string) => {
    setSelectedCategorySlug(slug)
    setPage(1)
  }

  const changeSearch = (value: string) => {
    setSearchQuery(value)
    setPage(1)
  }

  const createItemMutation = useCreateGalleryItemMutation()
  const updateItemMutation = useUpdateGalleryItemMutation()
  const toggleStatusMutation = useToggleGalleryItemStatusMutation()
  const deleteItemMutation = useDeleteGalleryItemMutation()

  const createCategoryMutation = useCreateGalleryCategoryMutation()
  const updateCategoryMutation = useUpdateGalleryCategoryMutation()
  const deleteCategoryMutation = useDeleteGalleryCategoryMutation()

  const [activePreview, setActivePreview] = useState<AdminGalleryItem | null>(null)
  const [deleteTargetImage, setDeleteTargetImage] = useState<AdminGalleryItem | null>(null)
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [editingPhoto, setEditingPhoto] = useState<AdminGalleryItem | null>(null)

  const [photoTitle, setPhotoTitle] = useState('')
  const [photoLocation, setPhotoLocation] = useState('')
  const [photoCategoryId, setPhotoCategoryId] = useState('')
  const [photoAspect, setPhotoAspect] = useState<'landscape' | 'portrait' | 'wide'>('landscape')
  const [photoDisplayOrder, setPhotoDisplayOrder] = useState(0)
  const [photoImageUrl, setPhotoImageUrl] = useState('')
  const [photoImageMediaId, setPhotoImageMediaId] = useState('')
  const [photoError, setPhotoError] = useState<string | null>(null)

  const [isManageCategoriesOpen, setIsManageCategoriesOpen] = useState(false)

  const openUploadModal = (item?: AdminGalleryItem) => {
    setPhotoError(null)
    if (item) {
      setEditingPhoto(item)
      setPhotoTitle(item.title)
      setPhotoLocation(item.location || '')
      setPhotoCategoryId(item.categoryId)
      setPhotoAspect(item.aspect)
      setPhotoDisplayOrder(item.displayOrder)
      setPhotoImageUrl(item.imageUrl)
      setPhotoImageMediaId(item.imageMediaId)
    } else {
      setEditingPhoto(null)
      setPhotoTitle('')
      setPhotoLocation('')
      setPhotoCategoryId(categories[0]?.id || '')
      setPhotoAspect('landscape')
      setPhotoDisplayOrder(0)
      setPhotoImageUrl('')
      setPhotoImageMediaId('')
    }
    setIsUploadOpen(true)
  }

  const handlePhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setPhotoError(null)

    if (!photoTitle.trim()) {
      setPhotoError('Title is required')
      return
    }
    if (!photoCategoryId) {
      setPhotoError('Please select a category')
      return
    }
    if (!photoImageUrl || !photoImageMediaId) {
      setPhotoError('Please upload an image')
      return
    }

    try {
      if (editingPhoto) {
        await updateItemMutation.mutateAsync({
          id: editingPhoto.id,
          input: {
            title: photoTitle.trim(),
            location: photoLocation.trim() || null,
            categoryId: photoCategoryId,
            imageMediaId: photoImageMediaId,
            aspect: photoAspect,
            displayOrder: photoDisplayOrder,
            isActive: editingPhoto.isActive,
          },
        })
      } else {
        await createItemMutation.mutateAsync({
          title: photoTitle.trim(),
          location: photoLocation.trim() || null,
          categoryId: photoCategoryId,
          imageMediaId: photoImageMediaId,
          aspect: photoAspect,
          displayOrder: photoDisplayOrder,
          isActive: true,
        })
      }
      setIsUploadOpen(false)
    } catch (err: unknown) {
      setPhotoError(toUserMessage(err))
    }
  }

  return (
    <div className="space-y-5">
      <div
        className={`p-4 rounded-[4px] border flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 ${
          theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => selectCategory('all')}
            className={`px-3.5 py-1.5 rounded-[4px] text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedCategorySlug === 'all'
                ? 'bg-blue-600 text-white'
                : theme === 'dark'
                ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                : 'text-slate-700 hover:text-blue-600 hover:bg-blue-50'
            }`}
          >
            All Photos
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => selectCategory(cat.slug)}
              className={`px-3.5 py-1.5 rounded-[4px] text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategorySlug === cat.slug
                  ? 'bg-blue-600 text-white'
                  : theme === 'dark'
                  ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                  : 'text-slate-700 hover:text-blue-600 hover:bg-blue-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIsManageCategoriesOpen(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'border-slate-300 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Manage Categories</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-[4px] border text-sm ${
              theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}
          >
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search title, location..."
              value={searchQuery}
              onChange={(e) => changeSearch(e.target.value)}
              aria-label="Search photos"
              className="bg-transparent outline-none text-sm w-36 sm:w-48 placeholder-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => changeSearch('')}
                aria-label="Clear search"
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => openUploadModal()}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-[4px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer shrink-0"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload New Photo</span>
          </button>
        </div>
      </div>

      {isLoadingPhotos || isLoadingCategories ? (
        <div
          className={`flex items-center justify-center p-16 rounded-[4px] border ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
        </div>
      ) : photos.length === 0 ? (
        <div
          className={`p-16 text-center rounded-[4px] border ${
            theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-500'
          }`}
        >
          <UploadCloud className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <h3 className="text-base font-semibold text-slate-700 dark:text-slate-300">No photos found</h3>
          <p className="text-xs mt-1">
            {deferredSearch || activeCategory
              ? 'Try a different search or category.'
              : 'Upload a photo to get started with KrikoTrip gallery.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {photos.map((item) => (
            <div
              key={item.id}
              className={`group relative rounded-[4px] overflow-hidden border transition-all ${
                theme === 'dark' ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="relative h-56 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                    !item.isActive ? 'opacity-60 grayscale-[40%]' : ''
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

                <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
                  <span className="px-2.5 py-1 rounded-[4px] text-xs font-semibold bg-blue-600 text-white shadow-xs">
                    {item.category.name}
                  </span>
                  {!item.isActive && (
                    <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase bg-amber-500 text-white shadow-xs">
                      Inactive
                    </span>
                  )}
                </div>

                <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                  <button
                    type="button"
                    onClick={() =>
                      toggleStatusMutation.mutate({
                        id: item.id,
                        isActive: !item.isActive,
                      })
                    }
                    className={`p-1.5 rounded-[4px] text-white transition-colors cursor-pointer ${
                      item.isActive
                        ? 'bg-black/60 hover:bg-emerald-600'
                        : 'bg-amber-600 hover:bg-amber-700'
                    }`}
                    title={item.isActive ? 'Hide from customer site' : 'Show on customer site'}
                  >
                    {item.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePreview(item)}
                    className="p-1.5 rounded-[4px] bg-black/60 hover:bg-black/80 text-white transition-colors cursor-pointer"
                    title="Preview Lightbox"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openUploadModal(item)}
                    className="p-1.5 rounded-[4px] bg-black/60 hover:bg-blue-600 text-white transition-colors cursor-pointer"
                    title="Edit Photo"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTargetImage(item)}
                    className="p-1.5 rounded-[4px] bg-rose-600 hover:bg-rose-700 text-white cursor-pointer transition-colors"
                    title="Delete Photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="absolute bottom-3 left-3 right-3 text-white pointer-events-none">
                  <h4 className="font-semibold text-sm leading-snug line-clamp-1">{item.title}</h4>
                  <div className="flex items-center justify-between text-xs text-slate-300 mt-1">
                    {item.location ? (
                      <span className="flex items-center gap-1.5 font-medium line-clamp-1">
                        <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span>{item.location}</span>
                      </span>
                    ) : (
                      <span className="text-slate-400">No location</span>
                    )}
                    <span className="text-xs text-slate-400 shrink-0">
                      {new Date(item.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {photos.length > 0 && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            {totalPhotos} photo{totalPhotos === 1 ? '' : 's'} · Page {page} of {totalPages}
          </span>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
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
        </div>
      )}

      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 overflow-y-auto">
          <div
            className={`w-full max-w-lg rounded-[4px] border p-6 my-8 ${
              theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-semibold text-base">
                {editingPhoto ? 'Edit Photo' : 'Upload Photo'}
              </h3>
              <button
                type="button"
                onClick={() => setIsUploadOpen(false)}
                className="p-1.5 rounded-[4px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {photoError && (
              <div className="mt-3 p-3 rounded-[4px] bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                {photoError}
              </div>
            )}

            <form onSubmit={handlePhotoSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-sm font-semibold mb-1">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sundarban Mangrove Safari"
                  value={photoTitle}
                  onChange={(e) => setPhotoTitle(e.target.value)}
                  className={`w-full p-2.5 text-sm rounded-[4px] border outline-none ${
                    theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Location</label>
                <input
                  type="text"
                  placeholder="e.g. Gosaba, West Bengal"
                  value={photoLocation}
                  onChange={(e) => setPhotoLocation(e.target.value)}
                  className={`w-full p-2.5 text-sm rounded-[4px] border outline-none ${
                    theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1">Category *</label>
                  <select
                    value={photoCategoryId}
                    onChange={(e) => setPhotoCategoryId(e.target.value)}
                    required
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none ${
                      theme === 'dark'
                        ? 'bg-slate-800 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1">Aspect Ratio</label>
                  <select
                    value={photoAspect}
                    onChange={(e) => setPhotoAspect(e.target.value as 'landscape' | 'portrait' | 'wide')}
                    className={`w-full p-2.5 text-sm rounded-[4px] border outline-none ${
                      theme === 'dark'
                        ? 'bg-slate-800 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <option value="landscape">Landscape (4:3 / 16:9)</option>
                    <option value="portrait">Portrait (3:4)</option>
                    <option value="wide">Wide (21:9)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Display Order</label>
                <input
                  type="number"
                  value={photoDisplayOrder}
                  onChange={(e) => setPhotoDisplayOrder(Number(e.target.value) || 0)}
                  className={`w-full p-2.5 text-sm rounded-[4px] border outline-none ${
                    theme === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <ImageUploadField
                label="Choose Photo *"
                value={photoImageUrl}
                purpose="gallery"
                onChange={(url, mediaId) => {
                  setPhotoImageUrl(url)
                  if (mediaId) {
                    setPhotoImageMediaId(mediaId)
                  }
                }}
                aspectRatio="16/9"
                placeholder="Choose Photo File or Drag & Drop"
              />

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 text-sm font-semibold rounded-[4px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createItemMutation.isPending || updateItemMutation.isPending}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-[4px] disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {(createItemMutation.isPending || updateItemMutation.isPending) && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <span>Save Photo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isManageCategoriesOpen && (
        <CategoryManagerModal
          title="Manage Gallery Categories"
          itemLabel="Gallery"
          contentNoun="photos"
          namePlaceholder="e.g. Wildlife & Safaris"
          categories={categories}
          isSaving={createCategoryMutation.isPending || updateCategoryMutation.isPending}
          onClose={() => setIsManageCategoriesOpen(false)}
          onCreate={(input) => createCategoryMutation.mutateAsync(input)}
          onUpdate={(id, input) => updateCategoryMutation.mutateAsync({ id, input })}
          onDelete={(id) => deleteCategoryMutation.mutateAsync(id)}
        />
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
              alt={activePreview.title}
              className="max-w-full max-h-[80vh] object-contain"
            />
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-t border-slate-800">
              <div>
                <h4 className="font-semibold text-sm">{activePreview.title}</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  {activePreview.location ? `${activePreview.location} • ` : ''}
                  {activePreview.category.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePreview(null)}
                className="px-4 py-1.5 rounded-[4px] bg-slate-800 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmModal
        isOpen={!!deleteTargetImage}
        onClose={() => setDeleteTargetImage(null)}
        onConfirm={() => {
          if (deleteTargetImage) {
            deleteItemMutation.mutate(deleteTargetImage.id, {
              onSuccess: () => {
                if (photos.length === 1 && page > 1) {
                  setPage(page - 1)
                }
              },
            })
          }
        }}
        itemType="Gallery Photo"
        itemName={deleteTargetImage?.title}
        warningMessage="This photo will be permanently removed from the agency media library and any customer gallery views."
      />

    </div>
  )
}
