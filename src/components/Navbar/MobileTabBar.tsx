'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { ArrowLeftRight, ChartColumn, PiggyBank, WalletCards } from 'lucide-react';
import clsx from 'clsx';
import { navLinks } from '@/lib/const';

const icons = [ChartColumn, ArrowLeftRight, PiggyBank, WalletCards];

export default function MobileTabBar() {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const query = searchParams.toString();

	return (
		<nav
			aria-label="Main navigation"
			className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.05)] backdrop-blur-xl sm:hidden dark:border-gray-700/80 dark:bg-gray-900/90"
		>
			<div className="mx-auto grid max-w-lg grid-cols-4">
				{navLinks.map((link, index) => {
					const Icon = icons[index];
					const current = pathname === link.path;
					return (
						<Link
							key={link.path}
							href={query ? `${link.path}?${query}` : link.path}
							aria-current={current ? 'page' : undefined}
							className={clsx(
								'flex min-h-16 flex-col items-center justify-center gap-1 px-1 pt-1 text-[10px] font-medium transition-colors',
								current
									? 'text-amber-600 dark:text-amber-400'
									: 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100',
							)}
						>
							<Icon className="size-6" strokeWidth={current ? 2.3 : 1.8} aria-hidden="true" />
							<span>{link.name}</span>
						</Link>
					);
				})}
			</div>
		</nav>
	);
}
