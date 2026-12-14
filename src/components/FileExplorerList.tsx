import {
  ExternalLink,
  File as FileGenericIcon,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react';
import {
  formatBytes,
  formatDateId,
  getFileExtension,
  StorageFileItem,
  StorageFolderItem,
} from '../lib/supabase';
import { getPublicFileUrl } from '../services/storageService';

interface FileExplorerListProps {
  activeBucket: string;
  currentPath: string;
  searchQuery: string;
  folders: StorageFolderItem[];
  files: StorageFileItem[];
  isLoading: boolean;
  onOpenFolder: (folderFullPath: string) => void;
  onRequestDeleteFile: (file: StorageFileItem) => void;
  onRequestDeleteFolder: (folder: StorageFolderItem) => void;
  onClearSearch: () => void;
}

function FileTypeIcon({ fileName }: { fileName: string }) {
  const ext = getFileExtension(fileName);

  if (ext === 'pdf') {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
        <FileText className="h-4.5 w-4.5" aria-hidden="true" />
      </div>
    );
  }

  if (ext === 'docx' || ext === 'doc') {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
        <FileText className="h-4.5 w-4.5" aria-hidden="true" />
      </div>
    );
  }

  if (ext === 'xlsx' || ext === 'xls') {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
        <FileSpreadsheet className="h-4.5 w-4.5" aria-hidden="true" />
      </div>
    );
  }

  if (ext === 'jpg' || ext === 'jpeg' || ext === 'png') {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
        <ImageIcon className="h-4.5 w-4.5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
      <FileGenericIcon className="h-4.5 w-4.5" aria-hidden="true" />
    </div>
  );
}

export function FileExplorerList({
  activeBucket,
  currentPath,
  searchQuery,
  folders,
  files,
  isLoading,
  onOpenFolder,
  onRequestDeleteFile,
  onRequestDeleteFolder,
  onClearSearch,
}: FileExplorerListProps) {
  const trimmedSearch = searchQuery.trim();
  const isSearching = trimmedSearch.length > 0;

  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="divide-y divide-slate-100">
          {[1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="flex h-14 items-center justify-between px-4 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-slate-100" />
                <div className="h-4 w-48 rounded bg-slate-100" />
              </div>
              <div className="flex items-center gap-4">
                <div className="hidden h-3.5 w-16 rounded bg-slate-100 sm:block" />
                <div className="hidden h-3.5 w-28 rounded bg-slate-100 md:block" />
                <div className="h-8 w-24 rounded-lg bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (folders.length === 0 && files.length === 0) {
    if (isSearching) {
      return (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <FolderOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-4 text-sm font-medium text-slate-800">
            Tidak ditemukan dokumen atau folder dengan kata kunci{' '}
            <span className="font-semibold text-[#0F766E]">"{trimmedSearch}"</span>.
          </p>
          <button
            type="button"
            onClick={onClearSearch}
            className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Reset pencarian
          </button>
        </div>
      );
    }

    return (
      <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#0F766E]">
          <FolderOpen className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 max-w-md text-sm font-medium text-slate-600">
          Folder ini kosong. Unggah file atau buat folder baru.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {/* Table Header */}
      <div className="hidden grid-cols-[minmax(0,1fr)_100px_170px_210px] items-center gap-4 border-b border-slate-200 bg-slate-50/80 px-4 py-2.5 text-xs font-semibold text-slate-500 md:grid">
        <div>Nama</div>
        <div className="text-right">Ukuran</div>
        <div>Tanggal Unggah</div>
        <div className="text-right">Aksi</div>
      </div>

      <div className="divide-y divide-slate-100">
        {/* Folders First */}
        {folders.map((folder) => {
          const showParentHint = isSearching && folder.parentPath && folder.parentPath !== currentPath;
          return (
            <div
              key={`folder-${folder.fullPath}`}
              className="group flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-slate-50/80 md:grid md:grid-cols-[minmax(0,1fr)_100px_170px_210px] md:items-center md:gap-4"
            >
              <button
                type="button"
                onClick={() => onOpenFolder(folder.fullPath)}
                className="flex min-w-0 items-center gap-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] rounded-md"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-500">
                  <Folder className="h-4.5 w-4.5 fill-amber-400/30" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-800 group-hover:text-[#0F766E]">
                    {folder.name}
                  </div>
                  {showParentHint && (
                    <div className="truncate text-xs text-slate-400">
                      di {folder.parentPath}/
                    </div>
                  )}
                </div>
              </button>

              <div className="hidden text-right text-xs text-slate-400 tabular-nums md:block">
                Folder
              </div>

              <div className="hidden text-xs text-slate-400 md:block">—</div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => onOpenFolder(folder.fullPath)}
                  className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-[#0F766E] whitespace-nowrap cursor-pointer"
                >
                  Buka folder
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDeleteFolder(folder)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-transparent px-2.5 text-xs font-medium text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap cursor-pointer"
                  aria-label={`Hapus folder ${folder.name}`}
                  title="Hapus folder"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}

        {/* Files */}
        {files.map((file) => {
          const publicUrl = getPublicFileUrl(activeBucket, file.fullPath);
          const ext = getFileExtension(file.name).toUpperCase();
          const showFolderHint = isSearching && file.folderPath && file.folderPath !== currentPath;

          return (
            <div
              key={`file-${file.fullPath}`}
              className="flex flex-col gap-3 px-4 py-3 transition-colors hover:bg-slate-50/70 md:grid md:grid-cols-[minmax(0,1fr)_100px_170px_210px] md:items-center md:gap-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileTypeIcon fileName={file.name} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-900" title={file.name}>
                    {file.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    {ext && <span>{ext}</span>}
                    {showFolderHint && (
                      <>
                        {ext && <span aria-hidden="true">·</span>}
                        <button
                          type="button"
                          onClick={() => onOpenFolder(file.folderPath)}
                          className="truncate text-[#0F766E] hover:underline cursor-pointer"
                        >
                          {file.folderPath}/
                        </button>
                      </>
                    )}
                    <span className="md:hidden" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums md:hidden">{formatBytes(file.size)}</span>
                    <span className="md:hidden" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums md:hidden">{formatDateId(file.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="hidden text-right font-mono text-xs text-slate-600 tabular-nums md:block">
                {formatBytes(file.size)}
              </div>

              <div className="hidden text-xs text-slate-500 tabular-nums md:block">
                {formatDateId(file.createdAt)}
              </div>

              <div className="flex items-center justify-end gap-2">
                <a
                  href={publicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#0F766E] whitespace-nowrap"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Lihat / Unduh</span>
                </a>
                <button
                  type="button"
                  onClick={() => onRequestDeleteFile(file)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Hapus file</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
