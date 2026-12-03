import { describe, expect, it } from 'vitest';
import { createAppLinks, LINK_PATTERNS } from './appLinks';

describe('createAppLinks', () => {
	const links = createAppLinks({ origin: 'https://delegator.example.org', conferenceId: 'c1' });

	it('links people, applications, papers and schools in the conference', () => {
		expect(links.person('u1')).toBe('https://delegator.example.org/dashboard/c1/team/user/u1');
		expect(links.application('d1')).toBe(
			'https://delegator.example.org/dashboard/c1/team/assignment/sighting?application=d1'
		);
		expect(links.paper('p1')).toBe('https://delegator.example.org/dashboard/c1/paperhub/p1');
		expect(links.paperView('p1')).toBe(
			'https://delegator.example.org/dashboard/c1/paperhub/view/p1'
		);
		expect(links.school('s1')).toBe('https://delegator.example.org/dashboard/c1/team/schools/s1');
	});

	it('tells assistants the same paths the tools link', () => {
		const filled = LINK_PATTERNS.map(
			(pattern) =>
				`https://delegator.example.org${pattern
					.slice(pattern.indexOf('/'))
					.replace('<conferenceId>', 'c1')
					.replace('<userId>', 'u1')
					.replace('<delegationId or singleParticipantId>', 'd1')
					.replace('<paperId>', 'p1')
					.replace('<schoolId>', 's1')}`
		);
		expect(filled).toEqual([
			links.person('u1'),
			links.application('d1'),
			links.paper('p1'),
			links.school('s1')
		]);
	});
});
