'use client';
import { type PropsWithChildren, useState } from 'react';
import Button from '@/components/Button';
import { VaultIcon } from 'lucide-react';
import { Account } from '@/lib/account/account.model';
import AccountForm from '@/components/accounts/account-form/AccountForm';

type AccountFormButtonProps = PropsWithChildren<{
	account?: Account;
	className?: string;
	size?: string;
}>;

export default function AccountFormButton({
	children,
	account,
	size,
	className,
}: AccountFormButtonProps) {
	const [isOpen, setIsOpen] = useState(false);

	const closeDialog = () => setIsOpen(false);
	const openDialog = () => {
		if (account?.id) console.log(account.id);
		setIsOpen(true);
	};
	return (
		<>
			<>
				<Button
					onClick={openDialog}
					disabled={(account?.id ?? 0) < 0}
					className={className}
					size={size}
					color={account ? 'default' : 'primary'}
				>
					{children || (
						<>
							<VaultIcon className="size-5" />
							<span>Add Account</span>
						</>
					)}
				</Button>
			</>

			<AccountForm account={account} isOpen={isOpen} closeFormAction={closeDialog} />
		</>
	);
}
