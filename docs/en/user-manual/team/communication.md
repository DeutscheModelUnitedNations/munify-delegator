---
title: Communication
description: Announcements, messages, emails, calendar and surveys of a conference
---

# Communication

This page shows how a conference's team reaches participants: with announcements on the dashboard, with chats, with automatic emails, with the schedule and with surveys. Their pages are in the team area, in the **Communication** group. How to find your way around the team area is under [The team area](./overview#the-team-area).

| Page                | Who opens it                                                   |
| ------------------- | -------------------------------------------------------------- |
| **Announcements**   | **Project Management**, **Participant Care**, **Content Lead** |
| **Guide**           | **Project Management**, **Content Lead**                       |
| **Messages**        | Every team member. The page only shows the inboxes you answer. |
| **Emails**          | **Project Management**, **Participant Care**                   |
| **Calendar**        | **Project Management**, **Participant Care**                   |
| **Surveys / Polls** | **Project Management**, **Participant Care**                   |

System administrators open every page.

## Announcements {#announcements}

Under **Announcements** you write what participants and the team should know. Each announcement has its own audience, starts as a draft and only goes out when you publish it. How participants see it is under [Conference information](../participant/dashboard#conference-information).

### Writing an announcement

**New announcement** opens the editor. You write the content at the top left, and beside it under **Preview** you see the announcement the way readers get it. Audience and settings come below.

- **Title** (120 characters at most) and **Text** (10,000 characters at most) are required. The text understands Markdown.
- **Signature (optional)** goes below the text, for example "Your participant care team".
- **Audience**: at least one group, see below.
- **Importance**: **Normal**, **Important** or **Urgent**. An urgent announcement also shows as a bar on every page of the conference for as long as it is unread.
- **Pin to the top**: pinned announcements stay on top for everyone.
- **Notify the audience by mail**: the audience gets an email, see below. With **Include the text in the mail** it holds the full text; when that is off, it names only the title.
- **Visible until (optional)**: after that the announcement disappears on its own and shows as **Expired** in the list.
- **Attachments**: up to five files, PDF or image, 10 MB each at most.

You enter times in the conference's time zone. **Save as draft** creates the announcement. Nobody sees it yet except the people who may open this page.

### The audience

Under **Audience** you search for groups and add them, or add the usual ones with one click on a suggestion below the search. Whoever is in at least one of them sees the announcement. Picked groups carry a check mark in the search; another click, the cross on the chip or **Remove all** takes them out again. The search finds:

- **Groups**: **All participants**, **Delegates**, **Single participants**, **Supervisors**, **Applicants without a seat**, **Seated participants**, **Waiting list**, **Payment open**, **Paperwork open**, **Minors** and **Adults**.
- **Committees** and **Roles**: everybody seated in that committee or holding that role.
- **Survey answers**: everybody who picked that answer in a survey.
- **Team**: the **Whole team** or everybody with one team role. You reach the team only here, never through the other groups.

What a picked group already holds in full is greyed out in the search: **All participants** holds **Seated participants**, every committee, every role, **Payment open** and **Paperwork open**, **Delegates** every committee, the **Whole team** every team role. Pick such a group later and the ones it holds drop out.

**All participants** are everybody registered and the waiting list while people register. From the preparation stage on, with the assignment released, they are only those with a seat and their supervisors. Whoever got no seat or is still waiting is then reached through **Applicants without a seat** and **Waiting list**. Minors and adults are counted on the first day of the conference. Somebody without a birthday on record is in neither group.

Below the selection you see how many people the audience reaches right now, split into delegates, single participants, supervisors, waiting list and team. The number follows the registrations. Whoever joins the audience later sees the announcement from then on too.

:::note Committees, roles and seats
**Committee**, **Role**, **Seated participants**, **Payment open** and **Paperwork open** apply to participants only once the assignment is [released](./assignment#finish-and-release). Until then every applicant counts among **Applicants without a seat**. That way an announcement never tells anybody their seat early. Supervisors count as **Seated participants** when they come along themselves and someone they supervise holds a seat.
:::

### Publishing

**Publish …** opens **Publish announcement**. It says how many people the announcement reaches right now and whether an email is sent. If nobody is in the audience the dialog warns you, but it does not stop the publication.

1. Under **When?** choose **Publish now** or **At a later time** with a date and time in the conference's time zone.
2. Confirm with **Publish now** or **Schedule publication**.

Published right away, the announcement appears on the audience's dashboards at once. A scheduled one stays in the list as **Scheduled** until its time and then appears on its own.

### The list

The list shows every announcement with its state (**Draft**, **Scheduled**, **Published**, **Expired** or **Archived**), its audience, who wrote and published it, and how many of its audience have read it, as a bar. Above the list a button per state narrows the list to it. A click on an announcement opens it for editing. **Publish** sits right on it, everything else behind the three dots next to it:

- **Edit**: if you change the title or text of a published announcement, readers see "updated on" with the date. A new audience applies at once.
- **Take back**: the announcement disappears for everyone and becomes a draft again. This works for a scheduled one too.
- **Notify again** (only for a published announcement with email): after a confirmation the email goes once more, as it reads now, to everybody in the audience at this moment. It is meant for cases such as a correction.
- **Test mail to me**: the email goes to you alone, the way the audience would get it, whatever the announcement's state and whether it notifies by mail.
- **Duplicate**: a copy with audience and attachments is created as a draft, without **Visible until**.
- **Archive**: the announcement disappears for everyone. **Publish …** brings an archived one back.
- **Delete**: after a confirmation the announcement is gone for good.

### The announcement's email

When **Notify the audience by mail** is on, the next automatic run after publication sends an email to everybody in the audience at that time, for a scheduled announcement at its time. The email holds the title, the full text, the names of the attachments and a link to the announcements; without **Include the text in the mail** only the title and the link. It is owed for 24 hours. Whoever joins the audience after that only finds the announcement on the dashboard.

This email needs no switch on the [Emails](#emails) page: the decision is made on the announcement. Its row there carries **Decided per announcement**, and you change its text there like any other.

:::warning Emails cannot be recalled
An email that went out stays with its recipients, even if you edit, take back or delete the announcement afterwards. Check the text and the audience first, ideally with **Test mail to me**. Whoever already got the email does not get it again when you take the announcement back and publish it once more. That is what **Notify again** is for.
:::

## Preparation guide {#guide}

The guide prepares participants for the conference inside the app: pages as on the old guide.dmun.de, with a navigation per conference. The page **Guide** is opened by **Project Management** and **Content Lead**. It has three tabs: **Structure**, **Visibility** and **Committees**.

### Structure {#guide-structure}

On the left is the guide as a tree, the way participants see it: the sections with their pages and, dashed, the **committee template**. A dot shows each page's state: green published, orange changed since publishing, empty never published. A click opens the page in the editor beside the tree.

- **Arranging:** drag entries and sections into place, also between sections and into the committee template. The **…** menu of every row does the same without a mouse (up, down, move to).
- **Adding:** **+ Add page** at the end of a section searches all pages or creates a new one. Pages that reach this conference but stand in no section are collected under **Not in the guide** at the bottom of the tree.
- **Sections:** a section's **…** menu renames it and sets who sees it.

The navigation saves itself as a draft while you change it. If someone else changed it meanwhile (another tab, another person, an AI assistant), DELEGATOR saves nothing until you choose: **Load the stored one** takes over what is stored, **Keep mine** overwrites it with yours. **Publish changes** at the bottom of the tree shows everything participants don't see yet: the pages the guide uses that are new or changed, and the navigation itself. You pick and publish everything in one step; pages first, then the navigation.

With no page open, the structure tab shows the guide's settings and the earlier versions of the navigation.

### Pages and their scope

A page is written once and can be shared:

| Scope                    | Reaches                                                    |
| ------------------------ | ---------------------------------------------------------- |
| **Everywhere**           | Every conference of a series, every year (e.g. the UN ABC) |
| **Year**                 | Every conference of a series starting in that year         |
| **Series**               | Every conference of the series (e.g. MUN-SH), every year   |
| **This conference only** | Only here (e.g. the organisational pages)                  |

Shared pages reach only conferences that belong to a **conference series**. Project management sets the series in the guide's settings; system admins keep the series in the account menu under **Conference series**. A shared page may be edited by the guide team of every conference it reaches.

Every committee and every topic has a page of its own. They belong to the conference and fill the committee template.

### The editor {#guide-editor}

The editor shows the page as it looks. The toolbar has headings, lists, quotes, links, images and downloads, callouts, toggles, buttons and videos. With the cursor in a callout, the toolbar picks its icon (a search over all Phosphor icons) and its colour. Placeholders put in the name of the conference, of the committee or the list of topics when read; the latter two only in pages of the committee template. `{{Diskussionspunkte}}` puts a topic's **points for discussion** onto its page as a highlighted box.

Beside the text are the page's settings: its scope, **In the guide** (which sections it stands in, under which title and for whom) and its versions.

Changes are a draft until you choose **Publish**. Before that the app shows which conferences the page reaches afterwards and which it no longer reaches. Every publish stays as a version; **Restore** copies it back into the draft. Publishing a topic's page renders the **committee text** as a PDF in the conference's design, with its logo and the topic as title, which participants download on the page.

On a topic's page you also keep its **points for discussion** on the right: what papers on this topic should answer. They belong to the topic, not the page, and are the same as under [Committees and agenda items](./configuration#committees-and-seats). **Save** makes them apply at once, without publishing, to papers, reviews and the page. There they show as a highlighted box where `{{Diskussionspunkte}}` stands, else right below the title, and in the table of contents. The committee text takes them on the page's next publish. The **Preview** shows them already.

### Visibility {#guide-visibility}

Every section and entry has an audience: everyone, delegates, non-state actors, single custom roles (e.g. press or ICJ) or supervisors. The committee template shows to the delegates of each committee only. Supervisors and the team see everything.

Non-state actors, custom roles and supervisors often prepare all topics without a committee of their own. That is what the **topic overview** is for (add it at the bottom of the tree): one section with each committee's page and its topics beneath, without the delegate-only pages. It fills itself from the committees. **Who sees the topic overview?** in its menu (or **Visibility** in its row under **Visibility**) picks non-state actors, single custom roles and supervisors. Delegates never see it; supervisors keep the committee sections and get the overview only when you pick them. **Rename** changes its title, and it moves like any section.

Under **Visibility** you pick a group at the top; on the left is exactly their navigation as the draft makes it. The table beside it sets every section against every group: all of it, some entries, their own committee only or nothing; the legend below explains the icons. **Visibility** in a row changes who sees the section.

### Committees {#guide-committees}

Under **Committees** every step of the committee template is a row and every committee a column. Shared pages span all columns; the committees' and their topics' pages have a cell each with their state. **Create** adds a missing page; above each column is how many of the committee's pages are published. **Only open items** hides finished rows.

### Opening it

Participants read the guide once the **Guide published** switch is on and their roles are released. Until then the dashboard keeps linking the external guide from the settings. The switch sits in the guide and, as the **Preparation guide** card, in the [settings](./configuration#features); both are the same setting.

### AI assistants

With AI access switched on, assistants read pages as Markdown, write drafts, publish after a preview and take over images and PDFs from guide.dmun.de. That is how the old guide moves in.

## Messages {#messages}

With messages, participants and the team write to each other in the app. How this looks for participants is under [Messages](../participant/dashboard#messages).

### Switching them on

Participants always reach the team and their own delegation, from their registration on. You only switch on the chats between participants of different delegations: in the settings, in the **Status & Features** tab, switch on **Messages between delegations** and save as described under [Saving with a preview](./configuration#saving). Even then these chats only open once the assignment is released. If you switch them off again, the direct chats stay readable, but nobody can write in them any more. The **Messages** page then says so.

Delegates and single participants can write. Supervisors do not take part in the chats.

### Inboxes and functions

The team answers from inboxes it shares. Everyone answering an inbox reads along and can reply. Participants see a reply with the function and the name of the person who wrote it.

| Inbox                     | Who answers it                                                          |
| ------------------------- | ----------------------------------------------------------------------- |
| **Participant care**      | everybody with the role **Participant Care** or **Project Management**  |
| **Chairs**                | whoever holds the chair function in a committee, one per committee      |
| **Committee consultants** | whoever holds the consultant function in a committee, one per committee |
| **Trusted persons**       | all trusted persons of the conference together                          |
| **To me personally**      | one single trusted person                                               |
| **Support: …**            | whoever supports a custom role (the press, say), one per role           |

**Project Management** and **Team Coordinator** hand out functions on the [Team Management](./overview#team-management) page. The gavel icon **Functions** in a person's row opens **Functions of …**: there you tick **Chairs** and **Committee consultants** per committee, under **Support of custom roles** the **Support** of each custom role, or make the person a **Trusted person** of the whole conference. Whoever gets a new function receives the [overview of their notifications](#notifications-kickoff). Whoever answers no inbox only sees a hint about this on the **Messages** page.

:::note Trusted persons
Participants write to the trusted persons all together or to one of them by name. All trusted persons read the shared chat, only the person addressed reads a personal one. Nobody else reads along, not participant care, not project management and not system administrators. The one exception is [impersonation](./overview#impersonation): whoever acts as a participant sees that person's chats as they do, those with the trusted persons included. Trusted persons see participants by their role only, never by name. These chats cannot be reported.
:::

### Committee and role groups {#groups}

Every committee and every custom role has a group. A committee's group holds everybody seated there, with the committee's **Chairs** and **Committee consultants**. A custom role's group holds everybody with that role and whoever supports it. The groups exist by themselves, there is nothing to create.

You open the groups to participants in the settings, tab **Status & features**, with **Committee and role groups**. Participants see their group once the assignment is released as well. The team writes in its groups at any time, before that too, so you can prepare a welcome. While the groups are closed, the **Messages** page says so.

In a group you write as yourself, not from an inbox: participants see your name, and each other by role only. Everybody reads for themselves, the team too. Here, too, opening is not reading: at the end of the group you mark it with **Mark as read**, all your groups at once with the double check above the list. **Groups** above the list narrows it to your groups. A group without a message yet you open with **Write in the group**. In a group's menu you mute it for yourself: it then counts nothing unread and sends you no email. Participants report a group like a direct chat. Participant care reads a group only while a report is open.

### Who can write to whom

| Who                               | To whom                                                                                                                                                                             | From when                                                                        |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Delegates and single participants | **Participant care** and the trusted persons                                                                                                                                        | from the registration on                                                         |
| Delegates and single participants | **Chairs** and **Committee consultants** of their committee. Whoever sits without a committee, such as a non-state actor or a single participant, reaches those of every committee. | as soon as the assignment is released                                            |
| Seated participants               | other seated participants, in a direct chat                                                                                                                                         | as soon as the assignment is released and **Messages between delegations** is on |
| Members of a delegation           | their delegation's group                                                                                                                                                            | from the registration on, until the delegation is left without a role            |
| Seated participants               | the group of their committee or custom role                                                                                                                                         | as soon as the assignment is released and **Committee and role groups** is on    |
| Single participants               | the **Support** of their custom role                                                                                                                                                | as soon as the assignment is released                                            |
| The team, from an inbox           | every seated person the inbox reaches                                                                                                                                               | as soon as the assignment is released                                            |

In direct chats and delegation groups, participants see each other by role only. The team does not read these chats, except after a report. When a person loses their seat, nobody can write in their direct chats any more.

Before their first message, participants agree to the **Terms of the message service**. They cover respectful conduct, explain who reads along and apply once per account. Participants confirm every point on its own and then two statements, one of them that misuse can lead to exclusion from the conference. The team writes without agreeing.

### Replying and new chats

**Messages** in the navigation carries a red dot while something is unread. The page shows the chats of all your inboxes in one list, each chat with its inbox. If you answer several, a button per inbox above the list, with its number of unread messages, narrows the list to it, a second click lifts that again.

The chats are on the left and the open chat on the right. The bell above the list leads to your notifications.

**Read is what you mark as read.** Opening a chat changes nothing: it stays unread for the inbox until somebody says at the end of the chat where it stands. That holds for system administrators too, who can look into every inbox. So no message gets lost because somebody only had a quick look. At the end of every chat you choose:

- **Seen**: you have read the message, an answer is still to come.
- **We're on it**: you are working on it, this may take a while.
- **Done**: nothing is left to do, no answer is needed.

An answer from the inbox counts as **Answered**. What you choose holds for everybody in the inbox. Below the buttons it says who set the status and when. If a new message comes after that, the chat is unread again and it says **Something new has come since.** Participants see below their message that the team has seen it or is on it, but not who. Once a chat is done or answered, its end suggests putting it into the archive.

In the list, chats that are **Seen** or **In progress** carry that label until somebody finishes them. Above the list, **All**, **Open** or **In progress** narrows it by status: **Open** are chats with something unread and all that nobody has finished or answered yet. With the envelope at the top of a chat you mark it unread again, with **Unread from here** on a message from that message on. That also takes its status back.

You put a settled chat away with **Archive** at the top of the chat. That also marks it as done. It leaves the list for everybody who answers the inbox. The next message brings it back by itself. The button **Archive** above the list shows the archived chats. There you take a chat out again by hand with **Take out of the archive**. Participants are not told that their chat is archived.

You see participants in the list by their role. Participant care also sees the name in the chat and opens the [user card](./participants#user-card) from there. Whoever answers a committee inbox only sees the role.

You start a new chat with **New message** once the assignment is released. You search for the person by country, committee or role. If several of your inboxes reach them, the app asks which one you write from.

### From the paper hub

In the [paper hub](./paper-hub) you write to the author of a paper directly. The button **Write to delegate** is on the paper and in the paper lists. It opens the person's chat with an inbox you answer that reaches them. If there are several, you pick one. Your next message links to the paper.

### Reports and suspensions

Participants can report a direct chat or their delegation group. Chats with the team cannot be reported. Participant care and project management find reported chats under **Reports** in the navigation. While a report waits, a red notice above the chat list points there too:

1. The open cases are on the left, the oldest first. Several reports of one chat are one case.
2. Pick a case and you read the chat with names in the middle. Each report stands in the chat where it was filed, with its reason, who reported and when. You cannot write in this chat. The other person is not told who reported.
3. On the right is the **Case file** with the **People involved**, for a delegation group all its members. For each person you see earlier settled reports about their chats, write to them or open their [user card](./participants#user-card).
4. **Suspend from chats** takes a person out of every chat with other participants of this conference. They still reach the team and the team still reaches them. **Lift suspension** undoes it.
5. Hide offensive messages while the case is open (see below).
6. Write down under **Internal note** what was discussed and decided, and close all reports of the chat at once with **Settle**. After that the chat is private again and participant care no longer reads it. A suspension stays until you lift it.

Settled reports are folded away with their note under **Resolved reports**. Only the team reads the note.

### Hiding messages {#hide-messages}

You hide offensive content from everybody in the chat. Nothing is deleted: the text stays as evidence.

- Next to every message a participant wrote in the reported chat there is an eye. It hides that one message.
- **Hide all messages** at a person in the case file hides everything they wrote into this chat so far. What they write afterwards stays visible. To stop them writing, suspend them from chats.
- Give a **Reason** every time. Only the team reads it.

Hiding is final and cannot be undone. Everybody in the chat, the author included, only sees a notice that participant care hid the message. They are not told who hid it or why, and nobody is notified.

Participant care keeps reading the text: in the open case with a red border, the reason, who hid it and when, and after settling with the report under **Resolved reports**. It stays there for as long as the chat exists, even once the chat is private again. Messages in chats with the team cannot be hidden.

### Notifications {#notifications}

When a message waits in one of your inboxes, DELEGATOR tells you in two ways:

- **Slack:** as a direct message in the conference's Slack workspace. You get one message per inbox. The next one follows only after somebody has read the inbox and something new arrives.
- **Email:** This email, **Unread messages**, is one of the automatic emails and, like them, is off at first. Switch it to automatic on the [Emails](#emails) page. No further one follows until you read.

Both only come once the message has stayed unread as long as you set under **Notify after**, a quarter of an hour at first. If you read it before, nothing comes.

Participant care and project management also hear in both ways when a chat is reported, right away. The email for that is called **Reported chat** and is switched on on the [Emails](#emails) page as well.

A notification only names the inbox and leads into the app. The text of a message and who wrote it are never in an email or in Slack.

You hear of submitted papers right away when you follow their agenda item (see [Following agenda items](#follow-agenda-items) and [Who hears of new papers](./paper-hub#committee-notification)). Your committees' papers are in your [summary](#notifications) as well. Its email is **Paper submitted in a committee** and has no switch on the [Emails](#emails) page.

**Setting it up for yourself:** In the menu behind the person icon at the top right, open **My Account** and there the **Notifications** tab. The tab is there once you are on a team. The page shows every conference whose team you are on, with one line per topic: each inbox you answer, each group you are in, for each committee **Papers, chairs** or **Papers, committee consultants** when your team role may read papers (these lines only have the summary switch), for participant care **Reported chats**, and for everybody **Announcements and other mails to the team**. On each line you switch **Email** and **Slack** on or off and choose with **Summary** whether the topic is in your summary. **Problems with my scanner** and **Announcements and other mails to the team** have no summary switch. A switch saves right away and applies only to you. At first everything is on, except that mails to the team come by email only, with Slack off. If you had already switched off **Email about unread messages**, **Email** starts off for the messages. Switch it on on the line where you want it. Slack is on all the same.

**When you are notified:** At the top of the page you set for all your conferences:

- **Notify after**: how long a message or a submitted paper waits before you hear of it by email or on Slack, from **Right away** to 4 hours. If several papers arrive on an agenda item meanwhile, one notification names them all.
- **Pause between notifications**: after a notification about an inbox, a group or an agenda item's papers, the next one about it comes after this pause at the earliest, from **No pause** to 24 hours, even if you read in between.

Reported chats and problems with your scanner always come right away.

**Summary:** Every one, two or three days at a full hour (German time) you get an overview of everything open: unread messages per inbox and group, papers per committee waiting for a review (and how many of them are new since the last summary), and open reported chats. At first it comes daily at 8:00 by email. Under **Comes by** you choose **Email**, **Slack** or both. One summary covers all your conferences; on Slack one message comes per workspace, and what Slack cannot deliver comes by email. When nothing is open, none comes. At the end, a link leads to your notification settings. **Send now** sends it to you right away to try; the next one still comes on time. Problems with your scanner are not in it.

**Mails to the team:** Announcements reaching the team and the welcome mail after joining come by email, on Slack or both, as you set on the line **Announcements and other mails to the team**. One of the two always stays on. If Slack does not reach you, the email comes. If such a mail reaches you on Slack alone, the email log shows it as **Skipped**.

**Setting up Slack:** Project management picks the conference's workspace on the [Emails](#emails) page under **Slack workspace**. The choices are the workspaces the system's administration has added (see [Slack workspaces](./overview#slack-workspaces)). Without a workspace the conference sends no Slack messages.

Slack finds you by the email address of your DELEGATOR account. You do not have to connect anything. The **Notifications** page shows for each conference whether Slack reaches you, and **Send a test message** sends you one to try. If you are signed in to the workspace with another address, Slack does not find you and you only get emails.

To try a notification, click the paper plane next to its email or Slack switch. You get it exactly as it would arrive, in your conference's words and marked as a test, even while the switch is off. For an agenda item you follow the test describes a sample paper on it.

Participants only get the email. They switch it off for themselves below their chats with **Email about unread messages**, and for their groups alone with **Also about groups**.

### Overview of your notifications {#notifications-kickoff}

When somebody gets a function (chair, committee consultant, trusted person or support of a role), DELEGATOR sends them an overview, once per function. It names the function, every topic with how it arrives right now (say “Inbox Chairs SR – Email, Slack and Summary”), how many agenda items they follow, when notifications and the summary come, whether Slack finds them in the conference's workspace, how the Slack app works and where to change all of it. It always goes out by email and, where Slack knows the person, on Slack too in the same words, whatever their own settings. In [Team Management](./overview#team-management) the paper plane in a person's row sends it again; for several people, select them and click **Send the kickoff to …** above the table. You change its text on the [Emails](#emails) page under **Notifications on the team**.

### Following agenda items {#follow-agenda-items}

If your team role may read papers, the **Notifications** page shows under **Follow agenda items**, per conference, every committee with its agenda items, your own committees first. Following one, you hear of every paper submitted there, in committees where you hold no function too, for instance when you help out reviewing. At first you follow none.

For each agenda item you choose **Email**, **Slack** and **Summary** (a new follow starts with email and summary) and one of your **webhooks**. The paper plane next to email and Slack sends you a test. The same delay and pause apply as for messages. Should your team role lose the right to read papers, nothing comes any more.

### Papers you reviewed {#reviewed-papers}

Once you reviewed a paper, you hear when something happens to it, without setting anything up: when the delegation hands in a new version or the team saves one, and when somebody else reviews the paper, with their name (unless anonymous) and verdict, never the text. Versions the delegation only saves do not count, nor anything you change yourself, nor what happened before your first review of the paper. This holds for every paper you reviewed, also after it was accepted, until the conference is over.

Under **Papers you reviewed** on the **Notifications** page you choose **Email**, **Slack**, **Summary** and one of your **webhooks**, once for all conferences. At first email and summary are on. The same delay and pause apply as for messages; what gathers by then comes as one notification per conference. If you already hear of a new version because you follow its agenda item, it does not come again the same way. Each line names the paper's type, agenda item, committee and delegation and leads to it; the button leads to [Papers you reviewed](./paper-hub#reviewed-by-me) in the paper hub. In the summary these papers come under a line of their own, each with a link (the first 20; "and … more" leads to the rest). **Turn on all notifications in every conference** and **Turn off all notifications in every conference** switch this choice too. After your first review, a hint below the success message points this out once.

### Webhooks {#webhooks}

A webhook calls another service about new papers on an agenda item you follow, for example a **Claude Code routine** that reads the papers with the paper review skill and prepares review drafts. It only gets links to the papers, never their text, once per batch. It leaves out papers somebody already has a review draft for, so nothing is reviewed twice. Webhooks are only called in conferences whose project management allows AI assistants.

Under **Webhooks**, **Add webhook** creates one: a name, the **kind**, and address and token. For a **Claude Code routine** these are the fire URL and the token (`sk-ant-oat01-…`) of its API trigger. A **generic webhook** is an https address outside a private network; it receives JSON with conference, agenda item and the links, and the token as bearer token. The token is stored encrypted and never shown again. When changing a webhook, leave it empty to keep it.

The paper plane calls the webhook as a test, without papers; a routine starts a session for it that you can open from the message. If the target refuses a real call because the address or token is wrong, the webhook switches itself off, you get an email and it shows as **Refused** in the list. If the target asks to wait, it is tried again later. The switch on its line turns it back on. Should you no longer be allowed to follow agenda items, your webhooks stay in the list so you can change or delete them.

A routine gets the call's text in `<routine-fire-payload>`, with conference, agenda item and the links. An example of its instructions:

```text
You get new papers from MUNify DELEGATOR in <routine-fire-payload>.
If it is a test, only answer "Test received".
Otherwise: review every linked paper with the papierkorrektur skill
and create a review draft in DELEGATOR for each. Never send a review.
```

## Emails {#emails}

DELEGATOR writes to participants, supervisors and the team at important steps. Which email is owed to whom right now follows from the state of the conference, for example a released assignment or a payment marked as done. It is only sent when you send it or switch its kind to automatic. Each email reaches each person at most once and appears in the log.

### The cards

The **Emails** page shows each kind of email as a row, grouped by topics such as **Application**, **Assignment result**, **Waiting list** or **Reminders**. Each row says when the email is due and counts how many were sent, failed or skipped; the arrow at its end unfolds **To whom** and **Content**. A row with a changed text carries **Own text**. Footer, sending speed and Slack workspace sit beside them under **For all emails**.

### Sending or skipping open emails

When a row shows, say, **3 open**, three people should get this email right now. At the top of the page, **Open emails** sums up every kind with open emails; a click jumps to its row.

- **Send now** sends them in the background, even if the kind is not switched to automatic. A message says how many there are. You can leave the page meanwhile.
- **Skip** asks first and then marks them as skipped. These people will not get the email any more, not automatically either. People who meet the condition later still get it. **Skip all** under **Open emails** does this for every open email at once, after asking.

:::warning Skipping is final
Skipped emails cannot be reopened. If you do need one of them, send it to the person by hand from their [user card](./participants#user-card).
:::

When an email fails, DELEGATOR tries it up to three times. That does not apply to the emails that go out right at an action (**Team invitation** and **Badge found**). If one of those fails, it shows as failed in the [log](#emails).

### Sending automatically

While a kind's switch is on **Automatic**, it goes out on its own regularly; on **By hand** you send it with **Send now**. A new conference sends nothing automatically until you switch it on.

1. Switch the row to **Automatic**.
2. If people already meet the condition, the page asks whether they get the email with the next automatic run (**Send to all 3 automatically**) or only people for whom it happens from then on (**Only future cases**). With **Only future cases**, the emails already due are skipped.

Switches, sending speed, texts and footer save right away. The sending speed saves as soon as you leave the field.

These kinds have no switch. **Announcement** carries **Decided per announcement** and goes out automatically when an announcement notifies by mail. **Team invitation** and **Badge found** carry **Sent by hand** and always go out when someone triggers the action: the invitation when a person without an account is invited in [Team Management](./overview#team-management) and whenever it is sent again, the found badge on every press of **Badge found** in the user card. **Paper submitted in a committee** carries **Sent on submission** and goes out whenever a delegation submits a version of a paper on an agenda item, after the recipients' delay and as one mail for several papers. Chairs and consultants decide for themselves under **Notifications** whether they get it (see [Notifications](#notifications)). **Notifications on the team** carries **Sent on a new function and by hand** (see [Overview of your notifications](#notifications-kickoff)).

### All kinds at a glance

| Email                                      | Who gets it                                                                                           | When it becomes due                                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **Delegation created**                     | the head delegate, with the code to join                                                              | when a delegation is created, while applications are open and the application has not been sent     |
| **Joined a delegation**                    | the person who joined                                                                                 | on joining, under the same conditions                                                               |
| **New member in the delegation**           | every member who was in the delegation before                                                         | on every join, under the same conditions                                                            |
| **Application received**                   | every member of the delegation, or the single participant                                             | when the application is sent, until the assignment is released                                      |
| **Acceptance**                             | delegates and single participants with a role, except those moving up from the waiting list           | when the assignment is released, and for everyone who gets a seat afterwards                        |
| **Rejection**                              | whoever sent an application and got no seat                                                           | when the assignment is released                                                                     |
| **Summary for supervisors**                | supervisors with at least one supervised person who applied                                           | when the assignment is released, once only                                                          |
| **Signed up for the waiting list**         | the person on the waiting list                                                                        | on signing up, as long as they have no seat                                                         |
| **Moved up from the waiting list**         | the person who moved up                                                                               | when the team gives them a seat and the assignment is released                                      |
| **Postal registration unlocked**           | seated people and supervisors coming along whose documents are not complete                           | as soon as **Postal registration** is on, also for everyone who gets a seat later                   |
| **Participation fee unlocked**             | seated people and supervisors coming along whose payment has not arrived                              | as soon as **Payments** is on, also for everyone who gets a seat later                              |
| **Documents received**                     | the person whose documents are complete                                                               | as soon as all documents they need are marked as done                                               |
| **Payment received**                       | the person whose payment arrived                                                                      | as soon as the payment is marked as done                                                            |
| **Problem with documents or payment**      | the person concerned, at most once per document                                                       | as soon as a status is set to "Problem"                                                             |
| **New survey**                             | seated people who have not answered the survey                                                        | as soon as a survey is published, until its deadline                                                |
| **Application not completed**              | people in an application that has not been sent                                                       | from 7 days before the application phase ends, every 3 days until it is sent                        |
| **Postal registration deadline reminder**  | seated people and supervisors coming along whose documents are missing or have a problem              | from 14 days before the postal registration deadline, every 3 days until the documents are complete |
| **Reminder of open documents and payment** | seated people and supervisors coming along with open paperwork or payment, as far as unlocked         | from 21 days before the conference starts, every 3 days until all is done or reported as sent       |
| **Get to know MUNify CHASE**               | everyone seated who is part of CHASE                                                                  | 10 days before the conference starts, only while CHASE is linked                                    |
| **MUNify DELEGATOR on the phone**          | everyone seated and supervisors coming along                                                          | 7 days before the conference starts                                                                 |
| **Reminder of open surveys**               | seated people who have not answered the survey                                                        | from 6 days before a survey's deadline, every 3 days until it is answered                           |
| **Feedback on a paper**                    | whoever wrote the paper, once per review                                                              | as soon as someone from the team gives feedback on the paper                                        |
| **Paper submitted in a committee**         | the committee's chairs and consultants whose team role may read papers, if they switched the email on | after the recipients' delay, for submitted versions on an agenda item, several as one list          |
| **Unread messages**                        | participants and team members with unread messages, unless they switched the email off                | when a message stays unread: 15 minutes for participants, their delay for team members              |
| **Reported chat**                          | participant care, unless the person switched the email off                                            | when somebody reports a chat, while the report is open                                              |
| **Announcement**                           | everybody in the audience at the next automatic run after publication                                 | on publication with email and on **Notify again**, for 24 hours                                     |
| **Badge found**                            | the person the badge belongs to                                                                       | on every press of **Badge found**                                                                   |
| **Certificate available**                  | people marked as attended                                                                             | as soon as the conference is **After the conference** and a certificate template is uploaded        |
| **New person to supervise**                | the supervisor, once per newly connected person                                                       | when someone connects using the supervisor code                                                     |
| **Supervisor connected**                   | the supervised person, once per supervisor                                                            | when someone connects using the supervisor code                                                     |
| **Welcome to the team**                    | whoever joins the team                                                                                | when added with an existing account, or on accepting an invitation                                  |
| **Team invitation**                        | the invited email address                                                                             | when a person without an account is invited, and when the invitation is sent again                  |
| **Notifications on the team**              | the team member given a function, or sent it by the team                                              | on every new function and when sent by hand in Team Management                                      |

**Get to know MUNify CHASE** only shows on the page while a CHASE instance is linked. When a person has several emails of one kind open at once, such as several new supervised people or several open surveys, the sending bundles them into one email that names them all.

### Reminders

Reminders about something still to do (application, fee, postal registration, open documents, surveys) go out every 3 days from their period before a date until it is done or the date comes. A reported transfer or documents posted pause them. If the transfer has not arrived after 7 days, or the post after the days under **Possibly lost after (days)**, they go on. Missed rounds are not made up: if you switch a reminder on later or skip it, the person gets one with the next round, not several. For these reminders, skipping covers only the current round. **Get to know MUNify CHASE** and **MUNify DELEGATOR on the phone** go out once. So nobody gets several at once, at least 2 days pass between two reminders to the same person. A later one waits that long, except on its last day: then it goes out anyway. If a deadline is moved, such as the end of the application phase or of a survey, the reminders start over before the new date.

### Texts and placeholders

**Edit text** opens a kind's **Subject**, **Heading** and **Text**, in one tab per language, since every email goes out in the recipient's language.

- Separate paragraphs with a blank line. The greeting and the button are added automatically.
- **Placeholders** lists the placeholders this kind knows, such as `{name}` or `{conference}`. DELEGATOR fills them in when sending.
- Next to it you see a preview with made-up details, addressed to you.
- **Default text** resets the fields to the default, **Save** stores them for this language.

A field equal to the default is not stored as your own text. That way it follows when the default text is improved.

### Footer

The **Footer of all emails** appears under every email the conference sends, the automatic ones and those to the team, for example a signature or contact details. It too exists per language. `{conference}` stands for the conference's name. Saved empty, it is dropped in that language.

### Sending speed

Many mail services accept only so many emails per second. Under **Sending speed** you set **Emails per second at most**, a whole number from 1 to 1000. **Send now** and the automatic sending keep to it. Empty means **No limit**.

### Log

At the bottom, the **Log** shows all emails of the conference, automatic and sent by hand, with their status, the latest first and a page at a time. Only participant care and project management see the log.

### After team actions

Some actions make emails due: [releasing and applying the assignment](./assignment#finish-and-release), and saving the settings when payments or postal registration are unlocked, the conference changes to **After the conference** or a certificate template is added. The page then asks **Send emails now?** and lists the open kinds. **Send 5 emails now** (with the number of emails) sends them, and with **Later** you find them again on the **Emails** page. Kinds switched to automatic go out with the next run at the latest. Only people who may manage the emails see the question.

Changes to a single person, such as a status or a supervisor link, ask nothing. Their emails wait on the **Emails** page, in the user card or for the automatic run.

### Single emails by hand

In the [user card](./participants#user-card), **Emails to send** lists what the person is owed right now, also of kinds not switched to automatic. From there you send one email on its own, for example after a change, when one went missing, or a reminder before its last days. DELEGATOR refuses what the person is no longer owed. An email sent by hand counts as sent. Only a reminder stays due for the automatic sending afterwards.

## Calendar {#calendar}

On the **Calendar** page participant care builds the conference's schedule. It has three tabs: **Calendar** to edit the entries, **Days & tracks** and **Places**. How participants see the schedule is under [Schedule](../participant/dashboard#schedule).

### Who sees the schedule

The whole team always sees the schedule. Participants see it once **Calendar** is on in the **Status & Features** tab of the settings. That applies to delegates, single participants and supervisors, with or without a seat, but not to the waiting list. So build the schedule at your own pace and only switch it on once it is ready.

### Days and tracks

A day has a name and a date. A track is a parallel strand of the programme, for example one per committee. Tracks belong to the whole conference and run on the days you tick.

1. In the **Days & tracks** tab, add the days with **Add day**.
2. Add the tracks with **Add track**. Under **Committees** and **Roles** you choose whom a track is for: whoever sits in one of these committees or holds one of these roles sees it on their dashboard as their track.
3. Tick in the table which track runs on which day. **Select all** and **Deselect all** set every tick. You change the order of the tracks by dragging.

Each track name can only occur once in the conference.

:::warning What goes with a removal
If you take a track off a day or delete it, entries that run on this track alone go with it. If entries run on it, the page asks first. **Delete day** deletes the day with all its entries. The tracks stay and simply no longer run on that day.
:::

### Entries

The **Calendar** tab shows all days side by side, each with the columns of its tracks. If the conference has no day yet, **Add day** leads to **Days & tracks**.

- **New entry:** drag across empty space. **Add entry** opens with the day, track and time.
- **Move:** drag an entry somewhere else, also to another day. A message names the new place and offers **Undo**.
- **Duration:** drag the top or bottom edge.
- **Several tracks:** drag the left or right edge. An entry across all tracks of a day is for everyone.
- **Edit:** a click opens **Edit entry**, with **Duplicate** and **Delete**.

Times snap to quarter hours. On the keyboard, Enter opens an entry, the arrow keys move it by a quarter hour or a track, with Shift they change its size, and Delete deletes it. **Whole day** shows all 24 hours instead of only the ones in use. When two entries on the same track overlap, the editor marks them.

An entry has a **Name**, **Day**, **Track** (from one track to another), **Start time**, **End time**, **Description**, **Color**, **Icon**, **Place** and **Room**. The end time has to be after the start time.

### Entries for survey answers only

Under **Visible to** you limit an entry to answers from [surveys](#surveys). Then only participants who picked one of these answers see it, for example for a workshop. Without a selection it shows **Everybody**, and everybody sees it. The team sees every entry. A survey answer an entry is limited to cannot be deleted.

### Copying, exporting and importing days

In the table under **Days & tracks**, every day has further buttons:

- **Copy entries to day**: copies all entries to a **Target day**. An entry keeps the tracks that also run on the target day. If none of them runs there, it is not copied.
- **Export day**: downloads the day with its tracks, entries and places as a file.
- **Edit day** and **Delete day**.

When adding a day you can pick such a file under **Import from file**, also one from another conference. The preview says how many tracks and entries come along. DELEGATOR reuses tracks and places of the same name and creates the missing ones.

### Places and site plans

In the **Places** tab you add, with **Add place**, the places entries can name: **Name**, **Address**, **Latitude** and **Longitude**, **Directions**, **Info / Warnings**, **Website** and a **Site plan (PDF)** of up to 10 MB. Paste a **Plus Code** from Google Maps, such as "84W3+7X Kiel", to fill in the coordinates. A short code needs the city name.

If you delete a place, the entries keep their other details, just without a place. Whoever sees the schedule sees the site plan.

### Time zone

Entry times show for everyone exactly as you enter them. The **Conference Timezone** in the **General** tab of the settings decides which day is today and where the marker for now sits in the schedule.

## Surveys {#surveys}

With surveys you ask for a choice, such as a workshop, a meal or an excursion. Each survey has options, which can be limited to a number of people. How participants answer is under [Surveys](../participant/dashboard#surveys).

### Creating a survey

1. **Create Survey** asks for **Title**, **Description** and **Deadline**. The deadline is in the conference's time zone. Each title can only occur once in the conference.
2. A new survey is a draft, invisible to participants. **Details** opens it.
3. In the **Settings** tab, under **Options**, add the answers with **Create Option**: **Title**, **Description** and **Capacity Limit**, 0 for unlimited.
4. Publish the survey with the button **Not visible for participants**. It then shows **Visible for participants**, and another click makes it a draft again.

Under **Survey Details**, **Edit** changes the title, description and deadline. **Show selection on dashboard** shows participants their choice even when the section is collapsed.

You can change a capacity limit later. If you lower it below the number of answers, the answers already given stay.

### What participants see

A published survey shows on the dashboard of every seated delegate and single participant while the conference is in the **Preparation Phase** or **Active Conference** stage. Until the deadline they pick an option and change it. DELEGATOR refuses a full option and an answer after the deadline. They see how full an option is.

Participant care sets or removes a person's answer in the [user card](./participants#user-card), in the **Program & papers** tab, even after the deadline and beyond the capacity limit.

### Archiving and deleting

**Archive** takes a survey out of the participants' view, even if it is published. It moves into the folded list **Archived Surveys**. **Unarchive** brings it back.

Deleting only works from the inside out. An option cannot be deleted while somebody has picked it or a calendar entry is limited to it. A survey cannot be deleted while it still has options. DELEGATOR says each time what is in the way. If you only want a survey with answers out of sight, archive it.

### Results

The **Results** tab shows the **Participation** (how many seated people have answered), the **Distribution**, the **Option Comparison** and the **Answers Over Time**. Under **Answers** you find, per option, the people who picked it, and under **Not Yet Assigned Participants** every seated delegate and single participant without an answer.

Under **Export Data** you download CSV files with names, contact, role and committee: **All Survey Results**, **No answer** and one list per option.

### Distributing automatically

If people still have not answered after the deadline, **Distribute automatically** assigns them to the options:

1. The dialog says how many have not answered yet, and warns when there is not enough room for everybody.
2. **Distribute** gives each person an option with room left, so that the options fill up evenly. Answers already given stay as they are.
3. Whoever finds no room left stays without an answer.

When no option has room left, the button is disabled.

:::warning Distributing gives answers
Distributed answers count like chosen ones. They take effect right away on announcements, calendar entries and scanners that look at these options. An answer can only be taken back one by one in the user card.
:::

### Survey emails

Two automatic emails belong to surveys, both only to seated people who have not answered yet, and never for drafts and archived surveys: **New survey**, as soon as a survey is published, and **Reminder of open surveys**, every 3 days from 6 days before the deadline. If you move the deadline, the reminders start over before the new one. You switch both to automatic on the [Emails](#emails) page.

### Where survey answers also count

- An [announcement](#announcements) can address everybody who picked an answer.
- A [calendar entry](#calendar) can be visible for certain answers only.
- A checking session of the [scanner](./formalities#scanner) can expect answers under **Expected survey choice**. Whoever picked none of them is shown that as an open point when scanned.
