import { cookies } from 'next/headers';
import { getSources } from '@/lib/source/source.actions';
import SourceList from '@/components/source/SourceList';
import SourceSummary from '@/components/source/SourceSummary';
import SourceFormButton from '@/components/source/source-form/SourceFormButton';
import PageHeader from '@/components/PageHeader';
import PageHeaderCreateContent, {
	headerActionSize,
	headerPrimaryClass,
} from '@/components/PageHeaderCreateContent';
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
				<PageHeader
					eyebrow="Plan what comes in"
					title="Sources"
					description="Track expected income as it changes over time."
					actions={
						<SourceFormButton className={headerPrimaryClass} size={headerActionSize}>
							<PageHeaderCreateContent kind="source" />
						</SourceFormButton>
					}
				/>
				<p className="text-sm text-gray-500 dark:text-gray-400">
					Showing the latest value for each source on or before the selected date.
				</p>
				<SourceSummary />
				<SourceList />
			</SourceListProvider>
		</main>
	);
}
