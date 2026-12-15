import React, { useState, useMemo } from 'react';
import {
  Wallet,
  Eye,
  Sun,
  Moon,
  LogIn,
  ArrowLeft,
  ArrowUpRight,
  ArrowDownRight,
  HandCoins,
  Users,
  Briefcase,
  Share2,
  Check,
  X,
  Lock,
  Table2,
} from 'lucide-react';
import {
  Transaction,
  LoanRecord,
  Squad,
  Member,
  CategoryItem,
  formatRupiah,
  formatDateIndo,
} from '../types';
import { ExpenseAnalytics } from './ExpenseAnalytics';
import { TransactionList } from './TransactionList';

interface PublicViewPageProps {
  transactions: Transaction[];
  loans: LoanRecord[];
  squads: Squad[];
  members: Member[];
  categories: CategoryItem[];
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  isAuthenticated: boolean;
  onExitPublicMode: () => void;
}

export const PublicViewPage: React.FC<PublicViewPageProps> = ({
  transactions,
  loans,
  squads,
  members,
  categories,
  isDarkMode,
  toggleDarkMode,
  isAuthenticated,
  onExitPublicMode,
}) => {
  const [selectedSquadFilter, setSelectedSquadFilter] = useState<string>('all');
  const [isLoanViewOpen, setIsLoanViewOpen] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const { totalIncome, totalExpense, netBalance, incomeCount, expenseCount } = useMemo(() => {
    let tIncome = 0;
    let tExpense = 0;
    let inCount = 0;
    let expCount = 0;

    transactions.forEach((tx) => {
      if (tx.type === 'expense') {
        tExpense += tx.amount;
        expCount += 1;
      } else {
        tIncome += tx.amount;
        inCount += 1;
      }
    });

    return {
      totalIncome: tIncome,
      totalExpense: tExpense,
      netBalance: tIncome - tExpense,
      incomeCount: inCount,
      expenseCount: expCount,
    };
  }, [transactions]);

  const { totalBorrowed, unpaidLoansCount } = useMemo(() => {
    const unpaidLent = loans
      .filter((l) => l.type === 'lent' && l.status === 'unpaid')
      .reduce((sum, curr) => sum + curr.amount, 0);
    const count = loans.filter((l) => l.status === 'unpaid').length;
    return { totalBorrowed: unpaidLent, unpaidLoansCount: count };
  }, [loans]);

  const anggotaMembers = useMemo(
    () => members.filter((m) => m.squadId !== 'staf' && m.memberType !== 'staf'),
    [members]
  );

  const stafMembers = useMemo(
    () => members.filter((m) => m.squadId === 'staf' || m.memberType === 'staf'),
    [members]
  );

  const squadSummaries = useMemo(() => {
    const list = squads.map((sq) => {
      const sqMembers = anggotaMembers.filter((m) => m.squadId === sq.id);
      const sqIds = new Set(sqMembers.map((m) => m.id));
      const sqTx = transactions.filter(
        (tx) =>
          tx.squadId === sq.id ||
          tx.squadName === sq.name ||
          (!tx.squadId && tx.memberId && sqIds.has(tx.memberId))
      );
      const expense = sqTx
        .filter((tx) => tx.type === 'expense')
        .reduce((s, c) => s + c.amount, 0);
      const income = sqTx
        .filter((tx) => tx.type === 'income')
        .reduce((s, c) => s + c.amount, 0);
      return {
        id: sq.id,
        name: sq.name,
        color: sq.color,
        memberCount: sqMembers.length,
        memberNames: sqMembers.map((m) => m.name),
        expense,
        income,
        txCount: sqTx.length,
        isStaf: false,
      };
    });

    const stafIds = new Set(stafMembers.map((s) => s.id));
    const stafTx = transactions.filter(
      (tx) =>
        tx.squadId === 'staf' ||
        tx.squadName === 'Staf' ||
        (tx.memberId && stafIds.has(tx.memberId))
    );
    list.push({
      id: 'staf',
      name: 'Staf',
      color: '#f97316',
      memberCount: stafMembers.length,
      memberNames: stafMembers.map((s) => s.name),
      expense: stafTx
        .filter((tx) => tx.type === 'expense')
        .reduce((s, c) => s + c.amount, 0),
      income: stafTx
        .filter((tx) => tx.type === 'income')
        .reduce((s, c) => s + c.amount, 0),
      txCount: stafTx.length,
      isStaf: true,
    });

    return list;
  }, [squads, anggotaMembers, stafMembers, transactions]);

  const handleCopyPublicLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('mode', 'publik');
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="min-h-screen pb-16 flex flex-col transition-colors selection:bg-orange-500/20">
      {/* Public Read-Only Header */}
      <header className="sticky top-0 z-30 px-4 md:px-8 py-3 backdrop-blur-md bg-white/70 dark:bg-slate-900/75 transition-colors border-b border-black/[0.06] dark:border-white/[0.08]">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Read-Only Badge */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl neu-convex flex items-center justify-center text-orange-500 dark:text-orange-400">
              <Wallet size={18} className="stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-base md:text-xl font-extrabold tracking-tight text-black dark:text-white flex flex-wrap items-center gap-2">
                <span>Keuangan Ident</span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-700 dark:text-orange-300 inline-flex items-center gap-1">
                  <Eye size={12} />
                  Halaman Publik · Hanya Lihat
                </span>
              </h1>
            </div>
          </div>

          {/* Public Header Actions */}
          <div className="flex items-center gap-2">
            <a
              href="/laporan.html"
              className="neu-btn px-3 py-2 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-orange-600 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Buka tabel seluruh transaksi"
            >
              <Table2 size={14} className="text-orange-500" />
              <span className="hidden sm:inline">Tabel Laporan</span>
            </a>

            <button
              type="button"
              onClick={handleCopyPublicLink}
              className="neu-btn px-3 py-2 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-orange-600 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Salin tautan halaman publik"
            >
              {copiedLink ? (
                <>
                  <Check size={14} className="text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Tautan Disalin</span>
                </>
              ) : (
                <>
                  <Share2 size={14} className="text-orange-500" />
                  <span className="hidden sm:inline">Salin Link Publik</span>
                </>
              )}
            </button>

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
              onClick={onExitPublicMode}
              className="neu-btn-primary px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {isAuthenticated ? (
                <>
                  <ArrowLeft size={14} />
                  <span>Kembali ke Admin</span>
                </>
              ) : (
                <>
                  <LogIn size={14} />
                  <span>Masuk Admin</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full px-4 md:px-8 pt-6 space-y-6 flex-1 animate-fade-in">
        {/* Read-Only Notice */}
        <div className="neu-sunken-sm px-4 py-3 rounded-2xl border border-orange-500/20 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
          <div className="w-8 h-8 rounded-xl neu-convex flex items-center justify-center text-orange-500 shrink-0">
            <Lock size={15} />
          </div>
          <div>
            <span className="font-bold text-slate-800 dark:text-slate-100">
              Mode Akses Publik (Hanya Baca)
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Anda dapat memantau ringkasan kas, grafik, rekap regu & staf, serta riwayat transaksi beserta foto bukti. Penambahan, pengeditan, dan penghapusan data dinonaktifkan di halaman ini.
            </p>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="neu-flat p-5 rounded-3xl relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Total Pemasukan
              </span>
              <div className="w-10 h-10 rounded-2xl neu-convex flex items-center justify-center text-emerald-500">
                <ArrowUpRight size={20} className="stroke-[2.5]" />
              </div>
            </div>
            <div className="text-2xl font-extrabold font-mono tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatRupiah(totalIncome)}
            </div>
            <div className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              {incomeCount} transaksi masuk
            </div>
          </div>

          <div className="neu-flat p-5 rounded-3xl relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Total Pengeluaran
              </span>
              <div className="w-10 h-10 rounded-2xl neu-convex flex items-center justify-center text-rose-500">
                <ArrowDownRight size={20} className="stroke-[2.5]" />
              </div>
            </div>
            <div className="text-2xl font-extrabold font-mono tracking-tight text-rose-600 dark:text-rose-400 tabular-nums">
              {formatRupiah(totalExpense)}
            </div>
            <div className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              {expenseCount} transaksi belanja
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsLoanViewOpen(true)}
            className="neu-flat p-5 rounded-3xl relative overflow-hidden text-left transition-all hover:translate-y-[-2px] cursor-pointer"
            title="Klik untuk melihat daftar pinjaman (hanya lihat)"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Dipinjam
              </span>
              <div className="w-10 h-10 rounded-2xl neu-convex flex items-center justify-center text-orange-500">
                <HandCoins size={20} className="stroke-[2.5]" />
              </div>
            </div>
            <div className="text-2xl font-extrabold font-mono tracking-tight text-orange-600 dark:text-orange-400 tabular-nums">
              {formatRupiah(totalBorrowed)}
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{unpaidLoansCount} belum lunas</span>
              <span className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                Lihat Rincian →
              </span>
            </div>
          </button>

          <div className="neu-flat p-5 rounded-3xl relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Sisa Saldo
              </span>
              <div className="w-10 h-10 rounded-2xl neu-convex flex items-center justify-center text-orange-500 dark:text-orange-400">
                <Wallet size={20} className="stroke-[2.5]" />
              </div>
            </div>
            <div
              className={`text-2xl font-extrabold font-mono tracking-tight tabular-nums ${
                netBalance >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatRupiah(netBalance)}
            </div>
            <div className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              {netBalance >= 0 ? 'Saldo Positif' : 'Defisit Saldo'} · Kas Tersedia
            </div>
          </div>
        </div>

        {/* Chart Analitik */}
        <ExpenseAnalytics transactions={transactions} categories={categories} />

        {/* Rekap Regu & Staf (Hanya Lihat) */}
        <div className="neu-flat p-5 md:p-6 rounded-3xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                Rekap Keuangan Regu & Staf
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Klik kartu regu atau staf untuk memfilter riwayat transaksi di bawah
              </p>
            </div>
            {selectedSquadFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedSquadFilter('all')}
                className="neu-btn px-3 py-1.5 rounded-xl text-xs font-semibold text-orange-600 dark:text-orange-400 cursor-pointer"
              >
                Tampilkan Semua Regu
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {squadSummaries.map((item) => {
              const isSelected = selectedSquadFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setSelectedSquadFilter(isSelected ? 'all' : item.id)
                  }
                  className={`neu-flat p-4 rounded-2xl text-left space-y-2.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'ring-2 ring-orange-500/60'
                      : 'hover:translate-y-[-2px]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: item.color || '#f97316' }}
                      >
                        {item.isStaf ? <Briefcase size={15} /> : <Users size={15} />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {item.memberCount} Orang · {item.txCount} tx
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.memberNames.join(', ') || '-'}
                  </div>

                  <div className="pt-1.5 border-t border-black/[0.04] dark:border-white/[0.05] space-y-1 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Pengeluaran</span>
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                        {formatRupiah(item.expense)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Pemasukan</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(item.income)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Catatan Hutang & Pinjaman (Hanya Lihat) */}
        <div className="neu-flat p-5 md:p-6 rounded-3xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <HandCoins size={17} className="text-orange-500" />
                <span>Catatan Hutang & Pinjaman (Hanya Lihat)</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daftar piutang dan hutang aktif saat ini
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-orange-600 dark:text-orange-400">
              {loans.length} catatan · {unpaidLoansCount} belum lunas
            </span>
          </div>

          {loans.length === 0 ? (
            <div className="neu-sunken-sm p-6 rounded-2xl text-center text-xs text-slate-500 dark:text-slate-400">
              Tidak ada catatan hutang atau pinjaman saat ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {loans.map((loan) => {
                const isUnpaid = loan.status === 'unpaid';
                const isLent = loan.type === 'lent';
                return (
                  <div
                    key={loan.id}
                    className={`neu-flat p-3.5 rounded-2xl flex items-center justify-between gap-3 ${
                      !isUnpaid ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                          {loan.personName}
                        </span>
                        <span
                          className={`text-[10px] font-semibold ${
                            isUnpaid
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          · {isUnpaid ? 'Belum Lunas' : 'Lunas'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {isLent ? 'Dipinjamkan' : 'Meminjam'} · {loan.note} · {formatDateIndo(loan.date)}
                      </div>
                    </div>
                    <div
                      className={`font-mono font-bold text-xs md:text-sm tabular-nums shrink-0 ${
                        isLent
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatRupiah(loan.amount)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Read-Only Transaction List (Zero Add/Edit/Delete controls) */}
        <TransactionList
          transactions={transactions}
          categories={categories}
          squads={squads}
          members={members}
          initialSquadFilter={selectedSquadFilter}
          readOnly={true}
        />
      </main>

      {/* Read-Only Loan View Modal */}
      {isLoanViewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs animate-fade-in"
          onClick={() => setIsLoanViewOpen(false)}
        >
          <div
            className="neu-flat p-5 md:p-6 rounded-3xl max-w-lg w-full relative max-h-[85vh] flex flex-col space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-black/[0.04] dark:border-white/[0.05]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl neu-convex flex items-center justify-center text-orange-500">
                  <HandCoins size={17} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                    Catatan Pinjaman (Hanya Lihat)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Daftar rincian uang dipinjamkan & utang
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLoanViewOpen(false)}
                className="neu-btn w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-orange-500 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-80">
              {loans.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  Belum ada catatan pinjaman tersimpan.
                </div>
              ) : (
                loans.map((loan) => {
                  const isUnpaid = loan.status === 'unpaid';
                  const isLent = loan.type === 'lent';
                  return (
                    <div
                      key={loan.id}
                      className={`neu-flat p-3 rounded-2xl flex items-center justify-between gap-3 ${
                        !isUnpaid ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {loan.personName}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                              isUnpaid
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {isUnpaid ? 'Belum Lunas' : 'Lunas'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {isLent ? 'Dipinjamkan' : 'Meminjam'} · {loan.note} · {formatDateIndo(loan.date)}
                        </div>
                      </div>
                      <div
                        className={`font-mono font-bold text-xs md:text-sm tabular-nums shrink-0 ${
                          isLent
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatRupiah(loan.amount)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <footer className="mt-12 border-t border-black/[0.04] dark:border-white/[0.05] py-6 text-center text-xs text-slate-500 dark:text-slate-400">
        <p>Keuangan Ident · Halaman Publik (Hanya Lihat)</p>
      </footer>
    </div>
  );
};
