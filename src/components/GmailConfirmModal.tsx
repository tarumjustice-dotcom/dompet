import React from 'react';
import {
  Mail,
  Send,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Paperclip,
  Users,
  Calendar,
  Tag,
} from 'lucide-react';
import { Transaction, formatRupiah, formatShortDateIndo } from '../types';
import { GMAIL_RECIPIENT, formatExpenseEmailSubject } from '../services/gmail';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GmailConfirmModalProps {
  isOpen: boolean;
  transaction: Omit<Transaction, 'id' | 'createdAt'> | null;
  gmailConnected: boolean;
  gmailUserEmail: string | null;
  isAuthenticating: boolean;
  isSending: boolean;
  sendStatus: 'idle' | 'success' | 'error';
  sendError: string;
  onGoogleSignIn: () => void;
  onConfirmSend: () => void;
  onClose: () => void;
}

export const GmailConfirmModal: React.FC<GmailConfirmModalProps> = ({
  isOpen,
  transaction,
  gmailConnected,
  gmailUserEmail,
  isAuthenticating,
  isSending,
  sendStatus,
  sendError,
  onGoogleSignIn,
  onConfirmSend,
  onClose,
}) => {
  if (!isOpen || !transaction) return null;

  const subject = formatExpenseEmailSubject(transaction);
  const categoryLabel =
    transaction.category === 'Lainnya' && transaction.customCategory
      ? `Lainnya (${transaction.customCategory})`
      : transaction.category;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs animate-fade-in"
      onClick={isSending ? undefined : onClose}
    >
      <div
        className="neu-flat p-5 md:p-6 rounded-3xl max-w-md w-full space-y-4 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-2 border-b border-black/[0.04] dark:border-white/[0.05]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl neu-convex flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
              <Mail size={18} />
            </div>
            <div>
              <h3 className="text-sm md:text-base font-bold text-slate-800 dark:text-slate-100">
                Kirim Catatan Pengeluaran ke Gmail
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Konfirmasi pengiriman laporan ke {GMAIL_RECIPIENT}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSending}
            onClick={onClose}
            className="neu-btn w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-orange-500 cursor-pointer shrink-0 disabled:opacity-50"
            title="Tutup"
          >
            <X size={16} />
          </button>
        </div>

        {/* Status Banner */}
        {sendStatus === 'success' ? (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-2 text-center">
            <CheckCircle2 size={28} className="text-emerald-500 mx-auto" />
            <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
              Catatan Berhasil Dikirim ke Gmail!
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Email catatan pengeluaran telah dikirim ke{' '}
              <strong className="font-mono">{GMAIL_RECIPIENT}</strong>.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="neu-btn-primary w-full py-2.5 rounded-xl text-xs font-bold mt-2 cursor-pointer"
            >
              Selesai
            </button>
          </div>
        ) : (
          <>
            {/* Email Summary Preview */}
            <div className="neu-sunken-sm p-3.5 rounded-2xl space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-black/[0.04] dark:border-white/[0.05]">
                <span className="text-slate-500 dark:text-slate-400">Tujuan:</span>
                <span className="font-mono font-bold text-orange-600 dark:text-orange-400">
                  {GMAIL_RECIPIENT}
                </span>
              </div>

              {gmailUserEmail && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Pengirim:</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {gmailUserEmail}
                  </span>
                </div>
              )}

              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                  Subjek Email:
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-100 break-words">
                  {subject}
                </span>
              </div>

              <div className="pt-1.5 border-t border-black/[0.04] dark:border-white/[0.05] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Nominal:</span>
                  <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400">
                    {formatRupiah(transaction.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Tag size={12} /> Kategori:
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {categoryLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Calendar size={12} /> Tanggal:
                  </span>
                  <span className="font-mono text-slate-700 dark:text-slate-200">
                    {formatShortDateIndo(transaction.date)}
                  </span>
                </div>
                {(transaction.squadName || transaction.memberName) && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Users size={12} /> Penanggung Jawab:
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {[transaction.squadName, transaction.memberName].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                )}
                {transaction.proofImage && (
                  <div className="flex items-center justify-between text-orange-600 dark:text-orange-400 font-semibold">
                    <span className="flex items-center gap-1">
                      <Paperclip size={12} /> Lampiran:
                    </span>
                    <span>Foto Bukti Transaksi terlampir</span>
                  </div>
                )}
              </div>
            </div>

            {sendError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-start gap-2">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{sendError}</span>
              </div>
            )}

            {!gmailConnected ? (
              <div className="space-y-3 pt-1">
                <p className="text-xs text-slate-600 dark:text-slate-300 text-center">
                  Catatan pengeluaran sudah tersimpan. Hubungkan akun Google Anda untuk mengirim catatan ini ke{' '}
                  <strong className="text-orange-600 dark:text-orange-400">{GMAIL_RECIPIENT}</strong>.
                </p>

                <div className="flex justify-center">
                  <GoogleSignInButton
                    onClick={onGoogleSignIn}
                    disabled={isAuthenticating}
                    label={isAuthenticating ? 'Menghubungkan Google...' : 'Sign in with Google'}
                    className="w-full"
                  />
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="neu-btn w-full py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Simpan Tanpa Kirim Email
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                  Apakah Anda ingin mengirim catatan pengeluaran ini ke{' '}
                  <strong className="text-slate-700 dark:text-slate-200">{GMAIL_RECIPIENT}</strong>?
                </p>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={onClose}
                    className="neu-btn flex-1 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={onConfirmSend}
                    className="neu-btn-primary flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-70"
                  >
                    {isSending ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>Mengirim...</span>
                      </>
                    ) : (
                      <>
                        <Send size={14} />
                        <span>Kirim Email</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
