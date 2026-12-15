import clsx from 'clsx';

/** Highlight eligible cards and the current insertion position. */
export default function DropTargetIndicator({ active }: { active: boolean }) {
	return (
		<div
			aria-hidden="true"
			className={clsx(
				'pointer-events-none absolute inset-0 z-10 rounded-2xl border-2 border-dashed',
				active
					? 'border-amber-500 bg-amber-50/95 dark:bg-[#3b3527]/95'
					: 'border-amber-400/60 bg-amber-50/10',
			)}
		>
			{active && (
				<span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-amber-800 dark:text-amber-200">
					Drop here
				</span>
			)}
		</div>
	);
}
