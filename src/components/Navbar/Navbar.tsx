import Tooltip from '@/components/Tooltip';
import Logo from '@/components/Logo';
import ServerBalanceViewer from '@/components/Navbar/balance-viewer/BalanceViewer';
import BalanceViewerSkeleton from '@/components/Navbar/balance-viewer/BalanceViewerSkeleton';
import { Suspense } from 'react';
import NavLinks from '@/components/Navbar/NavLinks';
import DarkMode from '@/components/Navbar/DarkMode';
import { Skeleton } from '@/components/Skeleton';
import ProfileDropdown from '@/components/Navbar/ProfileDropdown/ProfileDropdown';
import MobileProfile from '@/components/Navbar/MobileProfile';
export default function Navbar() {
	const commitHash = `current commit: ${process.env.NEXT_PUBLIC_COMMIT_HASH || 'unknown'}`;

	return (
		<nav className="bg-white pt-[env(safe-area-inset-top)] shadow-xs dark:bg-gray-800">
			<>
				<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
					<div className="flex h-16 justify-between gap-2">
						<div className="flex min-w-0">
							<Tooltip message={commitHash}>
								<Logo className="size-10 self-center" />
							</Tooltip>
							<Suspense fallback={<Skeleton />}>
								<NavLinks />
							</Suspense>
						</div>
						<div className="flex min-w-0">
							<Suspense fallback={<BalanceViewerSkeleton />}>
								<ServerBalanceViewer />
							</Suspense>

							<div className="hidden sm:ml-6 sm:flex sm:items-center">
								<DarkMode />
								<ProfileDropdown />
							</div>
							<MobileProfile />
						</div>
					</div>
				</div>
			</>
		</nav>
	);
}
