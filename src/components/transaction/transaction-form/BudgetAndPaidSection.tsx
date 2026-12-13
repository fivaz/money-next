import { Dispatch, SetStateAction } from 'react';
import { Field, Label } from '@/components/base/fieldset';
import { Listbox, ListboxOption } from '@/components/base/listbox';
import { Switch } from '@/components/base/switch';
import Button from '@/components/Button';
import MoneyInput from '@/components/MoneyInput';
import IconView from '@/components/icon-picker/IconView';
import { LoaderCircleIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { TransactionIn } from '@/components/transaction/transaction-form/transaction-form.utils';
import { useBudgets } from '@/lib/budget/budget.utils-api';
import { splitEvenly, validateSplit } from '@/lib/transaction/split.utils';

type Props = {
	transactionIn: TransactionIn;
	setTransactionIn: Dispatch<SetStateAction<TransactionIn>>;
};

export default function BudgetAndPaidSection({ transactionIn, setTransactionIn }: Props) {
	const { budgets, isLoading } = useBudgets();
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

	return (
		<div className="space-y-4">
			<div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/60">
				<div className="flex items-center justify-between gap-3">
					<div>
						<p className="text-sm font-semibold text-gray-900 dark:text-white">
							Split across budgets
						</p>
						<p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
							Assign portions of this transaction to different budgets.
						</p>
					</div>
					<Switch
						aria-label="Split across budgets"
						color="amber"
						checked={splitEnabled}
						onChange={(enabled) =>
							setTransactionIn((current) => ({
								...current,
								splitEnabled: enabled,
								budget: enabled
									? current.budget
									: (current.allocations[0]?.budget ?? current.budget),
								allocations:
									enabled && current.allocations.length < 2
										? [
												{ budget: current.budget, amount: Math.abs(Number(current.amount)) || 0 },
												{ budget: null, amount: 0 },
											]
										: current.allocations,
							}))
						}
					/>
				</div>
				{!splitEnabled && (
					<Field className="mt-4 w-full">
						<Label>Budget</Label>
						{isLoading ? (
							<span className="flex items-center gap-2 text-sm text-gray-500">
								Loading budgets <LoaderCircleIcon className="size-4 animate-spin" />
							</span>
						) : (
							<Listbox
								aria-label="Budget"
								value={transactionIn.budget?.id ?? null}
								onChange={(id: number | null) =>
									setTransactionIn((current) => ({
										...current,
										allocations: [],
										budget:
											id === null
												? null
												: (budgets.find((budget) => budget.id === id) ?? current.budget),
									}))
								}
							>
								<ListboxOption value={null} className="flex gap-2">
									<IconView name="" className="size-4" />
									No budget
								</ListboxOption>
								{transactionIn.budget &&
									!budgets.some((budget) => budget.id === transactionIn.budget?.id) && (
										<ListboxOption value={transactionIn.budget.id} className="flex gap-2">
											<IconView name={transactionIn.budget.icon} className="size-4" />
											<span className="block max-w-full truncate">
												{transactionIn.budget.name} [unavailable]
											</span>
										</ListboxOption>
									)}
								{budgets.map((budget) => (
									<ListboxOption key={budget.id} value={budget.id} className="flex gap-2">
										<IconView name={budget.icon} className="size-4 shrink-0" />
										<span className="truncate">{budget.name}</span>
									</ListboxOption>
								))}
							</Listbox>
						)}
					</Field>
				)}
				{splitEnabled && (
					<div className="mt-4 space-y-3">
						<div
							aria-hidden="true"
							className="grid grid-cols-[minmax(0,1fr)_5.5rem_2rem] gap-2 text-sm font-medium text-gray-500 sm:grid-cols-[minmax(0,1fr)_8rem_2rem] dark:text-gray-400"
						>
							<span>Budget</span>
							<span>Amount</span>
							<span />
						</div>
						{allocations.map((part, index) => {
							const used = new Set(
								allocations.filter((_, i) => i !== index).map((item) => item.budget?.id),
							);
							const selectedUnavailable =
								part.budget && !budgets.some((budget) => budget.id === part.budget?.id);
							return (
								<div
									key={index}
									className="grid grid-cols-[minmax(0,1fr)_5.5rem_2rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_2rem]"
								>
									<Field>
										<Listbox
											aria-label={`Budget ${index + 1}`}
											value={part.budget?.id ?? null}
											onChange={(id: number | null) =>
												update(index, {
													budget:
														id === null
															? null
															: (budgets.find((budget) => budget.id === id) ?? part.budget),
												})
											}
											placeholder="Choose budget"
										>
											<ListboxOption value={null}>Choose budget</ListboxOption>
											{selectedUnavailable && part.budget && (
												<ListboxOption value={part.budget.id} className="flex gap-2">
													<IconView name={part.budget.icon} className="size-4" />
													<span className="block max-w-full truncate">
														{part.budget.name} [unavailable]
													</span>
												</ListboxOption>
											)}
											{budgets.map((budget) => (
												<ListboxOption
													key={budget.id}
													value={budget.id}
													disabled={used.has(budget.id)}
													className="flex gap-2"
												>
													<IconView name={budget.icon} className="size-4 shrink-0" />
													<span className="truncate">{budget.name}</span>
												</ListboxOption>
											))}
										</Listbox>
									</Field>
									<Field>
										<MoneyInput
											aria-label={`Amount for budget ${index + 1}`}
											value={String(part.amount || '')}
											onChange={(event) => update(index, { amount: Number(event.target.value) })}
										/>
									</Field>
									<Button
										aria-label={`Remove budget ${index + 1}`}
										disabled={allocations.length <= 2}
										onClick={() =>
											setTransactionIn((current) => ({
												...current,
												allocations: current.allocations.filter((_, i) => i !== index),
											}))
										}
										size="p-2"
									>
										<Trash2Icon className="size-4" />
									</Button>
								</div>
							);
						})}
						<div className="flex flex-wrap items-center justify-between gap-3">
							<button
								type="button"
								className="inline-flex items-center gap-1 text-sm font-semibold text-amber-700 hover:underline disabled:opacity-50 dark:text-amber-400"
								onClick={() =>
									setTransactionIn((current) => ({
										...current,
										allocations: [...current.allocations, { budget: null, amount: 0 }],
									}))
								}
								disabled={allocations.length >= 100}
							>
								<PlusIcon className="size-4" />
								Add another budget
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
		</div>
	);
}
