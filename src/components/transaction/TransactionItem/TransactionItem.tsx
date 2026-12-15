'use client';

import { formatChf } from '@/lib/shared/utils';

import { Transaction } from '@/lib/transaction/transaction.model';
import type { BudgetTag } from '@/lib/budget-tags/budget-tags.model';
import { ArrowLeftRightIcon, CalendarFoldIcon, PencilIcon } from 'lucide-react';
import TransactionFormButton from '@/components/transaction/transaction-form/TransactionFormButton';
import {
	transactionDisplayDate,
	transactionIsScheduled,
} from '@/lib/transaction/transaction-status';
import { useTransactionClock } from '@/lib/transaction/use-transaction-clock';
import { formatFRDate } from '@/lib/shared/date.utils';
import IconView from '@/components/icon-picker/IconView';
import Tooltip from '../../Tooltip';
import TransactionItemAmount from '@/components/transaction/TransactionItem/TransactionItemAmount';

type TransactionItemProps = {
	accountId?: number;
	budgetId?: number;
	transaction: Transaction;
	tags: BudgetTag[];
	part?: NonNullable<Transaction['allocations']>[number];
};

const currency = formatChf;

export default function TransactionItem({
	transaction,
	tags,
	accountId = transaction.account.id,
	budgetId,
	part,
}: TransactionItemProps) {
	const { today, timezone } = useTransactionClock();
	const displayDate = transactionDisplayDate(transaction.date, timezone);
	const isScheduled = transactionIsScheduled(transaction.date, today, timezone);
	const description = part
		? part.description?.trim() || transaction.description
		: transaction.description.trim() || transaction.budget?.name || 'Transaction';
	const children =
		!part && (transaction.allocations?.length ?? 0) > 1 ? transaction.allocations! : [];
	const selectedBudget = part?.budget ?? transaction.budget;
	const amount = part ? Math.sign(transaction.amount) * part.amount : undefined;
	const isIncoming =
		transaction.destination?.id === accountId ||
		(!transaction.destination && transaction.amount > 0);

	return (
		<li className="bg-white py-3.5 dark:bg-[#1e2a38]">
			<div className="flex min-w-0 items-center gap-2 sm:gap-3">
				<time
					dateTime={transaction.date}
					className="hidden w-28 shrink-0 text-xs text-[#758292] sm:block dark:text-slate-400"
				>
					{displayDate}
				</time>
				<span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#fff1d5] text-[#bc891f] dark:bg-amber-900/40 dark:text-amber-300">
					{transaction.destination ? (
						<ArrowLeftRightIcon className="size-[17px]" />
					) : (
						<IconView className="size-[17px]" name={selectedBudget?.icon} />
					)}
				</span>
				<div className="min-w-0 flex-1">
					<p className="truncate text-sm font-bold text-[#202c3a] dark:text-[#eef2f7]">
						{description}
					</p>
					<div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#758292] dark:text-slate-400">
						{transaction.id < 0 && <span>Saving…</span>}
						<time dateTime={transaction.date} className="sm:hidden">
							{displayDate}
						</time>
						<span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
							{children.length
								? `Split into ${children.length}`
								: (selectedBudget?.name ?? 'No budget')}
						</span>
						{tags
							.filter((tag) => transaction.tagIds?.includes(tag.id))
							.map((tag) => (
								<span
									key={tag.id}
									className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-600 dark:text-slate-300"
								>
									<span className="size-2 rounded-full" style={{ backgroundColor: tag.color }} />
									{tag.name}
								</span>
							))}
						{!transaction.isPaid && (
							<span className="rounded-md bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
								Unpaid
							</span>
						)}
						{isScheduled && (
							<span className="rounded-md bg-sky-100 px-2 py-1 text-[11px] font-bold text-sky-800 dark:bg-sky-900/50 dark:text-sky-200">
								Scheduled
							</span>
						)}
						{(part?.referenceDate || (!part && transaction.referenceDate)) && (
							<span>
								Budget date · {formatFRDate((part?.referenceDate || transaction.referenceDate)!)}
							</span>
						)}
						{transaction.spreadStart && transaction.spreadEnd && (
							<Tooltip message="Transaction spreads">
								<CalendarFoldIcon className="size-4 text-amber-600" />
							</Tooltip>
						)}
					</div>
				</div>
				<div className="shrink-0 text-right text-sm font-bold tabular-nums">
					<TransactionItemAmount
						transaction={transaction}
						accountId={accountId}
						budgetId={budgetId}
						amountOverride={amount}
						isScheduled={isScheduled}
					/>
					<span className="mt-1 block text-[11px] font-medium text-[#758292] dark:text-slate-400">
						{transaction.destination ? 'Transfer' : isIncoming ? 'Income' : 'Expense'}
					</span>
				</div>
				<TransactionFormButton
					transaction={transaction}
					size="p-2"
					aria-label={`Edit ${description}`}
				>
					<PencilIcon className="size-4 shrink-0" />
				</TransactionFormButton>
			</div>
			{children.length > 0 && (
				<div className="mt-2.5 space-y-1.5 sm:mr-11 sm:ml-40" aria-label="Transaction parts">
					{children.map((child, index) => (
						<div
							key={child.id ?? index}
							className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-[#f7f9fb] px-3 py-2 text-xs dark:bg-[#253243]"
						>
							<IconView
								name={child.budget?.icon}
								className="size-3.5 shrink-0 text-amber-600 dark:text-amber-300"
							/>
							<span className="font-semibold text-[#202c3a] dark:text-[#eef2f7]">
								{child.description || transaction.description}
							</span>
							<span className="text-[#758292] dark:text-slate-400">
								{child.budget?.name ?? 'No budget'}
								{child.referenceDate ? ` · ${formatFRDate(child.referenceDate)}` : ''}
							</span>
							<span className="ml-auto shrink-0 font-bold tabular-nums">
								{currency(child.amount)}
							</span>
						</div>
					))}
				</div>
			)}
		</li>
	);
}
