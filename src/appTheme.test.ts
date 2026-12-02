// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { compile, optimize } from '@tailwindcss/node';
import { transform } from 'lightningcss';
import { describe, expect, it } from 'vitest';

const appCss = fileURLToPath(new URL('./app.css', import.meta.url));

/** Vite's default build targets (baseline widely available) as lightningcss versions */
const version = (major: number, minor = 0) => (major << 16) | (minor << 8);
const VITE_TARGETS = {
	chrome: version(111),
	edge: version(111),
	firefox: version(114),
	safari: version(16, 4)
};

/** `app.css` as the production build ships it: Tailwind, then Vite's lightningcss minifier */
async function productionCss() {
	const base = dirname(appCss);
	const compiler = await compile(readFileSync(appCss, 'utf8'), {
		base,
		from: appCss,
		onDependency: () => {}
	});
	const tailwind = optimize(compiler.build([]), { minify: true }).code;
	return transform({
		filename: 'app.css',
		code: Buffer.from(tailwind),
		minify: true,
		targets: VITE_TARGETS
	}).code.toString();
}

/** Every rule that defines a whole theme (sets the base colour) for `data-theme=<name>` */
function themeRules({ css, name }: { css: string; name: string }) {
	return [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)]
		.filter(
			([, selector, body]) =>
				selector.includes(`[data-theme=${name}]`) && body.includes('--color-base-100:')
		)
		.map(([, selector, body]) => ({ selector, body }));
}

describe('app.css themes', () => {
	it('light and dark are only the DMUN themes in the production build', async () => {
		const css = await productionCss();
		const light = themeRules({ css, name: 'light' });
		const dark = themeRules({ css, name: 'dark' });
		expect(light).toHaveLength(1);
		expect(light[0].body).toContain('--color-base-200:#f0eff5');
		expect(dark).toHaveLength(1);
		expect(dark[0].body).toContain('--color-base-100:#1b1837');
	}, 30_000);
});
