import { strict as assert } from 'node:assert';
import {
	forecastMovements,
	forecastWindow,
	fundingForecast,
	shiftMonths,
} from '../src/lib/overview/funding-forecast.ts';
const tx = (id, amount, date, account, destination, isPaid = true, extra = {}) => ({
	id,
	description: `Transaction ${id}`,
	amount,
	date: `${date}T12:00:00Z`,
	account: { id: account },
	destination: destination ? { id: destination } : null,
	isPaid,
	spreadStart: null,
	spreadEnd: null,
	...extra,
});
const items = [
	tx(1, -12000, '2026-12-10', 1, 4), // received by account 4
	tx(2, -5000, '2026-12-12', 4, null), // paid expense
	tx(3, -20000, '2027-01-15', 1, 4, false), // incoming future transfer
	tx(4, -30000, '2027-02-01', 4, null, false), // future expense
	tx(5, -7000, '2027-03-01', 4, 2, false), // outgoing transfer
	tx(6, 9000, '2027-04-01', 4, null, false), // future income
	tx(7, -10000, '2026-12-03', 4, null, false), // past unpaid, not in paid balance or forecast
	tx(8, -10000, '2027-01-01', 8, null), // another account
];
const model = fundingForecast(
	items,
	4,
	'2026-10-01',
	'2026-12-13',
	'2027-06-13',
	100000,
	107000,
	'Europe/Zurich',
);
assert.equal(model.history.balance, 107000);
assert.equal(model.historyMatches, true);
assert.equal(model.incoming, 29000);
assert.equal(model.outgoing, 37000);
assert.equal(model.projected.balance, 99000);
assert.equal(model.lowest, 90000);
assert.deepEqual(
	model.future.map((e) => e.transaction.id),
	[3, 4, 5, 6],
);
const sameAccount = tx(9, -1000, '2027-01-01', 4, 4, false);
assert.equal(forecastMovements([sameAccount], 4, '2027-01-01', '2027-02-01', 'UTC').length, 0);
const recurring = tx(10, -5000, '2026-10-20', 4, null, true, {
	spreadStart: '2026-10-15',
	spreadEnd: '2027-02-18',
});
assert.deepEqual(
	forecastMovements([recurring], 4, '2026-12-01', '2027-03-01', 'UTC').map((e) => e.date),
	['2026-12-01', '2027-01-01', '2027-02-01'],
);
const startingSpread = tx(12, -5000, '2027-01-20', 4, null, true, {
	spreadStart: '2027-01-20',
	spreadEnd: '2027-02-18',
});
assert.deepEqual(
	forecastMovements([startingSpread], 4, '2027-01-01', '2027-02-28', 'UTC').map((e) => e.date),
	['2027-01-20', '2027-02-01'],
);
const timezoneTx = { ...tx(11, -1, '2027-01-01', 4, null), date: '2027-01-01T23:30:00Z' };
assert.equal(
	forecastMovements([timezoneTx], 4, '2027-01-01', '2027-01-03', 'Europe/Zurich')[0].date,
	'2027-01-02',
);
assert.equal(shiftMonths('2028-01-31', 1), '2028-02-29');
console.log('Funding forecast transaction calculations passed.');

const all = fundingForecast(
	items,
	'all',
	'2026-10-01',
	'2026-12-13',
	'2027-06-13',
	100000,
	95000,
	'Europe/Zurich',
	[1, 2, 4],
);
assert.equal(all.historyMatches, true);
assert.equal(all.incoming, 9000);
assert.equal(all.outgoing, 30000);
assert.equal(all.projected.balance, 74000);
assert.deepEqual(
	all.future.map((event) => event.transaction.id),
	[4, 6],
);
const allWithExternal = forecastMovements(
	[tx(20, -5000, '2027-02-01', 8, 4), tx(21, -7000, '2027-02-02', 4, 8)],
	'all',
	'2027-01-01',
	'2027-03-01',
	'UTC',
	[4],
);
assert.deepEqual(
	allWithExternal.map((event) => event.amount),
	[5000, -7000],
);
console.log('Combined forecast excludes internal transfers and preserves external movements.');

// An expense and a later transfer on the same day are not a single net event:
// the account can fall below zero before the transfer arrives.
const intraDay = [
	{ ...tx(31, -10000, '2027-02-05', 4, null, false), date: '2027-02-05T08:00:00Z' },
	{ ...tx(30, -10000, '2027-02-05', 1, 4, false), date: '2027-02-05T16:00:00Z' },
];
const intradayModel = fundingForecast(
	intraDay,
	4,
	'2026-10-01',
	'2026-12-13',
	'2027-06-13',
	5000,
	5000,
	'Europe/Zurich',
);
assert.deepEqual(
	intradayModel.future.map((event) => event.transaction.id),
	[31, 30],
);
assert.deepEqual(
	intradayModel.projected.points.map((point) => point.after),
	[-5000, 5000],
);
assert.equal(intradayModel.projected.balance, 5000);
assert.equal(intradayModel.lowest, -5000);
assert.deepEqual(
	intradayModel.projected.points.map((point) => point.time),
	['09:00:00.000', '17:00:00.000'],
);

