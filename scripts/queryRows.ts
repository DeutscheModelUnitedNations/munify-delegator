import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
	getNamedType,
	isListType,
	isNonNullType,
	isObjectType,
	Kind,
	type DocumentNode,
	type FieldNode,
	type GraphQLField,
	type GraphQLObjectType,
	type GraphQLSchema,
	type SelectionSetNode
} from 'graphql';
import ts from 'typescript';

/**
 * Adds up how many rows the app's own queries can return, the way the API does before it runs one
 * (`limits.maxRows`, `src/api/rumble.ts`): every object counts once, a list with its `limit` (1000 at
 * most, and without one), each multiplied with the lists around it. The selections are read from the
 * source, so a list added to a shared selection counts in every query using it.
 */

/** The API's `defaultLimit`, which is also the most a list answers. */
const DEFAULT_LIMIT = 1000;

/** How many rows a page of these readers asks for (`#lib/api/allRows`). */
const PAGE_READERS: Record<string, number> = {
	fetchAllRows: 500,
	fetchAllLive: 500,
	fetchAllNestedRows: 50
};

export interface QueryRows {
	/** Where the query is written. */
	at: string;
	rows: number;
	/** What could not be followed; its lists are missing from `rows`. */
	unread: string[];
}

type Field = GraphQLField<unknown, unknown>;
type Value = ts.Expression | ts.FunctionDeclaration;

interface Module {
	path: string;
	source: ts.SourceFile;
	/** The constants and functions by name, wherever in the file they are declared. */
	values: Map<string, Value>;
	imports: Map<string, { from: string; name: string }>;
}

/** An expression with the module its names belong to. */
interface Placed {
	node: Value;
	module: Module;
}

const isLimited = (field: Field) =>
	isListType(isNonNullType(field.type) ? field.type.ofType : field.type) &&
	field.args.some((arg) => arg.name === 'limit');

/** The scripts of a Svelte file, with everything else blanked so that lines stay where they are. */
function scriptOf({ path, text }: { path: string; text: string }) {
	if (!path.endsWith('.svelte')) return text;
	const blank = (part: string) => part.replace(/[^\n]/g, ' ');
	let script = '';
	let end = 0;
	for (const match of text.matchAll(/(<script(?:"[^"]*"|[^">])*>)([\s\S]*?)<\/script>/g)) {
		const start = match.index + match[1].length;
		script += blank(text.slice(end, start)) + match[2];
		end = start + match[2].length;
	}
	return script;
}

/** The names an import statement brings in, each with where it comes from. */
function namesImportedBy(node: ts.ImportDeclaration): [string, { from: string; name: string }][] {
	const named = node.importClause?.namedBindings;
	if (!named || !ts.isNamedImports(named) || !ts.isStringLiteral(node.moduleSpecifier)) return [];
	const from = node.moduleSpecifier.text;
	return named.elements.map(({ name, propertyName }) => [
		name.text,
		{ from, name: (propertyName ?? name).text }
	]);
}

function readModule(path: string): Module {
	const source = ts.createSourceFile(
		path.replace(/\.svelte$/, '.ts'),
		scriptOf({ path, text: readFileSync(path, 'utf8') }),
		ts.ScriptTarget.Latest,
		true
	);
	const values: Module['values'] = new Map();
	const imports: Module['imports'] = new Map();
	const visit = (node: ts.Node) => {
		if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
			values.set(node.name.text, node.initializer);
		} else if (ts.isFunctionDeclaration(node) && node.name) {
			values.set(node.name.text, node);
		} else if (ts.isImportDeclaration(node)) {
			for (const [local, target] of namesImportedBy(node)) imports.set(local, target);
		}
		ts.forEachChild(node, visit);
	};
	visit(source);
	return { path, source, values, imports };
}

/** Reads modules once each. */
function createModules() {
	const modules = new Map<string, Module>();
	const load = (path: string) => {
		const module = modules.get(path) ?? readModule(path);
		modules.set(path, module);
		return module;
	};
	/** The app's module an import names, undefined for a package. */
	const imported = ({ from, by }: { from: string; by: Module }) => {
		const base = from.startsWith('.')
			? join(dirname(by.path), from)
			: from.replace(/^#(lib|api)\//, 'src/$1/');
		const path = [`${base}.ts`, base.replace(/\.js$/, '.ts'), base].find(
			(candidate) => /\.(ts|svelte)$/.test(candidate) && existsSync(candidate)
		);
		return path ? load(path) : undefined;
	};
	return { load, imported };
}

type Modules = ReturnType<typeof createModules>;

/** What a function answers: the expression it is, or its last `return`. */
function answerOf(node: Value): ts.Expression | undefined {
	if (!ts.isArrowFunction(node) && !ts.isFunctionDeclaration(node)) return undefined;
	if (!node.body) return undefined;
	if (!ts.isBlock(node.body)) return node.body;
	return node.body.statements.findLast(ts.isReturnStatement)?.expression;
}

/** An expression without the parentheses and types around it. */
function bareExpression(node: Value): Value {
	const wrapped =
		ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node);
	return wrapped ? bareExpression(node.expression) : node;
}

