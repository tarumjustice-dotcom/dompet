import React, { useState, useMemo } from 'react';
import {
  X,
  Tag,
  Plus,
  Edit2,
  Trash2,
  Check,
  RotateCcw,
} from 'lucide-react';
import { CategoryItem, Transaction, TransactionType } from '../types';
import { CategoryIcon, CATEGORY_ICON_OPTIONS } from './CategoryIcon';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: CategoryItem[];
  transactions: Transaction[];
  onAddCategory: (category: Omit<CategoryItem, 'id'>) => void;
  onEditCategory: (id: string, updates: Partial<CategoryItem>) => void;
  onDeleteCategory: (id: string) => void;
  onResetDefaults: () => void;
}

const CATEGORY_COLORS = [
  '#f97316', // orange
  '#ef4444', // red
  '#ec4899', // pink
  '#8b5cf6', // purple
  '#3b82f6', // blue
  '#06b6d4', // cyan
  '#10b981', // emerald
  '#059669', // dark green
  '#eab308', // yellow
  '#64748b', // slate
];

export const CategoryModal: React.FC<CategoryModalProps> = ({
  isOpen,
  onClose,
  categories,
  transactions,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onResetDefaults,
}) => {
  const [activeType, setActiveType] = useState<TransactionType>('expense');
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState<string>('');
  const [selectedIcon, setSelectedIcon] = useState<string>('Tag');
  const [selectedColor, setSelectedColor] = useState<string>(CATEGORY_COLORS[0]);
  const [error, setError] = useState<string>('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === activeType),
    [categories, activeType]
  );

  const txCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    transactions.forEach((tx) => {
      const key = `${tx.type}:${tx.category}`;
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [transactions]);

  if (!isOpen) return null;

  const openAddForm = () => {
    setEditingId(null);
    setName('');
    setSelectedIcon(activeType === 'expense' ? 'ShoppingBag' : 'Wallet');
    setSelectedColor(CATEGORY_COLORS[filteredCategories.length % CATEGORY_COLORS.length]);
    setError('');
    setIsFormOpen(true);
  };

  const openEditForm = (cat: CategoryItem) => {
    setEditingId(cat.id);
    setName(cat.name);
    setSelectedIcon(cat.icon);
    setSelectedColor(cat.color);
    setError('');
    setIsFormOpen(true);
  };

  const cancelForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setName('');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Masukkan nama kategori');
      return;
    }

    const duplicate = categories.find(
      (c) =>
        c.type === activeType &&
        c.name.toLowerCase() === trimmed.toLowerCase() &&
        c.id !== editingId
    );
    if (duplicate) {
      setError(`Kategori "${trimmed}" sudah ada pada daftar ini`);
      return;
    }

    if (editingId) {
      onEditCategory(editingId, {
        name: trimmed,
        icon: selectedIcon,
        color: selectedColor,
      });
    } else {
      onAddCategory({
        name: trimmed,
        type: activeType,
        icon: selectedIcon,
        color: selectedColor,
      });
    }
    cancelForm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className="neu-flat p-5 md:p-6 rounded-3xl max-w-lg w-full relative max-h-[90vh] flex flex-col space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-black/[0.04] dark:border-white/[0.05]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl neu-convex flex items-center justify-center text-orange-500">
              <Tag size={17} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                Kelola Kategori Transaksi
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tambah, ubah nama, ikon, dan warna kategori
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="neu-btn w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-orange-500 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Type Switcher: Pengeluaran vs Pemasukan */}
        <div className="neu-sunken-sm p-1 rounded-2xl flex items-center gap-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setActiveType('expense');
              cancelForm();
              setDeletingId(null);
            }}
            className={`flex-1 py-2 font-bold rounded-xl transition-all cursor-pointer ${
              activeType === 'expense'
                ? 'neu-btn text-orange-600 dark:text-orange-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            Pengeluaran ({categories.filter((c) => c.type === 'expense').length})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveType('income');
              cancelForm();
              setDeletingId(null);
            }}
            className={`flex-1 py-2 font-bold rounded-xl transition-all cursor-pointer ${
              activeType === 'income'
                ? 'neu-btn text-orange-600 dark:text-orange-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            Pemasukan ({categories.filter((c) => c.type === 'income').length})
          </button>
        </div>

        {/* Add Button or Add/Edit Form */}
        {!isFormOpen ? (
          <button
            type="button"
            onClick={openAddForm}
            className="neu-btn-primary w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
          >
            <Plus size={15} />
            <span>
              Tambah Kategori {activeType === 'expense' ? 'Pengeluaran' : 'Pemasukan'} Baru
            </span>
          </button>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="neu-flat p-4 rounded-2xl space-y-3.5 border border-orange-500/25 animate-fade-in"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {editingId ? 'Edit Kategori' : 'Kategori Baru'}
              </span>
              <button
                type="button"
                onClick={cancelForm}
                className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                Batal
              </button>
            </div>

            {/* Category Name Input */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Nama Kategori
              </label>
              <div className="neu-sunken rounded-xl px-3.5 py-2.5 flex items-center gap-2 focus-within:ring-2 focus-within:ring-orange-500/30">
                <div
                  className="w-6 h-6 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: selectedColor }}
                >
                  <CategoryIcon name={selectedIcon} iconName={selectedIcon} size={13} />
                </div>
                <input
                  type="text"
                  placeholder={
                    activeType === 'expense'
                      ? 'Misal: BBM & Tol, Perlengkapan Kantor'
                      : 'Misal: Penjualan Produk, Komisi'
                  }
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError('');
                  }}
                  className="w-full bg-transparent border-none outline-none text-xs font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                  autoFocus
                />
              </div>
            </div>

            {/* Icon Selector */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Pilih Ikon
              </label>
              <div className="grid grid-cols-8 gap-1.5 max-h-28 overflow-y-auto p-1">
                {CATEGORY_ICON_OPTIONS.map((iconOpt) => {
                  const isActive = selectedIcon === iconOpt.id;
                  return (
                    <button
                      key={iconOpt.id}
                      type="button"
                      onClick={() => setSelectedIcon(iconOpt.id)}
                      className={`h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                        isActive
                          ? 'neu-btn text-orange-600 dark:text-orange-400 ring-2 ring-orange-500/60'
                          : 'neu-sunken-sm text-slate-500 hover:text-orange-500 dark:text-slate-400'
                      }`}
                      title={iconOpt.label}
                    >
                      <CategoryIcon name={iconOpt.id} iconName={iconOpt.id} size={14} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Selector */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Pilih Warna
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {CATEGORY_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`w-6 h-6 rounded-lg transition-all cursor-pointer flex items-center justify-center ${
                      selectedColor === c
                        ? 'scale-110 ring-2 ring-orange-500 shadow-sm'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                  >
                    {selectedColor === c && <Check size={12} className="text-white stroke-[3]" />}
                  </button>
                ))}
              </div>
            </div>

            {error && <div className="text-[11px] text-rose-500 font-semibold">{error}</div>}

            <button
              type="submit"
              className="neu-btn-primary w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check size={15} />
              <span>{editingId ? 'Simpan Perubahan' : 'Simpan Kategori'}</span>
            </button>
          </form>
        )}

        {/* Category List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-64">
          {filteredCategories.map((cat) => {
            const txCount = txCountMap[`${cat.type}:${cat.name}`] || 0;
            const isDeleting = deletingId === cat.id;
            const canDelete = filteredCategories.length > 1;

            return (
              <div
                key={cat.id}
                className="neu-flat p-2.5 px-3 rounded-2xl flex items-center justify-between gap-3 relative"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                    style={{ backgroundColor: cat.color }}
                  >
                    <CategoryIcon name={cat.name} iconName={cat.icon} size={15} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                      {cat.name}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {txCount} transaksi tercatat
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditForm(cat)}
                    className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-400 hover:text-orange-600 cursor-pointer"
                    title="Edit Kategori"
                  >
                    <Edit2 size={12} />
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setDeletingId(cat.id)}
                      className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                      title="Hapus Kategori"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>

                {isDeleting && (
                  <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-xs rounded-2xl flex items-center justify-between px-3 z-10 animate-fade-in">
                    <span className="text-[11px] font-bold text-white truncate max-w-[60%]">
                      Hapus "{cat.name}"?
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDeletingId(null)}
                        className="px-2 py-1 rounded-md bg-white/20 text-white text-[10px] cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteCategory(cat.id);
                          setDeletingId(null);
                        }}
                        className="px-2 py-1 rounded-md bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-black/[0.04] dark:border-white/[0.05] flex items-center justify-between gap-2">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-[11px] font-semibold text-slate-500 hover:text-orange-600 dark:text-slate-400 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Reset Kategori Awal</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 text-[11px]">
              <span className="text-slate-600 dark:text-slate-300 font-semibold">
                Kembalikan default?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setConfirmReset(false);
                  cancelForm();
                }}
                className="text-orange-600 dark:text-orange-400 font-bold hover:underline cursor-pointer"
              >
                Ya, Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-slate-400 hover:underline cursor-pointer"
              >
                Batal
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-orange-500 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
