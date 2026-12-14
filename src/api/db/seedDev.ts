/**
 * Wipes the dev database and fills it with every state the app can show (`bun run db:seed:dev`).
 *
 * Nine conferences cover the life of a conference: before registration, three moments of the
 * registration window, preparation with and without its steps unlocked, the running conference
 * and the time after it (`seed-dev/plans.ts`). In them, the accounts on the oidc-mock login page
 * (`seed-data/devAccounts.ts`) each play one role: the team roles in every conference, the
 * application stages in the registration conferences, and the participant roles - delegates,
 * single participants, supervisors, rejected applicants and people on the waiting list. Around
 * them, a hand-sized crowd fills committees and lists, and thousands of anonymous applications
 * (`seed-dev/bulk.ts`) give the volume the tables, statistics and assignment tools need.
 *
 * The bulk is about 490k users and takes minutes to write; `--small` (`bun run db:seed:dev:small`)
 * leaves it out and seeds only the few hundred users the personas and scenarios need, in seconds.
 *
 * The overview printed at the end says which account to sign in with for what.
 */
import { faker } from '@faker-js/faker';
import { drizzle } from 'drizzle-orm/node-postgres';
import { reset } from 'drizzle-seed';
import { sql } from 'drizzle-orm';
import { STATISTICS_VIEWS } from './statisticsViews';
import * as schema from './schema';
import { unMemberNations } from './seed-data/nations';
import { careNoteFor, makeDevAccountUser, makeSeedUser } from './seed-data/user';
import { devAccounts } from './seed-data/devAccounts';
import { conferenceTemplatePdfs } from './seed-data/pdfDocuments';
import { PRESET_TABLE_VIEWS } from '#lib/dataGrid/tables/presetViews';
import { emptyBatch, insertBatch } from './seed-dev/batch';
import { replaceSeedObjects, seedStorage } from './seed-dev/files';
import { createUniqueCode, type CrowdKind, type SeedWorld } from './seed-dev/context';
import { addCrowd, addWaitingList, buildConferenceStructure } from './seed-dev/conference';
import { addAssignmentDraft } from './seed-dev/assignmentDraft';
import { addAssignedPersonas, addRegistrationPersonas } from './seed-dev/personas';
import { addReviewerSnippets, addTeam } from './seed-dev/team';
import { addPapers } from './seed-dev/papers';
import { addSurveys } from './seed-dev/surveys';
import { addEmails } from './seed-dev/emails';
import { addMergedMembers } from './seed-dev/schools';
import { addBulk, bulkScale } from './seed-dev/bulk';
import { addCalendar } from './seed-dev/calendar';
import { addPostalScans } from './seed-dev/postalScans';
import { addScannerAccesses } from './seed-dev/scannerAccesses';
import { addResolutions } from './seed-dev/resolutions';
import { printOverview } from './seed-dev/overview';
import {
	addDuplicateScenarioAccounts,
	addDuplicateScenarioParticipants,
	addElsewhereTeam
} from './seed-dev/duplicates';
import { conferencePlans } from './seed-dev/plans';
import { addMessages, addMessagingAccountSettings } from './seed-dev/messages';
import { addAnnouncements } from './seed-dev/announcements';
import { addNotifications, addSlackWorkspaces } from './seed-dev/notifications';
import { addGuide, addGuideBasics } from './seed-dev/guide';
import { addChatWidgets } from './seed-dev/chatWidgets';
import {
	addConferenceDocuments,
	addDocumentStates,
	addDocumentTemplates,
	addPaperRecord,
	addStepDocuments
} from './seed-dev/documents';
import { logger } from '#lib/logger';

// Run outside SvelteKit, so the connection string comes straight off the process rather than
// through `$app/env/private`.
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is not set');
const db = drizzle(databaseUrl);
// The uploaded files go to the bucket, which is emptied along with the database.
const storage = seedStorage();

// A fixed faker seed keeps the generated data identical between runs (dates aside, which are
// relative to now so every stage stays where it belongs).
faker.seed(123);

