// Amounts arrive in minor units (kobo / cents).
export function money(minor, currency) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(minor / 100);
}

// 'YYYY-MM-DD' dates are shown as-is (no time zone shift); timestamps in local time.
export function date(value) {
  if (!value) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T00:00:00') : new Date(value);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function dateTime(value) {
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

export const PROJECT_STATUS = {
  planning: 'Planning',
  active: 'In progress',
  on_hold: 'On hold',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const INVOICE_STATUS = { draft: 'Draft', sent: 'Unpaid', paid: 'Paid', void: 'Void' };

export function isOverdue(invoice) {
  if (invoice.status !== 'sent' || !invoice.dueDate) return false;
  return new Date(invoice.dueDate + 'T23:59:59') < new Date();
}


export const QUOTE_STATUS = { new: 'New', contacted: 'Contacted', won: 'Won', archived: 'Archived' };
export const TASK_STATUS = { todo: 'To do', in_progress: 'In progress', done: 'Done' };
export const STAGE_STATUS = { pending: 'Up next', in_progress: 'In progress', done: 'Done' };

// Money inputs are typed in major units ("1500.50") and stored in minor units.
export function toMinor(text) {
  const n = Number(String(text).replace(/,/g, '').trim());
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
}
export const toMajorText = (minor) => (minor / 100).toFixed(2);

// "₦600,000.00 + US$500.00" from [{ currency, total }].
export function moneyList(list, key = 'total') {
  const parts = (list || []).filter((x) => x[key] > 0).map((x) => money(x[key], x.currency));
  return parts.length ? parts.join(' + ') : '—';
}
