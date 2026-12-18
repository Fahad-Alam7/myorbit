import { toDateKey } from './demoSeed';

function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFullBackupJSON(userData) {
  if (!userData) return false;
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'MyOrbit PWA',
    version: '1.0.0',
    data: userData,
  };
  triggerDownload(
    `myorbit-backup-${toDateKey()}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
  return true;
}

function escapeCSV(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsCSV(userData) {
  if (!userData) return false;
  const transactions = userData.transactions || [];
  const headers = ['ID', 'Date', 'Type', 'Category', 'Mode', 'Amount (INR)', 'Note'];
  const rows = transactions.map((t) => [
    t.id,
    t.date,
    t.type,
    t.category,
    t.mode,
    t.amount,
    t.note || '',
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCSV).join(',')).join('\n');
  triggerDownload(
    `myorbit-transactions-${toDateKey()}.csv`,
    csv,
    'text/csv;charset=utf-8'
  );
  return true;
}
