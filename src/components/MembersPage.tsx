import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Trash2,
  Edit2,
  Check,
  X,
  ArrowDownRight,
  ArrowUpRight,
  Shield,
  ChevronRight,
  Receipt,
  Briefcase,
  UserCheck,
  Plus,
} from 'lucide-react';
import { Squad, Member, Transaction, formatRupiah } from '../types';

interface MembersPageProps {
  squads: Squad[];
  members: Member[];
  transactions: Transaction[];
  onAddSquad: (squadData: Omit<Squad, 'id' | 'createdAt'>) => void;
  onEditSquad: (id: string, squadData: Partial<Squad>) => void;
  onDeleteSquad: (id: string) => void;
  onAddMember: (memberData: Omit<Member, 'id' | 'createdAt'>) => void;
  onEditMember: (id: string, memberData: Partial<Member>) => void;
  onDeleteMember: (id: string) => void;
  onSelectSquadFilter: (squadId: string) => void;
  onSelectMemberFilter: (memberName: string, squadId?: string) => void;
}

const AVATAR_COLORS = [
  '#0d9488', // teal
  '#3b82f6', // blue
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#f97316', // orange
  '#10b981', // emerald
  '#eab308', // yellow
  '#6366f1', // indigo
];

export const MembersPage: React.FC<MembersPageProps> = ({
  squads,
  members,
  transactions,
  onAddSquad,
  onEditSquad,
  onDeleteSquad,
  onAddMember,
  onEditMember,
  onDeleteMember,
  onSelectSquadFilter,
  onSelectMemberFilter,
}) => {
  // Pilihan tampilan pada halaman Regu: 'regu' (3 Regu) atau 'staf' (2 Staf)
  const [selectedSection, setSelectedSection] = useState<'regu' | 'staf'>('regu');

  // Form state for Add/Edit Member or Staf
  const [isAddingMember, setIsAddingMember] = useState<boolean>(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memberSquadId, setMemberSquadId] = useState<string>(() => squads[0]?.id || '');
  const [memberName, setMemberName] = useState<string>('');
  const [memberRole, setMemberRole] = useState<string>('Anggota');
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[0]);
  const [memberError, setMemberError] = useState<string>('');
  const [deletingMemberId, setDeletingMemberId] = useState<string | null>(null);

  // Form state for Add/Edit Squad (Regu)
  const [isAddingSquad, setIsAddingSquad] = useState<boolean>(false);
  const [editingSquadId, setEditingSquadId] = useState<string | null>(null);
  const [squadName, setSquadName] = useState<string>('');
  const [squadDesc, setSquadDesc] = useState<string>('');
  const [squadColor, setSquadColor] = useState<string>(AVATAR_COLORS[0]);
  const [squadError, setSquadError] = useState<string>('');
  const [deletingSquadId, setDeletingSquadId] = useState<string | null>(null);

  const anggotaMembers = members.filter((m) => m.squadId !== 'staf' && m.memberType !== 'staf');
  const stafMembers = members.filter((m) => m.squadId === 'staf' || m.memberType === 'staf');

  // Member Form Helpers
  const openAddMemberForGroup = (targetGroupId: string) => {
    const isStaf = targetGroupId === 'staf';
    setEditingMemberId(null);
    setMemberSquadId(targetGroupId);
    setMemberName('');
    setMemberRole(isStaf ? 'Staf' : 'Anggota');
    setAvatarColor(isStaf ? '#f97316' : '#f97316');
    setIsAddingMember(true);
    setIsAddingSquad(false);
    setMemberError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startEditMember = (member: Member) => {
    const isStaf = member.squadId === 'staf' || member.memberType === 'staf';
    setEditingMemberId(member.id);
    setMemberSquadId(isStaf ? 'staf' : member.squadId || squads[0]?.id || '');
    setMemberName(member.name);
    setMemberRole(member.role || (isStaf ? 'Staf' : 'Anggota'));
    setAvatarColor(member.avatarColor || AVATAR_COLORS[0]);
    setIsAddingMember(true);
    setIsAddingSquad(false);
    setMemberError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelMemberForm = () => {
    setIsAddingMember(false);
    setEditingMemberId(null);
    setMemberName('');
    setMemberRole('Anggota');
    setAvatarColor(AVATAR_COLORS[0]);
    setMemberError('');
  };

  const handleMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) {
      setMemberError('Masukkan nama personel');
      return;
    }

    const isStaf = memberSquadId === 'staf';
    const targetSquadId = isStaf ? 'staf' : memberSquadId || squads[0]?.id;
    if (!targetSquadId) {
      setMemberError('Pilih regu atau staf terlebih dahulu');
      return;
    }

    const resolvedType = isStaf ? 'staf' : 'anggota';

    if (editingMemberId) {
      onEditMember(editingMemberId, {
        squadId: targetSquadId,
        name: memberName.trim(),
        memberType: resolvedType,
        role: memberRole.trim() || (isStaf ? 'Staf' : 'Anggota'),
        avatarColor,
      });
    } else {
      onAddMember({
        squadId: targetSquadId,
        name: memberName.trim(),
        memberType: resolvedType,
        role: memberRole.trim() || (isStaf ? 'Staf' : 'Anggota'),
        avatarColor,
      });
    }
    cancelMemberForm();
  };

  // Squad Form Helpers
  const startEditSquad = (squad: Squad) => {
    setEditingSquadId(squad.id);
    setSquadName(squad.name);
    setSquadDesc(squad.description || '');
    setSquadColor(squad.color || AVATAR_COLORS[0]);
    setIsAddingSquad(true);
    setIsAddingMember(false);
    setSquadError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelSquadForm = () => {
    setIsAddingSquad(false);
    setEditingSquadId(null);
    setSquadName('');
    setSquadDesc('');
    setSquadColor(AVATAR_COLORS[0]);
    setSquadError('');
  };

  const handleSquadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!squadName.trim()) {
      setSquadError('Masukkan nama regu');
      return;
    }

    if (editingSquadId) {
      onEditSquad(editingSquadId, {
        name: squadName.trim(),
        description: squadDesc.trim(),
        color: squadColor,
      });
    } else {
      onAddSquad({
        name: squadName.trim(),
        description: squadDesc.trim(),
        color: squadColor,
      });
    }
    cancelSquadForm();
  };

  // Stats helpers
  const getSquadStats = (squad: Squad) => {
    const squadMembers = anggotaMembers.filter((m) => m.squadId === squad.id);
    const squadMemberIds = new Set(squadMembers.map((m) => m.id));
    const squadTx = transactions.filter(
      (tx) =>
        tx.squadId === squad.id ||
        tx.squadName === squad.name ||
        (!tx.squadId && tx.memberId && squadMemberIds.has(tx.memberId))
    );

    const totalExpense = squadTx
      .filter((tx) => tx.type === 'expense')
      .reduce((sum, curr) => sum + curr.amount, 0);

    const totalIncome = squadTx
      .filter((tx) => tx.type === 'income')
      .reduce((sum, curr) => sum + curr.amount, 0);

    return {
      totalExpense,
      totalIncome,
      txCount: squadTx.length,
    };
  };

  const getStafGroupStats = () => {
    const stafIds = new Set(stafMembers.map((s) => s.id));
    const stafTx = transactions.filter(
      (tx) =>
        tx.squadId === 'staf' ||
        tx.squadName === 'Staf' ||
        (tx.memberId && stafIds.has(tx.memberId))
    );

    const totalExpense = stafTx
      .filter((tx) => tx.type === 'expense')
      .reduce((sum, curr) => sum + curr.amount, 0);

    const totalIncome = stafTx
      .filter((tx) => tx.type === 'income')
      .reduce((sum, curr) => sum + curr.amount, 0);

    return {
      totalExpense,
      totalIncome,
      txCount: stafTx.length,
    };
  };

  const getMemberStats = (member: Member) => {
    const memberTx = transactions.filter(
      (tx) => tx.memberId === member.id || tx.memberName === member.name
    );

    const totalExpense = memberTx
      .filter((tx) => tx.type === 'expense')
      .reduce((sum, curr) => sum + curr.amount, 0);

    const totalIncome = memberTx
      .filter((tx) => tx.type === 'income')
      .reduce((sum, curr) => sum + curr.amount, 0);

    return {
      totalExpense,
      totalIncome,
      txCount: memberTx.length,
    };
  };

  const stafStats = getStafGroupStats();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Editorial Header Banner */}
      <div className="neu-flat p-5 md:p-6 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
            Manajemen Regu & Staf
          </span>
          <h2 className="text-xl md:text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight flex flex-wrap items-center gap-2">
            Halaman Regu
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
              {squads.length} Regu · {anggotaMembers.length} Anggota · {stafMembers.length} Staf
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            3 Regu masing-masing 3 anggota dan pilihan Staf beranggotakan 2 orang
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
          <button
            onClick={() => {
              if (isAddingSquad && !editingSquadId) {
                cancelSquadForm();
              } else {
                setEditingSquadId(null);
                setSquadName('');
                setSquadDesc('');
                setSquadColor(AVATAR_COLORS[squads.length % AVATAR_COLORS.length]);
                setIsAddingSquad(true);
                setIsAddingMember(false);
              }
            }}
            className="neu-btn px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-orange-600 flex items-center gap-1.5 cursor-pointer"
          >
            <Shield size={15} className="text-orange-600 dark:text-orange-400" />
            <span>+ Tambah Regu</span>
          </button>

          <button
            onClick={() => {
              if (isAddingMember && !editingMemberId) {
                cancelMemberForm();
              } else {
                openAddMemberForGroup(
                  selectedSection === 'staf' ? 'staf' : squads[0]?.id || ''
                );
              }
            }}
            className="neu-btn-primary px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-[0.98] transition-transform"
          >
            <UserPlus size={15} />
            <span>{selectedSection === 'staf' ? '+ Tambah Staf' : '+ Tambah Anggota'}</span>
          </button>
        </div>
      </div>

      {/* Pilihan Tab: Regu (3 Regu) vs Pilihan Staf (2 Orang) */}
      <div className="flex justify-center">
        <div className="neu-sunken-sm p-1.5 rounded-2xl flex items-center gap-1.5 w-full max-w-md">
          <button
            type="button"
            onClick={() => setSelectedSection('regu')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              selectedSection === 'regu'
                ? 'neu-btn text-orange-600 dark:text-orange-400 shadow-sm'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Users size={15} />
            <span>Regu ({squads.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedSection('staf')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              selectedSection === 'staf'
                ? 'neu-btn text-orange-600 dark:text-orange-400 shadow-sm'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Briefcase size={15} />
            <span>Staf ({stafMembers.length} Orang)</span>
          </button>
        </div>
      </div>

      {/* Form Tambah / Edit Regu */}
      {isAddingSquad && (
        <div className="neu-flat p-5 md:p-6 rounded-3xl border border-orange-500/25 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Shield size={16} className="text-orange-600 dark:text-orange-400" />
              {editingSquadId ? 'Edit Data Regu' : 'Tambah Regu Baru'}
            </h3>
            <button
              onClick={cancelSquadForm}
              className="neu-btn w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>

          <form onSubmit={handleSquadSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Nama Regu
                </label>
                <div className="neu-sunken rounded-2xl px-4 py-2.5">
                  <input
                    type="text"
                    placeholder="Misal: Regu 4, Regu Alpha"
                    value={squadName}
                    onChange={(e) => {
                      setSquadName(e.target.value);
                      if (squadError) setSquadError('');
                    }}
                    className="w-full bg-transparent border-none outline-none text-xs md:text-sm font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Keterangan / Deskripsi Regu
                </label>
                <div className="neu-sunken rounded-2xl px-4 py-2.5">
                  <input
                    type="text"
                    placeholder="Misal: Tim Operasional Lapangan"
                    value={squadDesc}
                    onChange={(e) => setSquadDesc(e.target.value)}
                    className="w-full bg-transparent border-none outline-none text-xs md:text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                Pilih Warna Identitas Regu
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSquadColor(c)}
                    className={`w-7 h-7 rounded-xl transition-all cursor-pointer flex items-center justify-center ${
                      squadColor === c ? 'scale-110 ring-2 ring-orange-500 shadow-md' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                  >
                    {squadColor === c && <Check size={14} className="text-white stroke-[3]" />}
                  </button>
                ))}
              </div>
            </div>

            {squadError && <div className="text-xs text-rose-500 font-semibold">{squadError}</div>}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={cancelSquadForm}
                className="neu-btn px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="neu-btn-primary px-5 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Check size={15} />
                <span>{editingSquadId ? 'Simpan Perubahan Regu' : 'Simpan Regu'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Form Tambah / Edit Anggota atau Staf */}
      {isAddingMember && (
        <div className="neu-flat p-5 md:p-6 rounded-3xl border border-orange-500/25 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <UserPlus size={16} className="text-orange-600 dark:text-orange-400" />
              {editingMemberId
                ? 'Edit Data Personel'
                : memberSquadId === 'staf'
                ? 'Tambah Staf Baru'
                : 'Tambah Anggota Regu'}
            </h3>
            <button
              onClick={cancelMemberForm}
              className="neu-btn w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>

          <form onSubmit={handleMemberSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Pilih Regu / Staf */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Penempatan (Regu / Staf)
                </label>
                <div className="neu-sunken rounded-2xl px-3.5 py-2.5">
                  <select
                    value={memberSquadId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMemberSquadId(val);
                      if (val === 'staf' && memberRole === 'Anggota') {
                        setMemberRole('Staf');
                      } else if (val !== 'staf' && memberRole === 'Staf') {
                        setMemberRole('Anggota');
                      }
                    }}
                    className="w-full bg-transparent border-none outline-none text-xs md:text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    {squads.map((sq) => (
                      <option key={sq.id} value={sq.id} className="dark:bg-slate-900">
                        {sq.name} (Anggota)
                      </option>
                    ))}
                    <option value="staf" className="dark:bg-slate-900">
                      Staf
                    </option>
                  </select>
                </div>
              </div>

              {/* Input Nama */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Nama Lengkap / Panggilan
                </label>
                <div className="neu-sunken rounded-2xl px-4 py-2.5">
                  <input
                    type="text"
                    placeholder="Misal: Ahmad Fauzi"
                    value={memberName}
                    onChange={(e) => {
                      setMemberName(e.target.value);
                      if (memberError) setMemberError('');
                    }}
                    className="w-full bg-transparent border-none outline-none text-xs md:text-sm font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                    autoFocus
                  />
                </div>
              </div>

              {/* Input Peran / Jabatan */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Jabatan / Keterangan
                </label>
                <div className="neu-sunken rounded-2xl px-4 py-2.5">
                  <input
                    type="text"
                    placeholder={
                      memberSquadId === 'staf' ? 'Misal: Staf Administrasi' : 'Misal: Anggota 1'
                    }
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value)}
                    className="w-full bg-transparent border-none outline-none text-xs md:text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
              </div>
            </div>

            {/* Pilihan Warna Avatar */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                Pilih Warna Identitas Avatar
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatarColor(c)}
                    className={`w-7 h-7 rounded-xl transition-all cursor-pointer flex items-center justify-center ${
                      avatarColor === c ? 'scale-110 ring-2 ring-orange-500 shadow-md' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                  >
                    {avatarColor === c && <Check size={14} className="text-white stroke-[3]" />}
                  </button>
                ))}
              </div>
            </div>

            {memberError && <div className="text-xs text-rose-500 font-semibold">{memberError}</div>}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={cancelMemberForm}
                className="neu-btn px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="neu-btn-primary px-5 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Check size={15} />
                <span>{editingMemberId ? 'Simpan Perubahan' : 'Simpan Personel'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW 1: DAFTAR 3 REGU (Masing-masing beranggotakan 3 orang, TANPA staf di tiap regu) */}
      {selectedSection === 'regu' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {squads.map((squad) => {
            const squadAnggota = anggotaMembers.filter((m) => m.squadId === squad.id);
            const stats = getSquadStats(squad);
            const isDeletingSq = deletingSquadId === squad.id;

            return (
              <div
                key={squad.id}
                className="neu-flat p-5 rounded-3xl relative overflow-hidden space-y-4 flex flex-col justify-between"
              >
                {/* Regu Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-extrabold text-sm shadow-md shrink-0"
                      style={{ backgroundColor: squad.color || '#f97316' }}
                    >
                      <Users size={20} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg font-extrabold text-slate-800 dark:text-slate-100 truncate">
                        {squad.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {squad.description || 'Regu Operasional'}
                      </p>
                    </div>
                  </div>

                  {/* Regu Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => startEditSquad(squad)}
                      className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-400 hover:text-orange-600 cursor-pointer"
                      title="Edit Regu"
                    >
                      <Edit2 size={13} />
                    </button>
                    {squads.length > 1 && (
                      <button
                        onClick={() => setDeletingSquadId(squad.id)}
                        className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Hapus Regu"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Regu Financial Summary */}
                <div className="neu-sunken-sm p-3.5 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold pb-1.5 border-b border-black/[0.04] dark:border-white/[0.05]">
                    <span className="text-slate-600 dark:text-slate-300">Jumlah Anggota</span>
                    <span className="text-orange-600 dark:text-orange-400 font-bold">
                      {squadAnggota.length} Orang
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
                      <ArrowDownRight size={13} className="text-rose-500" />
                      Pengeluaran Regu:
                    </span>
                    <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                      {formatRupiah(stats.totalExpense)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
                      <ArrowUpRight size={13} className="text-emerald-500" />
                      Pemasukan Regu:
                    </span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatRupiah(stats.totalIncome)}
                    </span>
                  </div>
                </div>

                {/* Daftar Anggota (3 Orang per Regu) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <UserCheck size={14} className="text-orange-600 dark:text-orange-400" />
                      Anggota ({squadAnggota.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => openAddMemberForGroup(squad.id)}
                      className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <Plus size={12} />
                      Tambah
                    </button>
                  </div>

                  {squadAnggota.length === 0 ? (
                    <div className="neu-sunken-sm p-3 rounded-xl text-center text-[11px] text-slate-400">
                      Belum ada anggota di regu ini
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {squadAnggota.map((member) => {
                        const mStats = getMemberStats(member);
                        const initials = member.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .substring(0, 2)
                          .toUpperCase();
                        const isDeletingMem = deletingMemberId === member.id;

                        return (
                          <div
                            key={member.id}
                            className="neu-flat p-2.5 rounded-2xl flex items-center justify-between gap-2 relative"
                          >
                            <button
                              type="button"
                              onClick={() => onSelectMemberFilter(member.name, squad.id)}
                              className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer group"
                              title={`Lihat transaksi ${member.name}`}
                            >
                              <div
                                className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold text-xs shadow-xs shrink-0"
                                style={{ backgroundColor: member.avatarColor || '#f97316' }}
                              >
                                {initials}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                                  {member.name}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                  {member.role || 'Anggota'} · {mStats.txCount} transaksi
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditMember(member)}
                                className="neu-btn w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-orange-600 cursor-pointer"
                                title="Edit Anggota"
                              >
                                <Edit2 size={11} />
                              </button>
                              {members.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => setDeletingMemberId(member.id)}
                                  className="neu-btn w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                                  title="Hapus Anggota"
                                >
                                  <Trash2 size={11} />
                                </button>
                              )}
                            </div>

                            {isDeletingMem && (
                              <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-xs rounded-2xl flex items-center justify-between px-3 z-10 animate-fade-in">
                                <span className="text-[11px] font-bold text-white truncate">
                                  Hapus {member.name}?
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setDeletingMemberId(null)}
                                    className="px-2 py-1 rounded-md bg-white/20 text-white text-[10px] cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteMember(member.id);
                                      setDeletingMemberId(null);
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
                  )}
                </div>

                {/* Action: View All Transactions for this Regu */}
                <button
                  type="button"
                  onClick={() => onSelectSquadFilter(squad.id)}
                  className="neu-btn w-full py-2 px-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-orange-600 dark:hover:text-orange-400 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Receipt size={13} />
                  <span>Lihat Transaksi {squad.name} ({stats.txCount})</span>
                  <ChevronRight size={13} />
                </button>

                {/* Delete Squad Confirmation Overlay */}
                {isDeletingSq && (
                  <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-xs rounded-3xl flex flex-col items-center justify-center p-5 z-20 animate-fade-in text-center space-y-3">
                    <span className="text-xs font-bold text-white">
                      Hapus "{squad.name}" beserta {squadAnggota.length} anggota di dalamnya?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDeletingSquadId(null)}
                        className="px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-medium cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteSquad(squad.id);
                          setDeletingSquadId(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Ya, Hapus Regu
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: PILIHAN STAF (Beranggotakan 2 Orang) */}
      {selectedSection === 'staf' && (
        <div className="space-y-5 animate-fade-in">
          {/* Staf Summary Card */}
          <div className="neu-flat p-5 md:p-6 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-md shrink-0">
                <Briefcase size={22} />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  Tim Staf
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-600 dark:text-orange-400">
                    {stafMembers.length} Orang
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Personel staf pengelola administrasi dan keuangan lintas regu
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="neu-sunken-sm px-3.5 py-2 rounded-2xl">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px]">
                  Total Pengeluaran Staf
                </span>
                <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  {formatRupiah(stafStats.totalExpense)}
                </span>
              </div>
              <div className="neu-sunken-sm px-3.5 py-2 rounded-2xl">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px]">
                  Total Pemasukan Staf
                </span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatRupiah(stafStats.totalIncome)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSelectSquadFilter('staf')}
                className="neu-btn px-3.5 py-2.5 rounded-xl text-xs font-bold text-orange-600 dark:text-orange-400 flex items-center gap-1.5 cursor-pointer"
              >
                <Receipt size={14} />
                <span>Transaksi Staf ({stafStats.txCount})</span>
              </button>
            </div>
          </div>

          {/* 2 Staf Cards Grid */}
          {stafMembers.length === 0 ? (
            <div className="neu-flat p-10 rounded-3xl text-center space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Belum ada anggota staf yang ditambahkan.
              </p>
              <button
                type="button"
                onClick={() => openAddMemberForGroup('staf')}
                className="neu-btn-primary px-4 py-2 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus size={14} />
                <span>Tambah Staf</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {stafMembers.map((staf) => {
                const sStats = getMemberStats(staf);
                const initials = staf.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .substring(0, 2)
                  .toUpperCase();
                const isDeletingMem = deletingMemberId === staf.id;

                return (
                  <div
                    key={staf.id}
                    className="neu-flat p-5 rounded-3xl relative overflow-hidden flex flex-col justify-between gap-4 transition-transform hover:translate-y-[-2px]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div
                          className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-extrabold text-sm shadow-md shrink-0"
                          style={{ backgroundColor: staf.avatarColor || '#f97316' }}
                        >
                          {initials}
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-slate-800 dark:text-slate-100 leading-tight">
                            {staf.name}
                          </h4>
                          <span className="text-xs text-orange-600 dark:text-orange-400 font-semibold">
                            {staf.role || 'Staf'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditMember(staf)}
                          className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-400 hover:text-orange-600 cursor-pointer"
                          title="Edit Staf"
                        >
                          <Edit2 size={13} />
                        </button>
                        {members.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setDeletingMemberId(staf.id)}
                            className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                            title="Hapus Staf"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="neu-sunken-sm p-3.5 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
                          <ArrowDownRight size={13} className="text-rose-500" />
                          Total Pengeluaran:
                        </span>
                        <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                          {formatRupiah(sStats.totalExpense)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
                          <ArrowUpRight size={13} className="text-emerald-500" />
                          Total Pemasukan:
                        </span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatRupiah(sStats.totalIncome)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-black/[0.04] dark:border-white/[0.05]">
                        <span>Jumlah Transaksi</span>
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                          {sStats.txCount} dicatat
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectMemberFilter(staf.name, 'staf')}
                      className="neu-btn w-full py-2 px-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-orange-600 dark:hover:text-orange-400 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Receipt size={13} />
                      <span>Lihat Transaksi {staf.name} ({sStats.txCount})</span>
                      <ChevronRight size={13} />
                    </button>

                    {isDeletingMem && (
                      <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-xs rounded-3xl flex flex-col items-center justify-center p-4 z-10 animate-fade-in text-center space-y-3">
                        <span className="text-xs font-bold text-white">
                          Hapus staf "{staf.name}"?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDeletingMemberId(null)}
                            className="px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-medium cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteMember(staf.id);
                              setDeletingMemberId(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Ya, Hapus
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
