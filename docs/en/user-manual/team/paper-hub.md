---
title: Reviewing papers
description: Finding submitted papers in the Paper Hub, reviewing them and following the progress
---

# Reviewing papers

In the Paper Hub the team reviews the delegations' papers: position papers, working papers and introduction papers. How participants write and submit them is described in [Paper Hub for participants](../participant/paper-hub).

:::tip Guided tours
In the Team View, on the page of a paper and on the snippets, **Take the tour** (in the navigation or behind the question mark in the header) starts a tour for reviewers. It differs from the tour participants see when they submit.
:::

## Overview {#overview}

You open the Paper Hub in the team area through **Paper Hub** in the navigation. If you also take part in the conference yourself, choose the **Team View** at the top.

A paper goes through these steps:

1. The team opens submission (see [Opening submission](#opening-submission)).
2. A delegation submits a paper. It is **Submitted** and appears in your lists.
3. You review it and give **Revisions requested** or **Accepted** (see [Reviewing a paper](#reviewing)).
4. The person who wrote it sees your feedback in the Paper Hub right away. The email about it becomes due (see [What the authors learn](#author-notification)).
5. If they resubmit, the paper is **Revised** and waits for the team again. This repeats until it is accepted.

Drafts do not show up in the lists and cannot be reviewed.

:::note Link with CHASE
If DELEGATOR is linked to a CHASE instance, accepted working papers appear there as drafts.
:::

## Who reviews {#who-reviews}

Every team role except **Member** reads and reviews papers: **Reviewer**, **Project Management**, **Participant Care**, **Team Coordinator** and **Content Lead**. System administrators may as well. Who holds which role is described in [Who may do what](./overview#team-roles).

With these roles you read every paper of the conference with every version and all feedback, and may delete any paper (see [Editing and deleting papers](#editing-and-deleting)).

## Who hears of new papers {#committee-notification}

When a delegation submits a paper on an agenda item, or submits a revised version again, it is in the next [summary](./communication#notifications) of the committee's chairs and consultants, as long as it is still waiting for a review then. Whoever **follows** the agenda item hears of it right away, by email, on Slack or through a webhook (see [Following agenda items](./communication#follow-agenda-items)): after their chosen delay and as one notification for every paper that arrived by then. Anybody on the team whose team role may read papers can follow, in committees where they hold no function too. With the role **Member** you get no notification. Slack messages only come when the conference has a Slack workspace (see [Setting up Slack](./communication#notifications)). Introduction papers without an agenda item tell nobody. Whoever already reviewed a paper hears of its new versions and further reviews anyway (see [Papers you reviewed](./communication#reviewed-papers)).

The notification names the committee, the agenda item, the type of paper, the version, its status and the delegation's role. The status is **Submitted** as long as the paper has had no feedback, **Revised** after that. A link leads to the paper. Who wrote it and its text are never in it. Every submitted version tells again, a draft does not. Several papers at once come as a list in one notification.

Whether a committee's papers are in your summary you set under **Notifications** in your menu, per committee and function; which agenda items you follow and how, below that (see [Notifications](./communication#notifications)). Participant care adapts the text of the email **Paper submitted in a committee** on the [Emails](./communication#emails) page.

## Opening submission {#opening-submission}

Whether delegations may write papers is decided by the **Paper submission** switch in the [settings](./configuration#stages). Project management, participant care and the content lead set it.

- **Open:** delegates see the **Paper Hub** card on their dashboard and can write as soon as their delegation's role has been released.
- **Closed:** the card disappears. Every save of a paper is refused, drafts and the team's changes to the text included. You can still review.

DELEGATOR knows no deadline for papers. Tell participants yourself and close submission once it has passed.

## The team view {#team-view}

On your first visit, the hint **New to the paper hub?** sits above everything: **Start tour** walks you through the team view, **Notification settings** opens your [notifications](./communication#notifications), where you [follow agenda items](./communication#follow-agenda-items). The cross hides it; your browser remembers that for every conference. The tour ends with the same pointer to the notifications.

Below it is the **Paper Status Overview**: how many papers are submitted, revised, sent back for revisions and accepted, and under **Your Review Stats** your own **First Reviews** and **Follow-up Reviews**. Next to it are **Focus Mode** and **Manage Snippets**. If you already reviewed papers in this conference, **Papers you reviewed** follows (see [Papers you reviewed](#reviewed-by-me)).

Below, you choose between **Papers**, **Flag Collection**, **Reviewer Leaderboard** and **Detailed Paper Statistics**.

### Papers you reviewed {#reviewed-by-me}

This lists every paper you reviewed in this conference, with **Country**, **Committee**, **Agenda item**, **Type** and **Your last verdict**. Clicking the country opens the paper.

- **On top** are the papers waiting for a follow-up review: the delegation handed in a new version after your last review, and nobody has reviewed it yet. **New version since** says when it came; the one waiting longest is first. Versions the team saves do not count. As soon as anybody reviews the new version, the paper leaves this list, even if it was not you.
- **Other papers you reviewed** expands the rest, with their current **Status**, the most recently reviewed first.

If somebody else is already working on a review of the new version, the icon next to the country tells who (see [Who is reviewing](#reviews-in-progress)). The notifications about papers you reviewed lead here with their button, and each line in them to its paper (see [Papers you reviewed](./communication#reviewed-papers)).

### The paper lists {#paper-lists}

Under **Papers** every committee is a row you can expand, even one nobody has written on yet, with the non-state actors' introduction papers in a row of their own. Each row shows how many papers have which status and, as a percentage, how many already have at least one review. Expanding a committee shows all its agenda items, those without papers too. An agenda item opens the table of its papers with **Country**, **Type**, **Status**, **Submitted** and **Last updated on**.

- Clicking a column header sorts by it. Without a sort, submitted papers come first, then revised ones, those sent back for revisions and finally accepted ones; within a status, the one whose latest submission is the oldest is on top.
- Clicking a row opens the paper.
- Which committee and agenda item are open is kept in the address. A shared link opens the same place.

The committees and agenda items show at once, their papers are loaded when the page opens; until then grey placeholders keep their place. To see newly submitted papers, reload the page.

### Focus Mode {#focus-mode}

**Focus Mode** shows only five papers per agenda item: first those without any review, each group with the earliest submitted on top. The status figures are blurred meanwhile. Your browser remembers whether the mode is on.

### Who needs help {#help-status}

In front of every agenda item is a button the team uses to agree where reviewers are still missing. Each click moves it on: **Help Needed**, then **Covered**, then back to unset. Everyone who reviews papers sees it. The committee shows how many of its topics need help (**2 need help**).

## Reviewing a paper {#reviewing}

1. Open the paper from the list. At the top are the delegation, status, type, version and the dates it was created and submitted. Next to them you see which of the author's conferences this is (**First conference**, **Conference no. 3**). Earlier conferences count where they held a seat. It helps you pitch your review.
2. Read the text. If the topic has **points for discussion**, they stand above the paper: what papers on this topic should answer; the delegation sees the same points. When you select a passage, **Quote** inserts it into your review as a quote. Next to every quote, **Find in paper** jumps back to the passage in the paper.
3. Write your comments under **Add Review**. Nothing can be submitted without comments (**Review comments are required**). Insert [snippets](#snippets) through the bookmark in the toolbar or by typing `/` and the name. In long comments the toolbar stays at the top while you scroll. Once the paper is **Accepted**, the form is folded away so that no review goes out by mistake; **Write a new review** opens it. If you already have a draft, it is open right away.
4. Under **New Status**, choose either **Revisions requested** or **Accepted**. If the paper should not be reviewed at all, take the ban sign to their right (see [No review](#no-review)).
5. If your name should not appear on the review, switch on **Publish anonymously** and pick **Secretariat**, **Research Service** or **Custom name**. With **Custom name** you enter the name the review appears under. Your browser remembers the choice.
6. Click **Submit Review** and confirm in the **Confirm Review Submission** window.

The page then scrolls up to the top of the form and says **Your review was saved successfully** there. If another paper of the same agenda item is waiting for a review, **Continue reviewing and jump to next paper** takes you there. Papers an AI assistant drafted your review for come first, then papers without any review, then revised ones; within each group the one left untouched the longest. Otherwise it says **You have reviewed all open papers in this topic.** If there is a button to the next paper, it already has the focus, so Enter takes you straight on. Otherwise the focus is on the message. The form itself is folded away afterwards so that no second review goes out by mistake; **Send another review** opens it again. If you typed while the review was on its way, it stays open.

After your very first review, a hint below that message says that you will hear when the paper changes, and links to your notification settings (see [Papers you reviewed](./communication#reviewed-papers)). It shows only once.

If you found a puzzle piece or another paper is waiting, a window opens as well. The puzzle piece window has the button **Next paper**; if nothing is left, it says instead **You have reviewed all open papers in this topic.** Without a puzzle piece, the window **Review sent** asks whether you want to go on: **Next paper** or **Stay here**. The window's button to the next paper has the focus, so Enter takes you straight on. If you close the window, the focus is back on the button below the form.

Below the form is the paper's **History** with every version and all earlier feedback. Click **Compare with another version** on two versions to see what changed between them.

:::warning Reviews are final
You can neither edit nor delete a submitted review. The new status applies at once, and the person who wrote the paper sees the review with your name, or with the chosen name for an anonymous one. The team always sees who wrote it.
:::

You can review any submitted paper, an accepted one again too. DELEGATOR refuses to review a draft.

:::tip Your review is kept
While you write, DELEGATOR saves your review of this paper as your draft whenever you pause. Below the form it then says **Draft saved**. When you come back, on another device too, your draft is back in the editor with the status you chose. A review your browser still kept the old way becomes your draft the first time you open the paper, unless it already has one.
:::

### No review {#no-review}

Some papers are better not reviewed at all: a delegation handed in the same paper twice, it is filed under the wrong topic or is the wrong paper type. For those, the ban sign **No review: send back without feedback** sits next to the two verdicts. One click expands it into **No review**, and the two verdicts shrink.

1. Pick a **Reason**: **Duplicate**, **Wrong agenda item or committee**, **Wrong paper type**, **Not reviewable**, **Violation of the diplomatic code** or **Other reason**. For every reason but the last, the participants read a fixed text, which you see below the choice. **Other reason** is the exception: then only your comment explains what is wrong.
2. For **Duplicate**, choose the other paper of the same delegation under **Paper that counts instead**.
3. Write a comment as always. It is required here too.

The paper is then **No review**. Other delegations no longer see it, only the delegation itself and its supervisors, with the reason. It does not count in the statistics or the totals. The delegation can hand the paper in again; it is then **Submitted** again, as a new submission. For a wrong topic or paper type it is better to start a new paper in the right place. A later ordinary review replaces **No review**.

An AI assistant may propose **No review** in a [review draft](#review-drafts); only you can send it.

### Review drafts {#review-drafts}

You have at most one draft per paper. Only you read it. Neither the delegation nor anyone else on the team, project management included, reads it. A draft sends no email, changes no status and counts nowhere as a review. Others who review papers do see that you are working on a review, though (see [Who is reviewing](#reviews-in-progress)).

An [AI assistant](./ai-access#review-drafts) can write a draft for you too. The editor then says **Draft (created by the AI assistant, …)** with the time. Read it, change it like your own review and send it with **Submit Review**. Only then do the authors learn of it. The submitted review looks like any other.

- **Find in paper** shows whether a quote stands word for word in the paper. It searches each paragraph, heading and list item on its own. A quote spanning two paragraphs is therefore not found, even when every word matches.
- If a new version was submitted after the draft, DELEGATOR warns: **This draft refers to version 1, the current one is version 2.** Check whether your review still fits. You can submit it all the same.
- If your draft changes elsewhere while you have the paper open, in another tab or by the assistant, DELEGATOR saves your changes again only once you chose. **Load the new draft** takes the stored version, **Keep my version** replaces it with yours. So no tab silently overwrites what another one saved.
- Once you edited a draft in DELEGATOR, the assistant does not replace it without your consent.
- **Discard draft** deletes the draft and empties the editor.

When you open a paper that has a draft ready, the page stays at the top with the paper. As long as the form is not on screen, **A review draft is ready for this paper** shows at the bottom of the screen: who wrote the draft and when it was last saved, which status it suggests and, if it was written for an older version, which one. **Go to draft** takes you to the form with the cursor in the text. Once the form is on screen, the note goes away.

In the paper lists, a pencil marks the papers you have a draft ready for.

### Who is reviewing {#reviews-in-progress}

So that no paper is reviewed twice, everyone on the team who reviews papers sees who is already working on a review of a paper's current version: the name, since when and when the draft was last changed. Times are rounded to the hour. What the draft says, which status it suggests and whether the person wrote it or an AI assistant did, nobody sees but them. The delegation sees none of this. A draft for an older version no longer counts.

- In the paper lists, a people icon marks these papers. Hovering over it shows who is working on it and since when.
- On the paper, **Someone is already reviewing this paper** shows above the form. If you have no draft yet, the editor only opens once you choose **Write a review anyway**. Best talk to each other first.
- If you submit a review while someone else is still working on one, the confirmation before submitting names them again.
- If someone else submitted a review since you began your draft, DELEGATOR tells you. Your draft stays. Read that review in the history before you submit yours.

## What the authors learn {#author-notification}

In the Paper Hub, the person who wrote the paper sees the new status right away and your review under **History**. Apart from the team, only they see the review itself. Their supervisors see the status.

Every review makes the email **Feedback on a paper** due to the person who wrote the paper, once per review. It names the paper, who gave the feedback (the chosen name for an anonymous one) and the new status, and links to the paper. If this kind is switched to automatic on the [Emails](./communication#emails) page, it goes out with the next run on its own. Otherwise it waits there until someone sends it.

:::warning Replies go to you
If someone replies to this email, the reply goes to the address of the person who wrote the review. They then also see your email address. An anonymous review's email has no reply address.
:::

With the **Write to delegate** button you write to the person directly, from the list or from the paper. The button is there when the conference's messages are switched on and you look after a matching inbox. More in [Communication](./communication).

## Editing and deleting papers {#editing-and-deleting}

With **Edit** you switch a paper into edit mode and correct the text yourself. **Save changes** saves your version as a new version and takes you back to the paper and the review. The status stays as it is, and no email becomes due. The history lists the version as **edited by** you, with the badge **Edited** instead of a status. The person who wrote the paper reads there only that a team member edited it, not who. **Viewer** switches back without saving. Quoting only works outside edit mode.

Everyone who reviews papers can delete any paper, submitted ones too:

1. At the bottom of the paper's page, expand the **Danger Zone**.
2. Type the title shown.
3. Click **Delete Paper Permanently**.

:::danger Permanent
The paper disappears with all its versions and all feedback. This cannot be undone. Deleting an agenda item loses its papers the same way (see [Committees and seats](./configuration#committees-and-seats)).
:::

If a working paper shows **Invalid Paper Format**, its content cannot be read as a resolution. Download it with **Download raw data**, contact the administrators and do not delete the paper.

## Snippets {#snippets}

Snippets are passages you need in reviews again and again. They are yours alone and work in every conference where you review papers.

1. In the team view, open **Manage Snippets**.
2. Click **Create Snippet**.
3. Enter a **Snippet Name** and the **Snippet Content** and save. Each of your snippets needs a name of its own.

Write parts you fill in differently each time in double curly braces, such as `{{section}}`. When you insert the snippet, DELEGATOR asks for the values under **Fill Placeholders** and inserts them with **Insert Snippet**.

In the list you edit or delete a snippet with the buttons in its row.

### Snippets for AI assistants {#snippets-for-assistants}

An [AI assistant](./ai-access#review-snippets) reads your snippets only if you allow it, one snippet at a time: with the robot icon in the **AI** column, or in the snippet's window with **AI assistants may read this snippet**. New snippets start out not allowed. This lets the paper correction skill take your closing from a snippet named **Signatur** or **Grußformel** and use your standard paragraphs as templates. An assistant does not see snippets you have not allowed, not even their names.

## Progress and statistics {#progress}

- **Flag Collection:** every nation and every non-state actor a delegation holds is a flag made of puzzle pieces, once the assignment is released. Roles nobody holds have no flag. A nation has one piece per agenda item of its committees. A non-state actor has three: its introduction paper and the first two other papers to get a review. A piece is unlocked when a paper for it is submitted and found once it has a review; drafts do not count. If your review uncovers a new piece, DELEGATOR shows you the piece found. The most complete flags come first. You can filter by **All**, **Incomplete**, **Unlocked** and **Complete**.
- **Reviewer Leaderboard:** the ten people who most often reviewed a paper first, under made-up names. Your own row is marked **You**.
- **Detailed Paper Statistics:** the papers by status, type and committee, the review progress and the acceptance rate. Below, **Papers over time by committee** shows in 3D where each committee's papers stood week by week: committees along the front, weeks going back, stacked by status. Yellow is what still waits for feedback. **Show as table** gives the figures of all committees per week.

### How helpful is the feedback? {#review-feedback}

Below every review, its author is asked in one click how helpful it was (1 to 5, then optionally reasons). The results are under **Statistics → Papers → How helpful is the feedback?** for the whole team:

- **Overview**: average, median, standard deviation (how widely the ratings vary) and the middle 50 % of the ratings, plus how many reviews were rated. Below it the distribution of the ratings and the reasons given.
- **Differences between reviewers**: whether the feedback is about equally helpful whoever writes it. It counts reviewers with at least three ratings and appears once there are three of them: the spread and range of their averages, a histogram of the averages and the **reviewer effect**, the share of the differences between ratings that comes from who wrote the review. No reviewer is named.
- **Breakdowns** by the review's outcome, paper type and week.

The ratings are anonymous: they are stored without the review, the paper or the author. Groups with fewer than three ratings show only their size, and a breakdown shows no average where it would let a hidden group be worked out. The switch **Rate feedback** under **Settings → Status & features** turns the question off.

## Exporting {#export}

On a paper's page, **Export PDF** or **Export Typst** downloads it. A working paper is set as a resolution with its header, every other paper as a text document in the conference's design (logo, accent colour of the conference series). The export takes the text currently in the editor, including unsaved changes in edit mode. **Copy text** puts the text on the clipboard, for example to paste it into another program while reviewing; a resolution with its numbering and structure as in the PDF.
