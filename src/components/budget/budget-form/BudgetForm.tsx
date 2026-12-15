'use client';
import { FormEvent, useRef, useState } from 'react';
import { Field, Label } from '@/components/base/fieldset';
import { Input } from '@/components/base/input';
import { Dialog, DialogActions, DialogTitle } from '@/components/base/dialog';
import Button from '@/components/Button';
import { XIcon } from 'lucide-react';
import MonthlyBudgetHistory, { monthLabel } from './MonthlyBudgetHistory';
import { monthlyBudgetAmount, type MonthlyBudgetAmount } from '@/lib/budget/monthly-budget';
import MoneyInput from '@/components/MoneyInput';
import IconPicker from '@/components/icon-picker/IconPicker';
import { useBudgetList } from '@/lib/budget/BudgetListProvider';
import { buildBudget } from '@/lib/budget/budget.utils';
import type { Budget } from '@/lib/budget/budget.model';
import { addBudgetDB, deleteBudgetDB, editBudgetDB } from '@/lib/budget/budget.actions';

import ConfirmButton from '@/components/Button/ConfirmButton';
import { Switch } from '@/components/base/switch';
import JarIcon from '@/components/icons/JarIcon';
import Tooltip from '@/components/Tooltip';
import { mutateBudgets } from '@/lib/budget/budget.utils-api';
import { useAsOf } from '@/lib/shared/date.utils.client';
import { useMutationFeedback } from '@/components/MutationFeedback/MutationFeedback';
import { temporaryId } from '@/lib/shared/temporary-id';
import { useBudgetTags, refreshBudgetTags } from '@/lib/budget-tags/budget-tags.client';
import { Listbox, ListboxOption } from '@/components/base/listbox';

type BudgetFormProps = {
	budget?: Budget;
	isOpen: boolean;
	closeFormAction: () => void;
};

