/** Small formatting helpers shared by pages and components. */

/** "4 December 2026" */
export const longDate = (date: Date): string =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);

/** "Dec 2026" */
export const shortDate = (date: Date): string => new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date);

/** Whole minutes to read a piece of Markdown at about 220 words a minute. */
export function readingMinutes(markdown: string | undefined): number {
  const words = (markdown ?? '').replace(/[#>*_`\[\]()|-]/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** Two-digit index: 1 becomes "01". */
export const twoDigits = (n: number): string => String(n).padStart(2, '0');
