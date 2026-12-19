import type { NextConfig } from 'next';

import withSerwistInit from '@serwist/next';

// Lucide icons are requested individually. Do not precache every icon chunk when
// the service worker is installed; the normal runtime cache can store used icons.
const iconChunksByCompilation = new WeakMap<object, Set<string>>();
const withSerwist = withSerwistInit({
	// Note: This is only an example. If you use Pages Router,
	// use something else that works, such as "service-worker/index.ts".
	swSrc: 'src/app/sw.ts',
	swDest: 'public/sw.js',
	exclude: [
		/\.map$/,
		/^manifest.*\.js$/,
		({ asset, compilation }) => {
			let iconChunks = iconChunksByCompilation.get(compilation);
			if (!iconChunks) {
				iconChunks = new Set<string>();
				for (const chunk of compilation.chunks) {
					const modules = [...compilation.chunkGraph.getChunkModulesIterable(chunk)];
					if (
						modules.length &&
						modules.every((module) =>
							/lucide-react[\\/]dist[\\/]esm[\\/]icons[\\/]/.test(module.identifier()),
						)
					) {
						for (const file of chunk.files) iconChunks.add(file);
					}
				}
				iconChunksByCompilation.set(compilation, iconChunks);
			}
			return iconChunks.has(asset.name);
		},
	],
});

const nextConfig: NextConfig = withSerwist({
	/* config options here */
	turbopack: {},
});

export default nextConfig;
