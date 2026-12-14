import { Skeleton } from '@/components/Skeleton';

export default function AuthPageSkeleton({ register = false }: { register?: boolean }) {
	return (
		<div
			role="status"
			aria-label={register ? 'Loading registration' : 'Loading sign in'}
			className="flex min-h-screen flex-1 flex-col justify-center gap-8 bg-gray-100 px-6 py-12 lg:px-8 dark:bg-gray-900"
		>
			<div aria-hidden="true" className="mx-auto w-full max-w-sm space-y-6">
				<Skeleton className="mx-auto size-10 rounded-xl" />
				<Skeleton className="mx-auto h-7 w-60" />
				{Array.from({ length: register ? 3 : 2 }, (_, i) => (
					<div key={i} className="space-y-2">
						<Skeleton className="h-3 w-24" />
						<Skeleton className="h-11 w-full rounded-lg" />
					</div>
				))}
				<Skeleton className="h-11 w-full rounded-lg" />
				<Skeleton className="mx-auto h-3 w-28" />
				<Skeleton className="h-11 w-full rounded-lg" />
				<Skeleton className="mx-auto h-3 w-40" />
			</div>
			<span className="sr-only">Loading…</span>
		</div>
	);
}