// Ordering and the calendar date are based on the user's local timezone, including DST.
const midnightEvents = [
	{ ...tx(41, -100, '2027-03-27', 4, null), date: '2027-03-27T23:30:00Z' },
	{ ...tx(40, -200, '2027-03-28', 4, null), date: '2027-03-28T01:30:00Z' },
];
const local = forecastMovements(midnightEvents, 4, '2027-03-28', '2027-03-28', 'Europe/Zurich');
assert.deepEqual(
	local.map((event) => [event.date, event.time]),
	[
		['2027-03-28', '00:30:00.000'],
		['2027-03-28', '03:30:00.000'],
	],
);
const mismatched = fundingForecast(
	[],
	4,
	'2026-10-01',
	'2026-12-13',
	'2027-06-13',
	5000,
	4000,
	'UTC',
);
assert.equal(mismatched.historyMatches, false);
assert.equal(mismatched.projected.balance, 4000);
console.log('Same-day ordering, local dates, daylight saving, and mismatch detection passed.');

// During the autumn clock change, the same local time occurs twice. Order the
// two real instants chronologically even if their IDs are reversed.
const repeatedHour = [
	{ ...tx(60, -100, '2027-10-31', 4, null), date: '2027-10-31T00:30:00Z' },
	{ ...tx(59, -200, '2027-10-31', 4, null), date: '2027-10-31T01:30:00Z' },
];
assert.deepEqual(
	forecastMovements(repeatedHour, 4, '2027-10-31', '2027-10-31', 'Europe/Zurich').map(
		(event) => event.transaction.id,
	),
	[60, 59],
);

// Each range has equal calendar-month periods before and after the selected date.
for (const [months, historyStart, openingDate, end] of [
	[6, '2026-09-14', '2026-09-13', '2027-03-14'],
	[12, '2026-06-14', '2026-06-13', '2027-06-14'],
	[18, '2026-03-14', '2026-03-13', '2027-09-14'],
]) {
	assert.deepEqual(forecastWindow('2026-12-14', months), { historyStart, openingDate, end });
}
assert.deepEqual(forecastWindow('2028-08-31', 6), {
	historyStart: '2028-05-31',
	openingDate: '2028-05-30',
	end: '2028-11-30',
});
assert.deepEqual(forecastWindow('2028-08-31', 12), {
	historyStart: '2028-02-29',
	openingDate: '2028-02-28',
	end: '2029-02-28',
});

const rangeTransactions = [
	tx(101, -1000, '2027-01-15', 4, null, false),
	tx(102, -2000, '2027-05-15', 4, null, false),
	tx(103, -3000, '2027-08-15', 4, null, false),
];
for (const [months, expectedOutgoing, expectedBalance] of [
	[6, 1000, 99000],
	[12, 3000, 97000],
	[18, 6000, 94000],
]) {
	const window = forecastWindow('2026-12-14', months);
	const forecast = fundingForecast(
		rangeTransactions,
		4,
		window.historyStart,
		'2026-12-14',
		window.end,
		100000,
		100000,
		'UTC',
	);
	assert.equal(forecast.outgoing, expectedOutgoing);
	assert.equal(forecast.projected.balance, expectedBalance);
}

// The full first day is included and the day after the end is excluded.
const centeredWindow = forecastWindow('2026-12-14', 12);
const boundaryTransactions = [
	tx(201, -100, '2026-06-13', 4, null),
	tx(202, -200, '2026-06-14', 4, null),
	tx(203, -300, '2027-06-14', 4, null, false),
	tx(204, -400, '2027-06-15', 4, null, false),
];
const centered = fundingForecast(
	boundaryTransactions,
	4,
	centeredWindow.historyStart,
	'2026-12-14',
	centeredWindow.end,
	1000,
	800,
	'UTC',
);
assert.deepEqual(
	centered.actual.map((event) => event.transaction.id),
	[202],
);
assert.deepEqual(
	centered.future.map((event) => event.transaction.id),
	[203],
);
assert.equal(centered.historyMatches, true);
assert.equal(centered.outgoing, 300);
console.log('Centered date ranges, month-end clamping, and boundary transactions passed.');
