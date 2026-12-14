import { UploadCloud } from 'lucide-react';
import { DragEvent, useRef, useState } from 'react';

interface DropzoneAreaProps {
  activeBucket: string;
  currentPath: string;
  isUploading: boolean;
  uploadProgressLabel: string | null;
  onFilesDropped: (files: File[]) => void;
  onClickBrowse: () => void;
}

export function DropzoneArea({
  activeBucket,
  currentPath,
  isUploading,
  uploadProgressLabel,
  onFilesDropped,
  onClickBrowse,
}: DropzoneAreaProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const dragDepthRef = useRef(0);

  const destinationDisplay = `${activeBucket}/${currentPath ? `${currentPath}/` : ''}`;

  function handleDragEnter(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragOver(true);
    }
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOver) {
      setIsDragOver(true);
    }
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current -= 1;
    if (dragDepthRef.current <= 0) {
      dragDepthRef.current = 0;
      setIsDragOver(false);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragOver(false);

    if (isUploading) return;

    const droppedFiles = Array.from(e.dataTransfer.files || []);
    if (droppedFiles.length > 0) {
      onFilesDropped(droppedFiles);
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => {
        if (!isUploading) onClickBrowse();
      }}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !isUploading) {
          e.preventDefault();
          onClickBrowse();
        }
      }}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-label={`Area unggah file ke ${destinationDisplay}`}
      className={`group flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-7 text-center transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
        isDragOver
          ? 'border-[#10B981] bg-emerald-50/70'
          : 'border-slate-300 bg-slate-50/50 hover:border-emerald-400 hover:bg-emerald-50/30'
      }`}
    >
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
          isDragOver
            ? 'bg-emerald-100 text-[#0F766E]'
            : 'bg-white text-slate-500 ring-1 ring-slate-200 group-hover:text-[#0F766E] group-hover:ring-emerald-200'
        }`}
      >
        <UploadCloud className="h-5 w-5" aria-hidden="true" />
      </div>

      <p className="mt-3 text-sm font-medium text-slate-700">
        {isUploading && uploadProgressLabel ? (
          <span className="font-semibold text-[#0F766E]">{uploadProgressLabel}</span>
        ) : (
          <>
            Seret file ke sini untuk mengunggah ke{' '}
            <span className="font-mono text-[13px] font-semibold text-[#0F766E]">
              {destinationDisplay}
            </span>
          </>
        )}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        Mendukung dokumen akademik: PDF, DOCX, XLSX, JPG/JPEG · Klik area ini untuk memilih file
      </p>
    </div>
  );
}
