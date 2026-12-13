'use client';

import { Moon, Sun } from 'lucide-react';
import { Switch } from '@headlessui/react';
import { useState, useEffect } from 'react';
import clsx from 'clsx';
import { useTheme } from 'next-themes';
import { Skeleton } from '@/components/Skeleton';

export default function DarkMode({ className }: { className?: string }) {
	const { theme, setTheme } = useTheme();
	const [mounted, setMounted] = useState(false);

	const isDark = theme === 'dark';

	useEffect(() => {
		setMounted(true);
	}, []);

	if (!mounted) {
		return <Skeleton />;
	}

	return (
		<Switch
			checked={isDark}
			onChange={() => setTheme(isDark ? 'light' : 'dark')}
			className={clsx(
				className,
				'inline-flex size-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-amber-400 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200',
			)}
		>
			<span className="sr-only">Toggle Dark Mode</span>
			<span className="flex items-center justify-center">
				{isDark ? (
					<Sun className="size-4 text-yellow-500" aria-hidden="true" />
				) : (
					<Moon className="size-4 text-slate-500" aria-hidden="true" />
				)}
			</span>
		</Switch>
	);
}