function createReader(modules: Modules) {
	/** What a name stands for, in the module itself or the one it is imported from. */
	function declarationOf({ name, module }: { name: string; module: Module }): Placed | undefined {
		const value = module.values.get(name);
		if (value) return { node: value, module };
		const from = module.imports.get(name);
		const target = from && modules.imported({ from: from.from, by: module });
		const exported = from && target?.values.get(from.name);
		return target && exported ? { node: exported, module: target } : undefined;
	}

	/** Follows names, calls and member accesses to the literal they stand for. */
	function resolve({ node: written, module }: Placed): Placed | undefined {
		const node = bareExpression(written);
		if (ts.isIdentifier(node)) {
			const declared = declarationOf({ name: node.text, module });
			return declared && resolve(declared);
		}
		if (ts.isCallExpression(node)) {
			const called = resolve({ node: node.expression, module });
			const answer = called && answerOf(called.node);
			return called && answer ? resolve({ node: answer, module: called.module }) : undefined;
		}
		if (ts.isPropertyAccessExpression(node)) {
			const property = propertiesOf({ node: node.expression, module })?.known.get(node.name.text);
			return property && resolve(property);
		}
		return { node, module };
	}

	/** The properties of an object literal, those spread into it included; a later one wins. */
	function propertiesOf(placed: Placed) {
		const found = resolve(placed);
		if (!found || !ts.isObjectLiteralExpression(found.node)) return undefined;
		const { module } = found;
		const known = new Map<string, Placed>();
		const unread: string[] = [];
		for (const property of found.node.properties) {
			if (ts.isSpreadAssignment(property)) {
				const spread = propertiesOf({ node: property.expression, module }) ?? {
					known: [],
					unread: [property.expression.getText()]
				};
				for (const [name, value] of spread.known) known.set(name, value);
				unread.push(...spread.unread);
			} else if (ts.isPropertyAssignment(property)) {
				known.set(property.name.getText(), { node: property.initializer, module });
			} else if (ts.isShorthandPropertyAssignment(property)) {
				known.set(property.name.text, { node: property.name, module });
			}
		}
		return { known, unread };
	}

	return { resolve, propertiesOf };
}

type Reader = ReturnType<typeof createReader>;

interface Selected {
	field: Field;
	name: string;
	selection: Placed;
	/** The rows of the lists around it. */
	around: number;
	/** What a page of the reader around the query asks for. */
	page?: number;
}

function createCounter({ reader }: { reader: Reader }) {
	const { resolve, propertiesOf } = reader;

	/** The number an expression stands for; for `Math.min(…)` the smallest of those it can read. */
	function numberOf(placed: Placed): number | undefined {
		const { node, module } = placed;
		if (ts.isCallExpression(node) && node.expression.getText() === 'Math.min') {
			const read = node.arguments
				.map((argument) => numberOf({ node: argument, module }))
				.filter((value) => value !== undefined);
			return read.length > 0 ? Math.min(...read) : undefined;
		}
		const value = resolve(placed)?.node;
		return value && ts.isNumericLiteral(value) ? Number(value.text) : undefined;
	}

	function limitOf({ args, page }: { args: Placed | undefined; page?: number }) {
		const given = args && propertiesOf(args);
		const limit = given?.known.get('limit');
		const value = limit && numberOf(limit);
		if (value !== undefined) return Math.min(DEFAULT_LIMIT, value);
		return (given?.unread.length ? page : undefined) ?? DEFAULT_LIMIT;
	}

	/** The rows of a field and all it selects. */
	function rowsOf({ field, name, selection, around, page }: Selected, unread: string[]): number {
		const type = getNamedType(field.type);
		if (!isObjectType(type)) return 0;
		const chosen = resolve(selection)?.node;
		if (chosen && ts.isConditionalExpression(chosen)) {
			const { module } = selection;
			return Math.max(
				...[chosen.whenTrue, chosen.whenFalse].map((node) =>
					rowsOf({ field, name, selection: { node, module }, around, page }, unread)
				)
			);
		}
		const properties = propertiesOf(selection);
		if (!properties) {
			// `false` and `undefined` leave the field out; anything else could not be followed
			if (!chosen && selection.node.getText() !== 'undefined') unread.push(name);
			return 0;
		}
		unread.push(...properties.unread.map((spread) => `${name}: ...${spread}`));
		const args = properties.known.get('__args');
		const rows = around * (isLimited(field) ? limitOf({ args, page }) : 1);
		const fields = type.getFields();
		return [...properties.known]
			.filter(([key]) => key in fields)
			.map(([key, value]) => {
				const inner = { field: fields[key], name: `${name}.${key}`, selection: value };
				return rowsOf({ ...inner, around: rows }, unread);
			})
			.reduce((total, below) => total + below, rows);
	}
	return rowsOf;
}

