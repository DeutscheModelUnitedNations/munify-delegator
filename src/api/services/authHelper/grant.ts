/** Values of a filter that are not looked into. */
type Whole = Date | ((...args: never[]) => unknown) | string | number | boolean | null | undefined;

/** The keys of a filter; those a union of object literals only adds as `undefined` are none. */
type KeysOf<W> = { [K in keyof W]-?: W[K] extends undefined ? never : K }[keyof W];

/** A filter without the parts that say nothing: `{}`, which stands for every row, is gone. */
type Said<W> = W extends Whole
	? W
	: W extends readonly (infer Part)[]
		? Said<Part>[]
		: KeysOf<W> extends never
			? never
			: { [K in KeysOf<W>]: Said<W[K]> };

type Conditions = Record<string, unknown>;

function isConditions(value: unknown): value is Conditions {
	return typeof value === 'object' && value !== null && value.constructor === Object;
}

/** The parts of an `OR` or `AND` that say something; undefined when they let every row through. */
function saidParts({ key, parts }: { key: 'OR' | 'AND'; parts: unknown[] }) {
	const read = parts.map((part) => (isConditions(part) ? said(part) : part));
	// one way that is open to every row opens the whole OR
	if (key === 'OR') return read.includes(undefined) ? undefined : read;
	const saying = read.filter((part) => part !== undefined);
	return saying.length > 0 ? saying : undefined;
}

/** `filter` without conditions that match everything; undefined when nothing is left of it. */
function said(filter: Conditions): Conditions | undefined {
	const kept: Conditions = {};
	for (const [key, value] of Object.entries(filter)) {
		if ((key === 'OR' || key === 'AND') && Array.isArray(value)) {
			const parts = saidParts({ key, parts: value });
			if (parts) kept[key] = parts;
		} else {
			// `{ participant: {} }` asks only that there is one
			kept[key] = isConditions(value) ? (said(value) ?? true) : value;
		}
	}
	return Object.keys(kept).length > 0 ? kept : undefined;
}

/** What `grantOf` answers; without a column mask, `C` is `never`. */
type GrantAnswer<W extends object, C extends object> =
	| 'allow'
	| ([Said<W>] extends [never] ? never : { where: Said<W> })
	| ([C] extends [never] ? never : { where: Said<W>; columns: C } | { columns: C });

/**
 * A rule as rumble takes it. The rules are composed of filters in which `{}` stands for every row (a
 * system admin's), at any depth; rumble refuses an empty filter, as it may have lost its
 * condition, and wants `'allow'` or no `where` for it. A condition that is `undefined` stays one, so
 * rumble refuses the rule rather than letting it match every row.
 */
export function grantOf<W extends object, C extends object = never>({
	where,
	columns
}: {
	where: W;
	columns?: C;
}): GrantAnswer<W, C> {
	const rows = said(Object.fromEntries(Object.entries(where)));
	const answer = {
		...(rows && { where: rows }),
		...(columns && { columns })
	};
	// TYPE-SAFETY-EXCEPTION: `said` drops exactly what `Said` leaves out of the type
	return Object.keys(answer).length > 0 ? (answer as GrantAnswer<W, C>) : 'allow';
}
