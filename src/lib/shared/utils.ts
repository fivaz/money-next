export const formatMoney = (moneyInCents: number, showSign = false): string => {
	const amount = moneyInCents / 100;
	const sign = showSign && amount > 0 ? '+' : showSign && amount < 0 ? '-' : '';

	return `${sign}${Math.abs(amount).toFixed(2)}`;
};

/** Stable Swiss-franc formatting across server and browser ICU versions. */
export const formatChf = (rappen: number): string => {
	const rounded = Math.round(Math.abs(rappen));
	const francs = Math.floor(rounded / 100)
		.toString()
		.replace(/\B(?=(\d{3})+(?!\d))/g, "'");
	const cents = String(rounded % 100).padStart(2, '0');
	return `CHF${rappen < 0 ? '-' : '\u00a0'}${francs}.${cents}`;
};
