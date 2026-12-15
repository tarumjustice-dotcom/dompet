import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  HardDrive,
  CloudUpload,
  FileSpreadsheet,
  FolderOpen,
  RefreshCw,
  Search,
  Trash2,
  Edit3,
  ExternalLink,
  RotateCcw,
  Check,
  AlertTriangle,
  FileText,
  Folder,
  Upload,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import {
  CategoryItem,
  LoanRecord,
  Member,
  Squad,
  Transaction,
} from '../types';
import {
  APP_DRIVE_FOLDER_NAME,
  DriveFileItem,
  KeuanganIdentBackupPayload,
  deleteDriveFile,
  downloadDriveBackupJson,
  listDriveFiles,
  renameDriveFile,
  uploadBackupToDrive,
  uploadCsvReportToDrive,
  uploadFileToDrive,
} from '../services/drive';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  googleConnected: boolean;
  googleUserEmail: string | null;
  isAuthenticating: boolean;
  authError?: string;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  transactions: Transaction[];
  loans: LoanRecord[];
  squads: Squad[];
  members: Member[];
  categories: CategoryItem[];
  onRestoreBackupData: (payload: KeuanganIdentBackupPayload) => void;
}

type PendingDriveAction =
  | { type: 'backup-json'; fileName: string }
  | { type: 'upload-csv'; fileName: string }
  | { type: 'upload-file'; file: File }
  | { type: 'rename'; file: DriveFileItem; newName: string }
  | { type: 'restore'; file: DriveFileItem }
  | { type: 'delete'; file: DriveFileItem };

