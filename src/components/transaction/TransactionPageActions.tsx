'use client';
import AccountFormButton from '@/components/accounts/account-form/AccountFormButton';
import StatementImport from '@/components/statement-import/StatementImport';
import PageHeaderCreateContent, {
	headerActionSize,
	headerPrimaryClass,
} from '@/components/PageHeaderCreateContent';
import { useAccountList } from '@/lib/account/useAccountList';

export default function TransactionPageActions() {
	const { accounts } = useAccountList();
	return (
		<>
			<StatementImport accounts={accounts.filter((account) => account.id > 0)} headerAction />
			<AccountFormButton size={headerActionSize} className={headerPrimaryClass}>
				<PageHeaderCreateContent kind="account" />
			</AccountFormButton>
		</>
	);
}
