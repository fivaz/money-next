import { ChangeEvent, Dispatch, FormEvent, SetStateAction } from 'react';
import OperationSelector from '@/components/transaction/transaction-form/OperationSelector';
import { Field, Label } from '@/components/base/fieldset';
import { Textarea } from '@/components/base/textarea';
import { Input } from '@/components/base/input';
import { Switch } from '@/components/base/switch';
import { Dialog, DialogActions, DialogTitle } from '@/components/base/dialog';
import Button from '@/components/Button';
import { InfoIcon, XIcon } from 'lucide-react';
import { useTransactionList } from '@/lib/transaction/useTransactionList';
import MoneyInput from '@/components/MoneyInput';
import Tooltip from '@/components/Tooltip';
import { RecurringSection } from '@/components/transaction/transaction-form/RecurringSection';
import ConfirmButton from '@/components/Button/ConfirmButton';
import {
	getTransactionFromIn,
	TransactionIn,
} from '@/components/transaction/transaction-form/transaction-form.utils';
import AccountsSection from '@/components/transaction/transaction-form/AccountsSection';
import BudgetAndPaidSection from '@/components/transaction/transaction-form/BudgetAndPaidSection';
import DateInput from '@/components/transaction/transaction-form/DateInput';
import { validateSplit } from '@/lib/transaction/split.utils';
import { useMutationFeedback } from '@/components/MutationFeedback/MutationFeedback';
import TransactionTagsSection from './TransactionTagsSection';

type TransactionFormProps = {
	transactionIn: TransactionIn;
	setTransactionIn: Dispatch<SetStateAction<TransactionIn>>;
	isOpen: boolean;
	closeFormAction: () => void;
};

export default function TransactionForm({
	transactionIn,
	setTransactionIn,
	isOpen,
	closeFormAction,
}: TransactionFormProps) {
	const { createTransaction, updateTransaction, deleteTransaction } = useTransactionList();

	const reportFailure = useMutationFeedback();
	const closeForm = closeFormAction;
	const splitError = transactionIn.splitEnabled
		? validateSplit(Number(transactionIn.amount), transactionIn.allocations)
		: null;

	const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (splitError) return;
		const transaction = getTransactionFromIn(transactionIn);
		const request = transactionIn?.id
			? updateTransaction(transaction)
			: createTransaction(transaction);
		closeFormAction();
		void request.catch(() =>
			reportFailure('Could not save the transaction. The change was reverted; please try again.'),
		);
	};

	const handleDelete = () => {
		if (transactionIn?.id) {
			void deleteTransaction(getTransactionFromIn({ ...transactionIn, splitEnabled: false }));
		}
	};

	const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		setTransactionIn((transaction) => ({
			...transaction,
			[e.target.name]: e.target.value,
		}));
	};

	return (
		<Dialog size="2xl" open={isOpen} onClose={closeForm}>
			<DialogTitle className="flex items-center justify-between">
				<span>{transactionIn?.id ? 'Edit transaction' : 'New transaction'}</span>
				<Button onClick={closeForm} aria-label="Close transaction form" size="p-1">
					<XIcon />
				</Button>
			</DialogTitle>

			<p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
				Keep the details of this transaction together in one place.
			</p>

			<form className="transaction-form mt-6 space-y-4" onSubmit={handleSubmit}>
				<OperationSelector setTransaction={setTransactionIn} transaction={transactionIn} />

				<Field>
					<Label>Description</Label>
					<Textarea
						name="description"
						value={transactionIn.description}
						onChange={handleChange}
						autoFocus
					/>
				</Field>

				<div className="grid grid-cols-2 gap-4">
					<Field>
						<Label>Date</Label>
						<DateInput
							name="date"
							required
							onChange={handleChange}
							value={transactionIn.date}
							autoFocus
						/>
					</Field>

					<Field>
						<Label>Amount</Label>
						<MoneyInput
							showCurrency
							required
							name="amount"
							value={transactionIn.amount ? transactionIn.amount.toString() : ''}
							onChange={handleChange}
						/>
					</Field>
				</div>

				<AccountsSection transactionIn={transactionIn} setTransactionIn={setTransactionIn} />

				<BudgetAndPaidSection transactionIn={transactionIn} setTransactionIn={setTransactionIn} />

				{isOpen && (
					<TransactionTagsSection
						transactionIn={transactionIn}
						setTransactionIn={setTransactionIn}
					/>
				)}

				<div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
					{!transactionIn.splitEnabled && (
						<Field>
							<div className="flex items-center gap-2">
								<Label>Reference date</Label>
								<Tooltip message="Moves the transaction to another date’s budget">
									<InfoIcon className="size-4" />
								</Tooltip>
							</div>
							<Input
								className="mt-2"
								name="referenceDate"
								type="date"
								value={transactionIn.referenceDate}
								onChange={handleChange}
							/>
						</Field>
					)}
					<Field>
						<Label>Status</Label>
						<div className="mt-2 flex min-h-11 items-center gap-2 rounded-lg border border-gray-200 px-3 sm:min-h-9 dark:border-gray-700">
							<Switch
								name="isPaid"
								aria-label="Paid status"
								color="amber"
								onChange={(value) => setTransactionIn((current) => ({ ...current, isPaid: value }))}
								checked={transactionIn.isPaid}
							/>
							<span className="text-sm font-medium text-gray-700 dark:text-gray-200">
								{transactionIn.isPaid ? 'Paid' : 'Unpaid'}
							</span>
						</div>
					</Field>
				</div>

				{transactionIn?.operation === 'transfer' && (
					<RecurringSection transaction={transactionIn} handleChange={handleChange} />
				)}

				<DialogActions>
					<div>
						{transactionIn?.id > 0 && (
							<ConfirmButton
								className="w-full justify-center sm:w-auto sm:justify-start"
								message="This transaction will be permanently deleted. This action cannot be undone."
								type="button"
								color="red"
								size="sm:px-2.5 sm:py-1.5 p-2.5"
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
						color="primary"
						disabled={!!splitError}
					>
						Save
					</Button>
				</DialogActions>
			</form>
		</Dialog>
	);
}
