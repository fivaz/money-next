'use client';
import { useSyncExternalStore } from 'react';
import { transactionLocalDate } from './transaction-status';

const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
function notify() {
	for (const listener of listeners) listener();
}
function schedule() {
	if (timer) clearTimeout(timer);
	const next = new Date();
	next.setHours(24, 0, 0, 0);
	timer = setTimeout(
		() => {
			notify();
			schedule();
		},
		Math.max(1, next.getTime() - Date.now()),
	);
}
function onVisibilityChange() {
	notify();
	schedule();
}
function subscribe(listener: () => void) {
	listeners.add(listener);
	if (listeners.size === 1) {
		schedule();
		document.addEventListener('visibilitychange', onVisibilityChange);
	}
	return () => {
		listeners.delete(listener);
		if (!listeners.size) {
			if (timer) clearTimeout(timer);
			timer = undefined;
			document.removeEventListener('visibilitychange', onVisibilityChange);
		}
	};
}
function snapshot() {
	const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
	return `${transactionLocalDate(new Date().toISOString(), timezone)}|${timezone}`;
}
const serverSnapshot = () => '';
/** Keep the first browser render identical to the server, then use the device's current date. */
export function useTransactionClock() {
	const value = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
	const [today = '', timezone = 'UTC'] = value.split('|');
	return { today, timezone };
}
