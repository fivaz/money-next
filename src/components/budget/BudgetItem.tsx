'use client';
import { type Budget } from '@/lib/budget/budget.model';
import type { BudgetTag } from '@/lib/budget-tags/budget-tags.model';
import {
	ArrowDown01Icon,
	ArrowDown10Icon,
	ChevronDownIcon,
	CogIcon,
	HandCoinsIcon,
	PlusIcon,
} from 'lucide-react';
import BudgetFormButton from '@/components/budget/budget-form/BudgetFormButton';
import MoneyText from '@/components/MoneyText';
import IconView from '@/components/icon-picker/IconView';
import ProgressBar from '@/components/budget/ProgressBar';
import clsx from 'clsx';
import { useState } from 'react';
import { useSortable } from '@dnd-kit/react/sortable';
import DragHandle from '@/components/DragHandle';
import DropTargetIndicator from '@/components/DropTargetIndicator';
import { TransactionListProvider } from '@/lib/transaction/provider/TransactionListProvider';
import { useTransactionList } from '@/lib/transaction/useTransactionList';
import BudgetTransactions from '@/components/budget/BudgetTransactions';
import JarIcon from '../icons/JarIcon';
import Tooltip from '@/components/Tooltip';
import { formatMoney } from '@/lib/shared/utils';
import { useBudgetTransactions } from '@/lib/budget/budget.utils-api';
import Button from '@/components/Button';
import { TransactionRowsSkeleton } from '@/components/transaction/TransactionListSkeleton';
import TransactionFormButton from '@/components/transaction/transaction-form/TransactionFormButton';
import { Transaction } from '@/lib/transaction/transaction.model';
import { toIsoAtNoon } from '@/lib/shared/date.utils';

type BudgetItemProps = {
	budget: Budget;
	index: number;
	asOf: string;
	tags: BudgetTag[];
	open: boolean;
	onToggle: () => void;
	dragging: boolean;
};

export default function BudgetItem({
	budget,
	index,
	asOf,
	tags,
	open,
	onToggle,
	dragging,
}: BudgetItemProps) {
	const { ref, handleRef, isDragging } = useSortable({
		id: budget.id,
		index,
		data: { name: budget.name },
	});

	const { data: initialTransactions, isLoading } = useBudgetTransactions(budget.id, asOf);

	const [orderDesc, setOrderDesc] = useState(true);

	const getNewBudgetTransaction = (): Partial<Transaction> => {
		return {
			budget,
			date: toIsoAtNoon(asOf),
		};
	};

	return (
		<li
			ref={ref}
			className={clsx(
				'relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]',
				isDragging && 'ring-2 ring-amber-500',
			)}
		>
			{dragging && <DropTargetIndicator active={isDragging} />}
			<TransactionListProvider
				source={{ type: 'budget', id: budget.id }}
				initialTransactions={initialTransactions ?? []}
				orderDesc={orderDesc}
			>
				<div className="flex flex-col gap-4 border-b border-slate-100 p-4 dark:border-slate-700">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex items-center gap-2 truncate">
							<DragHandle
								handleRef={handleRef}
								label={`Reorder budget ${budget.name}`}
								disabled={budget.id < 0}
							/>
							<span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
								<IconView className="size-5" name={budget.icon} />
							</span>

							<span className="min-w-0 flex-1 truncate text-[15px] font-bold text-[#202c3a] dark:text-[#eef2f7]">
								{budget.name}
							</span>
							{budget.id < 0 && <span className="text-xs text-slate-500">Saving…</span>}
						</div>
						<div className="flex shrink-0 items-center gap-2">
							{budget.isAccumulative && <JarIcon className="size-5 text-green-500" />}
							<BudgetAmount budget={budget} />

							<TransactionFormButton transaction={getNewBudgetTransaction()}>
								<PlusIcon className="size-4" />
								<HandCoinsIcon className="size-4" />
							</TransactionFormButton>

							<Button onClick={() => setOrderDesc((order) => !order)}>
								{orderDesc ? (
									<ArrowDown01Icon className="size-4" />
								) : (
									<ArrowDown10Icon className="size-4" />
								)}
							</Button>

							<BudgetFormButton budget={budget}>
								<CogIcon className="size-4 shrink-0" />
							</BudgetFormButton>
						</div>
					</div>

					{tags.length > 0 && (
						<div className="flex flex-wrap gap-1.5" aria-label={`Tags for ${budget.name}`}>
							{tags.map((tag) => (
								<span
									key={tag.id}
									className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
								>
									<span className="size-2 rounded-full" style={{ backgroundColor: tag.color }} />
									{tag.name}
								</span>
							))}
						</div>
					)}
					<BudgetProgress budget={budget} />
				</div>

				<div id={`budget-transactions-${budget.id}`} hidden={!open}>
					{open &&
						(isLoading ? <TransactionRowsSkeleton /> : <BudgetTransactions budgetId={budget.id} />)}
				</div>

				<button
					type="button"
					onClick={onToggle}
					aria-expanded={open}
					aria-controls={`budget-transactions-${budget.id}`}
					aria-label={`${open ? 'Hide' : 'Show'} transactions for ${budget.name}`}
					className="flex w-full justify-center p-2 text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
				>
					<ChevronDownIcon aria-hidden="true" className={clsx(open && 'rotate-180 transform')} />
				</button>
			</TransactionListProvider>
		</li>
	);
}

function BudgetProgress({ budget }: { budget: Budget }) {
	const { transactions } = useTransactionList();
	return <ProgressBar budget={budget} transactions={transactions} />;
}

function BudgetAmount({ budget }: { budget: Budget }) {
	if (budget.isAccumulative) {
		const accumulativeAmount = budget.accumulativeAmount || 0;
		return (
			<Tooltip
				message={`${formatMoney(budget.amount)} ${accumulativeAmount >= 0 ? '+' : '-'} ${formatMoney(accumulativeAmount)}`}
			>
				<MoneyText
					addColor={false}
					className="text-sm font-bold text-[#202c3a] tabular-nums dark:text-[#eef2f7]"
				>
					{budget.amount + accumulativeAmount}
				</MoneyText>
			</Tooltip>
		);
	}

	return (
		<MoneyText
			addColor={false}
			addSign={false}
			className="text-sm font-bold text-[#202c3a] tabular-nums dark:text-[#eef2f7]"
		>
			{budget.amount}
		</MoneyText>
	);
}
