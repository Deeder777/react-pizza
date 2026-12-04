const numberFormat = new Intl.NumberFormat('en-US');
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

// 79000 -> "79,000 UZS"
export function formatPrice(value: number): string {
  return `${numberFormat.format(value)} UZS`;
}

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}
