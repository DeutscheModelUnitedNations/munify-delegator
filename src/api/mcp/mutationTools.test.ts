import { describe, expect, it } from 'vitest';
import {
	GraphQLBoolean,
	GraphQLID,
	GraphQLInt,
	GraphQLNonNull,
	GraphQLObjectType,
	GraphQLScalarType,
	GraphQLSchema,
	GraphQLString,
	print,
	type GraphQLFieldConfigMap
} from 'graphql';
import { mcpAnnotations, mcpTool } from './mcpTool';
import {
	mutationInput,
	mutationOperation,
	mutationToolsOf,
	needsConfirmation,
	previewOf,
	toolAnnotations
} from './mutationTools';

const PersonName = new GraphQLScalarType({ name: 'PersonName' });
/** A custom scalar the MCP layer knows nothing about. */
const Iban = new GraphQLScalarType({ name: 'Iban' });

const Committee = new GraphQLObjectType({
	name: 'Committee',
	fields: { id: { type: GraphQLID }, name: { type: GraphQLString } }
});

function schemaWith(mutations: GraphQLFieldConfigMap<unknown, unknown>) {
	return new GraphQLSchema({
		query: new GraphQLObjectType({ name: 'Query', fields: { ok: { type: GraphQLBoolean } } }),
		mutation: new GraphQLObjectType({ name: 'Mutation', fields: mutations })
	});
}

describe('mutationToolsOf', () => {
	const schema = schemaWith({
		createCommittee: {
			type: Committee,
			args: {
				conferenceId: { type: new GraphQLNonNull(GraphQLID) },
				name: { type: new GraphQLNonNull(GraphQLString) },
				seats: { type: GraphQLInt },
				// free text nobody declared: left out
				notes: { type: GraphQLString }
			}
		},
		renamePerson: {
			type: GraphQLBoolean,
			args: { id: { type: GraphQLID }, givenName: { type: PersonName }, iban: { type: Iban } }
		},
		notOptedIn: { type: GraphQLBoolean, args: { id: { type: GraphQLID } } },
		needsPersonalData: {
			type: GraphQLBoolean,
			args: { givenName: { type: new GraphQLNonNull(PersonName) } }
		},
		declaresPersonalData: {
			type: GraphQLBoolean,
			args: { givenName: { type: PersonName } }
		},
		updateSnippet: {
			type: GraphQLBoolean,
			args: {
				id: { type: new GraphQLNonNull(GraphQLID) },
				name: { type: GraphQLString },
				aiReadable: { type: GraphQLBoolean }
			}
		},
		requiresAppOnly: {
			type: GraphQLBoolean,
			args: { aiReadable: { type: new GraphQLNonNull(GraphQLBoolean) } }
		},
		changeStage: {
			type: GraphQLBoolean,
			args: {
				id: { type: GraphQLID },
				stage: { type: GraphQLString },
				title: { type: GraphQLString }
			}
		}
	});
	mcpTool({ mutation: 'createCommittee', textArguments: ['name'], idempotent: true });
	mcpTool({ mutation: 'renamePerson' });
	mcpTool({ mutation: 'needsPersonalData' });
	mcpTool({ mutation: 'declaresPersonalData', textArguments: ['givenName'] });
	mcpTool({
		mutation: 'updateSnippet',
		textArguments: ['name'],
		appOnlyArguments: ['aiReadable']
	});
	mcpTool({ mutation: 'requiresAppOnly', appOnlyArguments: ['aiReadable'] });
	mcpTool({ mutation: 'changeStage', outwardArguments: ['stage'] });
	const { tools, problems } = mutationToolsOf({ schema, annotations: mcpAnnotations });
	const tool = (name: string) => tools.find((candidate) => candidate.name === name);

	it('offers only mutations that opted in', () => {
		expect(tools.map((candidate) => candidate.name).sort()).toEqual([
			'changeStage',
			'createCommittee',
			'renamePerson',
			'updateSnippet'
		]);
	});

	it('reports opt-ins that cannot be a tool', () => {
		expect(problems).toEqual([
			'needsPersonalData needs givenName, which an assistant may not pass',
			'declaresPersonalData.givenName holds personal data and cannot be passed',
			'requiresAppOnly.aiReadable is only set in the app and must be optional'
		]);
	});

	it('leaves out what only a person sets in the app, and says so', () => {
		const update = tool('updateSnippet');
		expect(Object.keys(update?.inputSchema.properties ?? {}).sort()).toEqual([
			'conferenceId',
			'id',
			'name'
		]);
		expect(update?.description).toContain('Only the person sets aiReadable, in the app.');
		expect(update?.description).not.toContain('personal data');
		if (!update) throw new Error('no tool');
		const { variables } = mutationOperation({
			tool: update,
			args: { id: 's1', aiReadable: true },
			conferenceId: 'c1'
		});
		expect(variables).toEqual({ id: 's1' });
	});

	it('passes declared text and plain values, never personal data, undeclared text or unknown scalars', () => {
		const create = tool('createCommittee');
		expect(Object.keys(create?.inputSchema.properties ?? {}).sort()).toEqual([
			'conferenceId',
			'name',
			'seats'
		]);
		expect(create?.inputSchema.required).toEqual(['conferenceId', 'name']);
		expect(create?.inputSchema.additionalProperties).toBe(false);
		expect(Object.keys(tool('renamePerson')?.inputSchema.properties ?? {}).sort()).toEqual([
			'conferenceId',
			'id'
		]);
	});

	it('asks for confirmation only when an outward argument is given', () => {
		const stage = tool('changeStage');
		if (!stage) throw new Error('no tool');
		expect(stage.inputSchema.properties).toHaveProperty('confirm');
		expect(needsConfirmation({ tool: stage, args: { id: 'c', title: 'New' } })).toBe(false);
		expect(needsConfirmation({ tool: stage, args: { id: 'c', stage: 'ACTIVE' } })).toBe(true);
	});

	it('splits a call into its conference, its confirmation and the arguments', () => {
		expect(mutationInput({ conferenceId: 'c1', confirm: true, id: 'c1', stage: 'ACTIVE' })).toEqual(
			{ conferenceId: 'c1', confirmed: true, args: { id: 'c1', stage: 'ACTIVE' } }
		);
		expect(mutationInput({ conferenceId: 'c1' }).confirmed).toBe(false);
		expect(() => mutationInput({ id: 'c1' })).toThrow();
	});

	it('previews and hints what reaches people outside the team', () => {
		const stage = tool('changeStage');
		const create = tool('createCommittee');
		if (!stage || !create) throw new Error('no tool');
		expect(previewOf({ tool: stage, args: { stage: 'ACTIVE' } })).toMatchObject({
			preview: true,
			tool: 'changeStage',
			arguments: { stage: 'ACTIVE' }
		});
		expect(toolAnnotations(stage)).toMatchObject({ openWorldHint: true, destructiveHint: false });
		expect(toolAnnotations(create)).toMatchObject({ openWorldHint: false, idempotentHint: true });
		expect(toolAnnotations(stage)).toMatchObject({ idempotentHint: false });
	});

	it('builds the mutation from the exposed arguments, with the tool’s conference', () => {
		const create = tool('createCommittee');
		if (!create) throw new Error('no tool');
		const { document, variables } = mutationOperation({
			tool: create,
			args: { name: 'GA', notes: 'smuggled' },
			conferenceId: 'c1'
		});
		expect(print(document)).toContain('createCommittee(conferenceId: $conferenceId, name: $name)');
		expect(variables).toEqual({ conferenceId: 'c1', name: 'GA' });
	});
});
