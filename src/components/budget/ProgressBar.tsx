import { getDate, getDaysInMonth, startOfDay } from 'date-fns';
import MoneyText from '@/components/MoneyText';
import { Text } from '@/components/base/text';
import { type Budget } from '@/lib/budget/budget.model';
import { Transaction } from '@/lib/transaction/transaction.model';
import clsx from 'clsx';
import { sumTransactions } from '@/lib/transaction/transaction.utils';
import Tooltip from '@/components/Tooltip';
import { formatMoney } from '@/lib/shared/utils';
import { useAsOf } from '@/lib/shared/date.utils.client';

// Define props interface
interface ProgressBarProps {
	budget: Budget;
	transactions: Transaction[];
}

export default function ProgressBar({ budget, transactions }: ProgressBarProps) {
	// Get current date information using date-fns
	const currentDate = startOfDay(new Date());
	const currentDay = getDate(currentDate);
	const daysInMonth = getDaysInMonth(currentDate);

	// Calculate day of month percentage
	const dayOfMonthPercentage = Math.round((currentDay / daysInMonth) * 100);

	// Calculate total spent from transactions
	const totalSpent = sumTransactions(transactions, budget.id, useAsOf());

	const amount = budget.amount + (budget.isAccumulative ? (budget.accumulativeAmount ?? 0) : 0);

	// Calculate actual percentage (can exceed 100%)
	const actualPercentage = amount > 0 ? Math.round((Math.abs(totalSpent) / amount) * 100) : null;

	// Calculate progress percentage for bar width (capped at 100%)
	const progressPercentage =
		actualPercentage === null ? (totalSpent ? 100 : 0) : Math.min(actualPercentage, 100);

	// Determine progress bar color based on if budget is exceeded
	const exceeded = Math.abs(totalSpent) > amount;
	const progressColor = exceeded ? 'bg-red-600' : 'bg-yellow-500';

	return (
		<div className="flex flex-wrap items-center gap-2">
			<div className="relative h-2 min-w-20 flex-1 rounded-full bg-slate-100 dark:bg-slate-700">
				<div
					className={clsx(
						'relative h-2 rounded-full transition-all duration-300 ease-in-out',
						progressColor,
					)}
					style={{ width: `${progressPercentage}%` }}
				></div>
				<div
					className="absolute top-0 h-full border-l-2 border-dashed border-red-400"
					style={{ left: `${dayOfMonthPercentage}%` }}
				/>
			</div>
			<span
				className={clsx(
					'shrink-0 rounded-md px-2 py-0.5 text-xs font-bold tabular-nums',
					exceeded
						? 'bg-red-700 text-white dark:bg-red-600'
						: 'bg-yellow-100 text-yellow-900 dark:bg-yellow-900 dark:text-yellow-100',
				)}
				aria-label={
					actualPercentage === null
						? 'Budget percentage unavailable'
						: `${actualPercentage}% of budget used`
				}
			>
				{actualPercentage === null ? '—' : `${actualPercentage}%`}
			</span>
			<Text className="text-gray-600">
				<Tooltip
					message={`${formatMoney(amount)} - ${formatMoney(totalSpent)} = ${formatMoney(amount + totalSpent, true)}`}
				>
					(<MoneyText>{totalSpent}</MoneyText> /{' '}
					<MoneyText addSign={false} addColor={false}>
						{amount}
					</MoneyText>
					)
				</Tooltip>
			</Text>
		</div>
	);
}