const scale = bulkScale({ argv: process.argv, env: process.env });

const CROWD_AGES: Record<CrowdKind, [number, number]> = {
	participant: [14, 20],
	supervisor: [25, 62],
	team: [18, 30]
};

const batch = emptyBatch();
batch.nation.push(...unMemberNations());

let participantCount = 0;

const world: SeedWorld = {
	batch,
	nations: batch.nation.map((nation) => nation.alpha3Code),
	crowdUser({ kind, options = {} }) {
		const [minAge, maxAge] = options.ages ?? CROWD_AGES[kind];
		const user = makeSeedUser({ minAge, maxAge, incomplete: options.incomplete });
		if (kind === 'participant') user.globalNotes = careNoteFor(participantCount++);
		batch.user.push(user);
		return user.id;
	},
	uniqueCode: createUniqueCode('the seed')
};

for (const account of devAccounts) {
	if (account.profile !== 'none') batch.user.push(makeDevAccountUser(account));
}
addReviewerSnippets(batch);
addMessagingAccountSettings(batch);
addSlackWorkspaces(batch);
addScannerAccesses(batch);
addDuplicateScenarioAccounts(batch);
addGuideBasics(batch);
addDocumentTemplates(batch);

for (const plan of conferencePlans) {
	const templates = await conferenceTemplatePdfs(
		plan.conference.longTitle ?? plan.conference.title
	);
	const cs = buildConferenceStructure({ world, plan, templates });
	if (plan.key === 'elsewhere') {
		// Another organizer's conference: nothing of the dev team in it, only the duplicate scenarios.
		addElsewhereTeam(cs);
		// every conference has the flow's fixed steps
		addStepDocuments(cs);
		addDuplicateScenarioParticipants(cs);
		continue;
	}
	addTeam(cs);
	const published = await addConferenceDocuments(cs);
	addStepDocuments(cs);
	// Personas before the crowd: their fixed codes and nation are reserved first.
	if (plan.assigned) addAssignedPersonas(cs);
	else addRegistrationPersonas(cs);
	addCrowd(cs);
	// after the people: who signed what, and the minors' guardian sheets
	addDocumentStates({ cs, published });
	if (plan.with.paperRecord) await addPaperRecord(cs);
	if (plan.with.assignmentDraft) addAssignmentDraft(cs);
	addWaitingList({ cs, personaUserId: 'dev-waitlist' });
	addPapers(cs);
	addMessages(cs);
	addNotifications(cs);
	addSurveys(cs);
	// after the surveys: an announcement is for one of their choices
	await addAnnouncements(cs);
	addEmails(cs);
	await addCalendar(cs);
	await addResolutions(cs);
	await addPostalScans(cs);
	addGuide(cs);
	addChatWidgets(cs);
	addBulk({ cs, scale });
	addDuplicateScenarioParticipants(cs);
}

// Last: one person per conference comes from another school than their delegation, as after a merger.
addMergedMembers(batch);

logger.info('Resetting database...');
await reset(db, schema);
logger.info(
	`Inserting ${batch.user.length} users, ${batch.delegation.length} delegations and ${batch.singleParticipant.length} single participants in ${conferencePlans.length} conferences...`
);
await insertBatch({ db, batch });
// The reset emptied `table_view` too, so the views the migration starts every installation with go back in.
await db
	.insert(schema.tableView)
	.values(PRESET_TABLE_VIEWS.map((view) => ({ ...view, shared: true })));
logger.info(`Replacing the bucket's objects with ${batch.storedObject.length} uploaded files...`);
await replaceSeedObjects({ storage, batch });
// The app refreshes them every few minutes; until then the statistics would show the old data.
logger.info('Refreshing the statistics views...');
for (const view of STATISTICS_VIEWS) {
	await db.execute(sql.raw(`REFRESH MATERIALIZED VIEW "${view}"`));
}

printOverview();
process.exit(0);
