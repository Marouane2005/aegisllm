import { parseApiDate } from './time';

const number = new Intl.NumberFormat();

export function formatNumber(value: number): string {
  return number.format(value);
}

export function formatMs(value: number): string {
  if (value >= 10_000) return `${(value / 1000).toFixed(1)} s`;
  return `${number.format(Math.round(value))} ms`;
}

export function formatPercent(part: number, whole: number): string {
  if (whole <= 0) return '0%';
  const pct = (part / whole) * 100;
  if (pct > 0 && pct < 1) return '<1%';
  return `${Math.round(pct)}%`;
}

const dateTime = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const dateOnly = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

export function formatDateTime(value: string): string {
  return dateTime.format(parseApiDate(value));
}

export function formatDate(value: string): string {
  return dateOnly.format(parseApiDate(value));
}
