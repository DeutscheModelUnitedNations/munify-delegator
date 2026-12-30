import { mutationField, implementObject, implementQuery } from '#api/rumble';
import { resolutionPubsub } from '#api/pubsub';
import {
	assertCanCreateResolution,
	assertCanUpdateResolution,
	registerResolutionAbilities
} from './resolutionPermissions';
import { createResolution, updateResolution } from './resolutionService';
import { deleteIfAllowed } from '#api/services/authHelper/utils';

registerResolutionAbilities();

const ResolutionRef = implementObject({ table: 'resolution' });
implementQuery({ table: 'resolution' });

mutationField('createResolution', {
	description:
		"Adds an adopted resolution, a PDF participants download after the conference, optionally tagged with one of its committees (INVALID_INPUT for another conference's). The PDF has to be uploaded by the caller through `requestFileUpload` (`resolution`/`content`) and have arrived in full (CONFLICT otherwise).",
	type: ResolutionRef,
	args: {
		conferenceId: 'ID',
		committeeId: { type: 'ID', nullable: true },
		title: {
			type: 'String',
			nullable: true,
			description: 'Left out or blank: the name the file was uploaded with.'
		},
		fileId: { type: 'ID', description: 'The PDF, uploaded through `requestFileUpload`.' }
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanCreateResolution({ ctx, args });
		const id = await createResolution({
			conferenceId: args.conferenceId,
			committeeId: args.committeeId,
			title: args.title,
			fileId: args.fileId
		});

		return id;
	}
});

mutationField('updateResolution', {
	description:
		"Changes a resolution's title or committee tag (INVALID_INPUT for a committee of another conference).",
	type: ResolutionRef,
	args: {
		id: 'ID',
		title: {
			type: 'String',
			nullable: true,
			description: 'Left out or blank keeps the old title.'
		},
		committeeId: {
			type: 'ID',
			nullable: true,
			description: 'Left out keeps the committee tag, `null` removes it.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanUpdateResolution({ ctx, id: args.id });
		await updateResolution({
			id: args.id,
			changes: { title: args.title, committeeId: args.committeeId }
		});

		return args.id;
	}
});

mutationField('deleteResolution', {
	description:
		'Deletes a resolution; its PDF is removed by the file cleanup once nothing holds it.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await deleteIfAllowed({ ctx, table: 'resolution', id: args.id });
		resolutionPubsub.removed();
		return true;
	}
});
