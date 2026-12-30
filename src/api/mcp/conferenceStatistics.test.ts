import { buildClientSchema, isObjectType } from 'graphql';
import { describe, expect, it } from 'vitest';
import { schema as introspection } from '#lib/api/rumbleClient/schema';
import { STATISTICS_BLOCK_NAMES, STATISTICS_BLOCKS, statisticsQuery } from './conferenceStatistics';
import { checkedQuery } from './toolResults';

const schema = buildClientSchema(introspection);

/** Blocks deliberately not offered: where people live by postal area is too close to an address. */
const NOT_OFFERED = ['addresses'];

describe('statisticsQuery', () => {
	it('asks a query the API accepts, for every block alone and all together', () => {
		for (const blocks of [STATISTICS_BLOCK_NAMES, ...STATISTICS_BLOCK_NAMES.map((b) => [b])]) {
			expect(
				() =>
					checkedQuery({
						schema,
						query: statisticsQuery({ schema, blocks }),
						variables: { conferenceId: 'c1', filter: 'ALL' }
					}),
				blocks.join()
			).not.toThrow();
		}
	});

	it('selects nested figures and the masked counts', () => {
		const query = statisticsQuery({ schema, blocks: ['papers', 'dietAndGender'] });
		expect(query).toContain('paperStats {');
		expect(query).toContain('byCommittee { committeeId name abbreviation count }');
		expect(query).toContain('delegationMembers { male female diverse noStatement }');
		expect(query).not.toContain('registered');
	});

	it('asks for the postal documents with the formalities alone', () => {
		const query = statisticsQuery({ schema, blocks: ['formalities'] });
		expect(query).toMatch(
			/getPostalShipmentStatistics\(conferenceId: \$conferenceId\) \{ expected/
		);
		expect(statisticsQuery({ schema, blocks: ['papers'] })).not.toContain('getPostalShipment');
	});

	it('offers every block of the dashboard, so a new one is not missed', () => {
		const result = schema.getType('StatisticsResult');
		if (!isObjectType(result)) throw new Error('no StatisticsResult');
		const offered = Object.values(STATISTICS_BLOCKS).flat();
		const dashboard = Object.keys(result.getFields());
		expect([...offered].sort()).toEqual(
			dashboard.filter((field) => !NOT_OFFERED.includes(field)).sort()
		);
	});
});
