import React, { useState, useEffect, useRef } from 'react';
import {
  Sun,
  Moon,
  Download,
  Wallet,
  LayoutDashboard,
  ReceiptText,
  HandCoins,
  Users,
  LogOut,
  Menu,
  X,
  Tag,
  Mail,
  HardDrive,
  FileSpreadsheet,
  Calendar,
} from 'lucide-react';

interface HeaderProps {
  activeTab: 'home' | 'transactions' | 'members';
  setActiveTab: (tab: 'home' | 'transactions' | 'members') => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  onOpenExportModal: () => void;
  onOpenLoanModal: () => void;
  onOpenCategoryModal: () => void;
  onOpenDriveModal?: () => void;
  onOpenSheetsModal?: () => void;
  onOpenCalendarModal?: () => void;
  onLogout?: () => void;
  unpaidLoansCount?: number;
  gmailConnected?: boolean;
  gmailUserEmail?: string | null;
  onGoogleSignIn?: () => void;
  onGoogleSignOut?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  isDarkMode,
  toggleDarkMode,
  onOpenExportModal,
  onOpenLoanModal,
  onOpenCategoryModal,
  onOpenDriveModal,
  onOpenSheetsModal,
  onOpenCalendarModal,
  onLogout,
  unpaidLoansCount = 0,
  gmailConnected = false,
  gmailUserEmail = null,
  onGoogleSignIn,
  onGoogleSignOut,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleNavigate = (tab: 'home' | 'transactions' | 'members') => {
    setActiveTab(tab);
    setIsMenuOpen(false);
  };

  const handleAction = (fn: () => void) => {
    setIsMenuOpen(false);
    fn();
  };

  const activeTabLabel =
    activeTab === 'home' ? 'Beranda' : activeTab === 'transactions' ? 'Transaksi' : 'Regu';

