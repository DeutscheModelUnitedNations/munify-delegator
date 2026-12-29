import type { SchoolChoice } from '#api/handlers/school/schoolService';
import { applicationFormSchema } from '#lib/schemata/applicationForm';

/**
 * What an application for a delegation or a single seat states besides the conference and role:
 * the applicant's school and the application texts. Shared by `createDelegation` and
 * `createSingleParticipant`.
 */
export type ApplicationArgs = SchoolChoice & {
	conferenceId: string;
	motivation?: string | null;
	experience?: string | null;
};

/** The GraphQL arguments of `ApplicationArgs` but the conference. */
export const applicationArgs = {
	schoolId: {
		type: 'ID',
		nullable: true,
		description: "An existing school as the applicant's own; leave out to name one by `schoolName`."
	},
	schoolName: {
		type: 'String',
		nullable: true,
		description:
			'The name of a school to find (ignoring case and spacing) or create. Neither school argument means no school.'
	},
	motivation: { type: 'String', nullable: true },
	experience: { type: 'String', nullable: true }
} as const;

/** What they have to fit, like the form. */
export const applicationArgSchemas = {
	schoolName: applicationFormSchema.shape.schoolName,
	motivation: applicationFormSchema.shape.motivation,
	experience: applicationFormSchema.shape.experience
};
