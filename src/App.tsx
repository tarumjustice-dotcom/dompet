/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { HomeDashboard } from './components/HomeDashboard';
import { TransactionForm } from './components/TransactionForm';
import { ExpenseAnalytics } from './components/ExpenseAnalytics';
import { TransactionList } from './components/TransactionList';
import { MembersPage } from './components/MembersPage';
import { ExportModal } from './components/ExportModal';
import { LoanModal } from './components/LoanModal';
import { CategoryModal } from './components/CategoryModal';
import { GmailConfirmModal } from './components/GmailConfirmModal';
import { GoogleDriveModal } from './components/GoogleDriveModal';
import { GoogleSheetsModal } from './components/GoogleSheetsModal';
import { GoogleCalendarModal } from './components/GoogleCalendarModal';
import { PublicViewPage } from './components/PublicViewPage';
import { Transaction, LoanRecord, Squad, Member, CategoryItem } from './types';
import { KeuanganIdentBackupPayload } from './services/drive';
import {
  getInitialTransactions,
  DEFAULT_LOANS,
  DEFAULT_SQUADS,
  DEFAULT_MEMBERS,
  DEFAULT_CATEGORIES,
} from './data/initialData';
import {
  initAuth,
  googleSignIn,
  logoutGoogle,
  sendExpenseNoteToGmail,
  GMAIL_RECIPIENT,
} from './services/gmail';
import { ArrowLeft } from 'lucide-react';
import { LoginPage } from './components/LoginPage';

const STORAGE_KEYS = {
  TRANSACTIONS: 'kupit_transactions_v1',
  CATEGORIES: 'kupit_categories_v1',
  THEME: 'kupit_theme_v1',
  LOANS: 'kupit_loans_v1',
  SQUADS: 'kupit_squads_v1',
  MEMBERS: 'kupit_members_v3',
  AUTH: 'kupit_auth_v1',
  CLEARED_TX_LOANS: 'kupit_cleared_tx_loans_v1',
};

function ensureCleanInitialTxLoans() {
  if (localStorage.getItem(STORAGE_KEYS.CLEARED_TX_LOANS) !== 'true') {
    localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEYS.LOANS);
    localStorage.setItem(STORAGE_KEYS.CLEARED_TX_LOANS, 'true');
  }
}