  return (
    <header className="sticky top-0 z-30 px-4 md:px-8 py-3 backdrop-blur-md bg-white/70 dark:bg-slate-900/75 transition-colors border-b border-black/[0.06] dark:border-white/[0.08]">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-2xl neu-convex flex items-center justify-center text-orange-500 dark:text-orange-400">
            <Wallet size={18} className="stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-extrabold tracking-tight text-black dark:text-white flex items-center gap-2">
              Keuangan Ident
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-700 dark:text-orange-300">
                {activeTabLabel}
              </span>
            </h1>
          </div>
        </div>

        {/* Single Burger Menu Button (Kanan Atas) */}
        <div className="relative shrink-0" ref={menuContainerRef}>
          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            className={`neu-btn w-10 h-10 rounded-2xl flex items-center justify-center transition-all cursor-pointer relative ${
              isMenuOpen
                ? 'text-orange-600 dark:text-orange-400'
                : 'text-orange-500 dark:text-orange-400 hover:text-orange-600 dark:hover:text-orange-300'
            }`}
            aria-label="Menu Utama"
            aria-expanded={isMenuOpen}
            title="Buka Menu"
          >
            {isMenuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>

          {/* Dropdown Burger Menu */}
          {isMenuOpen && (
            <div className="absolute right-0 mt-3 w-64 neu-flat p-3 rounded-3xl shadow-2xl border border-black/[0.05] dark:border-white/[0.08] z-50 space-y-3 animate-fade-in">
              {/* Section 1: Navigasi */}
              <div className="space-y-1">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Navigasi
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate('home')}
                  className={`w-full px-3 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2.5 transition-all cursor-pointer ${
                    activeTab === 'home'
                      ? 'neu-btn text-orange-600 dark:text-orange-400'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <LayoutDashboard size={16} />
                  <span>Beranda</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleNavigate('transactions')}
                  className={`w-full px-3 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2.5 transition-all cursor-pointer ${
                    activeTab === 'transactions'
                      ? 'neu-btn text-orange-600 dark:text-orange-400'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <ReceiptText size={16} />
                  <span>Transaksi</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(onOpenLoanModal)}
                  className="w-full px-3 py-2.5 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <HandCoins size={16} className="text-orange-500" />
                    <span>Dipinjam</span>
                  </span>
                  {unpaidLoansCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/15 text-orange-600 dark:text-orange-400">
                      {unpaidLoansCount}
                    </span>
                  )}
                </button>
              </div>

              <div className="border-t border-black/[0.05] dark:border-white/[0.06]" />

              {/* Section 2: Alat & Pengaturan */}
              <div className="space-y-1">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Alat & Pengaturan
                </div>

                <button
                  type="button"
                  onClick={() => handleNavigate('members')}
                  className={`w-full px-3 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer ${
                    activeTab === 'members'
                      ? 'neu-btn text-orange-600 dark:text-orange-400 font-bold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <Users size={16} className="text-orange-500" />
                  <span>Regu & Staf</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(onOpenCategoryModal)}
                  className="w-full px-3 py-2.5 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Tag size={16} className="text-orange-500" />
                  <span>Kelola Kategori</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(onOpenExportModal)}
                  className="w-full px-3 py-2.5 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Download size={16} className="text-orange-500" />
                  <span>Ekspor & Cadangan</span>
                </button>

                {onOpenDriveModal && (
                  <button
                    type="button"
                    onClick={() => handleAction(onOpenDriveModal)}
                    className="w-full px-3 py-2.5 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <HardDrive size={16} className="text-orange-500" />
                      <span>Google Drive</span>
                    </span>
                    {gmailConnected && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        Aktif
                      </span>
                    )}
                  </button>
                )}

                {onOpenSheetsModal && (
                  <button
                    type="button"
                    onClick={() => handleAction(onOpenSheetsModal)}
                    className="w-full px-3 py-2.5 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <FileSpreadsheet size={16} className="text-emerald-600 dark:text-emerald-400" />
                      <span>Google Sheets</span>
                    </span>
                    {gmailConnected && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        Aktif
                      </span>
                    )}
                  </button>
                )}

                {onOpenCalendarModal && (
                  <button
                    type="button"
                    onClick={() => handleAction(onOpenCalendarModal)}
                    className="w-full px-3 py-2.5 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Calendar size={16} className="text-orange-500" />
                      <span>Google Calendar</span>
                    </span>
                    {gmailConnected && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        Aktif
                      </span>
                    )}
                  </button>
                )}

                {onGoogleSignIn && !gmailConnected && (
                  <button
                    type="button"
                    onClick={() => handleAction(onGoogleSignIn)}
                    className="w-full px-3 py-2.5 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Mail size={16} className="text-orange-500" />
                    <span>Hubungkan Akun Google</span>
                  </button>
                )}

                {onGoogleSignOut && gmailConnected && (
                  <button
                    type="button"
                    onClick={() => handleAction(onGoogleSignOut)}
                    className="w-full px-3 py-2.5 rounded-2xl text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    title={gmailUserEmail ? `Terhubung: ${gmailUserEmail}` : 'Putuskan koneksi Google'}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Mail size={16} className="shrink-0" />
                      <span className="truncate">{gmailUserEmail || 'Google Aktif'}</span>
                    </span>
                    <span className="text-[10px] text-rose-500 shrink-0">Putus</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleAction(toggleDarkMode)}
                  className="w-full px-3 py-2.5 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  {isDarkMode ? (
                    <>
                      <Sun size={16} className="text-orange-400" />
                      <span>Mode Terang</span>
                    </>
                  ) : (
                    <>
                      <Moon size={16} className="text-orange-500" />
                      <span>Mode Gelap</span>
                    </>
                  )}
                </button>

                {onLogout && (
                  <>
                    <div className="my-1 border-t border-black/[0.05] dark:border-white/[0.06]" />
                    <button
                      type="button"
                      onClick={() => handleAction(onLogout)}
                      className="w-full px-3 py-2.5 rounded-2xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <LogOut size={16} />
                      <span>Keluar (Logout)</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
