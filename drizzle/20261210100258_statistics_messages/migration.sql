-- The statistics page's messages section (`src/api/handlers/statistics/messageStats.ts`).
-- Every view counts only what participants wrote (`NOT from_team`); hidden messages count, they
-- were sent. No view names a person or keeps a text: a trusted person's inbox is one inbox here,
-- whoever of them a chat was written to. Refreshed with the other statistics views
-- (`STATISTICS_VIEWS`).

-- Participants' messages per kind of chat and inbox; the chairs' and consultants' inboxes per
-- committee. `chats` counts the chats with at least one of them.
CREATE MATERIALIZED VIEW "statistics_messages" AS
SELECT
	c.conference_id,
	c.kind,
	c.inbox,
	CASE WHEN c.inbox IN ('CHAIR', 'CONSULTANT') THEN c.committee_id END AS committee_id,
	count(DISTINCT c.id)::int AS chats,
	count(*)::int AS messages
FROM chat_message m
JOIN chat c ON c.id = m.chat_id
WHERE NOT m.from_team
GROUP BY 1, 2, 3, 4
WITH DATA;--> statement-breakpoint
CREATE UNIQUE INDEX "statistics_messages_key"
	ON "statistics_messages" ("conference_id", "kind", "inbox", "committee_id") NULLS NOT DISTINCT;--> statement-breakpoint

-- Participants' messages per kind of chat, local day and hour (the conference's time zone), for
-- the timeline and the weekday and hour heatmap. `created_at` holds UTC.
CREATE MATERIALIZED VIEW "statistics_message_times" AS
WITH local AS (
	SELECT
		c.conference_id,
		c.kind,
		(m.created_at AT TIME ZONE 'UTC') AT TIME ZONE conf.timezone AS at
	FROM chat_message m
	JOIN chat c ON c.id = m.chat_id
	JOIN conference conf ON conf.id = c.conference_id
	WHERE NOT m.from_team
)
SELECT
	conference_id,
	kind,
	at::date AS day,
	extract(hour FROM at)::int AS hour,
	count(*)::int AS messages
FROM local
GROUP BY 1, 2, 3, 4
WITH DATA;--> statement-breakpoint
CREATE UNIQUE INDEX "statistics_message_times_key"
	ON "statistics_message_times" ("conference_id", "kind", "day", "hour");--> statement-breakpoint

-- The seated participants (a role, released), grouped by the kinds of chat they wrote in at
-- least once: how many of them reach for the messages at all.
CREATE MATERIALIZED VIEW "statistics_message_reach" AS
WITH seated AS (
	SELECT cp.id AS participant_id, cp.conference_id
	FROM delegation_member dm
	JOIN delegation d ON d.id = dm.delegation_id
	JOIN conference_participant cp ON cp.id = dm.conference_participant_id
	JOIN conference conf ON conf.id = cp.conference_id
	WHERE d.assigned_role_id IS NOT NULL AND conf.assignment_released
	UNION ALL
	SELECT cp.id, cp.conference_id
	FROM single_participant sp
	JOIN conference_participant cp ON cp.id = sp.conference_participant_id
	JOIN conference conf ON conf.id = cp.conference_id
	WHERE sp.assigned_role_id IS NOT NULL AND conf.assignment_released
),
wrote AS (
	SELECT
		m.author_participant_id AS participant_id,
		bool_or(c.kind = 'TEAM') AS team,
		bool_or(c.kind = 'DIRECT') AS direct,
		bool_or(c.kind = 'DELEGATION') AS delegation_group,
		bool_or(c.kind = 'COMMITTEE') AS committee_group,
		bool_or(c.kind = 'ROLE') AS role_group
	FROM chat_message m
	JOIN chat c ON c.id = m.chat_id
	WHERE NOT m.from_team AND m.author_participant_id IS NOT NULL
	GROUP BY 1
)
SELECT
	s.conference_id,
	coalesce(w.team, false) AS wrote_team,
	coalesce(w.direct, false) AS wrote_direct,
	coalesce(w.delegation_group, false) AS wrote_delegation_group,
	coalesce(w.committee_group, false) AS wrote_committee_group,
	coalesce(w.role_group, false) AS wrote_role_group,
	count(*)::int AS participants
FROM seated s
LEFT JOIN wrote w ON w.participant_id = s.participant_id
GROUP BY 1, 2, 3, 4, 5, 6
WITH DATA;--> statement-breakpoint
CREATE UNIQUE INDEX "statistics_message_reach_key" ON "statistics_message_reach" (
	"conference_id",
	"wrote_team",
	"wrote_direct",
	"wrote_delegation_group",
	"wrote_committee_group",
	"wrote_role_group"
);--> statement-breakpoint