export default function BudgetForm({ budget, isOpen, closeFormAction }: BudgetFormProps) {
	const formRef = useRef<HTMLFormElement>(null);
	const { items, addItem, editItem, replaceItem, deleteItem, updateItems } = useBudgetList();
	const reportFailure = useMutationFeedback();
	const { data: tags, error: tagsError } = useBudgetTags();
	const [chosenTagIds, setChosenTagIds] = useState<number[] | null>(null);
	const selectedTagIds =
		chosenTagIds ??
		tags?.filter((tag) => tag.budgetIds.includes(budget?.id ?? 0)).map((tag) => tag.id) ??
		[];

	const asOf = useAsOf();
	const initialMonth = asOf.slice(0, 7);
	const [selectedMonth, setSelectedMonth] = useState(initialMonth);
	const [baseAmount, setBaseAmount] = useState(budget?.baseAmount ?? budget?.amount ?? 0);
	const [isAccumulative, setIsAccumulative] = useState(budget?.isAccumulative ?? false);
	const [monthlyAmounts, setMonthlyAmounts] = useState<MonthlyBudgetAmount[]>(
		budget?.monthlyAmounts ?? [],
	);
	const selectedEntry = monthlyAmounts.find(
		(entry) => entry.effectiveMonth.slice(0, 7) === selectedMonth,
	);
	const priorEntry = [...monthlyAmounts]
		.filter((entry) => entry.effectiveMonth.slice(0, 7) < selectedMonth)
		.sort((a, b) => b.effectiveMonth.localeCompare(a.effectiveMonth))[0];
	const selectedAmount = monthlyBudgetAmount(baseAmount, monthlyAmounts, selectedMonth);

	const setAmount = (amount: number) => {
		if (!budget?.id && selectedMonth === initialMonth && !selectedEntry) {
			setBaseAmount(amount);
			return;
		}
		setMonthlyAmounts((entries) => [
			...entries.filter((entry) => entry.effectiveMonth.slice(0, 7) !== selectedMonth),
			{ effectiveMonth: `${selectedMonth}-01`, amount },
		]);
	};

	const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const newBudget = {
			...buildBudget(new FormData(e.currentTarget)),
			isAccumulative,
			...(tags && !tagsError ? { tagIds: selectedTagIds } : {}),
			baseAmount,
			monthlyAmounts,
			amount: monthlyBudgetAmount(baseAmount, monthlyAmounts, initialMonth),
		};
		const previous = items.find((item) => item.id === budget?.id);
		const month = asOf.slice(0, 7);
		const visible =
			(!newBudget.startAt || newBudget.startAt.slice(0, 7) <= month) &&
			(!newBudget.endAt || newBudget.endAt.slice(0, 7) >= month);
		const tempId = temporaryId();
		const optimistic = {
			...newBudget,
			accumulativeAmount: newBudget.isAccumulative ? (previous?.accumulativeAmount ?? 0) : 0,
		};
		if (budget?.id) editItem(optimistic);
		else if (visible) addItem({ ...optimistic, id: tempId });
		const request = budget?.id ? editBudgetDB(newBudget, asOf) : addBudgetDB(newBudget, asOf);
		formRef.current?.reset();
		closeFormAction();
		void request
			.then((saved: Budget) => {
				if (!budget?.id && visible) replaceItem(tempId, saved);
				else if (budget?.id)
					updateItems((current) => current.map((item) => (item === optimistic ? saved : item)));
				mutateBudgets(asOf);
				void refreshBudgetTags();
			})
			.catch(() => {
				if (budget?.id && previous)
					updateItems((current) => current.map((item) => (item === optimistic ? previous : item)));
				else if (!budget?.id && visible) deleteItem(tempId);
				reportFailure('Could not save the budget. The change was reverted; please try again.');
			});
	};

	const handleDelete = async () => {
		if (!budget?.id) return;
		const previous = items.find((item) => item.id === budget.id);
		const previousIndex = items.findIndex((item) => item.id === budget.id);
		deleteItem(budget.id);
		try {
			await deleteBudgetDB(budget.id);
			mutateBudgets(asOf);
		} catch {
			if (previous)
				updateItems((current) => {
					if (current.some((item) => item.id === previous.id)) return current;
					const restored = [...current];
					restored.splice(Math.min(previousIndex, restored.length), 0, previous);
					return restored;
				});
			reportFailure('Could not delete the budget. The change was reverted; please try again.');
		}
	};

	return (
		<Dialog size="md" open={isOpen} onClose={closeFormAction} className="sm:!p-6">
			<DialogTitle className="flex items-center justify-between">
				<span>{budget?.id ? 'Edit Budget' : 'Add Budget'}</span>
				<Button type="button" aria-label="Close budget form" onClick={closeFormAction} size="p-1">
					<XIcon />
				</Button>
			</DialogTitle>

			<form className="z-20 mt-4 space-y-4" onSubmit={handleSubmit} ref={formRef}>
				<input type="hidden" name="id" defaultValue={budget?.id} />
				<input type="hidden" name="sortOrder" defaultValue={budget?.sortOrder} />

				<div className="grid grid-cols-3 gap-4">
					<Field className="col-span-2">
						<Label>Name</Label>
						<Input name="name" defaultValue={budget?.name} required />
					</Field>
					<Field className="col-span-1">
						<Label>Amount</Label>
						<MoneyInput
							name="amount"
							aria-label={`Amount for ${monthLabel(selectedMonth)}`}
							value={String(selectedAmount)}
							onChange={(event) => setAmount(Number(event.target.value))}
						/>
					</Field>
				</div>

				<div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-[#2b2e37] dark:bg-[#1e2026]">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<div className="flex min-w-0 items-center gap-2">
							<label
								htmlFor="budget-effective-month"
								className="text-xs font-medium text-slate-600 dark:text-slate-300"
							>
								For month
							</label>
							<span className="rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700 dark:border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300">
								{selectedEntry
									? 'Custom'
									: priorEntry
										? `From ${monthLabel(priorEntry.effectiveMonth)}`
										: 'Baseline'}
							</span>
						</div>
						<div className="w-48 max-w-full">
							<Input
								id="budget-effective-month"
								type="month"
								value={selectedMonth}
								onChange={(event) => {
									if (event.target.value) setSelectedMonth(event.target.value);
								}}
								aria-label="Budget amount month"
							/>
						</div>
					</div>
					<MonthlyBudgetHistory
						entries={monthlyAmounts}
						selectedMonth={selectedMonth}
						onSelect={setSelectedMonth}
						onRemove={(month) =>
							setMonthlyAmounts((entries) =>
								entries.filter((entry) => entry.effectiveMonth !== month),
							)
						}
					/>
					<p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
						Changes apply from the selected month until the next change. Earlier months keep their
						previous amount.
					</p>
				</div>

				<div className="grid grid-cols-2 items-end gap-2 pb-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
					<Field className="min-w-0">
						<Label>Start at</Label>
						<Input name="startAt" type="date" defaultValue={budget?.startAt || ''} />
					</Field>

					<Field className="min-w-0">
						<Label>End at</Label>
						<Input name="endAt" type="date" defaultValue={budget?.endAt || ''} />
					</Field>

					<Field className="col-span-2 flex items-center justify-between sm:col-span-1 sm:h-[73px] sm:flex-col">
						<div className="flex gap-2 truncate">
							<Label className="block truncate sm:w-[40px]">
								<span>Accumulative</span>
							</Label>
							<Tooltip
								message={`accumulative budget is a budget that rolls over to the next month`}
							>
								<JarIcon className="size-5 shrink-0" />
							</Tooltip>
						</div>
						<Switch
							className="sm:mb-2"
							name="isAccumulative"
							color="amber"
							checked={isAccumulative}
							onChange={setIsAccumulative}
						/>
					</Field>
				</div>

				{isAccumulative && (
					<p className="text-xs text-slate-500 dark:text-slate-400">
						Without a start date, rollover begins in the first month with a transaction. An end date
						is optional.
					</p>
				)}

				<IconPicker name="icon" defaultValue={budget?.icon} />

				<section
					className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
					aria-label="Budget tags"
				>
					<p className="text-sm font-medium text-zinc-950 dark:text-white">
						Tags <span className="font-normal text-slate-500">(optional)</span>
					</p>
					<p className="text-xs text-slate-500 dark:text-slate-400">
						Group this budget in Overview. Manage tags from the Budgets page.
					</p>
					<div className="flex flex-wrap gap-2">
						{!tagsError &&
							tags
								?.filter((tag) => selectedTagIds.includes(tag.id))
								.map((tag) => (
									<button
										key={tag.id}
										type="button"
										onClick={() => setChosenTagIds(selectedTagIds.filter((id) => id !== tag.id))}
										aria-label={`Remove ${tag.name} tag`}
										className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold dark:border-slate-600"
									>
										<span className="size-2 rounded-full" style={{ backgroundColor: tag.color }} />
										{tag.name}
										<XIcon className="size-3" />
									</button>
								))}
					</div>
					{tagsError ? (
						<p role="alert" className="text-sm text-red-600">
							Could not load tags. Existing assignments will be preserved.
						</p>
					) : !tags ? (
						<p className="text-sm text-slate-500">Loading tags…</p>
					) : tags.length === 0 ? (
						<p className="text-sm text-slate-500">
							No tags yet. Create one with Manage tags on the Budgets page.
						</p>
					) : (
						<Listbox
							aria-label="Add a budget tag"
							value={null}
							onChange={(id: number | null) => {
								if (id !== null) setChosenTagIds([...selectedTagIds, id]);
							}}
							placeholder="Add a tag"
							disabled={tags.every((tag) => selectedTagIds.includes(tag.id))}
						>
							{tags
								.filter((tag) => !selectedTagIds.includes(tag.id))
								.map((tag) => (
									<ListboxOption key={tag.id} value={tag.id} className="gap-2">
										<span
											className="inline-block size-2 shrink-0 rounded-full"
											style={{ backgroundColor: tag.color }}
										/>{' '}
										{tag.name}
									</ListboxOption>
								))}
						</Listbox>
					)}
				</section>

				<DialogActions>
					<div>
						{budget?.id && (
							<ConfirmButton
								className="w-full justify-center sm:w-auto sm:justify-start"
								message="This budget will be permanently deleted. This action cannot be undone."
								size="sm:px-2.5 sm:py-1.5 p-2.5"
								type="button"
								color="red"
								onClick={handleDelete}
							>
								Delete
							</ConfirmButton>
						)}
					</div>
					<Button
						className="w-full justify-center sm:w-auto sm:justify-start"
						size="sm:px-2.5 sm:py-1.5 p-2.5"
						type="submit"
					>
						Save
					</Button>
				</DialogActions>
			</form>
		</Dialog>
	);
}