export default function App() {
  // Public Read-Only Mode (?mode=publik or #publik)
  const [isPublicMode, setIsPublicMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'publik' || window.location.hash === '#publik';
  });

  const enterPublicMode = () => {
    setIsPublicMode(true);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('mode', 'publik');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors
    }
  };

  const exitPublicMode = () => {
    setIsPublicMode(false);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('mode');
      if (url.hash === '#publik') url.hash = '';
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors
    }
  };

  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEYS.AUTH) === 'true';
  });

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    localStorage.setItem(STORAGE_KEYS.AUTH, 'true');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem(STORAGE_KEYS.AUTH);
  };

  // Navigation tab state ('home' | 'transactions' | 'members')
  const [activeTab, setActiveTab] = useState<'home' | 'transactions' | 'members'>('home');
  const [initialSquadFilter, setInitialSquadFilter] = useState<string>('all');
  const [initialMemberFilter, setInitialMemberFilter] = useState<string>('all');

  // Theme state
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved) return saved === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Sync dark class on document element
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem(STORAGE_KEYS.THEME, 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem(STORAGE_KEYS.THEME, 'light');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode((prev) => !prev);

  // Squads (Regu) state
  const [squads, setSquads] = useState<Squad[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SQUADS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_SQUADS;
  });

  // Members state (Anggota & Staf per Regu)
  const [members, setMembers] = useState<Member[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MEMBERS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_MEMBERS;
  });

  // Transactions state (cleared cleanly on reset)
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    ensureCleanInitialTxLoans();
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return getInitialTransactions();
  });

  // Loans state (cleared cleanly on reset)
  const [loans, setLoans] = useState<LoanRecord[]>(() => {
    ensureCleanInitialTxLoans();
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOANS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_LOANS;
  });

  // Categories state
  const [categories, setCategories] = useState<CategoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_CATEGORIES;
  });

  // Persist squads & members
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SQUADS, JSON.stringify(squads));
  }, [squads]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));
  }, [members]);

  // Persist transactions
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }, [transactions]);

  // Persist loans
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(loans));
  }, [loans]);

  // Persist categories
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  }, [categories]);

  // Modals & Editing states
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isLoanModalOpen, setIsLoanModalOpen] = useState<boolean>(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);
  const [isDriveModalOpen, setIsDriveModalOpen] = useState<boolean>(false);
  const [isSheetsModalOpen, setIsSheetsModalOpen] = useState<boolean>(false);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState<boolean>(false);

  // Gmail Workspace Auth & Auto-send Expense Confirmation State
  const [gmailConnected, setGmailConnected] = useState<boolean>(false);
  const [gmailUserEmail, setGmailUserEmail] = useState<string | null>(null);
  const [isGmailAuthenticating, setIsGmailAuthenticating] = useState<boolean>(false);
  const [pendingEmailTx, setPendingEmailTx] = useState<Omit<Transaction, 'id' | 'createdAt'> | null>(null);
  const [isSendingGmail, setIsSendingGmail] = useState<boolean>(false);
  const [gmailSendStatus, setGmailSendStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [gmailSendError, setGmailSendError] = useState<string>('');

  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setGmailConnected(true);
        setGmailUserEmail(user.email || user.displayName || null);
      },
      () => {
        setGmailConnected(false);
        setGmailUserEmail(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    setIsGmailAuthenticating(true);
    setGmailSendError('');
    try {
      const result = await googleSignIn();
      setGmailConnected(true);
      setGmailUserEmail(result.user.email || result.user.displayName || null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal menghubungkan akun Google untuk Gmail.';
      setGmailSendError(message);
    } finally {
      setIsGmailAuthenticating(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await logoutGoogle();
    setGmailConnected(false);
    setGmailUserEmail(null);
  };

  const handleExpenseCreatedForEmail = (txData: Omit<Transaction, 'id' | 'createdAt'>) => {
    setPendingEmailTx(txData);
    setGmailSendStatus('idle');
    setGmailSendError('');
  };

  const handleConfirmSendGmail = async () => {
    if (!pendingEmailTx) return;
    setIsSendingGmail(true);
    setGmailSendError('');
    try {
      await sendExpenseNoteToGmail(pendingEmailTx, GMAIL_RECIPIENT);
      setGmailSendStatus('success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim email.';
      if (msg === 'SESI_GMAIL_KOSONG' || msg === 'SESI_GMAIL_KEDALUWARSA') {
        setGmailConnected(false);
        setGmailSendError('Sesi Google Anda berakhir. Silakan Sign in with Google kembali untuk mengirim email.');
      } else {
        setGmailSendError(msg);
      }
      setGmailSendStatus('error');
    } finally {
      setIsSendingGmail(false);
    }
  };

  const handleCloseGmailModal = () => {
    if (isSendingGmail) return;
    setPendingEmailTx(null);
    setGmailSendStatus('idle');
    setGmailSendError('');
  };

  // Financial calculations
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

  // Dipinjam calculations
  const { totalBorrowed, unpaidLoansCount } = useMemo(() => {
    const unpaidLent = loans
      .filter((l) => l.type === 'lent' && l.status === 'unpaid')
      .reduce((sum, curr) => sum + curr.amount, 0);

    const count = loans.filter((l) => l.status === 'unpaid').length;
    return { totalBorrowed: unpaidLent, unpaidLoansCount: count };
  }, [loans]);

  // Squad (Regu) Handlers
  const handleAddSquad = (squadData: Omit<Squad, 'id' | 'createdAt'>) => {
    const newSquad: Squad = {
      ...squadData,
      id: `squad-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: Date.now(),
    };
    setSquads((prev) => [...prev, newSquad]);
  };

  const handleEditSquad = (id: string, squadData: Partial<Squad>) => {
    setSquads((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...squadData } : s))
    );
  };

  const handleDeleteSquad = (id: string) => {
    setSquads((prev) => prev.filter((s) => s.id !== id));
    setMembers((prev) => prev.filter((m) => m.squadId !== id));
  };

  // Member Handlers
  const handleAddMember = (memberData: Omit<Member, 'id' | 'createdAt'>) => {
    const newMember: Member = {
      ...memberData,
      id: `mem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: Date.now(),
    };
    setMembers((prev) => [...prev, newMember]);
  };

  const handleEditMember = (id: string, memberData: Partial<Member>) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...memberData } : m))
    );
  };

  const handleDeleteMember = (id: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== id));
  };

  // Transaction Handlers
  const handleSaveTransaction = (txData: Omit<Transaction, 'id' | 'createdAt'>) => {
    if (editingTransaction) {
      setTransactions((prev) =>
        prev.map((item) =>
          item.id === editingTransaction.id
            ? { ...item, ...txData }
            : item
        )
      );
      setEditingTransaction(null);
    } else {
      const newTx: Transaction = {
        ...txData,
        id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        createdAt: Date.now(),
      };
      setTransactions((prev) => [newTx, ...prev]);
    }
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((item) => item.id !== id));
    if (editingTransaction?.id === id) {
      setEditingTransaction(null);
    }
  };

  const handleRestoreDefaults = () => {
    const initial = getInitialTransactions();
    setTransactions(initial);
    setLoans(DEFAULT_LOANS);
    setSquads(DEFAULT_SQUADS);
    setMembers(DEFAULT_MEMBERS);
    setCategories(DEFAULT_CATEGORIES);
  };

  const handleClearAll = () => {
    setTransactions([]);
    setLoans([]);
    setEditingTransaction(null);
  };

  const handleRestoreFromDriveBackup = (payload: KeuanganIdentBackupPayload) => {
    if (Array.isArray(payload.transactions)) {
      setTransactions(payload.transactions);
    }
    if (Array.isArray(payload.loans)) {
      setLoans(payload.loans);
    }
    if (Array.isArray(payload.squads) && payload.squads.length > 0) {
      setSquads(payload.squads);
    }
    if (Array.isArray(payload.members) && payload.members.length > 0) {
      setMembers(payload.members);
    }
    if (Array.isArray(payload.categories) && payload.categories.length > 0) {
      setCategories(payload.categories);
    }
    setEditingTransaction(null);
  };

  const handleImportFromSheets = (imported: Omit<Transaction, 'id' | 'createdAt'>[]) => {
    const baseTime = Date.now();
    const newRecords: Transaction[] = imported.map((item, idx) => ({
      ...item,
      id: `tx-sheet-${baseTime}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: baseTime + idx,
    }));
    setTransactions((prev) => [...newRecords, ...prev]);
  };

  // Category Handlers
  const handleAddCategory = (categoryData: Omit<CategoryItem, 'id'>) => {
    const newCat: CategoryItem = {
      ...categoryData,
      id: `cat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    };
    setCategories((prev) => [...prev, newCat]);
  };

  const handleEditCategory = (id: string, updates: Partial<CategoryItem>) => {
    const existing = categories.find((c) => c.id === id);
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
    if (existing && updates.name && updates.name !== existing.name) {
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.type === existing.type && tx.category === existing.name
            ? { ...tx, category: updates.name! }
            : tx
        )
      );
    }
  };

  const handleDeleteCategory = (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const handleResetDefaultCategories = () => {
    setCategories(DEFAULT_CATEGORIES);
  };

  // Loan Handlers
  const handleAddLoan = (loanData: Omit<LoanRecord, 'id' | 'createdAt'>) => {
    const newLoan: LoanRecord = {
      ...loanData,
      id: `loan-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: Date.now(),
    };
    setLoans((prev) => [newLoan, ...prev]);
  };

  const handleToggleLoanStatus = (id: string) => {
    setLoans((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status: l.status === 'unpaid' ? 'paid' : 'unpaid' } : l))
    );
  };

  const handleDeleteLoan = (id: string) => {
    setLoans((prev) => prev.filter((l) => l.id !== id));
  };

  // Dedicated Public Read-Only Mode (accessible without login or by admin preview)
  if (isPublicMode) {
    return (
      <PublicViewPage
        transactions={transactions}
        loans={loans}
        squads={squads}
        members={members}
        categories={categories}
        isDarkMode={isDarkMode}
        toggleDarkMode={toggleDarkMode}
        isAuthenticated={isAuthenticated}
        onExitPublicMode={exitPublicMode}
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        onOpenPublicPage={enterPublicMode}
        isDarkMode={isDarkMode}
        toggleDarkMode={toggleDarkMode}
      />
    );
  }

  return (
    <div className="min-h-screen pb-16 flex flex-col transition-colors selection:bg-orange-500/20">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDarkMode={isDarkMode}
        toggleDarkMode={toggleDarkMode}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onOpenLoanModal={() => setIsLoanModalOpen(true)}
        onOpenCategoryModal={() => setIsCategoryModalOpen(true)}
        onOpenDriveModal={() => setIsDriveModalOpen(true)}
        onOpenSheetsModal={() => setIsSheetsModalOpen(true)}
        onOpenCalendarModal={() => setIsCalendarModalOpen(true)}
        onLogout={handleLogout}
        unpaidLoansCount={unpaidLoansCount}
        gmailConnected={gmailConnected}
        gmailUserEmail={gmailUserEmail}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
      />

      <main className="max-w-6xl mx-auto w-full px-4 md:px-8 pt-6 space-y-6 flex-1">
        {/* TAB 1: Halaman Paling Awal (Home Dashboard) */}
        {activeTab === 'home' && (
          <HomeDashboard
            totalIncome={totalIncome}
            totalExpense={totalExpense}
            totalBorrowed={totalBorrowed}
            netBalance={netBalance}
            incomeCount={incomeCount}
            expenseCount={expenseCount}
            unpaidLoansCount={unpaidLoansCount}
            recentTransactions={transactions}
            categories={categories}
            onOpenLoanModal={() => setIsLoanModalOpen(true)}
          />
        )}

        {/* TAB 2: Halaman Transaksi (Form Input Pengeluaran & Pemasukan + Riwayat) */}
        {activeTab === 'transactions' && (
          <div className="space-y-6 animate-fade-in">
            {/* Context breadcrumb & Back button */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => setActiveTab('home')}
                className="neu-btn px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer hover:text-orange-600"
              >
                <ArrowLeft size={14} />
                <span>Kembali ke Beranda</span>
              </button>

              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Pencatatan & Riwayat Transaksi
              </div>
            </div>

            {/* 2-Column Split: Neumorphic Transaction Form (Left/Top) & Transaction List (Right/Bottom) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: 3D Form Card with Regu & Member Responsible Selectors */}
              <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-6">
                <TransactionForm
                  onSave={handleSaveTransaction}
                  editingTransaction={editingTransaction}
                  onCancelEdit={() => setEditingTransaction(null)}
                  categories={categories}
                  squads={squads}
                  members={members}
                  transactions={transactions}
                  onOpenAddMember={() => setActiveTab('members')}
                  onOpenCategoryModal={() => setIsCategoryModalOpen(true)}
                  gmailConnected={gmailConnected}
                  gmailUserEmail={gmailUserEmail}
                  isGmailAuthenticating={isGmailAuthenticating}
                  onGoogleSignIn={handleGoogleSignIn}
                  onExpenseCreated={handleExpenseCreatedForEmail}
                />
              </div>

              {/* Right Column: Transaction List with Custom Date Range Filter, Regu Filter, and Member Filter */}
              <div className="lg:col-span-7 space-y-6">
                <TransactionList
                  transactions={transactions}
                  categories={categories}
                  squads={squads}
                  members={members}
                  initialSquadFilter={initialSquadFilter}
                  initialMemberFilter={initialMemberFilter}
                  onEdit={(tx) => {
                    setEditingTransaction(tx);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onDelete={handleDeleteTransaction}
                />
              </div>
            </div>

            {/* Analytics Section: 7-Day Spending Trend & Category Distribution */}
            <div className="pt-2">
              <ExpenseAnalytics transactions={transactions} categories={categories} />
            </div>
          </div>
        )}

        {/* TAB 3: Halaman Regu (3 Regu, masing-masing 3 Anggota & 2 Staf) */}
        {activeTab === 'members' && (
          <MembersPage
            squads={squads}
            members={members}
            transactions={transactions}
            onAddSquad={handleAddSquad}
            onEditSquad={handleEditSquad}
            onDeleteSquad={handleDeleteSquad}
            onAddMember={handleAddMember}
            onEditMember={handleEditMember}
            onDeleteMember={handleDeleteMember}
            onSelectSquadFilter={(squadId) => {
              setInitialSquadFilter(squadId);
              setInitialMemberFilter('all');
              setActiveTab('transactions');
            }}
            onSelectMemberFilter={(memberName, squadId) => {
              setInitialSquadFilter(squadId || 'all');
              setInitialMemberFilter(memberName);
              setActiveTab('transactions');
            }}
          />
        )}
      </main>

      {/* Modals */}
      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        transactions={transactions}
        onAddCategory={handleAddCategory}
        onEditCategory={handleEditCategory}
        onDeleteCategory={handleDeleteCategory}
        onResetDefaults={handleResetDefaultCategories}
      />

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        transactions={transactions}
        onRestoreDefaults={handleRestoreDefaults}
        onClearAll={handleClearAll}
        onOpenDriveModal={() => setIsDriveModalOpen(true)}
        onOpenSheetsModal={() => setIsSheetsModalOpen(true)}
      />

      <LoanModal
        isOpen={isLoanModalOpen}
        onClose={() => setIsLoanModalOpen(false)}
        loans={loans}
        members={members}
        squads={squads}
        onAddLoan={handleAddLoan}
        onToggleStatus={handleToggleLoanStatus}
        onDeleteLoan={handleDeleteLoan}
      />

      <GmailConfirmModal
        isOpen={Boolean(pendingEmailTx)}
        transaction={pendingEmailTx}
        gmailConnected={gmailConnected}
        gmailUserEmail={gmailUserEmail}
        isAuthenticating={isGmailAuthenticating}
        isSending={isSendingGmail}
        sendStatus={gmailSendStatus}
        sendError={gmailSendError}
        onGoogleSignIn={handleGoogleSignIn}
        onConfirmSend={handleConfirmSendGmail}
        onClose={handleCloseGmailModal}
      />

      <GoogleDriveModal
        isOpen={isDriveModalOpen}
        onClose={() => setIsDriveModalOpen(false)}
        googleConnected={gmailConnected}
        googleUserEmail={gmailUserEmail}
        isAuthenticating={isGmailAuthenticating}
        authError={gmailSendError}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        transactions={transactions}
        loans={loans}
        squads={squads}
        members={members}
        categories={categories}
        onRestoreBackupData={handleRestoreFromDriveBackup}
      />

      <GoogleSheetsModal
        isOpen={isSheetsModalOpen}
        onClose={() => setIsSheetsModalOpen(false)}
        googleConnected={gmailConnected}
        googleUserEmail={gmailUserEmail}
        isAuthenticating={isGmailAuthenticating}
        authError={gmailSendError}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        transactions={transactions}
        loans={loans}
        onImportTransactions={handleImportFromSheets}
      />

      <GoogleCalendarModal
        isOpen={isCalendarModalOpen}
        onClose={() => setIsCalendarModalOpen(false)}
        googleConnected={gmailConnected}
        googleUserEmail={gmailUserEmail}
        isAuthenticating={isGmailAuthenticating}
        authError={gmailSendError}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        loans={loans}
      />

      {/* Footer */}
      <footer className="mt-12 border-t border-black/[0.04] dark:border-white/[0.05] py-6 text-center text-xs text-slate-500 dark:text-slate-400">
        <p>@NVY25 - 2026</p>
      </footer>
    </div>
  );
}
