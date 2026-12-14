import { LandmarkIcon, PiggyBankIcon, PlusIcon, VaultIcon } from 'lucide-react';

export const headerActionSize = 'h-11 min-w-11 px-2.5 md:h-9 md:px-3';
export const headerPrimaryClass =
	'!border-[#e7b84f] !bg-[#efc663] !text-[#533b0e] hover:!bg-[#e9ba50]';

export default function PageHeaderCreateContent({
	kind,
}: {
	kind: 'account' | 'budget' | 'source';
}) {
	const Icon = kind === 'account' ? VaultIcon : kind === 'budget' ? PiggyBankIcon : LandmarkIcon;
	return (
		<>
			<PlusIcon className="size-4" aria-hidden="true" />
			<Icon className="size-4 md:hidden" aria-hidden="true" />
			<span className="sr-only whitespace-nowrap capitalize md:not-sr-only">Add {kind}</span>
		</>
	);
}
