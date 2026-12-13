'use client';
import BudgetItem from '@/components/budget/BudgetItem';
import BudgetFormButton from '@/components/budget/budget-form/BudgetFormButton';
import { DragDropProvider } from '@dnd-kit/react';
import { move } from '@dnd-kit/helpers';
import { reorderBudgets } from '@/lib/budget/budget.actions';
import DateSwitcher from '@/components/date-switcher/DateSwitcher';
import { useBudgetList } from '@/lib/budget/BudgetListProvider';
import { useAsOf } from '@/lib/shared/date.utils.client';
import TotalIcon from '@/components/icons/TotalIcon';
import MoneyText from '@/components/MoneyText';
import { HandCoinsIcon, PiggyBankIcon } from 'lucide-react';
import Tooltip from '../Tooltip';
import { formatMoney } from '@/lib/shared/utils';
import { getTotalAccumulativeAmount, getTotalAmount } from '@/lib/budget/budget.utils';
import { useBudgetedSpent } from '@/lib/balance/balance.utils';

export default function BudgetList() {
	const { updateList, items: budgets } = useBudgetList();

	const asOf = useAsOf();
	const budgetedSpent = useBudgetedSpent(asOf);

	const handleDragEnd = (event: Parameters<typeof move>[1]) => {
		if ('canceled' in event && event.canceled) return;
		const newBudgets = move(budgets, event);
		updateList(newBudgets);
		void reorderBudgets(newBudgets);
	};

	const totalAmount = getTotalAmount(budgets);
	const totalAccumulativeAmount = getTotalAccumulativeAmount(budgets);

	const finalAmount = totalAmount + totalAccumulativeAmount;
	const difference = finalAmount + budgetedSpent;

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]">
				<div className="flex items-center gap-2">
					<Tooltip
						message={`total budget: ${formatMoney(totalAmount)} ${totalAccumulativeAmount >= 0 ? '+' : '-'} ${formatMoney(totalAccumulativeAmount)}`}
					>
						<div className="flex items-center gap-2">
							<TotalIcon className="text-yellow-500">
								<PiggyBankIcon className="size-5" />
							</TotalIcon>
							<MoneyText addColor={false} addSign={false}>
								{finalAmount}
							</MoneyText>
						</div>
					</Tooltip>

					<span>-</span>

					<Tooltip message={`total spent`}>
						<div className="flex items-center gap-2">
							<TotalIcon className="text-yellow-500">
								<HandCoinsIcon className="size-5" />
							</TotalIcon>
							<MoneyText addColor={false} addSign={false}>
								{budgetedSpent}
							</MoneyText>
						</div>
					</Tooltip>

					<span>=</span>

					<MoneyText>{difference}</MoneyText>
				</div>

				<DateSwitcher />
				<BudgetFormButton />
			</div>

			<ul className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
				<DragDropProvider onDragEnd={handleDragEnd}>
					{budgets.map((budget, index) => (
						<BudgetItem index={index} key={budget.id} budget={budget} asOf={asOf} />
					))}
				</DragDropProvider>
			</ul>
		</div>
	);
}
