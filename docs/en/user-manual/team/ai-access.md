---
title: AI access
description: Letting AI assistants work with a conference without personal data ever reaching them
---

# AI access

AI assistants such as Claude or ChatGPT get used anyway. So that nobody has to download participant lists and paste them into a chat, an assistant can connect to DELEGATOR directly. It then works with your account and may do exactly what you may. DELEGATOR keeps personal data from it; only the text of paper reviews can still contain names, see [What an assistant sees](#what-an-assistant-sees).

There are two pages for this:

- **AI access** under **My Account**: for every team member of any conference and for system administrators. There you connect your assistant and see which conferences it can work in and what it did.
- **AI log** in the team area (group **Maintenance**): only for **Project Management** and system administrators. It lists what every assistant did in the conference.

## Switching it on {#switching-on}

AI access starts switched off for every conference. Project Management switches it on on the **AI log** page, with **Allow AI assistants for this conference**, or on their **AI access** page, with the switch next to the conference. The switch takes effect right away, without saving. While it is off, no assistant sees anything of this conference, whoever connects it. Once you switch it off, DELEGATOR refuses every call about this conference from then on.

Once it is on, every member of the team may connect. The assistant acts with the roles of the person who connected it: someone who only holds Participant Care can do through the assistant only what Participant Care may (see [Who can do what](./overview#team-roles)). System administrators count as holding every team role in every conference that is switched on, even when they are not on its team. Their assistant reaches no further than the conferences that are switched on.

## Connecting an assistant {#connecting}

Open **My Account** and the **AI access** tab there. Everyone on the team of at least one conference and every system administrator sees the tab. On the **AI log**, **Go to my AI access** leads there.

**Connect** shows the address of the MCP server. It is the same for every conference. Add it in your AI app as an MCP server (in Claude, for example, as a custom connector) and sign in with your DELEGATOR account in the window that follows. An assistant can then work with every conference that is switched on and whose team you are on. Ask it first which ones those are and which roles you hold there.

Below, **How to connect your AI app** has a guide for the common apps: the chat apps Claude, ChatGPT and Le Chat, the coding tools Claude Code, Codex, Gemini CLI, VS Code (GitHub Copilot) and Cursor, and under **Other app** a general one for all the rest. Pick your app and follow the steps. Commands and configurations that need the address already contain it. The button beside one copies the whole command or configuration, not just the address.

If the page says instead that no MCP server is set up yet, the server is missing its configuration. Contact the administrators.

**Where your assistant can work** lists every conference whose team you are on, newest first, with your roles there and whether your assistant reaches it right now (**Reachable**) or not (**Switched off**). Only whoever holds Project Management there can change the switch next to it. System administrators see every conference here and can flip every switch.

**What your assistant did**, once opened, lists all calls of your assistant in all conferences, the latest first and a page at a time, with **Conference**, **Tool**, **Outcome** and **Details**. You do not see anybody else's calls there.

## What an assistant sees {#what-an-assistant-sees}

An assistant reads the conference, committees, roles, delegations, applications, payment and document statuses, surveys, the schedule, papers and resolutions. It sees people only as ids with their status, roles and seats, whether they are minors, their school, city, region and country.

Everything else about people arrives as `[redacted]`:

- names, email addresses, phone numbers and addresses
- birthday, gender, pronouns and diet
- emergency contacts, access codes such as entry and connection codes, and invitation links
- every free text by or about people, such as care notes, motivation texts, sighting notes and comments on papers

Reviews of papers are the one exception: an assistant reads their text, but DELEGATOR first tries to replace the name the reviewer greets or signs with by `[redacted]`. This works on free text and so is not guaranteed. That covers the reviewer's name as stored in their profile, also with typos, other umlaut spellings, initials and middle names, and the name the review was published under. Other names in a review, such as the delegates' or a colleague's, are not recognised and stay in the text. Where DELEGATOR cannot mask a review with confidence, for example because the reviewer has no name stored, the assistant gets no text for it.

When an assistant counts people by gender or diet, it leaves out groups of fewer than five and writes `<5` there. It counts these two only alone or with each other, never together with a status, school, city, country, committee or role, since it knows those for every person.

An assistant cannot filter, sort or search by redacted details either. A question like "Who is called Miller?" is refused by DELEGATOR before it runs.

:::tip Working with ids
An assistant knows people only as ids and cannot tell you who is meant. Ask it for the links: for every person, application or paper it names, it gives you a link that opens it in DELEGATOR (a person's card, the application in the sighting, the paper in the paper hub). What the link shows is decided by your own roles, as always.
:::

## What an assistant can do {#what-an-assistant-can-do}

For common questions an assistant has tools of its own: what waits for you on the pages you may open, as the team's overview shows it (without the messages), an overview of the participants with their paperwork, counts by up to three attributes, the figures of the **Statistics** page (small groups by gender or diet read `<5` there too), an overview of the assignment with seats, holders, the size of the draft and warnings, the papers waiting for a review, the longest waiting first, with its own review drafts and earlier reviews marked, a paper's versions with what each review said, and, for whoever reviews papers or keeps the guide, a topic with its **points for discussion** and its published committee text from the guide. Beyond that it can ask any read query the team area's pages use.

It can change much of what the team's pages change, with one tool for each action:

- committees, agenda items with their points for discussion, roles and seat planning
- the [assignment](./assignment#draft-apply-release) in the draft: sighting (stars, flag, **Must get a seat**, disqualifying, priority), weighting, planning roles, splitting delegations, converting single participants, assigning automatically, resetting and discarding the draft
- the committees and seats of individual delegates
- the schedule with its days, tracks, entries and places
- surveys and their options
- [announcements](./communication#announcements): writing, changing, duplicating, publishing, taking back and mailing again. Creating and duplicating drafts needs no confirmation. Changing, publishing, taking back and mailing again go through a preview first. Deleting stays in the team area.
- participant statuses, their school, payments and waiting list entries
- decisions about possible duplicate accounts
- the conference's settings
- the tables' shared views

An assistant filters, sorts and groups a view only by columns without personal data, and saves no personal views. An assistant does not write notes or other texts about people. Those stay in the team area. It cannot apply or release the assignment, that only happens on the [Assignment](./assignment#finish-and-release) page.

### Review drafts {#review-drafts}

Whoever reviews papers can have the assistant prepare a review. For a revised paper it can read the earlier reviews, to check whether the new version answers what was asked for. The assistant writes a [review draft](./paper-hub#review-drafts) for that: the text with quotes from the paper and the proposed status. It answers with a link to the paper and names the quotes that do not stand word for word in the paper. The assistant can read your drafts, including what you changed in DELEGATOR. Only you can submit it, in the Paper Hub. The assistant cannot submit a review or change a status. Once you edited the draft in DELEGATOR, DELEGATOR refuses when the assistant wants to replace or delete it, until you tell it your changes may go. If someone else is already working on a review of the paper, the assistant learns since when (without a name) and only writes a draft once you agree. Others on the team only see [that you are working on a review](./paper-hub#reviews-in-progress), never whether an assistant wrote the draft.

### Snippets {#review-snippets}

An assistant reads your [snippets](./paper-hub#snippets-for-assistants), but only those you allowed for it, and only in conferences where you review papers. That way it can use your closing and your standard paragraphs in your own words when it prepares a review; it fills in placeholders for the paper or asks. When you ask, it saves new snippets or changes allowed ones. What it saves, it can read. It cannot delete a snippet, and only you decide in DELEGATOR whether a snippet is allowed.

### This manual {#manual}

An assistant can search this manual and read its pages, in German or English. Ask it how something works in DELEGATOR, where a setting is or who may do what: it looks the answer up here and gives you links to the sections it read. For what it cannot do itself, it tells you which page of the team area to open, links it for the conference you are working in, and says whether your roles let you open it.

### Paper correction guide {#paper-correction-skill}

The server also hands the assistant DMUN's guide for correcting papers (the **papierkorrektur** skill): how to find the next paper, how to read the committee text and points for discussion from the guide in DELEGATOR, the correction guidelines and a template for the feedback. When you ask for a paper to be corrected, the assistant offers to follow it. Claude loads it by itself; other assistants read it through a tool of their own. The guide is maintained in its own repository. DELEGATOR keeps a copy for an hour; the first assistant request after that still gets the old copy and makes DELEGATOR read the guide again. Once that read has succeeded, later requests get the change; until then, or if it fails, they keep getting the old copy.

:::warning Preview first, then run
An assistant does not run right away what reaches people outside the team. That covers the conference stage, the calendar for participants, messages between delegations, unlocking payments, postal registration or paper submission, participant statuses such as payment, documents and attendance, the status of payments, setting everybody's attendance at once, and distributing a survey. Without an explicit confirmation in the call DELEGATOR changes nothing and only answers with a preview. The assistant sets that confirmation itself, so whether it asks you first is up to the assistant. A good one does. Only confirm what you would do yourself.
:::

## The log {#the-log}

On the **AI log** page, **Log** lists every call an assistant made about this conference, the latest first and a page at a time: **Time**, **Person**, **Tool**, **Outcome** (**Done**, **Refused** or **Error**) and **Details** with what the call passed. New calls show up without reloading. A preview is listed too, as **Done**.

**Refused** means DELEGATOR declined the call, for example because the assistant tried to filter by redacted details, an input was invalid or the person's roles were not enough. **Error** means something unexpected went wrong. Questions about no conference, such as which conferences are reachable or searches in this manual, are not in the log. A question about where something is done is logged when it names the conference. When someone who is neither on the team nor a system administrator, or anyone while the switch is off, tries to reach the conference, DELEGATOR refuses without an entry here.
