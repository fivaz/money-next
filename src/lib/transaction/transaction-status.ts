/** Return a calendar date in the user's timezone, rather than the server's timezone. */
export function transactionLocalDate(date: string, timezone: string): string {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	}).formatToParts(new Date(date));
	const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
	return `${value('year')}-${value('month')}-${value('day')}`;
}
export function transactionIsScheduled(date: string, today: string, timezone: string): boolean {
	return today !== '' && transactionLocalDate(date, timezone) > today;
}
/** Deterministic on the server; switches to the browser's timezone after hydration. */
export function transactionDisplayDate(date: string, timezone: string): string {
	const parts = new Intl.DateTimeFormat('en-GB', {
		timeZone: timezone,
		day: '2-digit',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23',
	}).formatToParts(new Date(date));
	const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
	return `${value('day')} ${value('month')} - ${value('hour')}:${value('minute')}`;
}
