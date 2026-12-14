import {
  Transaction,
  LoanRecord,
  Squad,
  Member,
  CategoryItem,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from '../types';

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  ...EXPENSE_CATEGORIES.map((c, idx) => ({
    id: `cat-exp-${idx + 1}`,
    name: c.name,
    type: 'expense' as const,
    icon: c.icon,
    color: c.color,
    isDefault: true,
  })),
  ...INCOME_CATEGORIES.map((c, idx) => ({
    id: `cat-inc-${idx + 1}`,
    name: c.name,
    type: 'income' as const,
    icon: c.icon,
    color: c.color,
    isDefault: true,
  })),
];

export const DEFAULT_SQUADS: Squad[] = [
  {
    id: 'squad-1',
    name: 'Regu 1',
    description: 'Tim Operasional & Lapangan 1',
    color: '#0d9488',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 30,
  },
  {
    id: 'squad-2',
    name: 'Regu 2',
    description: 'Tim Operasional & Lapangan 2',
    color: '#3b82f6',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 25,
  },
  {
    id: 'squad-3',
    name: 'Regu 3',
    description: 'Tim Operasional & Lapangan 3',
    color: '#8b5cf6',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 20,
  },
];

// 3 Regu masing-masing beranggotakan 3 orang + Staf terpisah beranggotakan 2 orang
export const DEFAULT_MEMBERS: Member[] = [
  // === REGU 1 (3 Anggota) ===
  {
    id: 'mem-1-1',
    squadId: 'squad-1',
    name: 'Ahmad Fauzi',
    role: 'Anggota 1',
    memberType: 'anggota',
    avatarColor: '#0d9488',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 30,
  },
  {
    id: 'mem-1-2',
    squadId: 'squad-1',
    name: 'Budi Santoso',
    role: 'Anggota 2',
    memberType: 'anggota',
    avatarColor: '#14b8a6',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 29,
  },
  {
    id: 'mem-1-3',
    squadId: 'squad-1',
    name: 'Citra Kirana',
    role: 'Anggota 3',
    memberType: 'anggota',
    avatarColor: '#10b981',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 28,
  },

  // === REGU 2 (3 Anggota) ===
  {
    id: 'mem-2-1',
    squadId: 'squad-2',
    name: 'Fajar Nugroho',
    role: 'Anggota 1',
    memberType: 'anggota',
    avatarColor: '#3b82f6',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 25,
  },
  {
    id: 'mem-2-2',
    squadId: 'squad-2',
    name: 'Gita Savitri',
    role: 'Anggota 2',
    memberType: 'anggota',
    avatarColor: '#0284c7',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 24,
  },
  {
    id: 'mem-2-3',
    squadId: 'squad-2',
    name: 'Hendra Wijaya',
    role: 'Anggota 3',
    memberType: 'anggota',
    avatarColor: '#6366f1',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 23,
  },

  // === REGU 3 (3 Anggota) ===
  {
    id: 'mem-3-1',
    squadId: 'squad-3',
    name: 'Kartika Sari',
    role: 'Anggota 1',
    memberType: 'anggota',
    avatarColor: '#8b5cf6',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 20,
  },
  {
    id: 'mem-3-2',
    squadId: 'squad-3',
    name: 'Lukman Hakim',
    role: 'Anggota 2',
    memberType: 'anggota',
    avatarColor: '#a855f7',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 19,
  },
  {
    id: 'mem-3-3',
    squadId: 'squad-3',
    name: 'Maya Anggraini',
    role: 'Anggota 3',
    memberType: 'anggota',
    avatarColor: '#ec4899',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 18,
  },

  // === PILIHAN STAF (2 Orang) ===
  {
    id: 'staf-1',
    squadId: 'staf',
    name: 'Dedi Kusuma',
    role: 'Staf Administrasi',
    memberType: 'staf',
    avatarColor: '#f97316',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 15,
  },
  {
    id: 'staf-2',
    squadId: 'staf',
    name: 'Eka Putri',
    role: 'Staf Keuangan',
    memberType: 'staf',
    avatarColor: '#eab308',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 14,
  },
];

export const DEFAULT_LOANS: LoanRecord[] = [];

export function getInitialTransactions(): Transaction[] {
  return [];
}
