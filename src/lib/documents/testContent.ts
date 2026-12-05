import type { DocumentContent } from './schema';

/** Ids and a small media consent document the tests share. */
export const ID = {
	intro: '10000000-0000-4000-8000-000000000001',
	purposes: '10000000-0000-4000-8000-000000000002',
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
			{
				type: 'documentSection',
				attrs: { sectionId: ID.intro, title: 'Formen' },
				content: [
					paragraph('Ich, '),
					{
						type: 'documentField',
						attrs: {
							fieldId: ID.photo,
							fieldType: 'checkbox',
							label: 'Fotos',
							required: false,
							meaning: 'mediaPhoto'
						}
					}
				]
			},
			{
				type: 'documentSection',
				attrs: {
					sectionId: ID.purposes,
					title: 'Zwecke',
					condition: { field: ID.photo, equals: true }
				},
				content: [
					{
						type: 'documentField',
						attrs: {
							fieldId: ID.press,
							fieldType: 'checkbox',
							label: 'Presse',
							required: true,
							consent: true,
							meaning: 'mediaPress'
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
								{ optionId: ID.optWeb, label: 'Website', meaning: 'mediaWebsite' },
								{ optionId: ID.optSocial, label: 'Social Media', meaning: 'mediaSocial' }
							]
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
							condition: { minor: true }
						}
					}
				]
			}
		]
	};
}
