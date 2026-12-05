import type { DocumentContent } from './schema';

/** Ids and a small media consent document the tests share. */
export const ID = {
	photo: '20000000-0000-4000-8000-000000000001',
	press: '20000000-0000-4000-8000-000000000002',
	reason: '20000000-0000-4000-8000-000000000003',
	channel: '20000000-0000-4000-8000-000000000004',
	optWeb: '30000000-0000-4000-8000-000000000001',
	optSocial: '30000000-0000-4000-8000-000000000002',
	terms: '40000000-0000-4000-8000-000000000001'
} as const;

const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

export function mediaDocument(): DocumentContent {
	return {
		type: 'doc',
		content: [
			paragraph('Hiermit willige ich ein.'),
			{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Formen' }] },
			paragraph('Ich, '),
			{
				type: 'documentField',
				attrs: {
					fieldId: ID.photo,
					fieldType: 'checkbox',
					label: 'Fotos',
					required: false
				}
			},
			{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Zwecke' }] },
			{
				type: 'documentField',
				attrs: {
					fieldId: ID.press,
					fieldType: 'checkbox',
					label: 'Presse',
					required: true,
					condition: { field: ID.photo, equals: true }
				}
			},
			{
				type: 'documentField',
				attrs: {
					fieldId: ID.channel,
					fieldType: 'choice',
					label: 'Kanäle',
					required: false,
					multiple: true,
					options: [
						{ optionId: ID.optWeb, label: 'Website' },
						{ optionId: ID.optSocial, label: 'Social Media' }
					],
					condition: { field: ID.photo, equals: true }
				}
			},
			{
				type: 'documentField',
				attrs: {
					fieldId: ID.reason,
					fieldType: 'text',
					label: 'Einschränkungen',
					required: true,
					multiline: true,
					maxLength: 20,
					condition: { all: [{ field: ID.photo, equals: true }, { minor: true }] }
				}
			}
		]
	};
}

/** Ids of `infoDocument`. */
export const INFO_ID = {
	city: '50000000-0000-4000-8000-000000000001',
	minors: '60000000-0000-4000-8000-000000000001',
	school: '50000000-0000-4000-8000-000000000002'
} as const;

/**
 * A sentence with a field inside it, then text only minors read, holding a required field of its
 * own.
 */
export function infoDocument(): DocumentContent {
	return {
		type: 'doc',
		content: [
			{
				type: 'paragraph',
				content: [
					{ type: 'text', text: 'Ich wohne in ' },
					{
						type: 'documentInlineField',
						attrs: {
							fieldId: INFO_ID.city,
							fieldType: 'text',
							label: 'Wohnort',
							required: true,
							multiline: false,
							maxLength: 100
						}
					},
					{ type: 'text', text: ' und komme gern.' }
				]
			},
			{
				type: 'documentInfo',
				attrs: { infoId: INFO_ID.minors, condition: { minor: true } },
				content: [
					paragraph('Nur für Minderjährige.'),
					{
						type: 'documentField',
						attrs: {
							fieldId: INFO_ID.school,
							fieldType: 'text',
							label: 'Schule',
							required: true,
							multiline: false,
							maxLength: 100
						}
					}
				]
			}
		]
	};
}
