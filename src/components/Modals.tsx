import { AlertTriangle, FolderPlus, Plus, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { validateBucketName, validateFolderName } from '../lib/supabase';

interface ModalBackdropProps {
  onClose: () => void;
  children: React.ReactNode;
}

function ModalBackdrop({ onClose, children }: ModalBackdropProps) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

interface CreateBucketModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (bucketName: string) => Promise<void>;
}

export function CreateBucketModal({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: CreateBucketModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setError(null);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = name.trim();
    const validationError = validateBucketName(cleaned);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    await onSubmit(cleaned);
  }

  return (
    <ModalBackdrop onClose={() => !isSubmitting && onClose()}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0F766E]">
            <Plus className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Buat Bucket Baru</h2>
            <p className="text-xs text-slate-500">
              Bucket publik baru akan dibuat di Supabase Storage.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          aria-label="Tutup modal"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5">
        <label htmlFor="bucket-name-input" className="block text-xs font-semibold text-slate-700">
          Nama Bucket
        </label>
        <input
          ref={inputRef}
          id="bucket-name-input"
          type="text"
          value={name}
          onChange={(e) => {
            const val = e.target.value;
            setName(val);
            if (error) {
              setError(validateBucketName(val));
            }
          }}
          placeholder="contoh: bucket-akademik"
          disabled={isSubmitting}
          className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#10B981] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
        <p className="mt-1.5 text-xs text-slate-500">
          Gunakan huruf kecil, angka, dan tanda hubung (<span className="font-mono">-</span>). Contoh:{' '}
          <span className="font-mono text-slate-700">bucket-dosen</span>.
        </p>

        {error && (
          <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-9 rounded-lg bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#0D655E] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? 'Membuat...' : 'Buat bucket'}
          </button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

interface CreateFolderModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  activeBucket: string;
  currentPath: string;
  onClose: () => void;
  onSubmit: (folderName: string) => Promise<void>;
}

export function CreateFolderModal({
  isOpen,
  isSubmitting,
  activeBucket,
  currentPath,
  onClose,
  onSubmit,
}: CreateFolderModalProps) {
  const [folderName, setFolderName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setFolderName('');
      setError(null);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const parentDisplay = `${activeBucket}/${currentPath ? `${currentPath}/` : ''}`;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = folderName.trim();
    const validationError = validateFolderName(cleaned);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    await onSubmit(cleaned);
  }

  return (
    <ModalBackdrop onClose={() => !isSubmitting && onClose()}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0F766E]">
            <FolderPlus className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Buat Folder Baru</h2>
            <p className="text-xs text-slate-500">
              Lokasi: <span className="font-mono text-slate-700">{parentDisplay}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          aria-label="Tutup modal"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5">
        <label htmlFor="folder-name-input" className="block text-xs font-semibold text-slate-700">
          Nama Folder
        </label>
        <input
          ref={inputRef}
          id="folder-name-input"
          type="text"
          value={folderName}
          onChange={(e) => {
            const val = e.target.value;
            setFolderName(val);
            if (error) {
              setError(validateFolderName(val));
            }
          }}
          placeholder="contoh: Data_Mahasiswa atau RPS"
          disabled={isSubmitting}
          className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#10B981] focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />

        {error && (
          <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-9 rounded-lg bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#0D655E] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? 'Menyimpan...' : 'Buat folder'}
          </button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeleteModal({
  isOpen,
  isSubmitting,
  title,
  description,
  confirmLabel,
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!isOpen) return null;

  return (
    <ModalBackdrop onClose={() => !isSubmitting && onClose()}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          aria-label="Tutup modal"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-slate-600">{description}</p>

      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isSubmitting}
          className="h-9 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
        >
          {isSubmitting ? 'Menghapus...' : confirmLabel}
        </button>
      </div>
    </ModalBackdrop>
  );
}
