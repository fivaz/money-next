import type { Transaction } from '@/lib/transaction/transaction.model';
import type { Account } from '@/lib/account/account.model';
import type { Budget } from '@/lib/budget/budget.model';

export type OperationType = 'income' | 'expense' | 'transfer';

export type DraftAllocation = {
	id?: number;
	budget: Budget | null;
	amount: number;
	description: string;
	referenceDate: string;
};
export type TransactionIn = Omit<Transaction, 'allocations'> & {
	operation: OperationType;
	splitEnabled: boolean;
	allocations: DraftAllocation[];
};

const getOperation = (transaction: Partial<Transaction | undefined>): OperationType => {
	if (transaction?.destination) {
		return 'transfer';
	}

	return transaction?.amount && transaction?.amount > 0 ? 'income' : 'expense';
};

export const getEmptyTransactionIn = (
	transaction: Partial<Transaction> | undefined,
	accounts: Account[],
): TransactionIn => {
	return {
		id: transaction?.id || 0,
		description: transaction?.description || '',
		tagIds: transaction?.tagIds ? [...transaction.tagIds] : undefined,
		amount: transaction?.amount || 0,
		date: transaction?.date || '',
		budget: transaction?.budget || null,
		account: transaction?.account || accounts[0],
		destination: transaction?.destination || null,
		isPaid: transaction?.isPaid ?? true,
		referenceDate: transaction?.referenceDate || '',
		spreadStart: transaction?.spreadStart || '',
		spreadEnd: transaction?.spreadEnd || '',
		operation: getOperation(transaction),
		splitEnabled: (transaction?.allocations?.length ?? 0) > 1,
		allocations:
			(transaction?.allocations?.length ?? 0) > 1
				? transaction!.allocations!.map((part) => ({
						id: part.id,
						budget: part.budget,
						amount: part.amount,
						description: part.description ?? transaction?.description ?? '',
						referenceDate: part.referenceDate ?? transaction?.referenceDate ?? '',
					}))
				: [],
	};
};

export const getTransactionFromIn = (transactionIn: TransactionIn): Transaction => {
	const { operation, splitEnabled, allocations, ...rest } = transactionIn;

	const isTransfer = operation === 'transfer';

	return {
		...rest,
		budget: splitEnabled ? null : rest.budget,
		referenceDate: splitEnabled ? '' : rest.referenceDate,
		allocations: splitEnabled ? allocations.map((part) => ({ ...part })) : [],
		destination: isTransfer ? rest.destination : null,
		amount: operation === 'income' ? Math.abs(rest.amount) : -Math.abs(rest.amount), // expense or transfer → negative
	};
};
