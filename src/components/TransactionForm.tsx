import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus,
  Calendar,
  Tag,
  FileText,
  DollarSign,
  X,
  Check,
  Sparkles,
  UserCheck,
  Users,
  Camera,
  Image as ImageIcon,
  Trash2,
  MessageCircle,
  Copy,
  Mail,
  CheckCircle2,
} from 'lucide-react';
import {
  Transaction,
  TransactionType,
  CategoryItem,
  Squad,
  Member,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  getTodayDateString,
  getISODateString,
  formatRupiah,
  formatDateIndo,
} from '../types';
import { CategoryIcon } from './CategoryIcon';
import { GMAIL_RECIPIENT } from '../services/gmail';
import { GoogleSignInButton } from './GoogleSignInButton';

interface TransactionFormProps {
  onSave: (transactionData: Omit<Transaction, 'id' | 'createdAt'>) => void;
  editingTransaction?: Transaction | null;
  onCancelEdit?: () => void;
  categories?: CategoryItem[];
  squads?: Squad[];
  members?: Member[];
  transactions?: Transaction[];
  onOpenAddMember?: () => void;
  onOpenCategoryModal?: () => void;
  gmailConnected?: boolean;
  gmailUserEmail?: string | null;
  isGmailAuthenticating?: boolean;
  onGoogleSignIn?: () => void;
  onExpenseCreated?: (transactionData: Omit<Transaction, 'id' | 'createdAt'>) => void;
}

