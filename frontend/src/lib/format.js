const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export function money(value) {
  if (value === null || value === undefined || value === '') return '—';
  const amount = Number(value);
  return Number.isFinite(amount) ? rupees.format(amount) : '—';
}

export function toPaise(value) {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(String(value));
  if (!match) return NaN;
  const amount = Number(match[2]) * 100 + Number((match[3] || '').padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? (match[1] ? -amount : amount) : NaN;
}

export const decimal = (paise) => (paise / 100).toFixed(2);
export const titleCase = (value = '') => value.replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase());
export const dateKey = (date = new Date()) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');

export function day(value) {
  if (!value) return '—';
  const parsed = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  return Number.isNaN(parsed.getTime()) ? '—' : dateFormat.format(parsed);
}

export function salesSeries(sales, end) {
  const last = new Date(end + 'T12:00:00');
  const start = new Date(last);
  start.setDate(start.getDate() - 6);
  const buckets = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(start);
    date.setDate(start.getDate() + offset);
    return { key: dateKey(date), label: date.toLocaleDateString('en-IN', { weekday: 'short' }), revenue: 0 };
  });
  for (const sale of sales) {
    if (sale.status !== 'completed') continue;
    const bucket = buckets.find(({ key }) => key === sale.created_at.slice(0, 10));
    if (bucket) bucket.revenue += toPaise(sale.total_revenue) || 0;
  }
  return buckets.map(({ revenue, ...bucket }) => ({ ...bucket, revenue: revenue / 100 }));
}

export function uniqueId() {
  return globalThis.crypto?.randomUUID?.() ?? globalThis.crypto.getRandomValues(new Uint32Array(4)).join('-');
}
