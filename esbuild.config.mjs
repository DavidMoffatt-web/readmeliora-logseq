import { copyFileSync, mkdirSync } from 'node:fs';
import esbuild from 'esbuild';

const production = process.argv[2] === 'production';

mkdirSync('dist', { recursive: true });
copyFileSync('src/index.html', 'dist/index.html');

const context = await esbuild.context({
	entryPoints: ['src/index.ts'],
	bundle: true,
	format: 'iife',
	platform: 'browser',
	target: 'es2020',
	logLevel: 'info',
	sourcemap: production ? false : 'inline',
	treeShaking: true,
	minify: production,
	outfile: 'dist/index.js'
});
if (production) {
	await context.rebuild();
	await context.dispose();
} else {
	await context.watch();
}
