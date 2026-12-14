import {
  BucketTreeData,
  StorageBucketInfo,
  StorageFileItem,
  StorageFolderItem,
  supabase,
} from '../lib/supabase';

const PLACEHOLDER_FILENAME = '.emptyFolderPlaceholder';

/**
 * Recursively scans a Supabase Storage bucket for all folders, user-visible files,
 * and raw object paths (including hidden .emptyFolderPlaceholder objects).
 */
export async function scanBucketTree(bucketName: string): Promise<BucketTreeData> {
  const folders: StorageFolderItem[] = [];
  const files: StorageFileItem[] = [];
  const rawObjectPaths: string[] = [];

  async function traverse(prefix: string): Promise<void> {
    let offset = 0;
    const pageSize = 1000;

    while (true) {
      const { data, error } = await supabase.storage.from(bucketName).list(prefix, {
        limit: pageSize,
        offset,
        sortBy: { column: 'name', order: 'asc' },
      });

      if (error) {
        throw new Error(error.message || `Gagal membaca isi bucket "${bucketName}".`);
      }

      if (!data || data.length === 0) {
        break;
      }

      for (const item of data) {
        const fullPath = prefix ? `${prefix}/${item.name}` : item.name;

        if (item.name === PLACEHOLDER_FILENAME) {
          rawObjectPaths.push(fullPath);
          continue;
        }

        // In Supabase Storage, folder entries have id === null
        if (item.id === null) {
          folders.push({
            name: item.name,
            fullPath,
            parentPath: prefix,
          });
          await traverse(fullPath);
        } else {
          rawObjectPaths.push(fullPath);
          files.push({
            id: item.id,
            name: item.name,
            fullPath,
            folderPath: prefix,
            size: Number(item.metadata?.size ?? 0),
            mimetype: String(item.metadata?.mimetype ?? ''),
            createdAt: item.created_at ?? null,
            updatedAt: item.updated_at ?? null,
          });
        }
      }

      if (data.length < pageSize) {
        break;
      }
      offset += pageSize;
    }
  }

  await traverse('');
  return { folders, files, rawObjectPaths };
}

/**
 * Fetches all buckets from Supabase Storage along with recursive file count and byte size.
 */
export async function fetchBucketsWithStats(): Promise<{
  buckets: StorageBucketInfo[];
  treesByBucket: Record<string, BucketTreeData>;
}> {
  const { data: rawBuckets, error } = await supabase.storage.listBuckets();

  if (error) {
    throw new Error(error.message || 'Gagal memuat daftar bucket dari Supabase Storage.');
  }

  const sortedBuckets = [...(rawBuckets ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name, 'id')
  );

  const treesByBucket: Record<string, BucketTreeData> = {};

  const bucketsWithStats: StorageBucketInfo[] = await Promise.all(
    sortedBuckets.map(async (bucket) => {
      try {
        const tree = await scanBucketTree(bucket.name);
        treesByBucket[bucket.name] = tree;
        const totalSize = tree.files.reduce((acc, file) => acc + file.size, 0);
        return {
          id: bucket.id,
          name: bucket.name,
          public: bucket.public,
          created_at: bucket.created_at,
          fileCount: tree.files.length,
          totalSize,
        };
      } catch {
        treesByBucket[bucket.name] = { folders: [], files: [], rawObjectPaths: [] };
        return {
          id: bucket.id,
          name: bucket.name,
          public: bucket.public,
          created_at: bucket.created_at,
          fileCount: 0,
          totalSize: 0,
        };
      }
    })
  );

  return { buckets: bucketsWithStats, treesByBucket };
}

export async function createNewBucket(name: string): Promise<void> {
  const { error } = await supabase.storage.createBucket(name, {
    public: true,
  });

  if (error) {
    throw new Error(error.message || `Gagal membuat bucket "${name}".`);
  }
}

export async function deleteBucketCompletely(name: string): Promise<void> {
  // First list all objects recursively and remove them in batches
  const tree = await scanBucketTree(name);

  if (tree.rawObjectPaths.length > 0) {
    const chunkSize = 100;
    for (let i = 0; i < tree.rawObjectPaths.length; i += chunkSize) {
      const chunk = tree.rawObjectPaths.slice(i, i + chunkSize);
      const { error: removeError } = await supabase.storage.from(name).remove(chunk);
      if (removeError) {
        // Attempt fallback via emptyBucket
        const { error: emptyError } = await supabase.storage.emptyBucket(name);
        if (emptyError) {
          throw new Error(
            removeError.message || emptyError.message || `Gagal mengosongkan bucket "${name}".`
          );
        }
        break;
      }
    }
  }

  const { error: deleteError } = await supabase.storage.deleteBucket(name);
  if (deleteError) {
    // One more attempt via emptyBucket before failing
    await supabase.storage.emptyBucket(name);
    const { error: retryError } = await supabase.storage.deleteBucket(name);
    if (retryError) {
      throw new Error(retryError.message || `Gagal menghapus bucket "${name}".`);
    }
  }
}

export async function createFolderInBucket(
  bucketName: string,
  currentPath: string,
  folderName: string
): Promise<void> {
  const cleanFolder = folderName.trim();
  const folderFullPath = currentPath ? `${currentPath}/${cleanFolder}` : cleanFolder;
  const placeholderPath = `${folderFullPath}/${PLACEHOLDER_FILENAME}`;

  const placeholderBlob = new Blob([''], { type: 'text/plain' });

  const { error } = await supabase.storage
    .from(bucketName)
    .upload(placeholderPath, placeholderBlob, {
      upsert: true,
      contentType: 'text/plain',
    });

  if (error) {
    throw new Error(error.message || `Gagal membuat folder "${cleanFolder}".`);
  }
}

export interface UploadFileResult {
  fileName: string;
  success: boolean;
  error?: string;
}

export async function uploadFilesToPath(
  bucketName: string,
  currentPath: string,
  files: File[]
): Promise<UploadFileResult[]> {
  const results: UploadFileResult[] = [];

  for (const file of files) {
    const targetPath = currentPath ? `${currentPath}/${file.name}` : file.name;
    const { error } = await supabase.storage.from(bucketName).upload(targetPath, file, {
      upsert: true,
      cacheControl: '3600',
      contentType: file.type || undefined,
    });

    if (error) {
      results.push({
        fileName: file.name,
        success: false,
        error: error.message,
      });
    } else {
      results.push({
        fileName: file.name,
        success: true,
      });
    }
  }

  return results;
}

export async function removeFileFromBucket(bucketName: string, fullPath: string): Promise<void> {
  const { error } = await supabase.storage.from(bucketName).remove([fullPath]);
  if (error) {
    throw new Error(error.message || 'Gagal menghapus file.');
  }
}

export async function removeFolderFromBucket(
  bucketName: string,
  folderFullPath: string,
  rawObjectPaths: string[]
): Promise<void> {
  const prefix = `${folderFullPath}/`;
  const matchingPaths = rawObjectPaths.filter((p) => p.startsWith(prefix));

  if (matchingPaths.length === 0) {
    return;
  }

  const chunkSize = 100;
  for (let i = 0; i < matchingPaths.length; i += chunkSize) {
    const chunk = matchingPaths.slice(i, i + chunkSize);
    const { error } = await supabase.storage.from(bucketName).remove(chunk);
    if (error) {
      throw new Error(error.message || `Gagal menghapus folder "${folderFullPath}".`);
    }
  }
}

export function getPublicFileUrl(bucketName: string, fullPath: string): string {
  const { data } = supabase.storage.from(bucketName).getPublicUrl(fullPath);
  return data.publicUrl;
}
