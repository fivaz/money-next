'use client';
import { Strong, Text } from '@/components/base/text';
import { Transaction } from '@/lib/transaction/transaction.model';
import {
	ArrowLeftRightIcon,
	CalendarFoldIcon,
	CalendarIcon,
	ClockIcon,
	CogIcon,
	CompassIcon,
} from 'lucide-react';
import TransactionFormButton from '@/components/transaction/transaction-form/TransactionFormButton';
import { format, parseISO } from 'date-fns';
import { useMemo } from 'react';
import { formatFRDate } from '@/lib/shared/date.utils';
import IconView from '@/components/icon-picker/IconView';
import Tooltip from '../../Tooltip';
import TransactionItemAmount from '@/components/transaction/TransactionItem/TransactionItemAmount';

type TransactionItemProps = {
	accountId?: number;
	budgetId?: number;
	transaction: Transaction;
	part?: NonNullable<Transaction['allocations']>[number];
};

export default function TransactionItem({
	transaction,
	accountId = transaction.account.id,
	budgetId,
	part,
}: TransactionItemProps) {
	const date = useMemo(() => {
		const date = parseISO(transaction.date);
		return {
			short: format(date, 'dd.MM'),
			long: format(date, 'dd.MMM'),
			time: format(date, 'HH:mm'),
		};
	}, [transaction.date]);

	return (
		<li className="flex items-start justify-between gap-2 bg-white px-4 py-3 dark:bg-[#1e2a38]">
			<div className="min-w-0 flex-1">
				<div className="flex items-center gap-2 truncate">
					<Text className="block w-10 md:hidden">{date.short}</Text>

					<div className="hidden items-center gap-2 md:flex">
						<Text className="flex shrink-0 items-center gap-2 pt-0.5">
							<CalendarIcon className="hidden size-4 shrink-0 md:block" />
							<span className="hidden w-12 md:block">{date.long}</span>
						</Text>

						<Text className="hidden shrink-0 items-center gap-2 md:flex">
							<ClockIcon className="size-4 shrink-0" />
							<span className="w-10">{date.time}</span>
						</Text>
					</div>

					<Strong>
						<IconView
							className="size-4 shrink-0 text-amber-600"
							name={part?.budget?.icon ?? transaction.budget?.icon}
						/>
					</Strong>

					<Strong className="flex-1 truncate">
						{part
							? part.description?.trim() || transaction.description
							: transaction.description.trim() || transaction.budget?.name}
					</Strong>
				</div>
				{part?.referenceDate && (
					<div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
						Budget date: {formatFRDate(part.referenceDate)}
					</div>
				)}
				{!part && (transaction.allocations?.length ?? 0) > 1 && (
					<div className="mt-2 space-y-1 pl-0 md:pl-28" aria-label="Transaction parts">
						{transaction.allocations!.map((child, index) => (
							<div
								key={child.id ?? index}
								className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-[#f7f9fb] px-3 py-2 text-xs dark:bg-[#253243]"
							>
								<span className="flex min-w-0 flex-wrap items-center gap-1.5">
									<IconView name={child.budget?.icon} className="size-3.5 shrink-0" />
									<span>{child.description || transaction.description}</span>
									<span className="text-gray-500">
										· {child.budget?.name ?? 'No budget'}
										{child.referenceDate ? ` · ${formatFRDate(child.referenceDate)}` : ''}
									</span>
								</span>
								<span className="shrink-0 tabular-nums">CHF {(child.amount / 100).toFixed(2)}</span>
							</div>
						))}
					</div>
				)}
			</div>

			<div className="flex shrink-0 items-center gap-2 pt-0.5">
				{transaction.spreadStart && transaction.spreadEnd && (
					<Tooltip message={`transaction spreads`}>
						<CalendarFoldIcon className="size-4 text-yellow-500" />
					</Tooltip>
				)}

				{!part && transaction.referenceDate && (
					<Tooltip message={`reference date: ${formatFRDate(transaction.referenceDate)}`}>
						<CompassIcon className="size-4 text-yellow-500" />
					</Tooltip>
				)}

				{transaction.destination && (
					<Tooltip message={`transfer between accounts`}>
						<ArrowLeftRightIcon className="size-4 text-yellow-500" />
					</Tooltip>
				)}

				<Text>
					<TransactionItemAmount
						transaction={transaction}
						accountId={accountId}
						budgetId={budgetId}
						amountOverride={part ? Math.sign(transaction.amount) * part.amount : undefined}
					/>
				</Text>

				<TransactionFormButton transaction={transaction} size="p-2">
					<CogIcon className="size-4 shrink-0" />
				</TransactionFormButton>
			</div>
		</li>
	);
}
