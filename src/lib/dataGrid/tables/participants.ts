import { DOCUMENT_STATUSES } from '#lib/documents/status';
import type { ColumnMeta } from '../columnTypes';
import { ADMINISTRATIVE_STATUSES } from '#lib/helpers/administrativeStatus';
import { POSTAL_SHIPMENTS } from '#lib/helpers/postalShipment';

/**
 * The participants table's columns as the API and the page share them: id, type and the values of
 * an enum. The page adds labels and cells (`team/participants/columns.ts`), the API how each is
 * computed (`#api/handlers/dataTable/sources/participants`).
 */
const GENDERS = ['MALE', 'FEMALE', 'DIVERSE', 'NO_STATEMENT'] as const;
const FOOD_PREFERENCES = ['OMNIVORE', 'VEGETARIAN', 'VEGAN'] as const;
const PARTICIPATION_ROLES = [
	'DELEGATION_MEMBER',
	'SINGLE_PARTICIPANT',
	'SUPERVISOR',
	'TEAM_MEMBER',
	'WAITING_LIST'
] as const;
export const TEAM_ROLES = [
	'PROJECT_MANAGEMENT',
	'PARTICIPANT_CARE',
	'TEAM_COORDINATOR',
	'CONTENT_LEAD',
	'REVIEWER',
	'MEMBER'
] as const;

/**
 * Columns whose values are (nearly) one per person - names, contact details, ids, free texts -
 * are not offered for grouping (`groupable: false`): every row would be a group of its own, and
 * the engine would ask the database for one group query per person.
 */
export const PARTICIPANTS_COLUMNS = [
	{ id: 'userId', type: 'text', groupable: false },
	{ id: 'family_name', type: 'text', groupable: false },
	{ id: 'given_name', type: 'text', groupable: false },
	{ id: 'email', type: 'text', groupable: false },
	{ id: 'phone', type: 'text', groupable: false },
	{ id: 'birthday', type: 'date' },
	{ id: 'ageAtConference', type: 'number' },
	{ id: 'hasBirthdayDuringConference', type: 'boolean' },
	{ id: 'gender', type: 'enum', options: GENDERS },
	{ id: 'pronouns', type: 'text' },
	{ id: 'foodPreference', type: 'enum', options: FOOD_PREFERENCES },
	{ id: 'city', type: 'text' },
	{ id: 'country', type: 'text' },
	{ id: 'role', type: 'enum', options: PARTICIPATION_ROLES },
	// a nation's alpha-3 code or a non-state actor's name; the page knows the conference's roles
	{ id: 'nation', type: 'enum' },
	{ id: 'committee', type: 'text' },
	{ id: 'school', type: 'text' },
	{ id: 'isHeadDelegate', type: 'boolean' },
	{ id: 'assignedRoleName', type: 'text' },
	{ id: 'teamRole', type: 'enum', options: TEAM_ROLES },
	{ id: 'onWaitingList', type: 'boolean' },
	{ id: 'waitingListSince', type: 'date' },
	{ id: 'seatedFromWaitingListAt', type: 'date' },
	{ id: 'plansOwnAttendance', type: 'boolean' },
	{ id: 'paymentStatus', type: 'enum', options: ADMINISTRATIVE_STATUSES },
	{ id: 'postalRegistrationStatus', type: 'enum', options: ADMINISTRATIVE_STATUSES },
	{ id: 'postalShipment', type: 'enum', options: POSTAL_SHIPMENTS },
	{ id: 'postalSentAt', type: 'date' },
	{ id: 'postalArrivedAt', type: 'date' },
	{ id: 'didAttend', type: 'boolean' },
	{ id: 'termsAndConditions', type: 'enum', options: ADMINISTRATIVE_STATUSES },
	{ id: 'guardianConsent', type: 'enum', options: ADMINISTRATIVE_STATUSES },
	{ id: 'mediaConsent', type: 'enum', options: ADMINISTRATIVE_STATUSES },
	{ id: 'documentsStatus', type: 'enum', options: DOCUMENT_STATUSES },
	{ id: 'documentNumber', type: 'text', groupable: false },
	{ id: 'accessCardId', type: 'text', groupable: false },
	{ id: 'accepted', type: 'boolean' },
	{ id: 'hasOpenIssue', type: 'boolean' },
	{ id: 'participationCount', type: 'number' }
] as const satisfies readonly ColumnMeta[];
