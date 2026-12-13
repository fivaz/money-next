import { ReactNode } from 'react';
import Navbar from '@/components/Navbar/Navbar';
import TimezoneInitializer from '@/components/TimezoneInitializer';
import MobileTabBar from '@/components/Navbar/MobileTabBar';
import { Suspense } from 'react';

export default function Layout({
	children,
}: Readonly<{
	children: ReactNode;
}>) {
	return (
		<>
			<header>
				<Navbar />
			</header>

			<TimezoneInitializer />
			<main className="mx-auto max-w-[1376px] px-4 pt-7 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-9 sm:pb-10 lg:px-8">
				{children}
			</main>
			<Suspense>
				<MobileTabBar />
			</Suspense>
		</>
	);
}