function formatFileSize(bytesStr?: string): string {
  if (!bytesStr) return '';
  const bytes = parseInt(bytesStr, 10);
  if (Number.isNaN(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDriveDate(iso?: string): string {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const GoogleDriveModal: React.FC<GoogleDriveModalProps> = ({
  isOpen,
  onClose,
  googleConnected,
  googleUserEmail,
  isAuthenticating,
  authError,
  onGoogleSignIn,
  onGoogleSignOut,
  transactions,
  loans,
  squads,
  members,
  categories,
  onRestoreBackupData,
}) => {
  const [scope, setScope] = useState<'app-folder' | 'all'>('app-folder');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState<boolean>(false);
  const [driveError, setDriveError] = useState<string>('');
  const [needsReauth, setNeedsReauth] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<PendingDriveAction | null>(null);
  const [isExecutingAction, setIsExecutingAction] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string>('');
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const showTempSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 3500);
  };

  const fetchFiles = useCallback(async () => {
    if (!googleConnected) return;
    setIsLoadingFiles(true);
    setDriveError('');
    setNeedsReauth(false);
    try {
      const result = await listDriveFiles({
        scope,
        searchQuery,
        pageSize: 30,
      });
      setFiles(result.files);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat file dari Google Drive.';
      if (msg === 'SESI_DRIVE_KOSONG' || msg === 'SESI_DRIVE_KEDALUWARSA') {
        setNeedsReauth(true);
        setDriveError('Sesi Google Drive belum aktif atau kedaluwarsa. Silakan hubungkan kembali akun Google Anda.');
      } else {
        setDriveError(msg);
      }
      setFiles([]);
    } finally {
      setIsLoadingFiles(false);
    }
  }, [googleConnected, scope, searchQuery]);

  useEffect(() => {
    if (isOpen && googleConnected) {
      fetchFiles();
    } else if (!googleConnected) {
      setFiles([]);
      setDriveError('');
      setNeedsReauth(false);
    }
  }, [isOpen, googleConnected, fetchFiles]);

  if (!isOpen) return null;

  const todayStr = new Date().toISOString().slice(0, 10);

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setIsExecutingAction(true);
    setDriveError('');
    setNeedsReauth(false);

    try {
      if (pendingAction.type === 'backup-json') {
        await uploadBackupToDrive(
          { transactions, loans, squads, members, categories },
          pendingAction.fileName
        );
        showTempSuccess(`Cadangan "${pendingAction.fileName}" tersimpan ke Google Drive.`);
      } else if (pendingAction.type === 'upload-csv') {
        await uploadCsvReportToDrive(transactions, pendingAction.fileName);
        showTempSuccess(`Laporan "${pendingAction.fileName}" tersimpan ke Google Drive.`);
      } else if (pendingAction.type === 'upload-file') {
        await uploadFileToDrive(pendingAction.file);
        showTempSuccess(`File "${pendingAction.file.name}" berhasil diunggah ke Google Drive.`);
      } else if (pendingAction.type === 'rename') {
        const trimmed = pendingAction.newName.trim();
        if (!trimmed) {
          setDriveError('Nama file tidak boleh kosong.');
          setIsExecutingAction(false);
          return;
        }
        await renameDriveFile(pendingAction.file.id, trimmed);
        showTempSuccess(`Nama file berhasil diubah menjadi "${trimmed}".`);
      } else if (pendingAction.type === 'restore') {
        const payload = await downloadDriveBackupJson(pendingAction.file.id);
        onRestoreBackupData(payload);
        showTempSuccess(`Data berhasil dipulihkan dari "${pendingAction.file.name}".`);
      } else if (pendingAction.type === 'delete') {
        await deleteDriveFile(pendingAction.file.id);
        showTempSuccess(`File "${pendingAction.file.name}" telah dihapus dari Google Drive.`);
      }

      setPendingAction(null);
      await fetchFiles();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Operasi Google Drive gagal.';
      if (msg === 'SESI_DRIVE_KOSONG' || msg === 'SESI_DRIVE_KEDALUWARSA') {
        setNeedsReauth(true);
        setDriveError('Sesi Google Drive Anda berakhir. Silakan Sign in with Google kembali.');
      } else {
        setDriveError(msg);
      }
      setPendingAction(null);
    } finally {
      setIsExecutingAction(false);
    }
  };

  const handleFileInputSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPendingAction({ type: 'upload-file', file });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="neu-flat p-5 md:p-6 rounded-3xl max-w-2xl w-full relative max-h-[90vh] flex flex-col space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-black/[0.04] dark:border-white/[0.05]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl neu-convex flex items-center justify-center text-orange-500">
              <HardDrive size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                Google Drive · Keuangan Ident
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cadangkan data, simpan laporan CSV, dan kelola file di Google Drive
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => !isExecutingAction && onClose()}
            className="neu-btn w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {!googleConnected || needsReauth ? (
            <div className="neu-sunken-sm p-6 rounded-2xl text-center space-y-4 border border-orange-500/20">
              <div className="w-12 h-12 rounded-2xl neu-convex mx-auto flex items-center justify-center text-orange-500">
                <HardDrive size={24} />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {needsReauth
                    ? 'Hubungkan Ulang Google Drive'
                    : 'Hubungkan Akun Google Anda'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Masuk dengan Google untuk mencadangkan data Keuangan Ident ke folder{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {APP_DRIVE_FOLDER_NAME}
                  </strong>
                  , menyimpan laporan CSV, serta menelusuri dan memulihkan file dari Google Drive Anda.
                </p>
              </div>

              {(driveError || authError) && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium text-left flex items-start gap-2">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>{driveError || authError}</span>
                </div>
              )}

              <div className="flex justify-center">
                <GoogleSignInButton
                  onClick={onGoogleSignIn}
                  disabled={isAuthenticating}
                  label={isAuthenticating ? 'Menghubungkan...' : 'Sign in with Google'}
                />
              </div>
            </div>
          ) : (
            <>
              {/* Connected Account Bar */}
              <div className="neu-sunken-sm px-3.5 py-2.5 rounded-2xl flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-slate-500 dark:text-slate-400 shrink-0">Terhubung:</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100 truncate">
                    {googleUserEmail || 'Akun Google'}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={fetchFiles}
                    disabled={isLoadingFiles}
                    className="neu-btn px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer hover:text-orange-600"
                    title="Muat ulang daftar file"
                  >
                    <RefreshCw size={12} className={isLoadingFiles ? 'animate-spin' : ''} />
                    <span>Segarkan</span>
                  </button>
                  <button
                    type="button"
                    onClick={onGoogleSignOut}
                    className="neu-btn px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut size={12} />
                    <span>Putus</span>
                  </button>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setPendingAction({
                      type: 'backup-json',
                      fileName: `Keuangan-Ident-Backup-${todayStr}.json`,
                    })
                  }
                  className="neu-btn p-3 rounded-2xl text-left space-y-1 cursor-pointer hover:text-orange-600"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-orange-600 dark:text-orange-400">
                    <CloudUpload size={15} />
                    <span>Cadangkan JSON</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Simpan semua transaksi, regu & hutang piutang
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPendingAction({
                      type: 'upload-csv',
                      fileName: `Laporan-Keuangan-Ident-${todayStr}.csv`,
                    })
                  }
                  className="neu-btn p-3 rounded-2xl text-left space-y-1 cursor-pointer hover:text-orange-600"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <FileSpreadsheet size={15} />
                    <span>Simpan CSV</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Ekspor tabel transaksi langsung ke Drive
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className="neu-btn p-3 rounded-2xl text-left space-y-1 cursor-pointer hover:text-orange-600"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <Upload size={15} className="text-orange-500" />
                    <span>Unggah File</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Unggah nota, PDF, atau dokumen ke Drive
                  </p>
                </button>
                <input
                  ref={uploadInputRef}
                  type="file"
                  onChange={handleFileInputSelect}
                  className="hidden"
                />
              </div>

              {/* Feedback Banners */}
              {successMessage && (
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-fade-in">
                  <Check size={15} className="shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              {driveError && (
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <AlertTriangle size={15} className="shrink-0" />
                    <span>{driveError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={fetchFiles}
                    className="text-[11px] font-bold underline shrink-0 cursor-pointer"
                  >
                    Coba Lagi
                  </button>
                </div>
              )}

              {/* Filter Tabs & Search */}
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                <div className="neu-sunken-sm p-1 rounded-xl flex items-center gap-1 text-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => setScope('app-folder')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      scope === 'app-folder'
                        ? 'neu-btn text-orange-600 dark:text-orange-400'
                        : 'text-slate-500'
                    }`}
                  >
                    <FolderOpen size={13} />
                    <span>Folder {APP_DRIVE_FOLDER_NAME}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope('all')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                      scope === 'all'
                        ? 'neu-btn text-orange-600 dark:text-orange-400'
                        : 'text-slate-500'
                    }`}
                  >
                    Semua File Drive
                  </button>
                </div>

                <div className="neu-sunken-sm px-3 py-2 rounded-xl flex items-center gap-2 flex-1">
                  <Search size={14} className="text-slate-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Cari nama file di Google Drive..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Files List */}
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {isLoadingFiles ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        className="neu-sunken-sm p-3.5 rounded-2xl animate-pulse flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-8 h-8 rounded-xl bg-slate-300/60 dark:bg-slate-700/60" />
                          <div className="space-y-1.5 flex-1">
                            <div className="h-3 w-44 rounded bg-slate-300/60 dark:bg-slate-700/60" />
                            <div className="h-2.5 w-28 rounded bg-slate-300/40 dark:bg-slate-700/40" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : files.length === 0 ? (
                  <div className="neu-sunken-sm py-10 px-4 rounded-2xl text-center space-y-1.5">
                    <FolderOpen size={24} className="mx-auto text-slate-400" />
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Belum ada file di lokasi ini
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Gunakan tombol Cadangkan JSON, Simpan CSV, atau Unggah File di atas untuk menyimpan berkas ke Google Drive.
                    </p>
                  </div>
                ) : (
                  files.map((file) => {
                    const isFolder =
                      file.mimeType === 'application/vnd.google-apps.folder';
                    const isJsonBackup =
                      file.name.toLowerCase().endsWith('.json') ||
                      file.mimeType === 'application/json';
                    const sizeText = formatFileSize(file.size);

                    return (
                      <div
                        key={file.id}
                        className="neu-flat p-3 rounded-2xl flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-xl neu-convex flex items-center justify-center text-orange-500 shrink-0">
                            {isFolder ? (
                              <Folder size={15} />
                            ) : isJsonBackup ? (
                              <HardDrive size={15} />
                            ) : (
                              <FileText size={15} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                              {file.name}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              {formatDriveDate(file.modifiedTime)}
                              {sizeText ? ` · ${sizeText}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isJsonBackup && (
                            <button
                              type="button"
                              onClick={() => setPendingAction({ type: 'restore', file })}
                              className="neu-btn px-2 py-1.5 rounded-xl text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 cursor-pointer"
                              title="Pulihkan data dari cadangan JSON ini"
                            >
                              <RotateCcw size={12} />
                              <span className="hidden sm:inline">Pulihkan</span>
                            </button>
                          )}

                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-500 hover:text-orange-600"
                              title="Buka di Google Drive"
                            >
                              <ExternalLink size={13} />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                type: 'rename',
                                file,
                                newName: file.name,
                              })
                            }
                            className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-500 hover:text-orange-600 cursor-pointer"
                            title="Ubah Nama File"
                          >
                            <Edit3 size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => setPendingAction({ type: 'delete', file })}
                            className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                            title="Hapus dari Google Drive"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="pt-2 text-center border-t border-black/[0.04] dark:border-white/[0.05]">
          <button
            type="button"
            onClick={() => !isExecutingAction && onClose()}
            className="text-xs text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
          >
            Tutup
          </button>
        </div>

        {/* Explicit User Confirmation Modal for All Mutating / Destructive Drive Actions */}
        {pendingAction && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
            <div className="neu-flat p-5 rounded-3xl max-w-md w-full space-y-4 border border-orange-500/25">
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-xl neu-convex flex items-center justify-center shrink-0 ${
                    pendingAction.type === 'delete' || pendingAction.type === 'restore'
                      ? 'text-rose-500'
                      : 'text-orange-500'
                  }`}
                >
                  <ShieldAlert size={18} />
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {pendingAction.type === 'backup-json' && 'Konfirmasi Simpan Cadangan ke Drive'}
                    {pendingAction.type === 'upload-csv' && 'Konfirmasi Simpan Laporan CSV'}
                    {pendingAction.type === 'upload-file' && 'Konfirmasi Unggah File ke Drive'}
                    {pendingAction.type === 'rename' && 'Konfirmasi Ubah Nama File'}
                    {pendingAction.type === 'restore' && 'Konfirmasi Pulihkan Cadangan Data'}
                    {pendingAction.type === 'delete' && 'Konfirmasi Hapus File Google Drive'}
                  </h4>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pendingAction.type === 'backup-json' && (
                      <>
                        Simpan berkas cadangan{' '}
                        <strong className="font-mono">{pendingAction.fileName}</strong> ({transactions.length}{' '}
                        transaksi, {loans.length} catatan hutang piutang) ke folder{' '}
                        <strong>{APP_DRIVE_FOLDER_NAME}</strong> di Google Drive?
                      </>
                    )}
                    {pendingAction.type === 'upload-csv' && (
                      <>
                        Simpan laporan tabel CSV{' '}
                        <strong className="font-mono">{pendingAction.fileName}</strong> ({transactions.length}{' '}
                        baris transaksi) ke folder <strong>{APP_DRIVE_FOLDER_NAME}</strong> di Google Drive?
                      </>
                    )}
                    {pendingAction.type === 'upload-file' && (
                      <>
                        Unggah berkas <strong className="font-mono">{pendingAction.file.name}</strong> (
                        {formatFileSize(String(pendingAction.file.size)) || 'file'}) ke folder{' '}
                        <strong>{APP_DRIVE_FOLDER_NAME}</strong> di Google Drive?
                      </>
                    )}
                    {pendingAction.type === 'rename' && (
                      <>
                        Ubah nama file <strong className="font-mono">{pendingAction.file.name}</strong> di Google Drive menjadi:
                      </>
                    )}
                    {pendingAction.type === 'restore' && (
                      <>
                        Pulihkan data aplikasi dari berkas{' '}
                        <strong className="font-mono">{pendingAction.file.name}</strong>? Data transaksi, regu, anggota, kategori, dan hutang piutang lokal saat ini akan diganti dengan isi berkas cadangan ini.
                      </>
                    )}
                    {pendingAction.type === 'delete' && (
                      <>
                        Apakah Anda yakin ingin menghapus permanen file{' '}
                        <strong className="font-mono text-rose-600 dark:text-rose-400">
                          {pendingAction.file.name}
                        </strong>{' '}
                        dari Google Drive Anda? Tindakan ini tidak dapat dibatalkan.
                      </>
                    )}
                  </p>

                  {pendingAction.type === 'rename' && (
                    <div className="pt-2">
                      <div className="neu-sunken rounded-xl px-3 py-2">
                        <input
                          type="text"
                          value={pendingAction.newName}
                          onChange={(e) =>
                            setPendingAction({
                              ...pendingAction,
                              newName: e.target.value,
                            })
                          }
                          className="w-full bg-transparent border-none outline-none text-xs font-semibold text-slate-800 dark:text-slate-100"
                          autoFocus
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isExecutingAction}
                  onClick={() => setPendingAction(null)}
                  className="neu-btn flex-1 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isExecutingAction}
                  onClick={handleConfirmAction}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold text-white cursor-pointer transition-all ${
                    pendingAction.type === 'delete'
                      ? 'bg-rose-600 hover:bg-rose-700 shadow-md'
                      : 'neu-btn-primary'
                  }`}
                >
                  {isExecutingAction
                    ? 'Memproses...'
                    : pendingAction.type === 'delete'
                    ? 'Hapus Permanen'
                    : pendingAction.type === 'restore'
                    ? 'Ya, Pulihkan Data'
                    : 'Konfirmasi & Lanjutkan'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
