import { validated } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery } from '#api/rumble';
import { assertCanRecordSearch, registerSearchHistoryAbilities } from './searchHistoryPermissions';
import { recordSearch, recordSearchSchemas } from './searchHistoryService';

registerSearchHistoryAbilities();

implementObject({ table: 'searchHistory' });
implementQuery({ table: 'searchHistory' });

mutationField('recordSearch', {
	description:
		'Records a result the caller picked in the search. Picking the same result again moves it to the top instead of listing it twice, and only the newest entries are kept. Every team member records their own searches; FORBIDDEN for anyone else.',
	type: 'Boolean',
	args: {
		conferenceId: 'ID',
		originId: {
			type: 'String',
			description:
				"The browser tab the search was made in. The caller's other devices offer the newest pick as a handoff, but not to the tab that made it."
		},
		resultId: { type: 'String', description: 'The id of the picked result.' },
		label: { type: 'String', description: 'What the search shows for it; cut to 200 characters.' }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: {
				originId: recordSearchSchemas.originId,
				resultId: recordSearchSchemas.resultId,
				label: recordSearchSchemas.label
			}
		});
		const { userId } = await assertCanRecordSearch({ ctx, conferenceId: args.conferenceId });
		await recordSearch({ userId, args });
		return true;
	}
});
