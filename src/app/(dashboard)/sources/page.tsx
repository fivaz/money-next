import { cookies } from 'next/headers';
import { getSources } from '@/lib/source/source.actions';
import SourceList from '@/components/source/SourceList';
import SourceFormButton from '@/components/source/source-form/SourceFormButton';
import DateSwitcher from '@/components/date-switcher/DateSwitcher';
import { Heading } from '@/components/base/heading';
import { SourceListProvider } from '@/lib/source/SourceListProvider';
import { COOKIE } from '@/lib/const';

type Props = { searchParams: Promise<{ asOf?: string }> };

export default async function SourcesPage({ searchParams }: Props) {
	const { asOf } = await searchParams;
	const timezone = (await cookies()).get(COOKIE.TIMEZONE)?.value || 'UTC';
	const today = new Intl.DateTimeFormat('en-CA', {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	}).format(new Date());
	const selectedDate = asOf || today;
	const sources = await getSources(selectedDate);

	return (
		<main className="flex flex-col gap-5">
			<SourceListProvider key={selectedDate} initialItems={sources}>
				<div className="flex flex-wrap items-center justify-between gap-3">
					<Heading>Sources</Heading>
					<div className="flex flex-wrap items-center gap-3">
						<DateSwitcher />
						<SourceFormButton />
					</div>
				</div>
				<p className="text-sm text-gray-500 dark:text-gray-400">
					Showing the latest value for each source on or before the selected date.
				</p>
				<SourceList />
			</SourceListProvider>
		</main>
	);
}
