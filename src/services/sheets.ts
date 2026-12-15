import { LoanRecord, Transaction, formatRupiah } from '../types';
import { clearCachedToken, getAccessToken } from './googleAuth';
import { findOrCreateAppFolder } from './drive';

export interface SpreadsheetListItem {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SheetTabInfo {
  sheetId: number;
  title: string;
  rowCount?: number;
  columnCount?: number;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl?: string;
  sheets: SheetTabInfo[];
}

async function requireToken(): Promise<string> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('SESI_SHEETS_KOSONG');
  }
  return token;
}

async function handleSheetsResponse(response: Response): Promise<Response> {
  if (response.status === 401 || response.status === 403) {
    clearCachedToken();
    throw new Error('SESI_SHEETS_KEDALUWARSA');
  }

  if (!response.ok) {
    let message = `Gagal mengakses Google Sheets (Kode ${response.status})`;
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

function escapeSheetTitle(title: string): string {
  return `'${title.replace(/'/g, "''")}'`;
}

export async function listUserSpreadsheets(
  searchQuery?: string
): Promise<SpreadsheetListItem[]> {
  const token = await requireToken();
  const queryParts = [
    "mimeType = 'application/vnd.google-apps.spreadsheet'",
    'trashed = false',
  ];

  if (searchQuery && searchQuery.trim()) {
    const escaped = searchQuery.trim().replace(/'/g, "\\'");
    queryParts.push(`name contains '${escaped}'`);
  }

  const q = encodeURIComponent(queryParts.join(' and '));
  const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime%20desc&pageSize=25&fields=${fields}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  await handleSheetsResponse(res);
  const data = await res.json();
  return Array.isArray(data.files) ? (data.files as SpreadsheetListItem[]) : [];
}

export async function getSpreadsheetMetadata(
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const token = await requireToken();
  const fields = encodeURIComponent(
    'spreadsheetId,properties.title,spreadsheetUrl,sheets.properties(sheetId,title,gridProperties)'
  );
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=${fields}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  await handleSheetsResponse(res);
  const data = await res.json();

  const sheets: SheetTabInfo[] = Array.isArray(data.sheets)
    ? data.sheets.map(
        (s: {
          properties?: {
            sheetId?: number;
            title?: string;
            gridProperties?: { rowCount?: number; columnCount?: number };
          };
        }) => ({
          sheetId: s.properties?.sheetId ?? 0,
          title: s.properties?.title || 'Sheet',
          rowCount: s.properties?.gridProperties?.rowCount,
          columnCount: s.properties?.gridProperties?.columnCount,
        })
      )
    : [];

  return {
    spreadsheetId: data.spreadsheetId || spreadsheetId,
    title: data.properties?.title || 'Spreadsheet Tanpa Judul',
    spreadsheetUrl: data.spreadsheetUrl,
    sheets,
  };
}

export async function readSheetValues(
  spreadsheetId: string,
  sheetTitle: string,
  cellRange: string = 'A1:K100'
): Promise<string[][]> {
  const token = await requireToken();
  const fullRange = encodeURIComponent(`${escapeSheetTitle(sheetTitle)}!${cellRange}`);
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${fullRange}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  await handleSheetsResponse(res);
  const data = await res.json();
  return Array.isArray(data.values) ? (data.values as string[][]) : [];
}

function buildTransactionSheetRows(transactions: Transaction[]): (string | number)[][] {
  const header = [
    'No',
    'Tanggal',
    'Tipe',
    'Kategori',
    'Keterangan',
    'Regu / Tim',
    'Penanggung Jawab',
    'Nominal (Rp)',
    'Bukti Foto',
  ];

  const rows = transactions.map((tx, idx) => [
    idx + 1,
    tx.date,
    tx.type === 'expense' ? 'Pengeluaran' : 'Pemasukan',
    tx.category === 'Lainnya' && tx.customCategory
      ? `Lainnya (${tx.customCategory})`
      : tx.category,
    tx.note,
    tx.squadName || '-',
    tx.memberName || '-',
    tx.amount,
    tx.proofImage ? 'Ada' : '-',
  ]);

  return [header, ...rows];
}

function buildLoanSheetRows(loans: LoanRecord[]): (string | number)[][] {
  const header = [
    'No',
    'Tanggal',
    'Jenis',
    'Nama / Kepada',
    'Keterangan',
    'Nominal (Rp)',
    'Status',
  ];

  const rows = loans.map((loan, idx) => [
    idx + 1,
    loan.date,
    loan.type === 'lent' ? 'Piutang (Dipinjamkan)' : 'Utang (Meminjam)',
    loan.personName,
    loan.note,
    loan.amount,
    loan.status === 'paid' ? 'Lunas' : 'Belum Lunas',
  ]);

  return [header, ...rows];
}

export async function createKeuanganIdentSpreadsheet(
  title: string,
  transactions: Transaction[],
  loans: LoanRecord[]
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; title: string }> {
  const token = await requireToken();

  // 1. Create spreadsheet with 3 clean tabs
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title: title.trim() },
      sheets: [
        { properties: { title: 'Ringkasan' } },
        { properties: { title: 'Transaksi' } },
        { properties: { title: 'Hutang Piutang' } },
      ],
    }),
  });
  await handleSheetsResponse(createRes);
  const created = await createRes.json();
  const spreadsheetId = created.spreadsheetId as string;
  const spreadsheetUrl = created.spreadsheetUrl as string;

  // 2. Compute summary metrics
  let totalIncome = 0;
  let totalExpense = 0;
  transactions.forEach((tx) => {
    if (tx.type === 'income') totalIncome += tx.amount;
    else totalExpense += tx.amount;
  });
  const totalPiutang = loans
    .filter((l) => l.type === 'lent' && l.status === 'unpaid')
    .reduce((s, c) => s + c.amount, 0);
  const totalUtang = loans
    .filter((l) => l.type === 'borrowed' && l.status === 'unpaid')
    .reduce((s, c) => s + c.amount, 0);

  const summaryRows: (string | number)[][] = [
    ['LAPORAN KEUANGAN IDENT', ''],
    ['Tanggal Ekspor', new Date().toLocaleString('id-ID')],
    ['', ''],
    ['Metrik Kas', 'Nilai'],
    ['Total Pemasukan', formatRupiah(totalIncome)],
    ['Total Pengeluaran', formatRupiah(totalExpense)],
    ['Sisa Saldo Kas', formatRupiah(totalIncome - totalExpense)],
    ['Jumlah Transaksi', transactions.length],
    ['Jumlah Pinjaman (Piutang Belum Lunas)', formatRupiah(totalPiutang)],
    ['Total Utang Aktif', formatRupiah(totalUtang)],
  ];

  // 3. Populate all 3 tabs using values:batchUpdate
  const batchRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          {
            range: "'Ringkasan'!A1",
            values: summaryRows,
          },
          {
            range: "'Transaksi'!A1",
            values: buildTransactionSheetRows(transactions),
          },
          {
            range: "'Hutang Piutang'!A1",
            values: buildLoanSheetRows(loans),
          },
        ],
      }),
    }
  );
  await handleSheetsResponse(batchRes);

  // 4. Move spreadsheet into the "Keuangan Ident" folder in Google Drive if possible
  try {
    const folderId = await findOrCreateAppFolder();
    await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        spreadsheetId
      )}?addParents=${encodeURIComponent(folderId)}&fields=id`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
  } catch {
    // Non-fatal if moving parent folder fails
  }

  return {
    spreadsheetId,
    spreadsheetUrl,
    title: created.properties?.title || title.trim(),
  };
}

export async function syncTransactionsToSheetTab(
  spreadsheetId: string,
  sheetTitle: string,
  transactions: Transaction[]
): Promise<void> {
  const token = await requireToken();
  const clearRange = encodeURIComponent(`${escapeSheetTitle(sheetTitle)}!A1:Z1000`);

  const clearRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${clearRange}:clear`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  );
  await handleSheetsResponse(clearRes);

  const writeRange = encodeURIComponent(`${escapeSheetTitle(sheetTitle)}!A1`);
  const rows = buildTransactionSheetRows(transactions);
  const updateRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${writeRange}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: `${escapeSheetTitle(sheetTitle)}!A1`,
        majorDimension: 'ROWS',
        values: rows,
      }),
    }
  );
  await handleSheetsResponse(updateRes);
}

