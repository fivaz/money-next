import { formatChf } from '@/lib/shared/utils';
import clsx from 'clsx';
import { getAmount, getBudgetAmount } from '@/lib/transaction/transaction.utils';
import { Transaction } from '@/lib/transaction/transaction.model';
import { parseISODate } from '@/lib/shared/date.utils';
import { startOfDay } from 'date-fns';
import { useAsOf } from '@/lib/shared/date.utils.client';

type Props = {
	transaction: Transaction;
	accountId: number;
	budgetId?: number;
	amountOverride?: number;
};

export default function TransactionItemAmount({
	transaction,
	accountId,
	budgetId,
	amountOverride,
}: Props) {
	const amount =
		amountOverride ??
		(budgetId !== undefined
			? getBudgetAmount(transaction, budgetId)
			: getAmount(transaction, accountId));
	const asOf = useAsOf();
	const isFuture = startOfDay(new Date(transaction.date)) > parseISODate(asOf);
	const formatted = formatChf(Math.abs(amount));
	return (
		<span
			className={clsx(
				'whitespace-nowrap',
				transaction.isPaid && amount > 0
					? isFuture
						? 'text-emerald-400'
						: 'text-[#158560] dark:text-[#66c9a3]'
					: 'text-[#202c3a] dark:text-[#eef2f7]',
			)}
		>
			{amount < 0 ? '− ' : amount > 0 ? '+ ' : ''}
			{formatted}
		</span>
	);
}
