import type { ChatInbox } from '#lib/helpers/chat';
import { m } from '#lib/paraglide/messages';

const LABELS: Record<ChatInbox, { who: () => string; what: () => string }> = {
	PARTICIPANT_CARE: { who: m.chatWidgetReferralCareWho, what: m.chatWidgetReferralCareWhat },
	CHAIR: { who: m.chatWidgetReferralChairWho, what: m.chatWidgetReferralChairWhat },
	CONSULTANT: { who: m.chatWidgetReferralConsultantWho, what: m.chatWidgetReferralConsultantWhat },
	ROLE_SUPPORT: { who: m.chatWidgetReferralRoleWho, what: m.chatWidgetReferralRoleWhat },
	TRUSTED_PERSON: { who: m.chatWidgetReferralTrustedWho, what: m.chatWidgetReferralTrustedWhat }
};

/** Who an inbox a referral sends to is, and what it is there for, in the reader's words. */
export function referralLabels(inbox: ChatInbox) {
	const labels = LABELS[inbox];
	return { who: labels.who(), what: labels.what() };
}
