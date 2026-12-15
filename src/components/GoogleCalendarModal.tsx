import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  X,
  Calendar as CalendarIcon,
  Plus,
  RefreshCw,
  Search,
  ExternalLink,
  Trash2,
  Edit3,
  Clock,
  MapPin,
  Check,
  AlertTriangle,
  LogOut,
  ShieldAlert,
  HandCoins,
} from 'lucide-react';
import { LoanRecord, formatRupiah, getTodayDateString } from '../types';
import {
  CalendarEventInput,
  CalendarEventItem,
  CalendarListEntry,
  createCalendarEvent,
  deleteCalendarEvent,
  listCalendarEvents,
  listCalendars,
  updateCalendarEvent,
} from '../services/calendar';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  googleConnected: boolean;
  googleUserEmail: string | null;
  isAuthenticating: boolean;
  authError?: string;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  loans: LoanRecord[];
}

type PendingCalendarAction =
  | { type: 'create-event'; calendarId: string; calendarName: string; input: CalendarEventInput }
  | {
      type: 'update-event';
      calendarId: string;
      calendarName: string;
      eventId: string;
      input: CalendarEventInput;
    }
  | { type: 'delete-event'; calendarId: string; calendarName: string; event: CalendarEventItem };

function formatEventTimeRange(ev: CalendarEventItem): string {
  if (ev.start.date && !ev.start.dateTime) {
    try {
      const formatted = new Intl.DateTimeFormat('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(`${ev.start.date}T00:00:00`));
      return `${formatted} · Sepanjang hari`;
    } catch {
      return `${ev.start.date} · Sepanjang hari`;
    }
  }

  if (ev.start.dateTime) {
    try {
      const startDt = new Date(ev.start.dateTime);
      const datePart = new Intl.DateTimeFormat('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(startDt);
      const startTime = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(startDt);
      const endTime = ev.end.dateTime
        ? new Intl.DateTimeFormat('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }).format(new Date(ev.end.dateTime))
        : '';
      return `${datePart} · ${startTime}${endTime ? ` - ${endTime}` : ''}`;
    } catch {
      return ev.start.dateTime;
    }
  }

  return '-';
}

function extractTimeHHmm(iso?: string, fallback: string = '09:00'): string {
  if (!iso) return fallback;
  try {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return fallback;
  }
}

function extractDateYYYYMMDD(ev: CalendarEventItem): string {
  if (ev.start.date) return ev.start.date;
  if (ev.start.dateTime) {
    const d = new Date(ev.start.dateTime);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }
  return getTodayDateString();
}

export const GoogleCalendarModal: React.FC<GoogleCalendarModalProps> = ({
  isOpen,
  onClose,
  googleConnected,
  googleUserEmail,
  isAuthenticating,
  authError,
  onGoogleSignIn,
  onGoogleSignOut,
  loans,
}) => {
  const [calendars, setCalendars] = useState<CalendarListEntry[]>([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>('primary');
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [calendarError, setCalendarError] = useState<string>('');
  const [needsReauth, setNeedsReauth] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string>('');

  // Form states for Create/Edit
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [summary, setSummary] = useState<string>('');
  const [eventDate, setEventDate] = useState<string>(getTodayDateString());
  const [allDay, setAllDay] = useState<boolean>(false);
  const [startTime, setStartTime] = useState<string>('09:00');
  const [endTime, setEndTime] = useState<string>('10:00');
  const [location, setLocation] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  // Confirmation modal state
  const [pendingAction, setPendingAction] = useState<PendingCalendarAction | null>(null);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);

  const unpaidLoans = useMemo(
    () => loans.filter((l) => l.status === 'unpaid'),
    [loans]
  );

  const selectedCalendarName = useMemo(() => {
    const found = calendars.find((c) => c.id === selectedCalendarId);
    return found?.summary || 'Kalender Utama';
  }, [calendars, selectedCalendarId]);

  const showTempSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 3500);
  };

  const fetchCalendarData = useCallback(async () => {
    if (!googleConnected) return;
    setIsLoading(true);
    setCalendarError('');
    setNeedsReauth(false);
    try {
      const calList = await listCalendars();
      setCalendars(calList);

      let activeCalId = selectedCalendarId;
      if (
        calList.length > 0 &&
        !calList.some((c) => c.id === selectedCalendarId)
      ) {
        const primary = calList.find((c) => c.primary) || calList[0];
        activeCalId = primary.id;
        setSelectedCalendarId(activeCalId);
      }

      const evList = await listCalendarEvents(activeCalId, searchQuery);
      setEvents(evList);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memuat Google Calendar.';
      if (msg === 'SESI_CALENDAR_KOSONG' || msg === 'SESI_CALENDAR_KEDALUWARSA') {
        setNeedsReauth(true);
        setCalendarError(
          'Sesi Google Calendar belum aktif atau kedaluwarsa. Silakan Sign in with Google kembali.'
        );
      } else {
        setCalendarError(msg);
      }
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, [googleConnected, selectedCalendarId, searchQuery]);

  useEffect(() => {
    if (isOpen && googleConnected) {
      fetchCalendarData();
    } else if (!googleConnected) {
      setCalendars([]);
      setEvents([]);
      setCalendarError('');
      setNeedsReauth(false);
    }
  }, [isOpen, googleConnected, fetchCalendarData]);

  const resetForm = () => {
    setIsFormOpen(false);
    setEditingEventId(null);
    setSummary('');
    setEventDate(getTodayDateString());
    setAllDay(false);
    setStartTime('09:00');
    setEndTime('10:00');
    setLocation('');
    setDescription('');
    setFormError('');
  };

  const openCreateForm = (prefill?: Partial<CalendarEventInput>) => {
    setEditingEventId(null);
    setSummary(prefill?.summary || '');
    setEventDate(prefill?.date || getTodayDateString());
    setAllDay(prefill?.allDay ?? false);
    setStartTime(prefill?.startTime || '09:00');
    setEndTime(prefill?.endTime || '10:00');
    setLocation(prefill?.location || '');
    setDescription(prefill?.description || '');
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (ev: CalendarEventItem) => {
    const isAllDayEvent = Boolean(ev.start.date && !ev.start.dateTime);
    setEditingEventId(ev.id);
    setSummary(ev.summary || '');
    setEventDate(extractDateYYYYMMDD(ev));
    setAllDay(isAllDayEvent);
    setStartTime(extractTimeHHmm(ev.start.dateTime, '09:00'));
    setEndTime(extractTimeHHmm(ev.end.dateTime, '10:00'));
    setLocation(ev.location || '');
    setDescription(ev.description || '');
    setFormError('');
    setIsFormOpen(true);
  };

  const handlePrepareFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) {
      setFormError('Judul acara / pengingat wajib diisi.');
      return;
    }

    const input: CalendarEventInput = {
      summary: summary.trim(),
      description: description.trim() || undefined,
      location: location.trim() || undefined,
      date: eventDate,
      allDay,
      startTime,
      endTime,
    };

    if (editingEventId) {
      setPendingAction({
        type: 'update-event',
        calendarId: selectedCalendarId,
        calendarName: selectedCalendarName,
        eventId: editingEventId,
        input,
      });
    } else {
      setPendingAction({
        type: 'create-event',
        calendarId: selectedCalendarId,
        calendarName: selectedCalendarName,
        input,
      });
    }
  };

  const handleScheduleLoanReminder = (loan: LoanRecord) => {
    const labelJenis = loan.type === 'lent' ? 'Piutang' : 'Utang';
    openCreateForm({
      summary: `Pengingat ${labelJenis}: ${loan.personName} (${formatRupiah(loan.amount)})`,
      description: `Keperluan: ${loan.note}\nTanggal pinjaman: ${loan.date}\nNominal: ${formatRupiah(
        loan.amount
      )}\nDibuat dari Keuangan Ident`,
      date: getTodayDateString(),
      allDay: false,
      startTime: '09:00',
      endTime: '09:30',
    });
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setIsExecuting(true);
    setCalendarError('');

    try {
      if (pendingAction.type === 'create-event') {
        await createCalendarEvent(pendingAction.calendarId, pendingAction.input);
        showTempSuccess(`Acara "${pendingAction.input.summary}" ditambahkan ke Google Calendar.`);
        resetForm();
      } else if (pendingAction.type === 'update-event') {
        await updateCalendarEvent(
          pendingAction.calendarId,
          pendingAction.eventId,
          pendingAction.input
        );
        showTempSuccess(`Acara "${pendingAction.input.summary}" berhasil diperbarui.`);
        resetForm();
      } else if (pendingAction.type === 'delete-event') {
        await deleteCalendarEvent(pendingAction.calendarId, pendingAction.event.id);
        showTempSuccess(
          `Acara "${pendingAction.event.summary || 'Tanpa Judul'}" telah dihapus dari Google Calendar.`
        );
      }

      setPendingAction(null);
      await fetchCalendarData();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Operasi Google Calendar gagal.';
      if (msg === 'SESI_CALENDAR_KOSONG' || msg === 'SESI_CALENDAR_KEDALUWARSA') {
        setNeedsReauth(true);
        setCalendarError(
          'Sesi Google Calendar berakhir. Silakan Sign in with Google kembali.'
        );
      } else {
        setCalendarError(msg);
      }
      setPendingAction(null);
    } finally {
      setIsExecuting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="neu-flat p-5 md:p-6 rounded-3xl max-w-2xl w-full relative max-h-[90vh] flex flex-col space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-black/[0.04] dark:border-white/[0.05]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl neu-convex flex items-center justify-center text-orange-500">
              <CalendarIcon size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                Google Calendar · Keuangan Ident
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Jadwalkan pengingat tagihan, hutang piutang, dan pantau acara kalender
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
              <div className="w-12 h-12 rounded-2xl neu-convex mx-auto flex items-center justify-center text-orange-500">
                <CalendarIcon size={24} />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {needsReauth
                    ? 'Hubungkan Ulang Google Calendar'
                    : 'Hubungkan Akun Google Anda'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Masuk dengan Google untuk melihat jadwal acara Anda, menjadwalkan pengingat jatuh tempo tagihan maupun hutang piutang, dan mengelola acara di Google Calendar.
                </p>
              </div>

              {(calendarError || authError) && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium text-left flex items-start gap-2">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>{calendarError || authError}</span>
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
              {/* Account & Calendar Selector Bar */}
              <div className="neu-sunken-sm px-3.5 py-2.5 rounded-2xl flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100 truncate max-w-[180px]">
                    {googleUserEmail || 'Akun Google'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {calendars.length > 0 && (
                    <select
                      value={selectedCalendarId}
                      onChange={(e) => setSelectedCalendarId(e.target.value)}
                      className="neu-btn px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-slate-700 dark:text-slate-200 bg-transparent outline-none cursor-pointer max-w-[180px]"
                    >
                      {calendars.map((cal) => (
                        <option key={cal.id} value={cal.id} className="dark:bg-slate-900">
                          {cal.summary} {cal.primary ? '(Utama)' : ''}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={fetchCalendarData}
                    disabled={isLoading}
                    className="neu-btn px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer hover:text-orange-600"
                  >
                    <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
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
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-fade-in">
                  <Check size={15} className="shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              {calendarError && (
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <AlertTriangle size={15} className="shrink-0" />
                    <span>{calendarError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={fetchCalendarData}
                    className="text-[11px] font-bold underline shrink-0 cursor-pointer"
                  >
                    Coba Lagi
                  </button>
                </div>
              )}

              {/* Quick Reminder From Unpaid Loans (if any) */}
              {!isFormOpen && unpaidLoans.length > 0 && (
                <div className="neu-sunken-sm p-3 rounded-2xl space-y-2 border border-orange-500/20">
                  <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <HandCoins size={13} className="text-orange-500" />
                    <span>Buat Pengingat Cepat dari Hutang Piutang Aktif</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {unpaidLoans.slice(0, 5).map((loan) => (
                      <button
                        key={loan.id}
                        type="button"
                        onClick={() => handleScheduleLoanReminder(loan)}
                        className="neu-btn px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-orange-600 dark:text-orange-400 cursor-pointer"
                      >
                        + {loan.personName} ({formatRupiah(loan.amount)})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Create / Edit Form or Search + Add Bar */}
              {isFormOpen ? (
                <form
                  onSubmit={handlePrepareFormSubmit}
                  className="neu-flat p-4 rounded-2xl space-y-3 border border-orange-500/25"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {editingEventId ? 'Edit Acara Kalender' : 'Tambah Pengingat / Acara Baru'}
                    </span>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>

                  <div className="neu-sunken rounded-xl px-3 py-2">
                    <input
                      type="text"
                      placeholder="Judul acara atau pengingat (misal: Bayar tagihan listrik)"
                      value={summary}
                      onChange={(e) => {
                        setSummary(e.target.value);
                        if (formError) setFormError('');
                      }}
                      className="w-full bg-transparent border-none outline-none text-xs font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
                    <div className="neu-sunken rounded-xl px-3 py-2 flex items-center gap-2">
                      <CalendarIcon size={14} className="text-orange-500 shrink-0" />
                      <input
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="w-full bg-transparent border-none outline-none text-xs font-mono text-slate-800 dark:text-slate-100"
                      />
                    </div>

                    <label className="neu-sunken-sm rounded-xl px-3 py-2 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allDay}
                        onChange={(e) => setAllDay(e.target.checked)}
                        className="accent-orange-500"
                      />
                      <span>Acara sepanjang hari</span>
                    </label>
                  </div>

                  {!allDay && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="neu-sunken rounded-xl px-3 py-2 flex items-center gap-2">
                        <Clock size={14} className="text-slate-400 shrink-0" />
                        <span className="text-[11px] text-slate-400">Mulai</span>
                        <input
                          type="time"
                          value={startTime}
                          onChange={(e) => setStartTime(e.target.value)}
                          className="w-full bg-transparent border-none outline-none text-xs font-mono text-slate-800 dark:text-slate-100"
                        />
                      </div>
                      <div className="neu-sunken rounded-xl px-3 py-2 flex items-center gap-2">
                        <Clock size={14} className="text-slate-400 shrink-0" />
                        <span className="text-[11px] text-slate-400">Selesai</span>
                        <input
                          type="time"
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                          className="w-full bg-transparent border-none outline-none text-xs font-mono text-slate-800 dark:text-slate-100"
                        />
                      </div>
                    </div>
                  )}

                  <div className="neu-sunken rounded-xl px-3 py-2 flex items-center gap-2">
                    <MapPin size={14} className="text-slate-400 shrink-0" />
                    <input
                      type="text"
                      placeholder="Lokasi (opsional)"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                    />
                  </div>

                  <div className="neu-sunken rounded-xl px-3 py-2">
                    <textarea
                      rows={2}
                      placeholder="Catatan / deskripsi acara (opsional)"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 resize-none"
                    />
                  </div>

                  {formError && (
                    <div className="text-[11px] text-rose-500 font-medium">{formError}</div>
                  )}

                  <button
                    type="submit"
                    className="neu-btn-primary w-full py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {editingEventId ? 'Simpan Perubahan Acara' : 'Tambahkan ke Google Calendar'}
                  </button>
                </form>
              ) : (
                <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                  <button
                    type="button"
                    onClick={() => openCreateForm()}
                    className="neu-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus size={15} />
                    <span>Buat Pengingat / Acara</span>
                  </button>

                  <div className="neu-sunken-sm px-3 py-2 rounded-xl flex items-center gap-2 flex-1">
                    <Search size={14} className="text-slate-400 shrink-0" />
                    <input
                      type="text"
                      placeholder="Cari jadwal acara di Google Calendar..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                    />
                  </div>
                </div>
              )}

              {/* Events List */}
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {isLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="neu-sunken-sm p-3.5 rounded-2xl animate-pulse flex items-center gap-3"
                      >
                        <div className="w-8 h-8 rounded-xl bg-slate-300/60 dark:bg-slate-700/60" />
                        <div className="space-y-1.5 flex-1">
                          <div className="h-3 w-48 rounded bg-slate-300/60 dark:bg-slate-700/60" />
                          <div className="h-2.5 w-32 rounded bg-slate-300/40 dark:bg-slate-700/40" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : events.length === 0 ? (
                  <div className="neu-sunken-sm py-10 px-4 rounded-2xl text-center space-y-1.5">
                    <CalendarIcon size={24} className="mx-auto text-slate-400" />
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Belum ada acara pada rentang waktu ini
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Klik "Buat Pengingat / Acara" untuk menambahkan jadwal keuangan ke Google Calendar Anda.
                    </p>
                  </div>
                ) : (
                  events.map((ev) => (
                    <div
                      key={ev.id}
                      className="neu-flat p-3 rounded-2xl flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-xl neu-convex flex items-center justify-center text-orange-500 shrink-0 mt-0.5">
                          <CalendarIcon size={15} />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {ev.summary || '(Tanpa Judul)'}
                          </div>
                          <div className="text-[11px] text-orange-600 dark:text-orange-400 font-semibold">
                            {formatEventTimeRange(ev)}
                          </div>
                          {ev.location && (
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                              <MapPin size={10} className="shrink-0" />
                              <span className="truncate">{ev.location}</span>
                            </div>
                          )}
                          {ev.description && (
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2">
                              {ev.description}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {ev.htmlLink && (
                          <a
                            href={ev.htmlLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-500 hover:text-orange-600"
                            title="Buka di Google Calendar"
                          >
                            <ExternalLink size={13} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditForm(ev)}
                          className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-500 hover:text-orange-600 cursor-pointer"
                          title="Edit Acara"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              type: 'delete-event',
                              calendarId: selectedCalendarId,
                              calendarName: selectedCalendarName,
                              event: ev,
                            })
                          }
                          className="neu-btn w-7 h-7 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Hapus Acara"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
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

        {/* Explicit User Confirmation Modal for All Mutating / Destructive Calendar Operations */}
        {pendingAction && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
            <div className="neu-flat p-5 rounded-3xl max-w-md w-full space-y-4 border border-orange-500/25">
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-xl neu-convex flex items-center justify-center shrink-0 ${
                    pendingAction.type === 'delete-event' ? 'text-rose-500' : 'text-orange-500'
                  }`}
                >
                  <ShieldAlert size={18} />
                </div>
                <div className="space-y-1.5 min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {pendingAction.type === 'create-event' && 'Konfirmasi Tambah Acara Kalender'}
                    {pendingAction.type === 'update-event' && 'Konfirmasi Perbarui Acara Kalender'}
                    {pendingAction.type === 'delete-event' && 'Konfirmasi Hapus Acara Kalender'}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pendingAction.type === 'create-event' && (
                      <>
                        Tambahkan acara <strong>"{pendingAction.input.summary}"</strong> pada tanggal{' '}
                        <strong className="font-mono">{pendingAction.input.date}</strong> ke kalender{' '}
                        <strong>{pendingAction.calendarName}</strong>?
                      </>
                    )}
                    {pendingAction.type === 'update-event' && (
                      <>
                        Perbarui detail acara <strong>"{pendingAction.input.summary}"</strong> pada tanggal{' '}
                        <strong className="font-mono">{pendingAction.input.date}</strong> di kalender{' '}
                        <strong>{pendingAction.calendarName}</strong>?
                      </>
                    )}
                    {pendingAction.type === 'delete-event' && (
                      <>
                        Hapus permanen acara{' '}
                        <strong className="text-rose-600 dark:text-rose-400">
                          "{pendingAction.event.summary || '(Tanpa Judul)'}"
                        </strong>{' '}
                        dari kalender <strong>{pendingAction.calendarName}</strong>? Tindakan ini tidak dapat dibatalkan.
                      </>
                    )}
                  </p>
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
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold text-white cursor-pointer transition-all ${
                    pendingAction.type === 'delete-event'
                      ? 'bg-rose-600 hover:bg-rose-700 shadow-md'
                      : 'neu-btn-primary'
                  }`}
                >
                  {isExecuting
                    ? 'Memproses...'
                    : pendingAction.type === 'delete-event'
                    ? 'Hapus Acara'
                    : 'Konfirmasi & Simpan'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
