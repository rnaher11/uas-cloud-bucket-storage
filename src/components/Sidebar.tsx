import { Database, Plus, X } from 'lucide-react';
import { useEffect } from 'react';
import { formatBytes, StorageBucketInfo } from '../lib/supabase';

interface SidebarProps {
  buckets: StorageBucketInfo[];
  activeBucket: string | null;
  isLoading: boolean;
  onSelectBucket: (bucketName: string) => void;
  onOpenCreateBucket: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  buckets,
  activeBucket,
  isLoading,
  onSelectBucket,
  onOpenCreateBucket,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const totalBytes = buckets.reduce((sum, bucket) => sum + bucket.totalSize, 0);

  useEffect(() => {
    if (!isMobileOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onCloseMobile();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const sidebarContent = (isDrawer: boolean) => (
    <aside
      className={`flex h-full flex-col border-r border-slate-200 bg-white ${
        isDrawer ? 'w-72 shadow-2xl' : 'w-[260px] shrink-0'
      }`}
    >
      {/* Top Header & Primary Action */}
      <div className="border-b border-slate-100 px-5 pt-6 pb-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0F766E]">
              <Database className="h-4 w-4" aria-hidden="true" />
            </div>
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-900">
              Bucket Storage
            </h1>
          </div>
          {isDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              aria-label="Tutup menu sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (isDrawer) onCloseMobile();
            onOpenCreateBucket();
          }}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0D655E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Buat bucket</span>
        </button>
      </div>

      {/* Scrollable Real-time Bucket List */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="px-2 pb-2 text-xs font-medium text-slate-500">
          Daftar Bucket Akademik
        </div>

        {isLoading && buckets.length === 0 ? (
          <div className="space-y-1.5 px-1">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="flex h-10 items-center justify-between rounded-lg bg-slate-50 px-3 animate-pulse"
              >
                <div className="h-3.5 w-32 rounded bg-slate-200" />
                <div className="h-3.5 w-6 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        ) : buckets.length === 0 ? (
          <div className="mx-1 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3 py-5 text-center">
            <p className="text-xs leading-relaxed text-slate-600">
              Belum ada bucket tersimpan. Klik <strong className="font-semibold text-slate-800">Buat bucket</strong> untuk memulai.
            </p>
          </div>
        ) : (
          <nav aria-label="Daftar bucket" className="space-y-1">
            {buckets.map((bucket) => {
              const isSelected = bucket.name === activeBucket;
              return (
                <button
                  key={bucket.id || bucket.name}
                  type="button"
                  onClick={() => {
                    onSelectBucket(bucket.name);
                    if (isDrawer) onCloseMobile();
                  }}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`group flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F766E] ${
                    isSelected
                      ? 'bg-emerald-50 font-semibold text-[#0F766E]'
                      : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="truncate">{bucket.name}</span>
                  <span
                    className={`shrink-0 font-mono text-xs tabular-nums ${
                      isSelected
                        ? 'font-semibold text-emerald-700'
                        : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                    title={`${bucket.fileCount} file`}
                  >
                    {bucket.fileCount}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Sticky Bottom Capacity Indicator */}
      <div className="sticky bottom-0 border-t border-slate-200 bg-slate-50/80 px-5 py-3.5">
        <p className="text-xs leading-relaxed text-slate-600 tabular-nums">
          Total terpakai:{' '}
          <span className="font-semibold text-slate-900">{formatBytes(totalBytes)}</span> di{' '}
          <span className="font-semibold text-slate-900">{buckets.length}</span> bucket
        </p>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar (>= 1024px) */}
      <div className="hidden lg:flex lg:h-full lg:shrink-0">{sidebarContent(false)}</div>

      {/* Mobile / Narrow Panel Overlay Drawer (< 1024px) */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu bucket storage">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 z-50 flex w-72">
            {sidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
