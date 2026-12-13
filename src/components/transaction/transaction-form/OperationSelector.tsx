import { RadioGroup, Radio } from '@headlessui/react';
import { ArrowRightLeft, TrendingDownIcon, TrendingUpIcon } from 'lucide-react';
import clsx from 'clsx';
import { Dispatch, ReactNode, SetStateAction } from 'react';
import {
	OperationType,
	TransactionIn,
} from '@/components/transaction/transaction-form/transaction-form.utils';

interface RadioGroupProps {
	transaction: TransactionIn;
	setTransaction: Dispatch<SetStateAction<TransactionIn>>;
}

const operations: {
	value: OperationType;
	label: string;
	Icon: ReactNode;
	activeClass: string;
}[] = [
	{
		value: 'expense',
		label: 'Expense',
		Icon: <TrendingDownIcon className="size-5" />,
		activeClass: 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white',
	},
	{
		value: 'transfer',
		label: 'Transfer',
		Icon: <ArrowRightLeft className="size-5" />,
		activeClass: 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white',
	},
	{
		value: 'income',
		label: 'Income',
		Icon: <TrendingUpIcon className="size-5" />,
		activeClass: 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white',
	},
];

export default function OperationSelector({ transaction, setTransaction }: RadioGroupProps) {
	return (
		<RadioGroup
			className="grid grid-cols-3 gap-x-1 rounded-xl bg-slate-100 p-1 text-center text-sm leading-5 font-semibold dark:bg-slate-800"
			value={transaction.operation}
			name="operation"
			onChange={(operation) => {
				setTransaction((transaction) => ({
					...transaction,
					operation,
				}));
			}}
		>
			{operations.map((op) => (
				<Radio
					key={op.value}
					value={op.value}
					className={({ checked }) =>
						clsx(
							'flex cursor-pointer items-center justify-center gap-2 rounded-lg px-2.5 py-2',
							checked ? op.activeClass : 'text-gray-600 dark:text-gray-300',
						)
					}
				>
					<>
						{op.Icon}
						<span>{op.label}</span>
					</>
				</Radio>
			))}
		</RadioGroup>
	);
}
