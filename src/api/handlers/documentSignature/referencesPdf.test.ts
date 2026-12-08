import { describe, expect, it, vi } from 'vitest';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/services/typst', () => ({ compileTypst: vi.fn(), withTempDir: vi.fn() }));
vi.mock('#api/services/typstBranding', () => ({ typstBrandingOf: vi.fn() }));

const { referencesSource } = await import('./referencesPdf');

describe('referencesSource', () => {
	it("sets the references in the conference's brand and language", () => {
		const source = referencesSource({
			branding: { brand: 'mun-sh', lang: 'en' },
			conference: 'MUN-SH 2027',
			references: []
		});
		expect(source).toContain('lang: "en"');
		// the brand sets the accent colour
		expect(source).not.toEqual(
			referencesSource({
				branding: { brand: 'dmun', lang: 'en' },
				conference: 'MUN-SH 2027',
				references: []
			})
		);
	});

	it('falls back to DMUN in German without a branding', () => {
		const fallback = { conference: 'MUNBW 2027', references: [] };
		expect(referencesSource({ ...fallback, branding: undefined })).toEqual(
			referencesSource({ ...fallback, branding: { brand: 'dmun', lang: 'de' } })
		);
	});
});
