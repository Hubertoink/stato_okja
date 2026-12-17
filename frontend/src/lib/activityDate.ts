export function formatActivityDateGerman(date?: string | null) {
  const safeDate = String(date || '').slice(0, 10);
  const [year, month, day] = safeDate.split('-');
  if (!year || !month || !day) return safeDate;
  return `${day}.${month}.${year}`;
}

const exportDate = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric',
});

export function formatExportDate(value: string | Date) {
  return exportDate.format(new Date(value));
}

const exportTimestamp = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
});

export function formatExportTimestamp(value: string | Date) {
  return exportTimestamp.format(new Date(value));
}
