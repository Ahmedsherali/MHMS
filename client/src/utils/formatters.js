export function formatCurrency(amount) {
  try {
    const num = Number(amount);
    if (Number.isNaN(num)) return 'Rs 0';
    return `Rs ${num.toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  } catch (error) {
    console.error('formatCurrency error:', error);
    return 'Rs 0';
  }
}

export function formatDate(dateStr) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch (error) {
    console.error('formatDate error:', error);
    return dateStr;
  }
}

export function toDateKey(date) {
  try {
    const d = new Date(date);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  } catch (error) {
    console.error('toDateKey error:', error);
    return '';
  }
}

export function toInputDate(date) {
  return toDateKey(date);
}

export function getMonthKey(year, month) {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

export function parseMonthKey(key) {
  const [y, m] = key.split('-').map(Number);
  return { year: y, month: m - 1 };
}
