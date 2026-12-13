import clsx from 'clsx';
import { LoaderCircle } from 'lucide-react';
import type { ButtonColor, ButtonProps } from './Button/utils';

const disabledClasses = 'opacity-50 cursor-not-allowed';

const baseClasses =
	'inline-flex items-center justify-center gap-2 cursor-pointer rounded-xl text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500';

const colorClasses: Record<ButtonColor, string> = {
	default:
		'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
	primary: 'border border-[#eab03a] bg-[#eab03a] text-white hover:bg-[#dca229]',
	secondary:
		'border border-amber-100 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200',
	red: 'bg-red-500 text-white hover:bg-red-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500',
};

export default function Button({
	color = 'default',
	disabled,
	loading,
	size = 'px-2.5 py-1.5',
	className = '',
	type = 'button',
	children,
	...rest
}: ButtonProps) {
	return (
		<button
			type={type}
			disabled={disabled || loading}
			className={clsx(
				baseClasses,
				colorClasses[color],
				{ [disabledClasses]: disabled || loading },
				size,
				className,
			)}
			{...rest}
		>
			{loading && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
			{children}
		</button>
	);
}
