import { formatChf } from '@/lib/shared/utils';
import clsx from 'clsx';
import { getAmount, getBudgetAmount } from '@/lib/transaction/transaction.utils';
import { Transaction } from '@/lib/transaction/transaction.model';

type Props = {
	transaction: Transaction;
	accountId: number;
	budgetId?: number;
	amountOverride?: number;
	isScheduled: boolean;
};

export default function TransactionItemAmount({
	transaction,
	accountId,
	budgetId,
	amountOverride,
	isScheduled,
}: Props) {
	const amount =
		amountOverride ??
		(budgetId !== undefined
			? getBudgetAmount(transaction, budgetId)
			: getAmount(transaction, accountId));
	const formatted = formatChf(Math.abs(amount));
	return (
		<span
			className={clsx(
				'whitespace-nowrap',
				transaction.isPaid && amount > 0
					? isScheduled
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
