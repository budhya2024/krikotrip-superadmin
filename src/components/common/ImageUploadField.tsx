import React, { useId, useRef, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw, Upload } from 'lucide-react';
import { uploadAdminImage } from '../../api/media';
import { toUserMessage } from '../../lib/api-error';
import { useTheme } from '../../context/use-theme';

interface ImageUploadFieldProps {
  label?: string;
  value: string;
  onChange: (value: string, mediaId?: string) => void;
  purpose?: string;
  aspectRatio?: '16/9' | '4/3' | 'square';
  placeholder?: string;
  className?: string;
}

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const getFileError = (file: File): string | null => {
  if (file.size > MAX_IMAGE_BYTES) return 'Image size exceeds 10MB limit';
  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    return 'SVG images are not supported. Use PNG, JPG, or WEBP.';
  }
  if (!file.type.startsWith('image/')) return 'Selected file is not an image.';
  return null;
};

interface UploadProgressProps {
  percent: number;
  overImage: boolean;
}

const UploadProgress: React.FC<UploadProgressProps> = ({ percent, overImage }) => (
  <div className="flex flex-col items-center gap-2 py-2">
    <Loader2 className={`w-6 h-6 animate-spin ${overImage ? 'text-white' : 'text-blue-600 dark:text-blue-400'}`} />
    <span className={`text-xs font-semibold ${overImage ? 'text-white' : 'text-slate-700 dark:text-slate-200'}`}>
      Uploading... {percent}%
    </span>
    <div className="w-36 h-1.5 rounded-[4px] bg-slate-200 dark:bg-slate-700 overflow-hidden">
      <div className="h-full rounded-[4px] bg-blue-600 transition-all duration-150" style={{ width: `${percent}%` }} />
    </div>
  </div>
);

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  label,
  value,
  onChange,
  purpose = 'package',
  aspectRatio = '16/9',
  placeholder = 'Choose Image File or Drag & Drop',
  className = '',
}) => {
  const { theme } = useTheme();
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lastSelectedFile, setLastSelectedFile] = useState<File | null>(null);

  const processUpload = async (file: File) => {
    const fileError = getFileError(file);
    setUploadError(fileError);
    if (fileError) return;

    setLastSelectedFile(file);
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const result = await uploadAdminImage(file, purpose, setUploadProgress);
      onChange(result.url, result.id);
      setLastSelectedFile(null);
    } catch (error: unknown) {
      setUploadError(toUserMessage(error));
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processUpload(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && !isUploading) {
      void processUpload(file);
    }
  };

  const aspectClass =
    aspectRatio === 'square'
      ? 'aspect-square'
      : aspectRatio === '4/3'
      ? 'aspect-4/3'
      : 'aspect-16/9';

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </label>
      )}

      {value ? (
        <div className={`relative ${aspectClass} rounded-[4px] overflow-hidden border border-slate-200 dark:border-slate-700 group`}>
          <img src={value} alt="Uploaded preview" className="w-full h-full object-cover" />
          {isUploading ? (
            <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center">
              <UploadProgress percent={uploadProgress} overImage />
            </div>
          ) : (
            <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 text-xs font-semibold bg-white text-slate-900 rounded-[4px] hover:bg-slate-100 shadow-sm cursor-pointer"
              >
                Change Image
              </button>
              <button
                type="button"
                onClick={() => onChange('')}
                className="px-3 py-1.5 text-xs font-semibold bg-rose-600 text-white rounded-[4px] hover:bg-rose-700 shadow-sm cursor-pointer"
              >
                Remove
              </button>
            </div>
          )}
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center border-2 border-dashed rounded-[4px] p-5 transition-colors ${isUploading ? 'cursor-wait' : 'cursor-pointer'} ${
            theme === 'dark'
              ? 'border-slate-700 hover:border-blue-500 bg-slate-800/40 hover:bg-slate-800/60'
              : 'border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/30'
          }`}
        >
          {isUploading ? (
            <UploadProgress percent={uploadProgress} overImage={false} />
          ) : (
            <>
              <Upload className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-1.5" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 text-center">
                {placeholder}
              </span>
              <span className="text-[11px] text-slate-400 mt-0.5">
                PNG, JPG, WEBP supported
              </span>
            </>
          )}
        </label>
      )}

      {uploadError && (
        <div className="flex items-center justify-between gap-2 p-2 rounded-[4px] border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs font-semibold text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-1.5 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{uploadError}</span>
          </div>
          {lastSelectedFile && (
            <button
              type="button"
              onClick={() => void processUpload(lastSelectedFile)}
              className="flex items-center gap-1 shrink-0 px-2 py-1 rounded-[4px] text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Retry
            </button>
          )}
        </div>
      )}

      <input
        id={inputId}
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        disabled={isUploading}
        onChange={handleFileChange}
      />
    </div>
  );
};