/** The page size a node is asked with, inside a call of one of the `PAGE_READERS`. */
function pageAround(node: ts.Node): number | undefined {
	for (let outer = node.parent; outer; outer = outer.parent) {
		if (ts.isCallExpression(outer) && ts.isIdentifier(outer.expression)) {
			const page = PAGE_READERS[outer.expression.text];
			if (page) return page;
		}
	}
	return undefined;
}

/** The root field a call asks for: `client.subscribe.delegations(…)`. */
function rootFieldOf({ call, schema }: { call: ts.CallExpression; schema: GraphQLSchema }) {
	const callee = call.expression;
	if (!ts.isPropertyAccessExpression(callee) || !ts.isPropertyAccessExpression(callee.expression)) {
		return undefined;
	}
	const { expression: client, name: kind } = callee.expression;
	if (client.getText() !== 'client') return undefined;
	const roots: Record<string, GraphQLObjectType | null | undefined> = {
		query: schema.getQueryType(),
		mutate: schema.getMutationType(),
		subscribe: schema.getSubscriptionType()
	};
	return roots[kind.text]?.getFields()[callee.name.text];
}

/** The rows of every query the files send through the generated client. */
export function clientQueryRows({
	paths,
	schema
}: {
	paths: readonly string[];
	schema: GraphQLSchema;
}): QueryRows[] {
	const modules = createModules();
	const rowsOf = createCounter({ reader: createReader(modules) });
	const found: QueryRows[] = [];
	for (const path of paths) {
		const module = modules.load(path);
		const visit = (node: ts.Node) => {
			ts.forEachChild(node, visit);
			if (!ts.isCallExpression(node)) return;
			const field = rootFieldOf({ call: node, schema });
			const [selection] = node.arguments;
			if (!field || !selection) return;
			const unread: string[] = [];
			const rows = rowsOf(
				{
					field,
					name: field.name,
					selection: { node: selection, module },
					around: 1,
					page: pageAround(node)
				},
				unread
			);
			const { line } = module.source.getLineAndCharacterOfPosition(node.getStart());
			found.push({ at: `${path}:${line + 1} ${field.name}`, rows, unread });
		};
		visit(module.source);
	}
	return found;
}

function limitInDocument(node: FieldNode) {
	const limit = node.arguments?.find((arg) => arg.name.value === 'limit')?.value;
	return Math.min(DEFAULT_LIMIT, limit?.kind === Kind.INT ? Number(limit.value) : DEFAULT_LIMIT);
}

/** The rows of a GraphQL document, as the assistants' tools and the calendar files send them. */
export function documentRows({
	document,
	schema
}: {
	document: DocumentNode;
	schema: GraphQLSchema;
}): number {
	const rowsWithin = ({
		selections,
		type,
		around
	}: {
		selections: SelectionSetNode;
		type: GraphQLObjectType;
		around: number;
	}): number =>
		selections.selections.reduce((total, node) => {
			if (node.kind !== Kind.FIELD || !node.selectionSet) return total;
			const field = type.getFields()[node.name.value];
			const inner = getNamedType(field.type);
			if (!isObjectType(inner)) return total;
			const rows = around * (isLimited(field) ? limitInDocument(node) : 1);
			return (
				total + rows + rowsWithin({ selections: node.selectionSet, type: inner, around: rows })
			);
		}, 0);
	return document.definitions.reduce((total, definition) => {
		const type = schema.getQueryType();
		return definition.kind === Kind.OPERATION_DEFINITION && type
			? total + rowsWithin({ selections: definition.selectionSet, type, around: 1 })
			: total;
	}, 0);
}
