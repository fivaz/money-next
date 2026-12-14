import clsx from 'clsx';

export function Skeleton({ className }: { className?: string }) {
	return (
		<div
			aria-hidden="true"
			className={clsx(
				'animate-pulse rounded-full bg-slate-200 motion-reduce:animate-none dark:bg-slate-700',
				className,
				{
					'h-2.5': !className || !/(?:^|\s)(?:h-|size-)/.test(className),
					'w-32': !className,
				},
			)}
		/>
	);
}
