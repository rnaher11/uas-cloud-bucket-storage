import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://jxkyqvqmhnygwjzxwlmc.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_DsnN_KHgKMFUBotb7hRYUA_kcsfRGCM';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

export interface StorageBucketInfo {
  id: string;
  name: string;
  public: boolean;
  created_at?: string;
  fileCount: number;
  totalSize: number;
}

export interface StorageFolderItem {
  name: string;
  fullPath: string;
  parentPath: string;
}

export interface StorageFileItem {
  id: string;
  name: string;
  fullPath: string;
  folderPath: string;
  size: number;
  mimetype: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface BucketTreeData {
  folders: StorageFolderItem[];
  files: StorageFileItem[];
  rawObjectPaths: string[];
}

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

export const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'xlsx', 'jpg', 'jpeg'] as const;
export type AllowedExtension = (typeof ALLOWED_EXTENSIONS)[number];

export function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot === -1 || lastDot === fileName.length - 1) return '';
  return fileName.slice(lastDot + 1).toLowerCase();
}

export function isAllowedAcademicFile(file: File): boolean {
  const ext = getFileExtension(file.name);
  return (ALLOWED_EXTENSIONS as readonly string[]).includes(ext);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 KB';
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }
  const mb = kb / 1024;
  if (mb < 1024) {
    return `${mb.toFixed(2)} MB`;
  }
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatDateId(isoString: string | null): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function validateBucketName(rawName: string): string | null {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return 'Nama bucket wajib diisi.';
  }
  if (trimmed.length < 3 || trimmed.length > 63) {
    return 'Nama bucket harus terdiri dari 3 hingga 63 karakter.';
  }
  if (!/^[a-z0-9-]+$/.test(trimmed)) {
    return 'Hanya diperbolehkan huruf kecil (a-z), angka (0-9), dan tanda hubung (-).';
  }
  if (trimmed.startsWith('-') || trimmed.endsWith('-')) {
    return 'Nama bucket tidak boleh diawali atau diakhiri dengan tanda hubung (-).';
  }
  if (trimmed.includes('--')) {
    return 'Nama bucket tidak boleh mengandung tanda hubung ganda (--).';
  }
  return null;
}

export function validateFolderName(rawName: string): string | null {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return 'Nama folder wajib diisi.';
  }
  if (trimmed.length > 80) {
    return 'Nama folder maksimal 80 karakter.';
  }
  if (/[\\/:*?"<>|]/.test(trimmed)) {
    return 'Nama folder tidak boleh mengandung karakter / \\ : * ? " < > |.';
  }
  if (trimmed === '.' || trimmed === '..' || trimmed.startsWith('.')) {
    return 'Nama folder tidak boleh diawali titik (.) atau berupa . / ..';
  }
  return null;
}