export function parseTransactionsFromSheetRows(rows: string[][]): Omit<Transaction, 'id' | 'createdAt'>[] {
  if (!rows || rows.length < 2) return [];

  const header = rows[0].map((h) => h.toLowerCase().trim());
  const dateIdx = header.findIndex((h) => h.includes('tanggal') || h.includes('date'));
  const typeIdx = header.findIndex((h) => h.includes('tipe') || h.includes('jenis') || h.includes('type'));
  const catIdx = header.findIndex((h) => h.includes('kategori') || h.includes('category'));
  const noteIdx = header.findIndex((h) => h.includes('keterangan') || h.includes('catatan') || h.includes('note'));
  const squadIdx = header.findIndex((h) => h.includes('regu') || h.includes('tim'));
  const memberIdx = header.findIndex((h) => h.includes('penanggung') || h.includes('anggota') || h.includes('nama'));
  const amountIdx = header.findIndex((h) => h.includes('nominal') || h.includes('jumlah') || h.includes('amount'));

  const parsed: Omit<Transaction, 'id' | 'createdAt'>[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every((cell) => !cell || !cell.trim())) continue;

    const rawAmount = amountIdx >= 0 ? row[amountIdx] : row[row.length - 1];
    const numericAmount = parseInt((rawAmount || '').replace(/\D/g, ''), 10);
    if (!numericAmount || numericAmount <= 0) continue;

    const rawType = (typeIdx >= 0 ? row[typeIdx] : '').toLowerCase();
    const txType: 'expense' | 'income' =
      rawType.includes('masuk') || rawType.includes('income') ? 'income' : 'expense';

    const rawDate = dateIdx >= 0 ? (row[dateIdx] || '').trim() : '';
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate
      : new Date().toISOString().slice(0, 10);

    const rawCat = catIdx >= 0 ? (row[catIdx] || '').trim() : '';
    const rawNote = noteIdx >= 0 ? (row[noteIdx] || '').trim() : '';
    const rawSquad = squadIdx >= 0 ? (row[squadIdx] || '').trim() : '';
    const rawMember = memberIdx >= 0 ? (row[memberIdx] || '').trim() : '';

    parsed.push({
      type: txType,
      amount: numericAmount,
      category: rawCat || 'Lainnya',
      note: rawNote || 'Impor Google Sheets',
      date: validDate,
      squadName: rawSquad && rawSquad !== '-' ? rawSquad : undefined,
      memberName: rawMember && rawMember !== '-' ? rawMember : undefined,
    });
  }

  return parsed;
}
