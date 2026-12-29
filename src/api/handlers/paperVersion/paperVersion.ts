import { implementObject } from '#api/rumble';
import { hashEditorContent } from '#lib/components/paper/editor/contentHash';
import { registerPaperVersionAbilities } from './paperVersionPermissions';

registerPaperVersionAbilities();

implementObject({
	table: 'paperVersion',
	fields: (t) => ({
		contentHash: t.field({
			description:
				'Lets the editor tell whether the version it holds still matches the stored one: the hash of the content as JSON with sorted keys (`jsonb` reorders them), which the editor computes over its own content the same way (`hashEditorContent`). Empty for a version without content.',
			type: 'String',
			resolve: async ({ parent: version }) =>
				version.content ? await hashEditorContent(version.content) : ''
		})
	})
});
