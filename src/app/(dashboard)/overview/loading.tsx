import PageHeaderSkeleton from '@/components/PageHeaderSkeleton';
import OverviewSkeleton from '@/components/overview/OverviewSkeleton';

export default function OverviewPageSkeleton() {
	return (
		<section className="space-y-6">
			<PageHeaderSkeleton
				eyebrow="Your money, at a glance"
				title="Overview"
				description="A clearer view of where your money goes."
			/>
			<OverviewSkeleton />
		</section>
	);
}
