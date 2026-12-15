import React, { useMemo, useState } from 'react';
import {
  Wallet,
  Download,
  Search,
  Printer,
  Sun,
  Moon,
  ArrowUpDown,
  RotateCcw,
  Image as ImageIcon,
  X,
  Check,
  Inbox,
} from 'lucide-react';
import {
  Transaction,
  CategoryItem,
  Squad,
  Member,
  formatRupiah,
  formatShortDateIndo,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from '../types';

interface LaporanTablePageProps {
  transactions: Transaction[];
  categories: CategoryItem[];
  squads: Squad[];
  members: Member[];
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

type SortField = 'date' | 'amount' | 'type' | 'category';
type SortDirection = 'asc' | 'desc';

export const LaporanTablePage: React.FC<LaporanTablePageProps> = ({
  transactions,
  categories,
  squads,
  members,
  isDarkMode,
  toggleDarkMode,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'income'>('all');
  const [selectedSquad, setSelectedSquad] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [previewProofTx, setPreviewProofTx] = useState<Transaction | null>(null);
  const [csvDownloaded, setCsvDownloaded] = useState<boolean>(false);

  const allCategoryNames = useMemo(() => {
    return Array.from(
      new Set([
        ...(categories.length > 0
          ? categories.map((c) => c.name)
          : [
              ...EXPENSE_CATEGORIES.map((c) => c.name),
              ...INCOME_CATEGORIES.map((c) => c.name),
            ]),
        ...transactions.map((t) => t.category),
      ])
    );
  }, [categories, transactions]);

  const filteredTransactions = useMemo(() => {
    const filtered = transactions.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) return false;
      if (selectedSquad !== 'all') {
        if (tx.squadId !== selectedSquad && tx.squadName !== selectedSquad) {
          return false;
        }
      }
      if (selectedCategory !== 'all' && tx.category !== selectedCategory) return false;
      if (startDate && tx.date < startDate) return false;
      if (endDate && tx.date > endDate) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNote = tx.note.toLowerCase().includes(q);
        const matchCat =
          tx.category.toLowerCase().includes(q) ||
          Boolean(tx.customCategory?.toLowerCase().includes(q));
        const matchSquad = Boolean(tx.squadName?.toLowerCase().includes(q));
        const matchMember = Boolean(tx.memberName?.toLowerCase().includes(q));
        const matchAmount = tx.amount.toString().includes(q);
        if (!matchNote && !matchCat && !matchSquad && !matchMember && !matchAmount) {
          return false;
        }
      }
      return true;
    });

    return filtered.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'date') {
        cmp = a.date.localeCompare(b.date) || a.createdAt - b.createdAt;
      } else if (sortField === 'amount') {
        cmp = a.amount - b.amount;
      } else if (sortField === 'type') {
        cmp = a.type.localeCompare(b.type);
      } else if (sortField === 'category') {
        cmp = a.category.localeCompare(b.category);
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [
    transactions,
    filterType,
    selectedSquad,
    selectedCategory,
    startDate,
    endDate,
    searchQuery,
    sortField,
    sortDirection,
  ]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    filteredTransactions.forEach((tx) => {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    });
    return {
      income,
      expense,
      net: income - expense,
      count: filteredTransactions.length,
    };
  }, [filteredTransactions]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'date' || field === 'amount' ? 'desc' : 'asc');
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setFilterType('all');
    setSelectedSquad('all');
    setSelectedCategory('all');
    setStartDate('');
    setEndDate('');
  };

  const hasActiveFilter =
    Boolean(searchQuery) ||
    filterType !== 'all' ||
    selectedSquad !== 'all' ||
    selectedCategory !== 'all' ||
    Boolean(startDate) ||
    Boolean(endDate);

  const handleExportCSV = () => {
    const headers = [
      'No',
      'Tanggal',
      'Tipe',
      'Kategori',
      'Keterangan',
      'Regu / Tim',
      'Penanggung Jawab',
      'Nominal (Rp)',
      'Bukti Foto',
    ];
    const rows = filteredTransactions.map((t, index) => [
      index + 1,
      t.date,
      t.type === 'expense' ? 'Pengeluaran' : 'Pemasukan',
      t.category === 'Lainnya' && t.customCategory
        ? `"${t.category} (${t.customCategory.replace(/"/g, '""')})"`
        : `"${t.category.replace(/"/g, '""')}"`,
      `"${t.note.replace(/"/g, '""')}"`,
      `"${(t.squadName || '-').replace(/"/g, '""')}"`,
      `"${(t.memberName || '-').replace(/"/g, '""')}"`,
      t.amount,
      t.proofImage ? 'Ada' : '-',
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-tabel-keuangan-ident-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setCsvDownloaded(true);
    setTimeout(() => setCsvDownloaded(false), 2500);
  };

  return (
    <div className="min-h-screen pb-16 flex flex-col transition-colors selection:bg-orange-500/20">
      {/* Top Bar: 3 clean zones */}
      <header className="sticky top-0 z-30 px-4 md:px-8 py-3 backdrop-blur-md bg-white/70 dark:bg-slate-900/75 border-b border-black/[0.06] dark:border-white/[0.08] print:hidden">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <a
            href="/"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-black dark:text-white"
          >
            <div className="w-9 h-9 rounded-2xl neu-convex flex items-center justify-center text-orange-500 dark:text-orange-400">
              <Wallet size={18} className="stroke-[2.5]" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">
              Keuangan Ident
            </span>
          </a>

          <nav className="flex items-center gap-5 text-xs md:text-sm font-semibold text-slate-600 dark:text-slate-300">
            <a
              href="/"
              className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
            >
              Beranda
            </a>
            <a
              href="/dompet.html"
              className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0"
            >
              Dompet
            </a>
            <a
              href="/laporan.html"
              className="text-orange-600 dark:text-orange-400 underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Laporan Tabel
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="neu-btn w-9 h-9 rounded-2xl flex items-center justify-center text-slate-700 dark:text-amber-400 cursor-pointer"
              title={isDarkMode ? 'Mode Terang' : 'Mode Gelap'}
            >
              {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="neu-btn-primary px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {csvDownloaded ? (
                <>
                  <Check size={14} />
                  <span>CSV Tersimpan</span>
                </>
              ) : (
                <>
                  <Download size={14} />
                  <span>Unduh CSV</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto w-full px-4 md:px-8 pt-6 space-y-6 flex-1">
        {/* Page Heading + Print action */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
              Laporan Tabel Seluruh Transaksi
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Rekap lengkap pemasukan dan pengeluaran dalam format tabel siap cetak & ekspor · {members.length} personel terdaftar
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="neu-btn px-4 py-2 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-orange-600 flex items-center gap-1.5 cursor-pointer self-start sm:self-auto print:hidden whitespace-nowrap shrink-0"
          >
            <Printer size={14} className="text-orange-500" />
            <span>Cetak Laporan</span>
          </button>
        </div>

        {/* 4-column Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="neu-flat p-4 rounded-2xl">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Jumlah Baris Transaksi
            </div>
            <div className="text-xl font-extrabold font-mono text-slate-800 dark:text-slate-100 mt-1 tabular-nums">
              {totals.count}
            </div>
          </div>

          <div className="neu-flat p-4 rounded-2xl">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Pemasukan
            </div>
            <div className="text-xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              {formatRupiah(totals.income)}
            </div>
          </div>

          <div className="neu-flat p-4 rounded-2xl">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Pengeluaran
            </div>
            <div className="text-xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
              {formatRupiah(totals.expense)}
            </div>
          </div>

          <div className="neu-flat p-4 rounded-2xl">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Saldo Bersih
            </div>
            <div
              className={`text-xl font-extrabold font-mono mt-1 tabular-nums ${
                totals.net >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatRupiah(totals.net)}
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="neu-flat p-4 rounded-3xl space-y-3 print:hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            {/* Search */}
            <div className="md:col-span-4 neu-sunken-sm px-3 py-2 rounded-xl flex items-center gap-2">
              <Search size={14} className="text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Cari keterangan, kategori, regu, personel..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>

            {/* Type segmented control */}
            <div className="md:col-span-4 neu-sunken-sm p-1 rounded-xl flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => setFilterType('all')}
                className={`flex-1 py-1.5 font-semibold rounded-lg cursor-pointer transition-all whitespace-nowrap ${
                  filterType === 'all'
                    ? 'neu-btn text-orange-600 dark:text-orange-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setFilterType('expense')}
                className={`flex-1 py-1.5 font-semibold rounded-lg cursor-pointer transition-all whitespace-nowrap ${
                  filterType === 'expense'
                    ? 'neu-btn text-rose-600 dark:text-rose-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => setFilterType('income')}
                className={`flex-1 py-1.5 font-semibold rounded-lg cursor-pointer transition-all whitespace-nowrap ${
                  filterType === 'income'
                    ? 'neu-btn text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Pemasukan
              </button>
            </div>

            {/* Squad filter */}
            <div className="md:col-span-2 neu-sunken-sm px-3 py-2 rounded-xl">
              <select
                value={selectedSquad}
                onChange={(e) => setSelectedSquad(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="all" className="dark:bg-slate-900">
                  Semua Regu / Staf
                </option>
                {squads.map((sq) => (
                  <option key={sq.id} value={sq.id} className="dark:bg-slate-900">
                    {sq.name}
                  </option>
                ))}
                <option value="staf" className="dark:bg-slate-900">
                  Staf
                </option>
              </select>
            </div>

            {/* Category filter */}
            <div className="md:col-span-2 neu-sunken-sm px-3 py-2 rounded-xl">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="all" className="dark:bg-slate-900">
                  Semua Kategori
                </option>
                {allCategoryNames.map((cat) => (
                  <option key={cat} value={cat} className="dark:bg-slate-900">
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-black/[0.04] dark:border-white/[0.05]">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-medium">
                <span>Dari:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="neu-sunken-sm px-2.5 py-1.5 rounded-xl bg-transparent outline-none font-mono text-xs text-slate-800 dark:text-slate-100"
                />
              </label>

              <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-medium">
                <span>Sampai:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="neu-sunken-sm px-2.5 py-1.5 rounded-xl bg-transparent outline-none font-mono text-xs text-slate-800 dark:text-slate-100"
                />
              </label>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="neu-btn px-3 py-1.5 rounded-xl text-xs font-semibold text-orange-600 dark:text-orange-400 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Reset Filter</span>
              </button>
            )}
          </div>
        </div>

        {/* Full Transaction Table */}
        <div className="neu-flat rounded-3xl overflow-hidden">
          {filteredTransactions.length === 0 ? (
            <div className="py-16 px-4 text-center flex flex-col items-center justify-center space-y-2">
              <div className="w-14 h-14 rounded-2xl neu-convex flex items-center justify-center text-slate-400 mb-1">
                <Inbox size={26} />
              </div>
              <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Belum ada transaksi untuk ditampilkan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                {hasActiveFilter
                  ? 'Tidak ada transaksi yang sesuai dengan filter pencarian saat ini.'
                  : 'Catat transaksi pemasukan atau pengeluaran dari halaman utama agar muncul di tabel laporan ini.'}
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="neu-btn mt-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-orange-600 dark:text-orange-400 cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-black/[0.06] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.02] text-slate-600 dark:text-slate-300 font-bold">
                    <th className="py-3.5 px-4 w-12 text-center">No</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort('date')}
                        className="inline-flex items-center gap-1 hover:text-orange-600 cursor-pointer"
                      >
                        <span>Tanggal</span>
                        <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort('type')}
                        className="inline-flex items-center gap-1 hover:text-orange-600 cursor-pointer"
                      >
                        <span>Tipe</span>
                        <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort('category')}
                        className="inline-flex items-center gap-1 hover:text-orange-600 cursor-pointer"
                      >
                        <span>Kategori</span>
                        <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th className="py-3.5 px-4 min-w-[200px]">Keterangan</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Regu / Tim</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Penanggung Jawab</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort('amount')}
                        className="inline-flex items-center gap-1 hover:text-orange-600 cursor-pointer ml-auto"
                      >
                        <span>Nominal (Rp)</span>
                        <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th className="py-3.5 px-4 text-center whitespace-nowrap">Bukti</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.05]">
                  {filteredTransactions.map((tx, idx) => {
                    const isExpense = tx.type === 'expense';
                    const catDisplay =
                      tx.category === 'Lainnya' && tx.customCategory
                        ? `Lainnya (${tx.customCategory})`
                        : tx.category;
                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3 px-4 text-center font-mono text-slate-400 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                          <div>{formatShortDateIndo(tx.date)}</div>
                          <div className="text-[10px] text-slate-400">{tx.date}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`font-bold ${
                              isExpense
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {isExpense ? 'Pengeluaran' : 'Pemasukan'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {catDisplay}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-100">
                          {tx.note}
                        </td>
                        <td className="py-3 px-4 font-semibold text-orange-600 dark:text-orange-400 whitespace-nowrap">
                          {tx.squadName || '-'}
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {tx.memberName || '-'}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono font-bold whitespace-nowrap tabular-nums ${
                            isExpense
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isExpense ? '-' : '+'} {formatRupiah(tx.amount)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {tx.proofImage ? (
                            <button
                              type="button"
                              onClick={() => setPreviewProofTx(tx)}
                              className="neu-btn w-8 h-8 rounded-xl overflow-hidden inline-flex items-center justify-center border border-orange-500/30 cursor-pointer"
                              title="Lihat Foto Bukti"
                            >
                              <img
                                src={tx.proofImage}
                                alt={`Bukti ${tx.note}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.02] font-bold">
                    <td colSpan={7} className="py-3.5 px-4 text-right text-slate-700 dark:text-slate-200">
                      Total Selisih Kas ({totals.count} transaksi):
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono font-extrabold whitespace-nowrap tabular-nums ${
                        totals.net >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatRupiah(totals.net)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Proof Image Lightbox Modal */}
      {previewProofTx && previewProofTx.proofImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs animate-fade-in print:hidden"
          onClick={() => setPreviewProofTx(null)}
        >
          <div
            className="neu-flat p-5 rounded-3xl max-w-lg w-full space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <ImageIcon size={15} className="text-orange-500 shrink-0" />
                  <span className="truncate">Bukti: {previewProofTx.note}</span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatShortDateIndo(previewProofTx.date)} · {formatRupiah(previewProofTx.amount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewProofTx(null)}
                className="neu-btn w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-orange-500 cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>
            <div className="neu-sunken p-2 rounded-2xl overflow-hidden flex items-center justify-center bg-black/5 dark:bg-black/20">
              <img
                src={previewProofTx.proofImage}
                alt={`Bukti ${previewProofTx.note}`}
                className="max-h-[65vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      <footer className="mt-12 border-t border-black/[0.04] dark:border-white/[0.05] py-6 text-center text-xs text-slate-500 dark:text-slate-400 print:hidden">
        <p>Keuangan Ident · Laporan Tabel Transaksi</p>
      </footer>
    </div>
  );
};
