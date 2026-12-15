import React, { useCallback, useEffect, useState } from 'react';
import {
  X,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Search,
  ExternalLink,
  UploadCloud,
  DownloadCloud,
  Check,
  AlertTriangle,
  LogOut,
  ShieldAlert,
  ArrowLeft,
  Table2,
} from 'lucide-react';
import { LoanRecord, Transaction } from '../types';
import {
  SpreadsheetListItem,
  SpreadsheetMetadata,
  createKeuanganIdentSpreadsheet,
  getSpreadsheetMetadata,
  listUserSpreadsheets,
  parseTransactionsFromSheetRows,
  readSheetValues,
  syncTransactionsToSheetTab,
} from '../services/sheets';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleSheetsModalProps {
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
  onImportTransactions: (imported: Omit<Transaction, 'id' | 'createdAt'>[]) => void;
}

type PendingSheetsAction =
  | { type: 'create-sheet'; title: string }
  | { type: 'sync-sheet'; spreadsheetId: string; spreadsheetTitle: string; sheetTitle: string }
  | {
      type: 'import-sheet';
      spreadsheetTitle: string;
      sheetTitle: string;
      parsedRows: Omit<Transaction, 'id' | 'createdAt'>[];
    };

function formatDate(iso?: string): string {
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

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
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
  onImportTransactions,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [spreadsheets, setSpreadsheets] = useState<SpreadsheetListItem[]>([]);
  const [isLoadingList, setIsLoadingList] = useState<boolean>(false);
  const [sheetsError, setSheetsError] = useState<string>('');
  const [needsReauth, setNeedsReauth] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [lastCreatedUrl, setLastCreatedUrl] = useState<string>('');

  // Selected spreadsheet viewer state
  const [selectedMeta, setSelectedMeta] = useState<SpreadsheetMetadata | null>(null);
  const [activeTabTitle, setActiveTabTitle] = useState<string>('');
  const [sheetRows, setSheetRows] = useState<string[][]>([]);
  const [isLoadingSheet, setIsLoadingSheet] = useState<boolean>(false);

  // Confirmation modal state
  const [pendingAction, setPendingAction] = useState<PendingSheetsAction | null>(null);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);

  const showTempSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 4000);
  };

  const fetchSpreadsheets = useCallback(async () => {
    if (!googleConnected) return;
    setIsLoadingList(true);
    setSheetsError('');
    setNeedsReauth(false);
    try {
      const items = await listUserSpreadsheets(searchQuery);
      setSpreadsheets(items);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memuat daftar Google Sheets.';
      if (msg === 'SESI_SHEETS_KOSONG' || msg === 'SESI_SHEETS_KEDALUWARSA') {
        setNeedsReauth(true);
        setSheetsError(
          'Sesi Google Sheets belum aktif atau kedaluwarsa. Silakan Sign in with Google kembali.'
        );
      } else {
        setSheetsError(msg);
      }
      setSpreadsheets([]);
    } finally {
      setIsLoadingList(false);
    }
  }, [googleConnected, searchQuery]);

  useEffect(() => {
    if (isOpen && googleConnected) {
      fetchSpreadsheets();
    } else if (!googleConnected) {
      setSpreadsheets([]);
      setSelectedMeta(null);
      setSheetRows([]);
      setSheetsError('');
      setNeedsReauth(false);
    }
  }, [isOpen, googleConnected, fetchSpreadsheets]);

  const handleOpenSpreadsheet = async (item: SpreadsheetListItem) => {
    setIsLoadingSheet(true);
    setSheetsError('');
    setNeedsReauth(false);
    try {
      const meta = await getSpreadsheetMetadata(item.id);
      setSelectedMeta(meta);
      const firstTab = meta.sheets[0]?.title || '';
      setActiveTabTitle(firstTab);
      if (firstTab) {
        const rows = await readSheetValues(meta.spreadsheetId, firstTab);
        setSheetRows(rows);
      } else {
        setSheetRows([]);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal membuka detail Google Sheets.';
      if (msg === 'SESI_SHEETS_KOSONG' || msg === 'SESI_SHEETS_KEDALUWARSA') {
        setNeedsReauth(true);
        setSheetsError('Sesi Google Sheets berakhir. Silakan hubungkan kembali akun Google.');
      } else {
        setSheetsError(msg);
      }
    } finally {
      setIsLoadingSheet(false);
    }
  };

  const handleSwitchSheetTab = async (tabTitle: string) => {
    if (!selectedMeta) return;
    setActiveTabTitle(tabTitle);
    setIsLoadingSheet(true);
    setSheetsError('');
    try {
      const rows = await readSheetValues(selectedMeta.spreadsheetId, tabTitle);
      setSheetRows(rows);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membaca tab spreadsheet.';
      if (msg === 'SESI_SHEETS_KOSONG' || msg === 'SESI_SHEETS_KEDALUWARSA') {
        setNeedsReauth(true);
      }
      setSheetsError(msg);
    } finally {
      setIsLoadingSheet(false);
    }
  };

  const handlePrepareImport = () => {
    if (!selectedMeta || !activeTabTitle) return;
    const parsed = parseTransactionsFromSheetRows(sheetRows);
    if (parsed.length === 0) {
      setSheetsError(
        'Tidak ditemukan baris transaksi yang valid pada tab ini. Pastikan terdapat kolom Nominal dan header tabel.'
      );
      return;
    }
    setPendingAction({
      type: 'import-sheet',
      spreadsheetTitle: selectedMeta.title,
      sheetTitle: activeTabTitle,
      parsedRows: parsed,
    });
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setIsExecuting(true);
    setSheetsError('');

    try {
      if (pendingAction.type === 'create-sheet') {
        const title = pendingAction.title.trim();
        if (!title) {
          setSheetsError('Judul spreadsheet tidak boleh kosong.');
          setIsExecuting(false);
          return;
        }
        const created = await createKeuanganIdentSpreadsheet(title, transactions, loans);
        setLastCreatedUrl(created.spreadsheetUrl);
        showTempSuccess(`Spreadsheet "${created.title}" berhasil dibuat di Google Sheets.`);
        setPendingAction(null);
        await fetchSpreadsheets();
      } else if (pendingAction.type === 'sync-sheet') {
        await syncTransactionsToSheetTab(
          pendingAction.spreadsheetId,
          pendingAction.sheetTitle,
          transactions
        );
        showTempSuccess(
          `Data transaksi berhasil disinkronkan ke tab "${pendingAction.sheetTitle}".`
        );
        setPendingAction(null);
        await handleSwitchSheetTab(pendingAction.sheetTitle);
      } else if (pendingAction.type === 'import-sheet') {
        onImportTransactions(pendingAction.parsedRows);
        showTempSuccess(
          `${pendingAction.parsedRows.length} transaksi berhasil diimpor dari "${pendingAction.sheetTitle}".`
        );
        setPendingAction(null);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Operasi Google Sheets gagal.';
      if (msg === 'SESI_SHEETS_KOSONG' || msg === 'SESI_SHEETS_KEDALUWARSA') {
        setNeedsReauth(true);
        setSheetsError('Sesi Google Sheets berakhir. Silakan Sign in with Google kembali.');
      } else {
        setSheetsError(msg);
      }
      setPendingAction(null);
    } finally {
      setIsExecuting(false);
    }
  };

  if (!isOpen) return null;

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="neu-flat p-5 md:p-6 rounded-3xl max-w-3xl w-full relative max-h-[90vh] flex flex-col space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-black/[0.04] dark:border-white/[0.05]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl neu-convex flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <FileSpreadsheet size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                Google Sheets · Keuangan Ident
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Buat laporan spreadsheet, baca isi tab, sinkronkan, dan impor transaksi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => !isExecuting && onClose()}
            className="neu-btn w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {!googleConnected || needsReauth ? (
            <div className="neu-sunken-sm p-6 rounded-2xl text-center space-y-4 border border-orange-500/20">
              <div className="w-12 h-12 rounded-2xl neu-convex mx-auto flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <FileSpreadsheet size={24} />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {needsReauth
                    ? 'Hubungkan Ulang Google Sheets'
                    : 'Hubungkan Akun Google Anda'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Masuk dengan Google untuk membuat spreadsheet laporan kas otomatis (Ringkasan, Transaksi, dan Hutang Piutang), menyinkronkan data ke tab Google Sheets yang ada, serta mengimpor data transaksi.
                </p>
              </div>

              {(sheetsError || authError) && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium text-left flex items-start gap-2">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>{sheetsError || authError}</span>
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
              {/* Account Bar */}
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
                    onClick={fetchSpreadsheets}
                    disabled={isLoadingList}
                    className="neu-btn px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer hover:text-orange-600"
                  >
                    <RefreshCw size={12} className={isLoadingList ? 'animate-spin' : ''} />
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

              {/* Feedback Banners */}
              {successMessage && (
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 animate-fade-in">
                  <span className="flex items-center gap-2">
                    <Check size={15} className="shrink-0" />
                    <span>{successMessage}</span>
                  </span>
                  {lastCreatedUrl && (
                    <a
                      href={lastCreatedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 underline font-bold"
                    >
                      <span>Buka Spreadsheet</span>
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              )}

              {sheetsError && (
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <AlertTriangle size={15} className="shrink-0" />
                    <span>{sheetsError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={fetchSpreadsheets}
                    className="text-[11px] font-bold underline shrink-0 cursor-pointer"
                  >
                    Coba Lagi
                  </button>
                </div>
              )}

              {!selectedMeta ? (
                <>
                  {/* Create New Spreadsheet CTA + Search */}
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAction({
                          type: 'create-sheet',
                          title: `Laporan Keuangan Ident - ${todayStr}`,
                        })
                      }
                      className="neu-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Plus size={15} />
                      <span>Buat Spreadsheet Laporan Baru</span>
                    </button>

                    <div className="neu-sunken-sm px-3 py-2 rounded-xl flex items-center gap-2 flex-1">
                      <Search size={14} className="text-slate-400 shrink-0" />
                      <input
                        type="text"
                        placeholder="Cari Google Sheets Anda..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  {/* Spreadsheet List */}
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {isLoadingList ? (
                      <div className="space-y-2">
                        {[1, 2, 3].map((i) => (
                          <div
                            key={i}
                            className="neu-sunken-sm p-3.5 rounded-2xl animate-pulse flex items-center gap-3"
                          >
                            <div className="w-8 h-8 rounded-xl bg-slate-300/60 dark:bg-slate-700/60" />
                            <div className="space-y-1.5 flex-1">
                              <div className="h-3 w-48 rounded bg-slate-300/60 dark:bg-slate-700/60" />
                              <div className="h-2.5 w-28 rounded bg-slate-300/40 dark:bg-slate-700/40" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : spreadsheets.length === 0 ? (
                      <div className="neu-sunken-sm py-10 px-4 rounded-2xl text-center space-y-1.5">
                        <FileSpreadsheet size={24} className="mx-auto text-slate-400" />
                        <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                          Belum ada Google Sheets yang ditemukan
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Klik "Buat Spreadsheet Laporan Baru" untuk membuat laporan lengkap Keuangan Ident langsung di akun Google Anda.
                        </p>
                      </div>
                    ) : (
                      spreadsheets.map((item) => (
                        <div
                          key={item.id}
                          className="neu-flat p-3 rounded-2xl flex items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenSpreadsheet(item)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                          >
                            <div className="w-8 h-8 rounded-xl neu-convex flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                              <FileSpreadsheet size={15} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                                {item.name}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                Diubah: {formatDate(item.modifiedTime)}
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenSpreadsheet(item)}
                              className="neu-btn px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-orange-600 dark:text-orange-400 cursor-pointer"
                            >
                              Buka Tab
                            </button>
                            {item.webViewLink && (
                              <a
                                href={item.webViewLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-500 hover:text-orange-600"
                                title="Buka di Google Sheets"
                              >
                                <ExternalLink size={13} />
                              </a>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : (
                /* Selected Spreadsheet Tab & Live Values Viewer */
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMeta(null);
                        setSheetRows([]);
                      }}
                      className="neu-btn px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer hover:text-orange-600"
                    >
                      <ArrowLeft size={14} />
                      <span>Daftar Spreadsheet</span>
                    </button>

                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate max-w-[220px]">
                        {selectedMeta.title}
                      </span>
                      {selectedMeta.spreadsheetUrl && (
                        <a
                          href={selectedMeta.spreadsheetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-orange-500 shrink-0"
                          title="Buka di Google Sheets"
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Dynamic Sheet Tabs */}
                  {selectedMeta.sheets.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {selectedMeta.sheets.map((tab) => {
                        const isActive = tab.title === activeTabTitle;
                        return (
                          <button
                            key={tab.sheetId}
                            type="button"
                            onClick={() => handleSwitchSheetTab(tab.title)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                              isActive
                                ? 'neu-btn-primary'
                                : 'neu-btn text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <Table2 size={12} />
                            <span>{tab.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Sync & Import Actions for Selected Tab */}
                  {activeTabTitle && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPendingAction({
                            type: 'sync-sheet',
                            spreadsheetId: selectedMeta.spreadsheetId,
                            spreadsheetTitle: selectedMeta.title,
                            sheetTitle: activeTabTitle,
                          })
                        }
                        className="neu-btn p-2.5 rounded-xl text-xs font-bold text-orange-600 dark:text-orange-400 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <UploadCloud size={15} />
                        <span>Sinkronkan Transaksi ke Tab "{activeTabTitle}"</span>
                      </button>

                      <button
                        type="button"
                        onClick={handlePrepareImport}
                        disabled={sheetRows.length < 2}
                        className="neu-btn p-2.5 rounded-xl text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <DownloadCloud size={15} />
                        <span>Impor Transaksi dari Tab Ini</span>
                      </button>
                    </div>
                  )}

                  {/* Live Cells Preview Table */}
                  <div className="neu-sunken-sm rounded-2xl overflow-hidden">
                    {isLoadingSheet ? (
                      <div className="py-10 text-center text-xs text-slate-500 animate-pulse">
                        Memuat isi tab "{activeTabTitle}"...
                      </div>
                    ) : sheetRows.length === 0 ? (
                      <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                        Tab "{activeTabTitle}" masih kosong.
                      </div>
                    ) : (
                      <div className="overflow-x-auto max-h-60">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <tbody>
                            {sheetRows.slice(0, 30).map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className={
                                  rIdx === 0
                                    ? 'bg-orange-500/10 font-bold text-slate-800 dark:text-slate-100 border-b border-black/[0.06] dark:border-white/[0.08]'
                                    : 'border-b border-black/[0.04] dark:border-white/[0.04] text-slate-700 dark:text-slate-300'
                                }
                              >
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="py-2 px-3 whitespace-nowrap">
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="pt-2 text-center border-t border-black/[0.04] dark:border-white/[0.05]">
          <button
            type="button"
            onClick={() => !isExecuting && onClose()}
            className="text-xs text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
          >
            Tutup
          </button>
        </div>

        {/* Explicit Confirmation Dialog for Creating / Updating / Importing Sheets */}
        {pendingAction && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
            <div className="neu-flat p-5 rounded-3xl max-w-md w-full space-y-4 border border-orange-500/25">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl neu-convex flex items-center justify-center text-orange-500 shrink-0">
                  <ShieldAlert size={18} />
                </div>
                <div className="space-y-1.5 min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {pendingAction.type === 'create-sheet' && 'Konfirmasi Buat Google Sheets Baru'}
                    {pendingAction.type === 'sync-sheet' && 'Konfirmasi Perbarui Tab Google Sheets'}
                    {pendingAction.type === 'import-sheet' && 'Konfirmasi Impor Data Transaksi'}
                  </h4>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pendingAction.type === 'create-sheet' && (
                      <>
                        Buat spreadsheet baru di Google Sheets berisi 3 tab (<strong>Ringkasan</strong>,{' '}
                        <strong>Transaksi</strong> dengan {transactions.length} baris, dan{' '}
                        <strong>Hutang Piutang</strong> dengan {loans.length} catatan)?
                      </>
                    )}
                    {pendingAction.type === 'sync-sheet' && (
                      <>
                        Isi tab <strong>"{pendingAction.sheetTitle}"</strong> pada spreadsheet{' '}
                        <strong>"{pendingAction.spreadsheetTitle}"</strong> akan diganti/diperbarui dengan{' '}
                        <strong>{transactions.length} transaksi</strong> terbaru dari Keuangan Ident. Lanjutkan?
                      </>
                    )}
                    {pendingAction.type === 'import-sheet' && (
                      <>
                        Tambahkan <strong>{pendingAction.parsedRows.length} transaksi</strong> dari tab{' '}
                        <strong>"{pendingAction.sheetTitle}"</strong> ({pendingAction.spreadsheetTitle}) ke riwayat transaksi Keuangan Ident?
                      </>
                    )}
                  </p>

                  {pendingAction.type === 'create-sheet' && (
                    <div className="pt-1">
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Judul Spreadsheet
                      </label>
                      <div className="neu-sunken rounded-xl px-3 py-2">
                        <input
                          type="text"
                          value={pendingAction.title}
                          onChange={(e) =>
                            setPendingAction({
                              ...pendingAction,
                              title: e.target.value,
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
                  disabled={isExecuting}
                  onClick={() => setPendingAction(null)}
                  className="neu-btn flex-1 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isExecuting}
                  onClick={handleConfirmAction}
                  className="neu-btn-primary flex-1 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {isExecuting ? 'Memproses...' : 'Konfirmasi & Lanjutkan'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
