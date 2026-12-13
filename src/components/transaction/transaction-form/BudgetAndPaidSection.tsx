import { Dispatch, SetStateAction } from 'react';
import { Field, Label } from '@/components/base/fieldset';
import { Input } from '@/components/base/input';
import { Listbox, ListboxOption } from '@/components/base/listbox';
import { Switch } from '@/components/base/switch';
import Button from '@/components/Button';
import MoneyInput from '@/components/MoneyInput';
import IconView from '@/components/icon-picker/IconView';
import { LoaderCircleIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { TransactionIn } from '@/components/transaction/transaction-form/transaction-form.utils';
import { useBudgets } from '@/lib/budget/budget.utils-api';
import type { Budget } from '@/lib/budget/budget.model';
import { getISODate } from '@/lib/shared/date.utils';
import { splitEvenly, validateSplit } from '@/lib/transaction/split.utils';

type Props = {
	transactionIn: TransactionIn;
	setTransactionIn: Dispatch<SetStateAction<TransactionIn>>;
};

export default function BudgetAndPaidSection({ transactionIn, setTransactionIn }: Props) {
	const { splitEnabled, allocations } = transactionIn;
	const update = (index: number, changes: Partial<(typeof allocations)[number]>) =>
		setTransactionIn((current) => ({
			...current,
			allocations: current.allocations.map((part, i) =>
				i === index ? { ...part, ...changes } : part,
			),
		}));
	const error = splitEnabled ? validateSplit(Number(transactionIn.amount), allocations) : null;
	const allocated = allocations.reduce((sum, part) => sum + (Number(part.amount) || 0), 0);
	const money = (value: number) => (Math.abs(value) / 100).toFixed(2);
	const parsedDate = new Date(transactionIn.date);
	const transactionDate = Number.isFinite(parsedDate.getTime())
		? getISODate(parsedDate)
		: undefined;

	return (
		<div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/60">
			<div className="flex items-center justify-between gap-3">
				<div>
					<p className="text-sm font-semibold text-gray-900 dark:text-white">
						Split into transaction parts
					</p>
					<p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
						Assign each part its own budget and reference date.
					</p>
				</div>
				<Switch
					aria-label="Split into transaction parts"
					color="amber"
					checked={splitEnabled}
					onChange={(enabled) =>
						setTransactionIn((current) => ({
							...current,
							splitEnabled: enabled,
							budget: enabled
								? current.budget
								: current.allocations.length
									? current.allocations[0].budget
									: current.budget,
							referenceDate: enabled
								? current.referenceDate
								: (current.allocations[0]?.referenceDate ?? current.referenceDate),
							allocations:
								enabled && current.allocations.length < 2
									? [
											{
												budget: current.budget,
												amount: Math.abs(Number(current.amount)) || 0,
												description: current.description,
												referenceDate: current.referenceDate,
											},
											{
												budget: null,
												amount: 0,
												description: current.description,
												referenceDate: current.referenceDate,
											},
										]
									: current.allocations,
						}))
					}
				/>
			</div>
			{!splitEnabled ? (
				<Field className="mt-4">
					<Label>Budget</Label>
					<BudgetPicker
						label="Budget"
						selected={transactionIn.budget}
						date={transactionIn.referenceDate || transactionDate}
						onChange={(budget) =>
							setTransactionIn((current) => ({ ...current, allocations: [], budget }))
						}
					/>
				</Field>
			) : (
				<div className="mt-4 space-y-3">
					<p className="text-xs text-gray-500 dark:text-gray-400">
						The parts share this transaction’s account, date and status.
					</p>
					{allocations.map((part, index) => (
						<div
							key={index}
							className="space-y-3 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
						>
							<div className="flex items-center justify-between gap-3">
								<span className="text-sm font-semibold">Transaction {index + 1}</span>
								<Button
									aria-label={`Remove transaction ${index + 1}`}
									disabled={allocations.length <= 2}
									onClick={() =>
										setTransactionIn((current) => ({
											...current,
											allocations: current.allocations.filter((_, i) => i !== index),
										}))
									}
									size="p-1.5"
								>
									<Trash2Icon className="size-4" />
								</Button>
							</div>
							<Field>
								<Label>Description</Label>
								<Input
									aria-label={`Description for transaction ${index + 1}`}
									value={part.description}
									onChange={(event) => update(index, { description: event.target.value })}
								/>
							</Field>
							<div className="grid grid-cols-[minmax(0,1fr)_minmax(6rem,8rem)] gap-2">
								<Field>
									<Label>Budget</Label>
									<BudgetPicker
										label={`Budget for transaction ${index + 1}`}
										selected={part.budget}
										date={part.referenceDate || transactionDate}
										onChange={(budget) => update(index, { budget })}
									/>
								</Field>
								<Field>
									<Label>Amount</Label>
									<MoneyInput
										showCurrency
										aria-label={`Amount for transaction ${index + 1}`}
										value={String(part.amount || '')}
										onChange={(event) => update(index, { amount: Number(event.target.value) })}
									/>
								</Field>
							</div>
							<Field>
								<Label>
									Reference date <span className="font-normal text-gray-500">(optional)</span>
								</Label>
								<Input
									aria-label={`Reference date for transaction ${index + 1}`}
									type="date"
									value={part.referenceDate}
									onChange={(event) => update(index, { referenceDate: event.target.value })}
								/>
							</Field>
						</div>
					))}
					<div className="flex flex-wrap items-center justify-between gap-3">
						<button
							type="button"
							className="inline-flex items-center gap-1 text-sm font-semibold text-amber-700 hover:underline disabled:opacity-50 dark:text-amber-400"
							disabled={allocations.length >= 100}
							onClick={() =>
								setTransactionIn((current) => ({
									...current,
									allocations: [
										...current.allocations,
										{
											budget: null,
											amount: 0,
											description: current.description,
											referenceDate: '',
										},
									],
								}))
							}
						>
							<PlusIcon className="size-4" /> Add another transaction
						</button>
						<button
							type="button"
							className="text-sm font-semibold text-amber-700 hover:underline dark:text-amber-400"
							onClick={() =>
								setTransactionIn((current) => {
									const amounts = splitEvenly(Number(current.amount), current.allocations.length);
									return amounts.length
										? {
												...current,
												allocations: current.allocations.map((part, index) => ({
													...part,
													amount: amounts[index],
												})),
											}
										: current;
								})
							}
						>
							Split evenly
						</button>
					</div>
					<div
						role="status"
						className={`flex flex-wrap justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium ${error ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100' : 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-100'}`}
					>
						<span>{error ?? 'Fully allocated'}</span>
						<span>
							CHF {money(allocated)} / {money(Number(transactionIn.amount) || 0)}
						</span>
					</div>
				</div>
			)}
		</div>
	);
}

function BudgetPicker({
	label,
	selected,
	date,
	onChange,
}: {
	label: string;
	selected: Budget | null;
	date?: string;
	onChange: (budget: Budget | null) => void;
}) {
	const { budgets, isLoading } = useBudgets(date);
	if (isLoading)
		return (
			<span className="flex items-center gap-2 text-sm text-gray-500">
				Loading budgets <LoaderCircleIcon className="size-4 animate-spin" />
			</span>
		);
	return (
		<Listbox
			aria-label={label}
			value={selected?.id ?? null}
			onChange={(id: number | null) =>
				onChange(id === null ? null : (budgets.find((budget) => budget.id === id) ?? selected))
			}
		>
			<ListboxOption value={null} className="flex gap-2">
				No budget
			</ListboxOption>
			{selected && !budgets.some((budget) => budget.id === selected.id) && (
				<ListboxOption value={selected.id} className="flex gap-2">
					<IconView name={selected.icon} className="size-4 shrink-0" />
					<span className="block max-w-full truncate">{selected.name} [unavailable]</span>
				</ListboxOption>
			)}
			{budgets.map((budget) => (
				<ListboxOption key={budget.id} value={budget.id} className="flex gap-2">
					<IconView name={budget.icon} className="size-4 shrink-0" />
					<span className="truncate">{budget.name}</span>
				</ListboxOption>
			))}
		</Listbox>
	);
}