export const TransactionForm: React.FC<TransactionFormProps> = ({
  onSave,
  editingTransaction,
  onCancelEdit,
  categories = [],
  squads = [],
  members = [],
  transactions = [],
  onOpenAddMember,
  onOpenCategoryModal,
  gmailConnected = false,
  gmailUserEmail = null,
  isGmailAuthenticating = false,
  onGoogleSignIn,
  onExpenseCreated,
}) => {
  const expenseCategories = useMemo(() => {
    const dynamic = categories.filter((c) => c.type === 'expense');
    return dynamic.length > 0
      ? dynamic
      : EXPENSE_CATEGORIES.map((c, i) => ({
          id: `fallback-exp-${i}`,
          name: c.name,
          type: 'expense' as const,
          icon: c.icon,
          color: c.color,
        }));
  }, [categories]);

  const incomeCategories = useMemo(() => {
    const dynamic = categories.filter((c) => c.type === 'income');
    return dynamic.length > 0
      ? dynamic
      : INCOME_CATEGORIES.map((c, i) => ({
          id: `fallback-inc-${i}`,
          name: c.name,
          type: 'income' as const,
          icon: c.icon,
          color: c.color,
        }));
  }, [categories]);

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<string>('');
  const [category, setCategory] = useState<string>(() => expenseCategories[0]?.name || 'Lainnya');
  const [otherCategoryDetail, setOtherCategoryDetail] = useState<string>('');
  const [selectedSquadId, setSelectedSquadId] = useState<string>(() => squads[0]?.id || '');
  const [selectedMemberId, setSelectedMemberId] = useState<string>(() => {
    const firstSquadId = squads[0]?.id;
    const firstMember = members.find((m) => m.squadId === firstSquadId) || members[0];
    return firstMember?.id || '';
  });
  const [note, setNote] = useState<string>('');
  const [date, setDate] = useState<string>(getTodayDateString());
  const [proofImage, setProofImage] = useState<string | undefined>(undefined);
  const [isProofPreviewOpen, setIsProofPreviewOpen] = useState<boolean>(false);
  const [isProcessingImage, setIsProcessingImage] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [showSuccessToast, setShowSuccessToast] = useState<boolean>(false);
  const [lastSavedTx, setLastSavedTx] = useState<Omit<Transaction, 'id' | 'createdAt'> | null>(null);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Members filtered by the currently selected Regu or Staf
  const squadMembers = useMemo(() => {
    if (!selectedSquadId) return members;
    if (selectedSquadId === 'staf') {
      return members.filter((m) => m.squadId === 'staf' || m.memberType === 'staf');
    }
    return members.filter((m) => m.squadId === selectedSquadId && m.memberType !== 'staf');
  }, [members, selectedSquadId]);

  const anggotaInSquad = useMemo(
    () => squadMembers.filter((m) => m.memberType !== 'staf'),
    [squadMembers]
  );

  const stafInSquad = useMemo(
    () => squadMembers.filter((m) => m.memberType === 'staf'),
    [squadMembers]
  );

  // Keep selectedSquadId valid if squads load or change
  useEffect(() => {
    if (!selectedSquadId && squads.length > 0) {
      setSelectedSquadId(squads[0].id);
    }
  }, [squads, selectedSquadId]);

  // If editing an existing transaction, populate fields
  useEffect(() => {
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(editingTransaction.amount.toString());
      setCategory(editingTransaction.category);
      setOtherCategoryDetail(editingTransaction.customCategory || '');

      const txMember = members.find((m) => m.id === editingTransaction.memberId);
      const isStafTx =
        editingTransaction.squadId === 'staf' ||
        txMember?.squadId === 'staf' ||
        txMember?.memberType === 'staf';

      const resolvedSquadId = isStafTx
        ? 'staf'
        : editingTransaction.squadId || txMember?.squadId || squads[0]?.id || '';
      setSelectedSquadId(resolvedSquadId);

      const resolvedMemberId =
        editingTransaction.memberId ||
        members.find((m) =>
          resolvedSquadId === 'staf'
            ? m.squadId === 'staf' || m.memberType === 'staf'
            : m.squadId === resolvedSquadId
        )?.id ||
        members[0]?.id ||
        '';
      setSelectedMemberId(resolvedMemberId);

      setNote(editingTransaction.note);
      setDate(editingTransaction.date);
      setProofImage(editingTransaction.proofImage);
    } else {
      setProofImage(undefined);
    }
  }, [editingTransaction, squads, members]);

  // Handle Regu/Staf change -> auto-select first member in that group
  const handleSquadChange = (newSquadId: string) => {
    setSelectedSquadId(newSquadId);
    const firstInNewGroup = members.find((m) =>
      newSquadId === 'staf'
        ? m.squadId === 'staf' || m.memberType === 'staf'
        : m.squadId === newSquadId && m.memberType !== 'staf'
    );
    setSelectedMemberId(firstInNewGroup?.id || '');
  };

  // Keep selected category valid when category list changes
  useEffect(() => {
    const activeList = type === 'expense' ? expenseCategories : incomeCategories;
    if (activeList.length > 0 && !activeList.some((c) => c.name === category)) {
      if (!editingTransaction || editingTransaction.category !== category) {
        setCategory(activeList[0].name);
      }
    }
  }, [type, expenseCategories, incomeCategories, category, editingTransaction]);

  // When type changes, ensure valid default category
  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    if (newType === 'expense') {
      setCategory(expenseCategories[0]?.name || 'Lainnya');
    } else {
      setCategory(incomeCategories[0]?.name || 'Lainnya');
    }
  };

  const addQuickAmount = (val: number) => {
    const currentNum = parseInt(amount.replace(/\D/g, ''), 10) || 0;
    setAmount((currentNum + val).toString());
    setError('');
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    setAmount(rawValue);
    if (error) setError('');
  };

  const setDateToToday = () => setDate(getTodayDateString());
  const setDateToYesterday = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    setDate(getISODateString(d));
  };

  const compressAndReadImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error('Pilih file gambar yang valid (JPG, PNG, atau WEBP)'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('File gambar tidak dapat diproses'));
        img.onload = () => {
          const maxDim = 900;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Gagal memproses gambar'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          resolve(dataUrl);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleProofFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsProcessingImage(true);
    setError('');
    try {
      const compressed = await compressAndReadImage(file);
      setProofImage(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah foto bukti');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseInt(amount.replace(/\D/g, ''), 10);

    if (!parsedAmount || parsedAmount <= 0) {
      setError('Masukkan nominal transaksi yang valid');
      return;
    }

    if (!note.trim()) {
      setError('Catatan/keterangan transaksi diperlukan');
      return;
    }

    const isStafSelected = selectedSquadId === 'staf';
    const chosenSquad = isStafSelected
      ? { id: 'staf', name: 'Staf' }
      : squads.find((s) => s.id === selectedSquadId) || squads[0];
    const chosenMember =
      squadMembers.find((m) => m.id === selectedMemberId) ||
      squadMembers[0] ||
      members[0];

    const savedPayload: Omit<Transaction, 'id' | 'createdAt'> = {
      type,
      amount: parsedAmount,
      category,
      customCategory:
        category === 'Lainnya' && otherCategoryDetail.trim()
          ? otherCategoryDetail.trim()
          : undefined,
      note: note.trim(),
      date,
      squadId: chosenSquad?.id,
      squadName: chosenSquad?.name,
      memberId: chosenMember?.id,
      memberName: chosenMember?.name,
      proofImage,
    };

    onSave(savedPayload);
    setLastSavedTx(savedPayload);

    // Reset form if not editing
    if (!editingTransaction) {
      setAmount('');
      setNote('');
      setOtherCategoryDetail('');
      setDate(getTodayDateString());
      setProofImage(undefined);
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 2500);

      if (savedPayload.type === 'expense' && onExpenseCreated) {
        onExpenseCreated(savedPayload);
      }
    }
  };

  const numericAmount = parseInt(amount.replace(/\D/g, ''), 10) || 0;

  const whatsappReportText = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    transactions.forEach((tx) => {
      if (tx.type === 'income') totalIncome += tx.amount;
      else totalExpense += tx.amount;
    });
    const netBalance = totalIncome - totalExpense;

    const isDraftActive = numericAmount > 0 || note.trim().length > 0;
    const isStafSelected = selectedSquadId === 'staf';
    const currentSquadName = isStafSelected
      ? 'Staf'
      : squads.find((s) => s.id === selectedSquadId)?.name || squads[0]?.name;
    const currentMemberName =
      squadMembers.find((m) => m.id === selectedMemberId)?.name ||
      squadMembers[0]?.name ||
      members[0]?.name;

    const targetTx: Omit<Transaction, 'id' | 'createdAt'> | null = isDraftActive
      ? {
          type,
          amount: numericAmount,
          category,
          customCategory:
            category === 'Lainnya' && otherCategoryDetail.trim()
              ? otherCategoryDetail.trim()
              : undefined,
          note: note.trim() || '-',
          date,
          squadName: currentSquadName,
          memberName: currentMemberName,
          proofImage,
        }
      : lastSavedTx;

    const lines: string[] = ['*LAPORAN KEUANGAN IDENT*', ''];

    if (targetTx && targetTx.amount > 0) {
      const catLabel =
        targetTx.category === 'Lainnya' && targetTx.customCategory
          ? `Lainnya (${targetTx.customCategory})`
          : targetTx.category;
      lines.push('*Detail Transaksi:*');
      lines.push(`• Jenis: ${targetTx.type === 'expense' ? 'Pengeluaran' : 'Pemasukan'}`);
      lines.push(`• Tanggal: ${formatDateIndo(targetTx.date)} (${targetTx.date})`);
      lines.push(`• Nominal: ${formatRupiah(targetTx.amount)}`);
      lines.push(`• Kategori: ${catLabel}`);
      lines.push(`• Keterangan: ${targetTx.note}`);
      if (targetTx.squadName) lines.push(`• Regu/Tim: ${targetTx.squadName}`);
      if (targetTx.memberName) lines.push(`• Penanggung Jawab: ${targetTx.memberName}`);
      lines.push(`• Bukti Foto: ${targetTx.proofImage ? 'Terlampir' : 'Belum ada'}`);
      lines.push('');
    } else if (transactions.length > 0) {
      lines.push('*Transaksi Terbaru:*');
      transactions.slice(0, 5).forEach((tx, idx) => {
        const sign = tx.type === 'expense' ? '-' : '+';
        const pic = [tx.squadName, tx.memberName].filter(Boolean).join(' · ');
        lines.push(
          `${idx + 1}. ${tx.note} (${sign}${formatRupiah(tx.amount)}) - ${formatDateIndo(tx.date)}${
            pic ? ` [${pic}]` : ''
          }`
        );
      });
      lines.push('');
    }

    lines.push('*Ringkasan Saldo Kas:*');
    lines.push(`• Total Pemasukan: ${formatRupiah(totalIncome)}`);
    lines.push(`• Total Pengeluaran: ${formatRupiah(totalExpense)}`);
    lines.push(`• Sisa Saldo: ${formatRupiah(netBalance)}`);

    return lines.join('\n');
  }, [
    transactions,
    numericAmount,
    note,
    selectedSquadId,
    selectedMemberId,
    squads,
    squadMembers,
    members,
    type,
    category,
    otherCategoryDetail,
    date,
    proofImage,
    lastSavedTx,
  ]);

  const whatsappUrl = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(whatsappReportText)}`,
    [whatsappReportText]
  );

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(whatsappReportText);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="neu-flat p-5 md:p-6 rounded-3xl relative">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            {editingTransaction
              ? 'Edit Transaksi'
              : type === 'expense'
              ? 'Catat Pengeluaran Baru'
              : 'Catat Pemasukan Baru'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {editingTransaction
              ? 'Perbarui detail transaksi yang dipilih'
              : 'Catat pengeluaran maupun pemasukan beserta regu penanggung jawab'}
          </p>
        </div>

        {editingTransaction && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="neu-btn px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1 cursor-pointer"
          >
            <X size={14} />
            Batal
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Soft 3D Segmented Control: Pengeluaran vs Pemasukan */}
        <div className="neu-sunken-sm p-1 rounded-2xl flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              type === 'expense'
                ? 'neu-btn text-rose-600 dark:text-rose-400'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            Pengeluaran (-)
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              type === 'income'
                ? 'neu-btn text-emerald-600 dark:text-emerald-400'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            Pemasukan (+)
          </button>
        </div>

        {/* Input: Nominal (Rp) with Recessed Debossed 3D Style */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <DollarSign size={14} className="text-orange-600 dark:text-orange-400" />
              Nominal (Rupiah)
            </span>
            {numericAmount > 0 && (
              <span className="font-mono text-orange-600 dark:text-orange-400 font-semibold tabular-nums">
                {formatRupiah(numericAmount)}
              </span>
            )}
          </label>
          <div className="neu-sunken rounded-2xl px-4 py-3 flex items-center gap-2 transition-all focus-within:ring-2 focus-within:ring-orange-500/30">
            <span className="text-sm font-bold text-slate-400 select-none">Rp</span>
            <input
              type="text"
              inputMode="numeric"
              placeholder="Contoh: 25.000"
              value={amount ? parseInt(amount, 10).toLocaleString('id-ID') : ''}
              onChange={handleAmountChange}
              className="w-full bg-transparent border-none outline-none text-base md:text-lg font-mono font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 tabular-nums"
              autoFocus={!editingTransaction}
            />
          </div>

          {/* Quick Increment Shortcut Chips */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <button
              type="button"
              onClick={() => addQuickAmount(10000)}
              className="neu-btn px-2.5 py-1 rounded-lg text-xs font-mono font-medium text-slate-600 dark:text-slate-300 hover:text-orange-600 cursor-pointer"
            >
              +10rb
            </button>
            <button
              type="button"
              onClick={() => addQuickAmount(20000)}
              className="neu-btn px-2.5 py-1 rounded-lg text-xs font-mono font-medium text-slate-600 dark:text-slate-300 hover:text-orange-600 cursor-pointer"
            >
              +20rb
            </button>
            <button
              type="button"
              onClick={() => addQuickAmount(50000)}
              className="neu-btn px-2.5 py-1 rounded-lg text-xs font-mono font-medium text-slate-600 dark:text-slate-300 hover:text-orange-600 cursor-pointer"
            >
              +50rb
            </button>
            <button
              type="button"
              onClick={() => addQuickAmount(100000)}
              className="neu-btn px-2.5 py-1 rounded-lg text-xs font-mono font-medium text-slate-600 dark:text-slate-300 hover:text-orange-600 cursor-pointer"
            >
              +100rb
            </button>
            {amount && (
              <button
                type="button"
                onClick={() => setAmount('')}
                className="text-xs text-rose-500 hover:underline ml-auto font-medium cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Input: Catatan / Keterangan */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
            <FileText size={14} className="text-orange-600 dark:text-orange-400" />
            Catatan / Keterangan
          </label>
          <div className="neu-sunken rounded-2xl px-4 py-3 flex items-center gap-2 transition-all focus-within:ring-2 focus-within:ring-orange-500/30">
            <input
              type="text"
              placeholder={
                type === 'expense'
                  ? 'Misal: Nasi Padang rendang, Bensin, Kopi'
                  : 'Misal: Gaji, Dana proyek, Hasil jualan, Bonus'
              }
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (error) setError('');
              }}
              className="w-full bg-transparent border-none outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium"
            />
          </div>
        </div>

        {/* Category Dropdown/Selector */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Tag size={14} className="text-orange-600 dark:text-orange-400" />
              Kategori
            </label>
            {onOpenCategoryModal && (
              <button
                type="button"
                onClick={onOpenCategoryModal}
                className="text-[11px] text-orange-600 dark:text-orange-400 hover:underline font-semibold cursor-pointer"
              >
                + Kelola Kategori
              </button>
            )}
          </div>
          <div className="neu-sunken rounded-2xl px-3 py-2.5 relative flex items-center">
            <div className="mr-2 text-orange-600 dark:text-orange-400">
              <CategoryIcon
                name={category}
                iconName={
                  (type === 'expense' ? expenseCategories : incomeCategories).find(
                    (c) => c.name === category
                  )?.icon
                }
                size={16}
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-transparent border-none outline-none text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              {(type === 'expense' ? expenseCategories : incomeCategories).map((cat) => (
                <option key={cat.id} value={cat.name} className="dark:bg-slate-900">
                  {cat.name}
                </option>
              ))}
              {!(type === 'expense' ? expenseCategories : incomeCategories).some(
                (c) => c.name === category
              ) && (
                <option value={category} className="dark:bg-slate-900">
                  {category}
                </option>
              )}
            </select>
          </div>
        </div>

        {/* Conditional Input: Form Keterangan Kategori jika Lain-lain / Lainnya dipilih */}
        {category === 'Lainnya' && (
          <div className="neu-sunken-sm p-3.5 rounded-2xl border border-orange-500/25 space-y-2.5 animate-fade-in">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Sparkles size={14} className="text-orange-600 dark:text-orange-400" />
                Keterangan Kategori Lain-lain
              </label>
              <span className="text-[10px] text-orange-600 dark:text-orange-400 font-semibold">
                Spesifikasikan Kategori
              </span>
            </div>

            <div className="neu-sunken rounded-xl px-3.5 py-2.5 flex items-center gap-2 focus-within:ring-2 focus-within:ring-orange-500/30">
              <input
                type="text"
                placeholder={
                  type === 'expense'
                    ? 'Misal: Pajak Kendaraan, Donasi, Servis AC, Asuransi...'
                    : 'Misal: Refund Dana, Jual Barang Bekas, Dividen...'
                }
                value={otherCategoryDetail}
                onChange={(e) => setOtherCategoryDetail(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-xs font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                autoFocus
              />
              {otherCategoryDetail && (
                <button
                  type="button"
                  onClick={() => setOtherCategoryDetail('')}
                  className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  title="Hapus teks"
                >
                  ×
                </button>
              )}
            </div>

            {/* Quick Suggestions Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                Pilihan Cepat:
              </span>
              {(type === 'expense'
                ? ['Pajak', 'Donasi/Sedekah', 'Servis & Perbaikan', 'Asuransi', 'Hobi', 'Hewan Peliharaan']
                : ['Refund / Pengembalian', 'Jual Barang Bekas', 'Dividen', 'Kasbon', 'Royalti']
              ).map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setOtherCategoryDetail(suggestion)}
                  className={`neu-btn px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                    otherCategoryDetail === suggestion
                      ? 'text-orange-600 dark:text-orange-400 font-bold border border-orange-500/30'
                      : 'text-slate-600 dark:text-slate-300 hover:text-orange-600 dark:hover:text-orange-400'
                  }`}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Grid: Pilihan Regu & Nama Anggota yang Bertanggung Jawab (Untuk Pengeluaran maupun Pemasukan) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Selector 1: Pilih Regu / Staf */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Users size={14} className="text-orange-600 dark:text-orange-400" />
                Pilih Regu / Staf
              </label>
              {onOpenAddMember && (
                <button
                  type="button"
                  onClick={onOpenAddMember}
                  className="text-[11px] text-orange-600 dark:text-orange-400 hover:underline font-semibold cursor-pointer"
                >
                  + Kelola Regu
                </button>
              )}
            </div>
            <div className="neu-sunken rounded-2xl px-3 py-2.5 flex items-center gap-2">
              {(() => {
                const activeSquad = squads.find((s) => s.id === selectedSquadId);
                const dotColor =
                  selectedSquadId === 'staf' ? '#f97316' : activeSquad?.color || '#f97316';
                return (
                  <div
                    className="w-3.5 h-3.5 rounded-md shrink-0 shadow-xs"
                    style={{ backgroundColor: dotColor }}
                  />
                );
              })()}
              <select
                value={selectedSquadId}
                onChange={(e) => handleSquadChange(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                {squads.length > 0 ? (
                  squads.map((sq) => (
                    <option key={sq.id} value={sq.id} className="dark:bg-slate-900">
                      {sq.name}
                    </option>
                  ))
                ) : (
                  <option value="" className="dark:bg-slate-900">
                    Regu 1
                  </option>
                )}
                <option value="staf" className="dark:bg-slate-900">
                  Staf (2 Orang)
                </option>
              </select>
            </div>
          </div>

          {/* Selector 2: Nama Anggota / Staf yang Bertanggung Jawab */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <UserCheck size={14} className="text-orange-600 dark:text-orange-400" />
              {selectedSquadId === 'staf' ? 'Staf Bertanggung Jawab' : 'Anggota Bertanggung Jawab'}
            </label>
            <div className="neu-sunken rounded-2xl px-3 py-2.5 flex items-center gap-2">
              {(() => {
                const activeMember = squadMembers.find((m) => m.id === selectedMemberId);
                return (
                  <div
                    className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
                    style={{ backgroundColor: activeMember?.avatarColor || '#f97316' }}
                  />
                );
              })()}
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                {squadMembers.length > 0 ? (
                  <>
                    {anggotaInSquad.length > 0 && (
                      <optgroup label="Anggota" className="dark:bg-slate-900">
                        {anggotaInSquad.map((m) => (
                          <option key={m.id} value={m.id} className="dark:bg-slate-900">
                            {m.name} (Anggota)
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {stafInSquad.length > 0 && (
                      <optgroup label="Staf" className="dark:bg-slate-900">
                        {stafInSquad.map((s) => (
                          <option key={s.id} value={s.id} className="dark:bg-slate-900">
                            {s.name} (Staf)
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </>
                ) : (
                  <option value="" className="dark:bg-slate-900">
                    Belum ada anggota di regu ini
                  </option>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Date Selector with Quick "Hari Ini" & "Kemarin" chips */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Calendar size={14} className="text-orange-600 dark:text-orange-400" />
              Tanggal Transaksi
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={setDateToToday}
                className={`text-[11px] px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                  date === getTodayDateString()
                    ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300 font-bold'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={setDateToYesterday}
                className="text-[11px] px-2 py-0.5 rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 font-medium transition-colors cursor-pointer"
              >
                Kemarin
              </button>
            </div>
          </div>
          <div className="neu-sunken rounded-2xl px-4 py-2.5">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-800 dark:text-slate-100 cursor-pointer font-mono"
            />
          </div>
        </div>

        {/* Foto Bukti Transaksi Upload */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Camera size={14} className="text-orange-600 dark:text-orange-400" />
              Foto Bukti Transaksi
            </span>
            <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
              Struk / Nota / Bukti Transfer
            </span>
          </label>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleProofFileChange}
            className="hidden"
          />

          {!proofImage ? (
            <button
              type="button"
              disabled={isProcessingImage}
              onClick={() => fileInputRef.current?.click()}
              className="neu-sunken-sm w-full rounded-2xl px-4 py-3.5 border border-dashed border-orange-500/35 hover:border-orange-500/60 flex items-center justify-center gap-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-orange-600 dark:hover:text-orange-400 transition-colors cursor-pointer"
            >
              <Camera size={16} className="text-orange-500 shrink-0" />
              <span>
                {isProcessingImage ? 'Memproses gambar...' : 'Unggah / Ambil Foto Bukti'}
              </span>
            </button>
          ) : (
            <div className="neu-sunken-sm p-2.5 rounded-2xl flex items-center justify-between gap-3 border border-orange-500/25">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsProofPreviewOpen(true)}
                  className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-orange-500/30 cursor-pointer hover:opacity-90 transition-opacity"
                  title="Klik untuk memperbesar foto bukti"
                >
                  <img
                    src={proofImage}
                    alt="Preview bukti transaksi"
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1">
                    <ImageIcon size={13} className="text-orange-500 shrink-0" />
                    <span className="truncate">Foto Bukti Terlampir</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsProofPreviewOpen(true)}
                    className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
                  >
                    Lihat ukuran penuh
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="neu-btn px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-orange-600 cursor-pointer"
                >
                  Ganti
                </button>
                <button
                  type="button"
                  onClick={() => setProofImage(undefined)}
                  className="neu-btn w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                  title="Hapus foto bukti"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Error message */}
        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center gap-1.5">
            <span>{error}</span>
          </div>
        )}

        {/* Info Kirim Otomatis ke Gmail saat Catat Pengeluaran */}
        {!editingTransaction && type === 'expense' && (
          <div className="neu-sunken-sm p-3.5 rounded-2xl border border-orange-500/20 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Mail size={15} className="text-orange-600 dark:text-orange-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    Kirim Catatan ke Gmail
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Tujuan: <span className="font-mono font-semibold text-orange-600 dark:text-orange-400">{GMAIL_RECIPIENT}</span>
                  </div>
                </div>
              </div>

              {gmailConnected && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 size={13} />
                  Terhubung
                </span>
              )}
            </div>

            {gmailConnected ? (
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Pengirim aktif: <strong className="text-slate-700 dark:text-slate-200 font-mono">{gmailUserEmail || 'Akun Google'}</strong>. Konfirmasi pengiriman email akan tampil otomatis saat Catat Pengeluaran diklik.
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Hubungkan akun Google agar catatan pengeluaran dapat dikirim ke {GMAIL_RECIPIENT}.
                </p>
                {onGoogleSignIn && (
                  <GoogleSignInButton
                    onClick={onGoogleSignIn}
                    disabled={isGmailAuthenticating}
                    label={isGmailAuthenticating ? 'Menghubungkan...' : 'Sign in with Google'}
                    className="w-full"
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* Tactile Neumorphic 3D Submit Button */}
        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl neu-btn-primary font-bold text-sm tracking-wide flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-[0.99] transition-transform"
        >
          {editingTransaction ? (
            <>
              <Check size={18} />
              Simpan Perubahan
            </>
          ) : (
            <>
              <Plus size={18} />
              {type === 'expense' ? 'Catat Pengeluaran' : 'Catat Pemasukan'}
            </>
          )}
        </button>

        {/* Kirim Laporan via WhatsApp */}
        <div className="flex items-center gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-3 px-4 rounded-2xl neu-btn font-bold text-xs md:text-sm text-orange-600 dark:text-orange-400 hover:text-orange-700 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
            title="Kirim laporan transaksi & ringkasan kas via WhatsApp"
          >
            <MessageCircle size={17} className="shrink-0" />
            <span>Kirim Laporan via WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={handleCopyReport}
            className="neu-btn px-3.5 py-3 rounded-2xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-orange-600 flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            title="Salin teks laporan WhatsApp"
          >
            {copiedReport ? (
              <>
                <Check size={15} className="text-orange-500" />
                <span className="text-orange-600 dark:text-orange-400">Tersalin</span>
              </>
            ) : (
              <>
                <Copy size={15} />
                <span className="hidden sm:inline">Salin</span>
              </>
            )}
          </button>
        </div>

        {/* Quick Success Toast Notification */}
        {showSuccessToast && (
          <div className="text-center py-1 text-xs font-semibold text-orange-600 dark:text-orange-400 animate-fade-in flex items-center justify-center gap-1">
            <Check size={14} /> Transaksi berhasil disimpan!
          </div>
        )}
      </form>

      {/* Fullscreen Preview Modal for Proof Image inside Form */}
      {isProofPreviewOpen && proofImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs animate-fade-in"
          onClick={() => setIsProofPreviewOpen(false)}
        >
          <div
            className="neu-flat p-5 rounded-3xl max-w-lg w-full space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <ImageIcon size={15} className="text-orange-500 shrink-0" />
                <span>Pratinjau Foto Bukti</span>
              </h4>
              <button
                type="button"
                onClick={() => setIsProofPreviewOpen(false)}
                className="neu-btn w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-orange-500 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="neu-sunken p-2 rounded-2xl overflow-hidden flex items-center justify-center bg-black/5 dark:bg-black/20">
              <img
                src={proofImage}
                alt="Pratinjau foto bukti"
                className="max-h-[65vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
