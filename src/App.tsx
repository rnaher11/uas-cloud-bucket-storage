import { AlertCircle, FolderPlus, RefreshCw } from 'lucide-react';
import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DropzoneArea } from './components/DropzoneArea';
import { FileExplorerList } from './components/FileExplorerList';
import { ConfirmDeleteModal, CreateBucketModal, CreateFolderModal } from './components/Modals';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { WorkspaceHeader } from './components/WorkspaceHeader';
import {
  BucketTreeData,
  isAllowedAcademicFile,
  StorageBucketInfo,
  StorageFileItem,
  StorageFolderItem,
  ToastMessage,
  ToastVariant,
} from './lib/supabase';
import {
  createFolderInBucket,
  createNewBucket,
  deleteBucketCompletely,
  fetchBucketsWithStats,
  removeFileFromBucket,
  removeFolderFromBucket,
  scanBucketTree,
  uploadFilesToPath,
} from './services/storageService';

type DeleteTarget =
  | { type: 'bucket'; bucketName: string; fileCount: number }
  | { type: 'file'; file: StorageFileItem }
  | { type: 'folder'; folder: StorageFolderItem; nestedFileCount: number };

export default function App() {
  const [buckets, setBuckets] = useState<StorageBucketInfo[]>([]);
  const [treesByBucket, setTreesByBucket] = useState<Record<string, BucketTreeData>>({});
  const [activeBucket, setActiveBucket] = useState<string | null>(null);
  const [currentPath, setCurrentPath] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [isRefreshingBucket, setIsRefreshingBucket] = useState<boolean>(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [isCreateBucketOpen, setIsCreateBucketOpen] = useState<boolean>(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isModalSubmitting, setIsModalSubmitting] = useState<boolean>(false);

  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgressLabel, setUploadProgressLabel] = useState<string | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const addToast = useCallback(
    (variant: ToastVariant, title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, variant, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadAllBuckets = useCallback(
    async (preferredBucket?: string | null) => {
      setConnectionError(null);
      try {
        const { buckets: loadedBuckets, treesByBucket: loadedTrees } =
          await fetchBucketsWithStats();
        setBuckets(loadedBuckets);
        setTreesByBucket(loadedTrees);

        setActiveBucket((prevActive) => {
          const candidate = preferredBucket !== undefined ? preferredBucket : prevActive;
          if (candidate && loadedBuckets.some((b) => b.name === candidate)) {
            return candidate;
          }
          return loadedBuckets[0]?.name ?? null;
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Tidak dapat terhubung ke Supabase Storage.';
        setConnectionError(message);
        addToast('error', 'Gagal memuat Supabase Storage', message);
      } finally {
        setIsInitialLoading(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    void loadAllBuckets();
  }, [loadAllBuckets]);

  const refreshSingleBucket = useCallback(
    async (bucketName: string) => {
      setIsRefreshingBucket(true);
      try {
        const tree = await scanBucketTree(bucketName);
        const totalSize = tree.files.reduce((sum, f) => sum + f.size, 0);

        setTreesByBucket((prev) => ({
          ...prev,
          [bucketName]: tree,
        }));
        setBuckets((prev) =>
          prev.map((b) =>
            b.name === bucketName
              ? { ...b, fileCount: tree.files.length, totalSize }
              : b
          )
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal memperbarui isi bucket.';
        addToast('error', 'Gagal memperbarui daftar file', message);
      } finally {
        setIsRefreshingBucket(false);
      }
    },
    [addToast]
  );

  function handleSelectBucket(bucketName: string) {
    if (bucketName === activeBucket) {
      setCurrentPath('');
      setSearchQuery('');
      return;
    }
    setActiveBucket(bucketName);
    setCurrentPath('');
    setSearchQuery('');
    void refreshSingleBucket(bucketName);
  }

  function handleNavigatePath(targetPath: string) {
    setCurrentPath(targetPath);
    setSearchQuery('');
  }

  function handleOpenFolder(folderFullPath: string) {
    setCurrentPath(folderFullPath);
    setSearchQuery('');
  }

  const activeTree = activeBucket ? treesByBucket[activeBucket] : undefined;

  const { visibleFolders, visibleFiles } = useMemo(() => {
    if (!activeTree) {
      return { visibleFolders: [], visibleFiles: [] };
    }

    const q = searchQuery.trim().toLowerCase();

    if (!q) {
      return {
        visibleFolders: activeTree.folders.filter((f) => f.parentPath === currentPath),
        visibleFiles: activeTree.files.filter((f) => f.folderPath === currentPath),
      };
    }

    // Real-time search:
    // - At bucket root (currentPath === ''), search across all subfolders and files in the bucket
    // - Inside a subfolder, search within that subfolder and its nested subfolders
    const scopePrefix = currentPath ? `${currentPath}/` : '';

    const matchedFolders = activeTree.folders.filter((folder) => {
      const inScope =
        currentPath === '' ||
        folder.parentPath === currentPath ||
        folder.fullPath.startsWith(scopePrefix);
      return inScope && folder.name.toLowerCase().includes(q);
    });

    const matchedFiles = activeTree.files.filter((file) => {
      const inScope =
        currentPath === '' ||
        file.folderPath === currentPath ||
        file.folderPath.startsWith(scopePrefix);
      return inScope && file.name.toLowerCase().includes(q);
    });

    return {
      visibleFolders: matchedFolders,
      visibleFiles: matchedFiles,
    };
  }, [activeTree, currentPath, searchQuery]);

  async function handleCreateBucket(bucketName: string) {
    setIsModalSubmitting(true);
    try {
      await createNewBucket(bucketName);
      setIsCreateBucketOpen(false);
      setCurrentPath('');
      setSearchQuery('');
      await loadAllBuckets(bucketName);
      addToast('success', 'Bucket berhasil dibuat', `Bucket "${bucketName}" siap digunakan.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat membuat bucket.';
      addToast('error', 'Gagal membuat bucket', message);
    } finally {
      setIsModalSubmitting(false);
    }
  }

  async function handleCreateFolder(folderName: string) {
    if (!activeBucket) return;
    setIsModalSubmitting(true);
    try {
      await createFolderInBucket(activeBucket, currentPath, folderName);
      setIsCreateFolderOpen(false);
      await refreshSingleBucket(activeBucket);
      addToast('success', 'Folder berhasil dibuat', `Folder "${folderName}" telah ditambahkan.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat membuat folder.';
      addToast('error', 'Gagal membuat folder', message);
    } finally {
      setIsModalSubmitting(false);
    }
  }

  async function handleFilesUpload(selectedFiles: File[]) {
    if (!activeBucket || selectedFiles.length === 0) return;

    const validFiles: File[] = [];
    const rejectedNames: string[] = [];

    for (const file of selectedFiles) {
      if (isAllowedAcademicFile(file)) {
        validFiles.push(file);
      } else {
        rejectedNames.push(file.name);
      }
    }

    if (rejectedNames.length > 0) {
      addToast(
        'error',
        'Format file tidak didukung',
        `File ditolak: ${rejectedNames.join(', ')}. Utamakan format PDF, DOCX, XLSX, atau JPG/JPEG.`
      );
    }

    if (validFiles.length === 0) {
      return;
    }

    setIsUploading(true);
    setUploadProgressLabel(`Mengunggah ${validFiles.length} file ke ${activeBucket}...`);

    try {
      const results = await uploadFilesToPath(activeBucket, currentPath, validFiles);
      const succeeded = results.filter((r) => r.success);
      const failed = results.filter((r) => !r.success);

      await refreshSingleBucket(activeBucket);

      if (succeeded.length > 0) {
        addToast(
          'success',
          `${succeeded.length} file berhasil diunggah`,
          succeeded.map((s) => s.fileName).join(', ')
        );
      }
      if (failed.length > 0) {
        addToast(
          'error',
          `${failed.length} file gagal diunggah`,
          failed.map((f) => `${f.fileName} (${f.error || 'Error'})`).join('; ')
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah.';
      addToast('error', 'Unggah file gagal', message);
    } finally {
      setIsUploading(false);
      setUploadProgressLabel(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      void handleFilesUpload(files);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsModalSubmitting(true);

    try {
      if (deleteTarget.type === 'bucket') {
        const deletedName = deleteTarget.bucketName;
        await deleteBucketCompletely(deletedName);
        setDeleteTarget(null);
        setCurrentPath('');
        setSearchQuery('');
        const remainingBuckets = buckets.filter((b) => b.name !== deletedName);
        const nextBucket = remainingBuckets[0]?.name ?? null;
        await loadAllBuckets(nextBucket);
        addToast(
          'success',
          'Bucket berhasil dihapus',
          `Bucket "${deletedName}" beserta seluruh isinya telah dihapus.`
        );
      } else if (deleteTarget.type === 'file' && activeBucket) {
        const targetFile = deleteTarget.file;
        await removeFileFromBucket(activeBucket, targetFile.fullPath);
        setDeleteTarget(null);
        await refreshSingleBucket(activeBucket);
        addToast('success', 'File berhasil dihapus', `"${targetFile.name}" telah dihapus.`);
      } else if (deleteTarget.type === 'folder' && activeBucket) {
        const targetFolder = deleteTarget.folder;
        const rawPaths = activeTree?.rawObjectPaths ?? [];
        await removeFolderFromBucket(activeBucket, targetFolder.fullPath, rawPaths);
        setDeleteTarget(null);
        if (
          currentPath === targetFolder.fullPath ||
          currentPath.startsWith(`${targetFolder.fullPath}/`)
        ) {
          setCurrentPath(targetFolder.parentPath);
        }
        await refreshSingleBucket(activeBucket);
        addToast(
          'success',
          'Folder berhasil dihapus',
          `Folder "${targetFolder.name}" telah dihapus.`
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Operasi penghapusan gagal.';
      addToast('error', 'Gagal menghapus', message);
    } finally {
      setIsModalSubmitting(false);
    }
  }

  const activeBucketInfo = buckets.find((b) => b.name === activeBucket) ?? null;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white text-slate-900">
      {/* Hidden Multi-file Picker */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.docx,.xlsx,.jpg,.jpeg,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/jpeg"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Left Sidebar (~260px) */}
      <Sidebar
        buckets={buckets}
        activeBucket={activeBucket}
        isLoading={isInitialLoading}
        onSelectBucket={handleSelectBucket}
        onOpenCreateBucket={() => setIsCreateBucketOpen(true)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Right Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden bg-slate-50/40">
        <WorkspaceHeader
          activeBucket={activeBucket}
          currentPath={currentPath}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onNavigatePath={handleNavigatePath}
          onOpenNewFolder={() => setIsCreateFolderOpen(true)}
          onTriggerUpload={() => fileInputRef.current?.click()}
          onOpenDeleteBucket={() => {
            if (activeBucketInfo) {
              setDeleteTarget({
                type: 'bucket',
                bucketName: activeBucketInfo.name,
                fileCount: activeBucketInfo.fileCount,
              });
            }
          }}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          isUploading={isUploading}
        />

        <main className="flex-1 overflow-y-auto px-5 py-6 lg:px-7">
          <div className="mx-auto flex max-w-6xl flex-col gap-5">
            {connectionError && (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  <div>
                    <p className="text-sm font-semibold text-rose-900">
                      Kendala Koneksi Supabase Storage
                    </p>
                    <p className="mt-0.5 text-xs text-rose-700">{connectionError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void loadAllBuckets()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Coba lagi</span>
                </button>
              </div>
            )}

            {activeBucket ? (
              <>
                <DropzoneArea
                  activeBucket={activeBucket}
                  currentPath={currentPath}
                  isUploading={isUploading}
                  uploadProgressLabel={uploadProgressLabel}
                  onFilesDropped={(files) => void handleFilesUpload(files)}
                  onClickBrowse={() => fileInputRef.current?.click()}
                />

                <FileExplorerList
                  activeBucket={activeBucket}
                  currentPath={currentPath}
                  searchQuery={searchQuery}
                  folders={visibleFolders}
                  files={visibleFiles}
                  isLoading={isInitialLoading || isRefreshingBucket}
                  onOpenFolder={handleOpenFolder}
                  onRequestDeleteFile={(file) => setDeleteTarget({ type: 'file', file })}
                  onRequestDeleteFolder={(folder) => {
                    const prefix = `${folder.fullPath}/`;
                    const nestedCount =
                      activeTree?.files.filter((f) => f.fullPath.startsWith(prefix)).length ?? 0;
                    setDeleteTarget({
                      type: 'folder',
                      folder,
                      nestedFileCount: nestedCount,
                    });
                  }}
                  onClearSearch={() => setSearchQuery('')}
                />
              </>
            ) : !isInitialLoading ? (
              <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#0F766E]">
                  <FolderPlus className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900">
                  Belum Ada Bucket Tersedia
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-slate-600">
                  Buat bucket penyimpanan akademik pertama Anda untuk mulai mengelola dokumen PDF,
                  DOCX, XLSX, maupun gambar di Supabase Storage.
                </p>
                <button
                  type="button"
                  onClick={() => setIsCreateBucketOpen(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D655E] cursor-pointer"
                >
                  <span>Buat bucket pertama</span>
                </button>
              </div>
            ) : null}
          </div>
        </main>
      </div>

      {/* Modals */}
      <CreateBucketModal
        isOpen={isCreateBucketOpen}
        isSubmitting={isModalSubmitting}
        onClose={() => setIsCreateBucketOpen(false)}
        onSubmit={handleCreateBucket}
      />

      {activeBucket && (
        <CreateFolderModal
          isOpen={isCreateFolderOpen}
          isSubmitting={isModalSubmitting}
          activeBucket={activeBucket}
          currentPath={currentPath}
          onClose={() => setIsCreateFolderOpen(false)}
          onSubmit={handleCreateFolder}
        />
      )}

      <ConfirmDeleteModal
        isOpen={deleteTarget !== null}
        isSubmitting={isModalSubmitting}
        title={
          deleteTarget?.type === 'bucket'
            ? `Hapus bucket "${deleteTarget.bucketName}"?`
            : deleteTarget?.type === 'folder'
              ? `Hapus folder "${deleteTarget.folder.name}"?`
              : deleteTarget?.type === 'file'
                ? `Hapus file "${deleteTarget.file.name}"?`
                : ''
        }
        description={
          deleteTarget?.type === 'bucket'
            ? deleteTarget.fileCount > 0
              ? `Bucket ini berisi ${deleteTarget.fileCount} file. Semua file dan folder di dalamnya akan dikosongkan lalu bucket akan dihapus permanen.`
              : 'Bucket ini akan dihapus secara permanen dari Supabase Storage.'
            : deleteTarget?.type === 'folder'
              ? deleteTarget.nestedFileCount > 0
                ? `Folder ini berisi ${deleteTarget.nestedFileCount} file di dalamnya. Seluruh isi folder akan ikut terhapus permanen.`
                : 'Folder ini beserta placeholder-nya akan dihapus dari bucket.'
              : 'File yang dihapus tidak dapat dikembalikan dari Supabase Storage.'
        }
        confirmLabel={
          deleteTarget?.type === 'bucket'
            ? 'Ya, hapus bucket'
            : deleteTarget?.type === 'folder'
              ? 'Ya, hapus folder'
              : 'Ya, hapus file'
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
