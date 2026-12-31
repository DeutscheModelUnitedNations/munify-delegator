import { mutationField, implementObject, implementQuery, implementCount } from '#api/rumble';
import { refreshSchoolSuggestions } from './schoolSuggestions';
import {
	assertCanAnalyzeSchoolSuggestions,
	readableSchoolRegistrations,
	registerSchoolSuggestionAbilities
} from './schoolSuggestionPermissions';
import { schoolSuggestionPubsub } from '#api/pubsub';
import { updateIfAllowed } from '#api/services/authHelper/utils';
import { mcpTool } from '#api/mcp/mcpTool';

registerSchoolSuggestionAbilities();

implementObject({ table: 'schoolSuggestion' });
implementObject({ table: 'schoolSuggestionVariant' });
implementQuery({ table: 'schoolSuggestion' });
implementCount({ table: 'schoolSuggestion' });

mutationField('analyzeSchoolSuggestions', {
	description:
		"Looks for groups of similar school names among the people of the conference's applications (participant care) and brings the suggestions in line with them: a group found again keeps its decision, groups no longer found are removed.",
	type: 'Boolean',
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanAnalyzeSchoolSuggestions({ ctx, conferenceId: args.conferenceId });
		await refreshSchoolSuggestions({
			conferenceId: args.conferenceId,
			readable: await readableSchoolRegistrations({ ctx, conferenceId: args.conferenceId })
		});
		return true;
	}
});

mcpTool({ mutation: 'analyzeSchoolSuggestions', idempotent: true });

mutationField('dismissSchoolSuggestion', {
	description:
		'Marks a suggested group of similar school names as no duplicates (participant care), so it is not suggested again.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await updateIfAllowed({
			ctx,
			table: 'schoolSuggestion',
			id: args.id,
			values: { dismissed: true }
		});
		schoolSuggestionPubsub.updated(args.id);
		// it leaves the open ones, whose count only hears of rows coming and going
		schoolSuggestionPubsub.removed();
		return true;
	}
});

mcpTool({ mutation: 'dismissSchoolSuggestion', idempotent: true });
