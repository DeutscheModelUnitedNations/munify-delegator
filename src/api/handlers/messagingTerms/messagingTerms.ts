import { validated } from '#api/services/argSchemas';
import { queryField, mutationField, objectType } from '#api/rumble';
import { getLocale } from '#lib/paraglide/runtime';
import { assertCanAcceptTerms } from './messagingTermsPermissions';
import {
	acceptCurrentTermsArgsSchema,
	acceptMessagingTerms,
	termsFor
} from './messagingTermsService';

/**
 * The message service's terms, as the app ships them (`terms/*.yaml`), and agreeing to them. A
 * participant agrees before their first message (`assertAcceptedTerms` in the chat handler).
 */

type Terms = ReturnType<typeof termsFor>;

/** Graphcache keys every object by its id; a section's or confirmation's own is `key`. */
const cacheId = ({ terms, key }: { terms: Terms; key: string }) =>
	`${terms.version}.${terms.revision}.${terms.locale}.${key}`;

const TermsSectionRef = objectType('MessagingTermsSection', {
	description: 'One section of the terms: a title, its gist and its full text.',
	fields: {
		id: 'ID',
		key: {
			type: 'String',
			description: "The section's id in the terms file, the same in every locale."
		},
		icon: {
			type: 'String',
			description: 'A Phosphor icon name.'
		},
		title: 'String',
		summary: {
			type: 'String',
			description: 'The section in one sentence, shown before its full text.'
		},
		paragraphs: ['String'],
		callout: {
			type: 'String',
			nullable: true,
			description: 'A warning shown apart from the paragraphs.'
		}
	}
});

const TermsConfirmationRef = objectType('MessagingTermsConfirmation', {
	description: 'A statement the reader ticks to agree to the terms.',
	fields: {
		id: 'ID',
		key: {
			type: 'String',
			description: 'What `acceptMessagingTerms` names in `confirmationIds`.'
		},
		text: 'String'
	}
});

const TermsRef = objectType('MessagingTerms', {
	description: "The message service's terms as they stand, in the reader's locale.",
	fields: {
		id: 'ID',
		version: 'Int',
		revision: 'Int',
		locale: 'String',
		contentHash: {
			type: 'String',
			description: 'The hash of exactly this text, which `acceptMessagingTerms` names.'
		},
		intro: 'String',
		sections: [TermsSectionRef],
		confirmations: [TermsConfirmationRef]
	}
});

/** The terms as the API answers them, every part with an id of its own. */
function termsAnswer(terms: Terms) {
	return {
		...terms,
		id: cacheId({ terms, key: 'terms' }),
		sections: terms.sections.map((section) => ({
			...section,
			id: cacheId({ terms, key: section.id }),
			key: section.id
		})),
		confirmations: terms.confirmations.map((confirmation) => ({
			...confirmation,
			id: cacheId({ terms, key: confirmation.id }),
			key: confirmation.id
		}))
	};
}

queryField('messagingTerms', {
	description: "The message service's terms as they stand, in the caller's locale.",
	type: TermsRef,
	resolve: () => termsAnswer(termsFor(getLocale()))
});

mutationField('acceptMessagingTerms', {
	description:
		"The caller agrees to the message service's terms, which a participant has to before they write. It names what it was shown (`messagingTerms`: `version`, `revision`, `contentHash`) and every confirmation's `key`; INVALID_INPUT when that is not the terms as they stand, so nobody accepts a text they have not seen. FORBIDDEN for an AI assistant.",
	type: 'Boolean',
	args: { version: 'Int', revision: 'Int', contentHash: 'String', confirmationIds: ['String'] },
	resolve: async ({ args: sent, context: ctx }) => {
		const { shown, confirmationIds } = validated({
			args: sent,
			whole: acceptCurrentTermsArgsSchema
		});
		const userId = assertCanAcceptTerms(ctx);
		await acceptMessagingTerms({ userId, shown, confirmationIds });
		return true;
	}
});
