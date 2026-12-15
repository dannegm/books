const NUMBER = new Intl.NumberFormat('es-MX');
const DECIMAL = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });
const COMPACT = new Intl.NumberFormat('es-MX', { notation: 'compact', maximumFractionDigits: 1 });
export const MONEY = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });

export const n = value => NUMBER.format(value ?? 0);
export const d = value => (value == null ? '—' : DECIMAL.format(value));
export const compact = value => COMPACT.format(value ?? 0);
export const percent = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
// 'YYYY-MM' -> 'ene' / "ene '25"
export const monthLabel = (key, withYear = false) => {
    const [year, month] = key.split('-');
    return withYear ? `${MONTHS[Number(month) - 1]} '${year.slice(2)}` : MONTHS[Number(month) - 1];
};

export const hoursLabel = hours => (hours >= 48 ? `${n(Math.round(hours / 24))} días` : `${n(Math.round(hours))} h`);

// Keeps the biggest `max` rows and folds the rest into one "Otros" row.
export const foldRows = (rows, max = 6) => {
    if (rows.length <= max) return rows;
    const head = rows.slice(0, max - 1);
    const rest = rows.slice(max - 1).reduce((sum, row) => sum + row[1], 0);
    return [...head, ['Otros', rest]];
};
