import { ChevronRight, FolderPlus, Menu, Search, Trash2, Upload, X } from 'lucide-react';

interface WorkspaceHeaderProps {
  activeBucket: string | null;
  currentPath: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onNavigatePath: (path: string) => void;
  onOpenNewFolder: () => void;
  onTriggerUpload: () => void;
  onOpenDeleteBucket: () => void;
  onOpenMobileSidebar: () => void;
  isUploading: boolean;
}

export function WorkspaceHeader({
  activeBucket,
  currentPath,
  searchQuery,
  onSearchChange,
  onNavigatePath,
  onOpenNewFolder,
  onTriggerUpload,
  onOpenDeleteBucket,
  onOpenMobileSidebar,
  isUploading,
}: WorkspaceHeaderProps) {
  const pathSegments = currentPath ? currentPath.split('/').filter(Boolean) : [];

  return (
    <header className="border-b border-slate-200 bg-white px-5 py-4 lg:px-7">
      <div className="flex flex-col gap-3.5 xl:flex-row xl:items-center xl:justify-between">
        {/* Left: Active Bucket Title & Breadcrumbs */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            aria-label="Buka daftar bucket"
          >
            <Menu className="h-5 w-5" />
          </button>

          {activeBucket ? (
            <nav aria-label="Navigasi folder" className="flex min-w-0 flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavigatePath('')}
                className={`truncate text-left text-lg font-bold tracking-tight transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] rounded ${
                  pathSegments.length === 0
                    ? 'text-[#0F766E]'
                    : 'text-[#0F766E] hover:text-emerald-700 hover:underline'
                }`}
              >
                {activeBucket}
              </button>

              {pathSegments.length > 0 && (
                <>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  {pathSegments.map((segment, index) => {
                    const targetPath = pathSegments.slice(0, index + 1).join('/');
                    const isLast = index === pathSegments.length - 1;
                    return (
                      <div key={targetPath} className="flex min-w-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onNavigatePath(targetPath)}
                          className={`max-w-[200px] truncate text-sm transition-colors cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                            isLast
                              ? 'font-semibold text-slate-900'
                              : 'font-medium text-slate-600 hover:text-slate-900 hover:underline'
                          }`}
                        >
                          {segment}
                        </button>
                        <span className="text-sm text-slate-400" aria-hidden="true">
                          /
                        </span>
                      </div>
                    );
                  })}
                </>
              )}
            </nav>
          ) : (
            <div className="text-lg font-bold tracking-tight text-slate-400">
              Pilih atau buat bucket
            </div>
          )}
        </div>

        {/* Right: Search & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative min-w-[180px] flex-1 sm:max-w-[230px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              disabled={!activeBucket}
              placeholder="Cari nama..."
              aria-label="Cari nama folder atau file"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#10B981] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:bg-slate-50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Folder Baru */}
          <button
            type="button"
            onClick={onOpenNewFolder}
            disabled={!activeBucket}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <FolderPlus className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
            <span>Folder baru</span>
          </button>

          {/* Unggah File */}
          <button
            type="button"
            onClick={onTriggerUpload}
            disabled={!activeBucket || isUploading}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0D655E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isUploading ? 'Mengunggah...' : 'Unggah file'}</span>
          </button>

          {/* Hapus Bucket */}
          <button
            type="button"
            onClick={onOpenDeleteBucket}
            disabled={!activeBucket}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50/70 px-4 py-2 text-sm font-medium text-rose-700 transition-colors duration-150 hover:border-rose-300 hover:bg-rose-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Hapus bucket</span>
          </button>
        </div>
      </div>
    </header>
  );
}