-- How the team inboxes answer, one row per conference with team chats. A question is a
-- participant's message that opens the chat or follows a team message; it is answered by the
-- team's next message (in the order of time, then id). `waiting` counts the chats whose last message is the participant's and
-- that are not archived.
CREATE MATERIALIZED VIEW "statistics_message_responses" AS
WITH ordered AS (
	SELECT
		m.id,
		m.chat_id,
		c.conference_id,
		m.created_at,
		m.from_team,
		lag(m.from_team) OVER (PARTITION BY m.chat_id ORDER BY m.created_at, m.id) AS previous_from_team
	FROM chat_message m
	JOIN chat c ON c.id = m.chat_id
	WHERE c.kind = 'TEAM'
),
questions AS (
	SELECT
		q.conference_id,
		extract(epoch FROM (
			SELECT min(r.created_at)
			FROM chat_message r
			WHERE r.chat_id = q.chat_id AND r.from_team
				-- after the question in the chat's order, ties on the time broken by id as above
				AND (r.created_at, r.id) > (q.created_at, q.id)
		) - q.created_at) AS seconds
	FROM ordered q
	WHERE NOT q.from_team AND (q.previous_from_team IS NULL OR q.previous_from_team)
),
answers AS (
	SELECT
		conference_id,
		count(seconds)::int AS answered,
		(count(*) - count(seconds))::int AS unanswered,
		percentile_cont(0.5) WITHIN GROUP (ORDER BY seconds) AS median_seconds
	FROM questions
	GROUP BY 1
),
chats AS (
	SELECT
		c.conference_id,
		count(*) FILTER (WHERE NOT last.from_team AND c.team_archived_at IS NULL)::int AS waiting,
		count(*) FILTER (WHERE c.team_archived_at IS NOT NULL)::int AS archived
	FROM chat c
	JOIN LATERAL (
		SELECT m.from_team
		FROM chat_message m
		WHERE m.chat_id = c.id
		ORDER BY m.created_at DESC, m.id DESC
		LIMIT 1
	) last ON true
	WHERE c.kind = 'TEAM'
	GROUP BY 1
)
SELECT
	chats.conference_id,
	coalesce(answers.answered, 0) AS answered,
	coalesce(answers.unanswered, 0) AS unanswered,
	answers.median_seconds,
	chats.waiting,
	chats.archived
FROM chats
LEFT JOIN answers ON answers.conference_id = chats.conference_id
WITH DATA;--> statement-breakpoint
CREATE UNIQUE INDEX "statistics_message_responses_key"
	ON "statistics_message_responses" ("conference_id");--> statement-breakpoint

-- Participants' direct messages from the writer's seat to the reader's: a committee, a custom
-- role (single participants) or OTHER (a seat without a committee, or no seat any more). Seats
-- are the current ones.
CREATE MATERIALIZED VIEW "statistics_message_network" AS
WITH seats AS (
	SELECT
		dm.conference_participant_id AS participant_id,
		CASE WHEN dm.assigned_committee_id IS NULL THEN 'OTHER' ELSE 'COMMITTEE' END AS node_kind,
		dm.assigned_committee_id AS node_id
	FROM delegation_member dm
	JOIN delegation d ON d.id = dm.delegation_id
	WHERE d.assigned_role_id IS NOT NULL
	UNION ALL
	SELECT sp.conference_participant_id, 'ROLE', sp.assigned_role_id
	FROM single_participant sp
	WHERE sp.assigned_role_id IS NOT NULL
)
SELECT
	c.conference_id,
	coalesce(f.node_kind, 'OTHER') AS from_kind,
	f.node_id AS from_id,
	coalesce(t.node_kind, 'OTHER') AS to_kind,
	t.node_id AS to_id,
	count(*)::int AS messages
FROM chat_message m
JOIN chat c ON c.id = m.chat_id
LEFT JOIN seats f ON f.participant_id = m.author_participant_id
LEFT JOIN seats t ON t.participant_id = CASE
	WHEN c.participant_id = m.author_participant_id THEN c.other_participant_id
	ELSE c.participant_id
END
WHERE c.kind = 'DIRECT' AND NOT m.from_team AND m.author_participant_id IS NOT NULL
GROUP BY 1, 2, 3, 4, 5
WITH DATA;--> statement-breakpoint
CREATE UNIQUE INDEX "statistics_message_network_key" ON "statistics_message_network" (
	"conference_id", "from_kind", "from_id", "to_kind", "to_id"
) NULLS NOT DISTINCT;
