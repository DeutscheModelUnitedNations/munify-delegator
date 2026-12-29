import type { RumbleError as EngineError } from '@m1212e/rumble';

/**
 * What the jobs bundle has in place of `@m1212e/rumble` (`tsdown.jobs.config.ts`). The services
 * the jobs call throw its error class; the package itself starts its wasm engine when imported,
 * which the jobs have no use for and their image does not have.
 */
// fallow-ignore-next-line unused-export -- resolved by the bundler
export class RumbleError extends Error {
	readonly code: EngineError['code'];
	readonly columns: EngineError['columns'];

	constructor(
		message: string,
		{ code, columns, cause }: ConstructorParameters<typeof EngineError>[1] = {}
	) {
		super(message, { cause });
		this.name = 'RumbleError';
		this.code = code;
		this.columns = columns;
	}
}
