import { CategoryItem, LoanRecord, Member, Squad, Transaction } from '../types';
import { clearCachedToken, getAccessToken } from './googleAuth';

export const APP_DRIVE_FOLDER_NAME = 'Keuangan Ident';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  iconLink?: string;
  parents?: string[];
}

export interface KeuanganIdentBackupPayload {
  app: 'Keuangan Ident';
  version: number;
  exportedAt: string;
  transactions: Transaction[];
  loans: LoanRecord[];
  squads: Squad[];
  members: Member[];
  categories: CategoryItem[];
}

async function requireToken(): Promise<string> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('SESI_DRIVE_KOSONG');
  }
  return token;
}

async function handleDriveResponse(response: Response): Promise<Response> {
  if (response.status === 401 || response.status === 403) {
    clearCachedToken();
    throw new Error('SESI_DRIVE_KEDALUWARSA');
  }

  if (!response.ok) {
    let message = `Gagal terhubung ke Google Drive (Kode ${response.status})`;
    try {
      const data = await response.json();
      if (data?.error?.message) {
        message = data.error.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return response;
}

export async function findOrCreateAppFolder(): Promise<string> {
  const token = await requireToken();
  const q = encodeURIComponent(
    `name = '${APP_DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=5`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  await handleDriveResponse(searchRes);
  const searchData = await searchRes.json();
  if (Array.isArray(searchData.files) && searchData.files.length > 0) {
    return searchData.files[0].id as string;
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: APP_DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  await handleDriveResponse(createRes);
  const folder = await createRes.json();
  return folder.id as string;
}

export async function listDriveFiles(options: {
  scope: 'app-folder' | 'all';
  searchQuery?: string;
  pageSize?: number;
}): Promise<{ files: DriveFileItem[]; folderId?: string }> {
  const token = await requireToken();
  const queryParts: string[] = ['trashed = false'];
  let folderId: string | undefined;

  if (options.scope === 'app-folder') {
    folderId = await findOrCreateAppFolder();
    queryParts.push(`'${folderId}' in parents`);
  }

  if (options.searchQuery && options.searchQuery.trim()) {
    const escaped = options.searchQuery.trim().replace(/'/g, "\\'");
    queryParts.push(`name contains '${escaped}'`);
  }

  const q = encodeURIComponent(queryParts.join(' and '));
  const fields = encodeURIComponent(
    'files(id,name,mimeType,size,modifiedTime,webViewLink,iconLink,parents)'
  );
  const pageSize = options.pageSize || 30;

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime%20desc&pageSize=${pageSize}&fields=${fields}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  await handleDriveResponse(res);
  const data = await res.json();
  return {
    files: Array.isArray(data.files) ? (data.files as DriveFileItem[]) : [],
    folderId,
  };
}

async function uploadMultipartFile(options: {
  name: string;
  mimeType: string;
  content: Blob | string;
  parents?: string[];
  description?: string;
}): Promise<DriveFileItem> {
  const token = await requireToken();

  const metadata: Record<string, unknown> = {
    name: options.name,
    mimeType: options.mimeType,
  };
  if (options.parents && options.parents.length > 0) {
    metadata.parents = options.parents;
  }
  if (options.description) {
    metadata.description = options.description;
  }

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  const contentBlob =
    options.content instanceof Blob
      ? options.content
      : new Blob([options.content], { type: options.mimeType });
  form.append('file', contentBlob);

  const fields = encodeURIComponent(
    'id,name,mimeType,size,modifiedTime,webViewLink,iconLink,parents'
  );
  const res = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=${fields}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: form,
    }
  );
  await handleDriveResponse(res);
  return (await res.json()) as DriveFileItem;
}

export async function uploadBackupToDrive(
  payload: Omit<KeuanganIdentBackupPayload, 'app' | 'version' | 'exportedAt'>,
  customFileName?: string
): Promise<DriveFileItem> {
  const folderId = await findOrCreateAppFolder();
  const fullPayload: KeuanganIdentBackupPayload = {
    app: 'Keuangan Ident',
    version: 1,
    exportedAt: new Date().toISOString(),
    ...payload,
  };

  const today = new Date().toISOString().slice(0, 10);
  const fileName = customFileName?.trim() || `Keuangan-Ident-Backup-${today}.json`;

  return uploadMultipartFile({
    name: fileName,
    mimeType: 'application/json',
    content: JSON.stringify(fullPayload, null, 2),
    parents: [folderId],
    description: 'Cadangan data aplikasi Keuangan Ident',
  });
}

export async function uploadCsvReportToDrive(
  transactions: Transaction[],
  customFileName?: string
): Promise<DriveFileItem> {
  const folderId = await findOrCreateAppFolder();
  const headers = [
    'ID',
    'Tanggal',
    'Tipe',
    'Kategori',
    'Keterangan',
    'Nominal (Rp)',
    'Regu',
    'Penanggung Jawab',
    'Bukti Foto',
  ];
  const rows = transactions.map((t) => [
    t.id,
    t.date,
    t.type === 'expense' ? 'Pengeluaran' : 'Pemasukan',
    t.category === 'Lainnya' && t.customCategory
      ? `"${t.category} (${t.customCategory.replace(/"/g, '""')})"`
      : `"${t.category.replace(/"/g, '""')}"`,
    `"${t.note.replace(/"/g, '""')}"`,
    t.amount,
    `"${(t.squadName || '-').replace(/"/g, '""')}"`,
    `"${(t.memberName || '-').replace(/"/g, '""')}"`,
    t.proofImage ? 'Ada' : '-',
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const today = new Date().toISOString().slice(0, 10);
  const fileName = customFileName?.trim() || `Laporan-Keuangan-Ident-${today}.csv`;

  return uploadMultipartFile({
    name: fileName,
    mimeType: 'text/csv',
    content: csvContent,
    parents: [folderId],
    description: 'Laporan transaksi CSV Keuangan Ident',
  });
}

export async function uploadFileToDrive(file: File): Promise<DriveFileItem> {
  const folderId = await findOrCreateAppFolder();
  return uploadMultipartFile({
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    content: file,
    parents: [folderId],
    description: 'Berkas diunggah dari Keuangan Ident',
  });
}

export async function downloadDriveBackupJson(
  fileId: string
): Promise<KeuanganIdentBackupPayload> {
  const token = await requireToken();
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  await handleDriveResponse(res);
  const parsed = await res.json();
  if (!parsed || !Array.isArray(parsed.transactions)) {
    throw new Error('Format berkas cadangan JSON tidak valid untuk Keuangan Ident.');
  }
  return parsed as KeuanganIdentBackupPayload;
}

export async function renameDriveFile(
  fileId: string,
  newName: string
): Promise<DriveFileItem> {
  const token = await requireToken();
  const fields = encodeURIComponent(
    'id,name,mimeType,size,modifiedTime,webViewLink,iconLink,parents'
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=${fields}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: newName.trim() }),
    }
  );
  await handleDriveResponse(res);
  return (await res.json()) as DriveFileItem;
}

export async function deleteDriveFile(fileId: string): Promise<void> {
  const token = await requireToken();
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  await handleDriveResponse(res);
}
