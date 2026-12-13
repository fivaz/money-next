'use client';
import { Text } from '@/components/base/text';
import { type Account } from '@/lib/account/account.model';
import {
	ArrowDown01Icon,
	ArrowDown10Icon,
	ChevronDownIcon,
	CogIcon,
	HandCoinsIcon,
	PlusIcon,
	LoaderCircleIcon,
} from 'lucide-react';
import IconView from '@/components/icon-picker/IconView';
import { Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/react';
import clsx from 'clsx';
import { Fragment, useState } from 'react';
import { AnimatePresence, easeOut, motion } from 'framer-motion';
import { useSortable } from '@dnd-kit/react/sortable';
import DragHandle from '@/components/DragHandle';
import AccountFormButton from '@/components/accounts/account-form/AccountFormButton';
import TransactionFormButton from '@/components/transaction/transaction-form/TransactionFormButton';
import { TransactionListProvider } from '@/lib/transaction/provider/TransactionListProvider';
import { useAccountBalance, useAccountTransactions } from '@/lib/transaction/transaction.utils-api';
import AccountTransactions from '@/components/accounts/AccountTransactions';
import { Transaction } from '@/lib/transaction/transaction.model';

import Button from '@/components/Button';
import { toIsoAtNoon } from '@/lib/shared/date.utils';

type AccountItemProps = {
	account: Account;
	index: number;
	asOf: string;
};

export default function AccountItem({ account, index, asOf }: AccountItemProps) {
	const { ref, handleRef } = useSortable({ id: account.id, index });

	const { data: initialTransactions, isLoading } = useAccountTransactions(account.id, asOf);

	const balance = useAccountBalance(account.id, asOf);

	const [orderDesc, setOrderDesc] = useState(true);

	const getNewAccountTransaction = (): Partial<Transaction> => {
		return {
			account,
			date: toIsoAtNoon(asOf),
		};
	};

	return (
		<Disclosure ref={ref} as="div" defaultOpen>
			{({ open }) => (
				<TransactionListProvider
					initialTransactions={initialTransactions ?? []}
					orderDesc={orderDesc}
					source={{ type: 'account', id: account.id }}
				>
					<li className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]">
						<div className="flex flex-col gap-2 border-b border-slate-200 bg-[#f7f9fb] p-4 dark:border-slate-700 dark:bg-[#253243]">
							<div className="flex flex-col justify-between gap-1 md:flex-row">
								<div className="flex items-center gap-2 truncate">
									<DragHandle
										handleRef={handleRef}
										label={`Reorder account ${account.name}`}
										disabled={account.id < 0}
									/>
									<span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
										<IconView className="size-5" name={account.icon} />
									</span>

									<span className="min-w-0 flex-1 truncate text-sm font-bold text-[#202c3a] dark:text-[#eef2f7]">
										{account.name}
									</span>
									{account.id < 0 && <span className="text-xs text-slate-500">Saving…</span>}
								</div>

								<div className="flex shrink-0 items-center justify-between gap-2 md:justify-start">
									<div className="text-right">
										<span className="block text-sm font-bold text-[#202c3a] tabular-nums dark:text-[#eef2f7]">
											{new Intl.NumberFormat('de-CH', {
												style: 'currency',
												currency: 'CHF',
											}).format(balance / 100)}
										</span>
										<span className="text-[11px] text-[#758292] dark:text-slate-400">Balance</span>
									</div>

									<div className="flex gap-2">
										<Button onClick={() => setOrderDesc((order) => !order)}>
											{orderDesc ? (
												<ArrowDown01Icon className="size-4" />
											) : (
												<ArrowDown10Icon className="size-4" />
											)}
										</Button>

										<TransactionFormButton transaction={getNewAccountTransaction()}>
											<PlusIcon className="size-4 shrink-0" />
											<HandCoinsIcon className="size-4 shrink-0" />
										</TransactionFormButton>

										<AccountFormButton account={account}>
											<CogIcon className="size-4 shrink-0" />
										</AccountFormButton>
									</div>
								</div>
							</div>
						</div>

						<AnimatePresence>
							{open && (
								<DisclosurePanel static as={Fragment}>
									<motion.div
										initial={{ scale: 0.95, opacity: 0 }}
										animate={{ scale: 1, opacity: 1 }}
										exit={{ scale: 0.95, opacity: 0 }}
										transition={{ duration: 0.1, ease: easeOut }}
									>
										{isLoading ? (
											<div className="bg-black- flex justify-center border-b border-gray-300 p-4 dark:border-gray-600">
												<LoaderCircleIcon className="size-5 animate-spin" />
											</div>
										) : (
											<AccountTransactions accountId={account.id} />
										)}
									</motion.div>
								</DisclosurePanel>
							)}
						</AnimatePresence>

						<DisclosureButton className="flex w-full justify-center border-t border-slate-100 p-2 text-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
							<Text>
								<ChevronDownIcon className={clsx(open && 'rotate-180 transform')} />
							</Text>
						</DisclosureButton>
					</li>
				</TransactionListProvider>
			)}
		</Disclosure>
	);
}
