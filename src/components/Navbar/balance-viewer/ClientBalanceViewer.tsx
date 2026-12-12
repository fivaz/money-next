'use client';

import MoneyText from '@/components/MoneyText';
import clsx from 'clsx';
import { Text } from '@/components/base/text';
import {
	useActualBalance,
	useActualUnpaidBalance,
	useExpectedBalance,
} from '@/lib/balance/balance.utils';
import Tooltip from '@/components/Tooltip';
import { formatMoney } from '@/lib/shared/utils';
import { useAsOf } from '@/lib/shared/date.utils.client';

export default function ClientBalanceViewer() {
	const asOf = useAsOf();
	const actualBalance = useActualBalance(asOf);
	const { data: expectedBalance } = useExpectedBalance(asOf);
	const actualUnpaidBalance = useActualUnpaidBalance();

	const balanceDifference =
		expectedBalance === undefined || actualBalance === undefined
			? null
			: expectedBalance - actualBalance;

	return (
		<div className="flex shrink-0 items-center gap-2 text-sm">
			<div className="flex items-center gap-2">
				<Text className="hidden md:block">balance:</Text>
				{actualBalance === undefined ? (
					<span aria-label="Loading balance" className="font-semibold text-gray-500">
						—
					</span>
				) : (
					<Tooltip message={`future balance: ${formatMoney(actualBalance + actualUnpaidBalance)}`}>
						<MoneyText
							addColor={false}
							className={clsx('font-semibold text-gray-800 dark:text-white')}
						>
							{actualBalance}
						</MoneyText>
					</Tooltip>
				)}
			</div>
			<Text className="flex items-center">
				{balanceDifference !== null && balanceDifference !== 0 && (
					<>
						(<span className="mr-2 hidden md:block">difference:</span>
						<MoneyText>{balanceDifference}</MoneyText>)
					</>
				)}
			</Text>
		</div>
	);
}
