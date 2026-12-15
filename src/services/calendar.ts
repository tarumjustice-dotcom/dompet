import { clearCachedToken, getAccessToken } from './googleAuth';

export interface CalendarListEntry {
  id: string;
  summary: string;
  primary?: boolean;
  accessRole?: string;
  backgroundColor?: string;
}

export interface CalendarEventItem {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  start: {
    date?: string;
    dateTime?: string;
    timeZone?: string;
  };
  end: {
    date?: string;
    dateTime?: string;
    timeZone?: string;
  };
}

export interface CalendarEventInput {
  summary: string;
  description?: string;
  location?: string;
  date: string; // YYYY-MM-DD
  allDay: boolean;
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
}

async function requireToken(): Promise<string> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('SESI_CALENDAR_KOSONG');
  }
  return token;
}

async function handleCalendarResponse(response: Response): Promise<Response> {
  if (response.status === 401 || response.status === 403) {
    clearCachedToken();
    throw new Error('SESI_CALENDAR_KEDALUWARSA');
  }

  if (!response.ok) {
    let message = `Gagal mengakses Google Calendar (Kode ${response.status})`;
    try {
      const data = await response.json();
      if (data?.error?.message) {
        message = data.error.message;
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  return response;
}

export async function listCalendars(): Promise<CalendarListEntry[]> {
  const token = await requireToken();
  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader',
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  await handleCalendarResponse(res);
  const data = await res.json();
  return Array.isArray(data.items) ? (data.items as CalendarListEntry[]) : [];
}

export async function listCalendarEvents(
  calendarId: string = 'primary',
  searchQuery?: string
): Promise<CalendarEventItem[]> {
  const token = await requireToken();
  const params = new URLSearchParams({
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '30',
    timeMin: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
  });
  if (searchQuery && searchQuery.trim()) {
    params.set('q', searchQuery.trim());
  }

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId
    )}/events?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  await handleCalendarResponse(res);
  const data = await res.json();
  return Array.isArray(data.items) ? (data.items as CalendarEventItem[]) : [];
}

function buildEventResource(input: CalendarEventInput) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';

  if (input.allDay) {
    const startDate = new Date(`${input.date}T00:00:00`);
    const nextDay = new Date(startDate);
    nextDay.setDate(nextDay.getDate() + 1);
    const endDateStr = `${nextDay.getFullYear()}-${String(nextDay.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(nextDay.getDate()).padStart(2, '0')}`;

    return {
      summary: input.summary.trim(),
      description: input.description?.trim() || undefined,
      location: input.location?.trim() || undefined,
      start: { date: input.date },
      end: { date: endDateStr },
    };
  }

  const startHHmm = input.startTime || '09:00';
  const endHHmm = input.endTime || '10:00';
  const startLocal = new Date(`${input.date}T${startHHmm}:00`);
  let endLocal = new Date(`${input.date}T${endHHmm}:00`);
  if (endLocal <= startLocal) {
    endLocal = new Date(startLocal.getTime() + 60 * 60 * 1000);
  }

  return {
    summary: input.summary.trim(),
    description: input.description?.trim() || undefined,
    location: input.location?.trim() || undefined,
    start: { dateTime: startLocal.toISOString(), timeZone },
    end: { dateTime: endLocal.toISOString(), timeZone },
  };
}

export async function createCalendarEvent(
  calendarId: string = 'primary',
  input: CalendarEventInput
): Promise<CalendarEventItem> {
  const token = await requireToken();
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId
    )}/events`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(buildEventResource(input)),
    }
  );
  await handleCalendarResponse(res);
  return (await res.json()) as CalendarEventItem;
}

export async function updateCalendarEvent(
  calendarId: string = 'primary',
  eventId: string,
  input: CalendarEventInput
): Promise<CalendarEventItem> {
  const token = await requireToken();
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId
    )}/events/${encodeURIComponent(eventId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(buildEventResource(input)),
    }
  );
  await handleCalendarResponse(res);
  return (await res.json()) as CalendarEventItem;
}

export async function deleteCalendarEvent(
  calendarId: string = 'primary',
  eventId: string
): Promise<void> {
  const token = await requireToken();
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId
    )}/events/${encodeURIComponent(eventId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  await handleCalendarResponse(res);
}
