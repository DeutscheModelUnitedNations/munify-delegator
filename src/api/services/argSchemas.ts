import { z } from 'zod';
import { apiError } from './errors';

/**
 * A JSON argument holding a whole document, sent as a JSON string or already parsed. A document
 * that does not fit `schema` is refused with one issue, `invalid` worded around zod's details.
 */
export function jsonDocument<S extends z.ZodType>({
	schema,
	malformed,
	invalid
}: {
	schema: S;
	malformed: () => string;
	invalid: (details: string) => string;
}) {
	return z.unknown().transform((value, ctx): z.output<S> => {
		let raw = value;
		if (typeof value === 'string') {
			try {
				raw = JSON.parse(value);
			} catch {
				ctx.issues.push({ code: 'custom', input: value, message: malformed() });
				return z.NEVER;
			}
		}
		const parsed = schema.safeParse(raw);
		if (parsed.success) return parsed.data;
		ctx.issues.push({
			code: 'custom',
			input: value,
			message: invalid(z.prettifyError(parsed.error))
		});
		return z.NEVER;
	});
}

/** A `Date` or `DateTime` argument, which arrives as the ISO text it was sent as, for the database. */
export function toDate(value: string): Date;
export function toDate(value: string | undefined): Date | undefined;
export function toDate(value: string | null | undefined): Date | null | undefined;
export function toDate(value: string | null | undefined) {
	return value ? new Date(value) : value === null ? null : undefined;
}

/** `toDate` for a check of its own on a `Date` or `DateTime` argument. */
export const dateArg = z.union([z.date(), z.string().transform((value) => new Date(value))]);

function parsed<S extends z.ZodType>({ schema, value }: { schema: S; value: unknown }) {
	const result = schema.safeParse(value);
	if (result.success) return result.data;
	throw apiError({
		code: 'INVALID_INPUT',
		message: result.error.issues.map((issue) => issue.message).join(' ')
	});
}

type Validators = Record<string, z.ZodType>;

/** The arguments with those of `Each` as their schema answers them. */
type Validated<Args, Each> = Omit<Args, keyof Each> & {
	[K in keyof Each]: Each[K] extends z.ZodType ? z.output<Each[K]> : never;
};

/** The keys a type names, without an index signature (`z.looseObject`). */
type Named<T> = { [K in keyof T as string extends K ? never : K]: T[K] };

/** What a schema answers, or the argument's own type where that says more (an enum read as text). */
type Narrower<Args, Output> = {
	[K in keyof Output]: K extends keyof Args
		? Args[K] extends Output[K]
			? Args[K]
			: Output[K]
		: Output[K];
};

/** The output of a schema over all arguments; a loose one keeps those it does not name. */
type Whole<Args, Output> = string extends keyof Output
	? Omit<Args, keyof Named<Output>> & Narrower<Args, Named<Output>>
	: Output;

/**
 * A field's arguments, checked beyond their types: the ones named in `each` by a schema of their
 * own, `whole` all of them together, whose output replaces them (`z.looseObject` keeps the
 * arguments it does not name). An argument that does not fit is refused with INVALID_INPUT and the
 * words of its schema. An argument left out stays left out, unless its schema gives it a value.
 */
export function validated<
	Args extends object,
	S extends z.ZodType,
	Each extends Validators = Record<never, never>
>(check: { args: Args; each?: Each; whole: S }): Whole<Validated<Args, Each>, z.output<S>>;
export function validated<Args extends object, Each extends Validators>(check: {
	args: Args;
	each: Each;
}): Validated<Args, Each>;
export function validated({
	args,
	each = {},
	whole
}: {
	args: object;
	each?: Validators;
	whole?: z.ZodType;
}): unknown {
	const checked: Record<string, unknown> = { ...args };
	for (const [name, schema] of Object.entries(each)) {
		const value = parsed({ schema, value: checked[name] });
		if (value !== undefined || name in checked) checked[name] = value;
	}
	return whole ? parsed({ schema: whole, value: checked }) : checked;
}
