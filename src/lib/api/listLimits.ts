/**
 * Limits for lists within lists. The API refuses a document that could return more rows than
 * `limits.maxRows` (`src/api/rumble.ts`): each list counts with its `limit`, or with the default of
 * 1000 where it names none, multiplied with those of the lists around it. So a list inside another
 * one says how long it can get. Each number is well above what a conference has; rows past it would
 * be missing without a word, so a list that may outgrow its number is read page by page instead
 * (`allRows.ts`). `queryRows.test.ts` adds up every query of the app.
 */
export const LIST_LIMITS = {
	/** A person's own row in one conference: they take part in it once. */
	own: 1,
	/** The committees of a conference. */
	committees: 100,
	/** The roles seated in a committee: every nation there is, and then some. */
	committeeRoles: 240,
	/** The agenda items of a committee. */
	agendaItems: 30,
	/** The committees a role is seated in. */
	roleCommittees: 100,
	/** The members of a delegation. */
	delegationMembers: 100,
	/** The delegations holding a role, or the parts the draft splits them into. */
	seatedDelegations: 500,
	/** The roles an application wishes for. */
	appliedForRoles: 20,
	/** The supervisors looking after one participant. */
	supervisors: 20,
	/** The people one supervisor looks after, where many supervisors are read at once. */
	supervised: 200,
	/** The single participants holding one custom role. */
	roleHolders: 500,
	/** The conferences one person took part in. */
	conferencesOfPerson: 30,
	/** The accounts one person may be a duplicate of. */
	duplicates: 20,
	/** The versions of a paper. */
	paperVersions: 50,
	/** The reviews of one version of a paper. */
	versionReviews: 30,
	/** The papers of one person or one delegation. */
	papersOfDelegation: 100,
	/** The people one payment covers. */
	paymentCovers: 200,
	/** The bank transfers matched to one payment. */
	bankTransfers: 20,
	/** The options of a survey question. */
	surveyOptions: 100,
	/** The days of a conference's schedule. */
	calendarDays: 25,
	/** The tracks of one day, and of one entry. */
	calendarTracks: 20,
	/** The entries of one day. */
	calendarEntries: 150,
	/** The survey options an entry is limited to. */
	entrySurveyOptions: 20,
	/** The committees, and the roles, a track is for. */
	trackSeats: 50,
	/** Everything small that hangs on one row: functions, audiences, attachments, details. */
	details: 50
} as const;
