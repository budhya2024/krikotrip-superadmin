import React, { useRef, useState } from 'react'
import { AlertCircle, Loader2, Plus, X } from 'lucide-react'
import { uploadAdminImage } from '../../api/media'
import { toUserMessage } from '../../lib/api-error'
import { useTheme } from '../../context/use-theme'
import type { GalleryImage } from '../../types'

interface ImageGalleryFieldProps {
  label: string
  images: GalleryImage[]
  onChange: (images: GalleryImage[]) => void
  purpose: string
  maxImages: number
}

const MAX_FILE_BYTES = 10 * 1024 * 1024

const findFileError = (file: File): string | null => {
  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    return 'SVG images are not supported. Use PNG, JPG, or WebP.'
  }
  if (!file.type.startsWith('image/')) return `${file.name} is not an image.`
  if (file.size > MAX_FILE_BYTES) return `${file.name} exceeds the 10MB limit.`
  return null
}

export const ImageGalleryField: React.FC<ImageGalleryFieldProps> = ({
  label,
  images,
  onChange,
  purpose,
  maxImages,
}) => {
  const { theme } = useTheme()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const isUploading = uploadProgress !== null
  const isFull = images.length >= maxImages

  const openFilePicker = () => fileInputRef.current?.click()

  const uploadFiles = async (files: File[]) => {
    setUploadError(null)
    if (files.length === 0) return

    if (images.length + files.length > maxImages) {
      setUploadError(`You can add up to ${maxImages} photos here.`)
      return
    }

    const fileError = files.map(findFileError).find((error) => error !== null)
    if (fileError) {
      setUploadError(fileError)
      return
    }

    setUploadProgress(0)
    const uploaded: GalleryImage[] = []

    try {
      for (const [index, file] of files.entries()) {
        const result = await uploadAdminImage(file, purpose, (percent) => {
          setUploadProgress(Math.round((index * 100 + percent) / files.length))
        })
        uploaded.push({ id: result.id, url: result.url })
      }
    } catch (error: unknown) {
      setUploadError(toUserMessage(error))
    } finally {
      if (uploaded.length > 0) onChange([...images, ...uploaded])
      setUploadProgress(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const uploadHint = () => {
    if (isUploading) return `Uploading... ${uploadProgress}%`
    if (isFull) return `Maximum of ${maxImages} photos reached`
    return 'Choose image files to upload (PNG, JPG, WebP, max 10MB)'
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
            {images.length} Photos
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
        {images.map((image, index) => (
          <div
            key={image.id}
            className="relative group shrink-0 w-28 h-20 rounded-[4px] overflow-hidden border border-slate-200 dark:border-slate-700"
          >
            <img
              src={image.url}
              alt={`${label} ${index + 1}`}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
            />
            <button
              type="button"
              onClick={() => onChange(images.filter((_, i) => i !== index))}
              className="absolute top-1 right-1 p-1 bg-black/70 hover:bg-rose-600 text-white rounded-[4px] opacity-0 group-hover:opacity-100 transition-opacity"
              title="Delete Photo"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mt-2">
        <button
          type="button"
          tabIndex={-1}
          disabled={isUploading || isFull}
          onClick={openFilePicker}
          className={`flex-1 p-1.5 text-xs text-left rounded-[4px] border outline-none text-slate-400 cursor-pointer disabled:cursor-not-allowed ${
            theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'
          }`}
        >
          {uploadHint()}
        </button>
        <button
          type="button"
          disabled={isUploading || isFull}
          onClick={openFilePicker}
          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-[4px] flex items-center gap-1 shrink-0 cursor-pointer"
        >
          {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          <span>Add Photo</span>
        </button>
      </div>

      {uploadError && (
        <div className="flex items-center gap-1.5 mt-2 p-2 rounded-[4px] bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          void uploadFiles(Array.from(e.target.files ?? []))
        }}
      />
    </div>
  )
}
