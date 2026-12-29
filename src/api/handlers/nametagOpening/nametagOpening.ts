import { object, query, schemaBuilder } from '#api/rumble';
import { callerAsThemselves } from '#api/services/authHelper/utils';
import { registerNametagOpeningAbilities } from './nametagOpeningPermissions';
import { recordNametagOpening } from './nametagOpeningService';

registerNametagOpeningAbilities();

object({ table: 'nametagOpening' });
query({ table: 'nametagOpening' });

schemaBuilder.mutationFields((t) => ({
	recordNametagOpening: t.field({
		description:
			"Notes that the caller just opened their digital nametag through the QR code at participant care's counter, so the team's search suggests them for a few minutes. Only ever for the caller themselves. Answers false, writing nothing, for whoever has no part in the conference as a participant, impersonates somebody or is an AI assistant.",
		type: 'Boolean',
		args: { conferenceId: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			ctx.mustBeLoggedIn();
			const userId = callerAsThemselves(ctx);
			if (!userId) return false;
			return recordNametagOpening({ userId, conferenceId: args.conferenceId });
		}
	})
}));
