---
title: Formalities and the conference on site
description: Ticking off payments and application documents, preparing the check-in, working with the scanner and issuing certificates
---

# Formalities and the conference on site

Before anyone takes part in the conference, their fee has to be paid and their application documents signed, and for minors the guardians' document has to arrive by post. On site, participants collect their nametags, the team scans them at check-ins, and after the conference there are certificates. The team area has four pages for this under **Workflows**:

| Page                      | What for                                                                                   | Who may open it                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| **Fee Payment**           | matching and confirming transfers                                                          | **Project Management**, **Participant Care**                                                  |
| **Postal Registration**   | what participants sign in the app (tab **Application documents**), scanning incoming pages | **Project Management**, **Participant Care**; **Content Lead** only the application documents |
| **On-site check-in**      | nametag tables and the QR code for the entrance                                            | **Project Management**, **Participant Care**                                                  |
| **Entrance & Attendance** | scanner: checking people and recording check-ins                                           | the whole team                                                                                |

Whatever these pages leave to **Participant Care**, **Project Management** may do as well. You also find all of a person's statuses on their [user card](./participants#user-card): payment, documents, access card and attendance in the **Formalities & access** tab.

## Payments {#payments}

### How participants pay

Once **Payments** is on (see [Status and stages](./configuration#stages)), participants create a transfer reference on their dashboard and transfer the fee with it as the payment reference. What that looks like for them is described under [Payment](../participant/dashboard#payment).

- One reference can cover several people. The amount is then the **Fee** times the number of people.
- People can pay for themselves, their own delegation, the participants they supervise and supervisors they share a supervised person with. DELEGATOR refuses anything else.
- Someone who has paid makes no new reference and cannot be included in a new one.
- Whoever created a reference can discard it with **Start the payment over**. It stays findable here, marked as discarded, so you can still match a transfer that arrives with it after all.
- With **I have transferred the money** participants state that they transferred. The page shows that with the reference, but it does not change the payment status: only you set that, once the money is there.
- While no fee is set in the [Banking Information](./configuration#payment-details), no reference can be created.

A reference has 16 characters in groups of four with hyphens, such as `ACDE-FH34-…`. It contains no characters that are easy to mix up.

### Confirming a payment {#confirming-a-payment}

The **Fee Payment** page has three parts: at the top **To review**, the cases the [bank account sync](#bank-sync) leaves to you (see [Reviewing cases](#reviewing)), below it **Look up a reference**, and last, collapsed, **Confirmed automatically**: the payments the sync marked as received by itself, with booking day, reference, people covered, amount and transaction number.

**Look up a reference** is for transfers the sync could not recognise, e.g. with a mistyped reference, and is made for working through a bank statement line by line:

1. At the top it shows the last confirmed transaction with its date. That way you see where you or someone else stopped.
2. Enter the reference from the payment reference line into **Reference Search**, exactly as it appears there. The command palette (Ctrl+K) also finds references and opens them on this page.
3. The page shows the reference, when it was created, the amount due for it and, under **Referenced Users**, everybody it covers. The icon in front of each name shows their payment status, a click on the row opens their user card.
4. Compare the amount with what arrived. If everything fits, click **Mark as Received** (Alt+A). The search field empties and is ready for the next reference.
5. If something does not fit, click **Mark as Problem**.

If the page finds nothing, it says **No transaction with this reference found**. The references opened last are listed next to the result, so you can jump back to one quickly.

### What the buttons do

**Mark as Received** stores today as the date of receipt and sets the payment status of **everybody** the reference covers to **Done**. The payer only counts if they are covered as well. **Mark as Problem** sets everybody covered to **Problem**.

| Status           | What follows                                                                                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pending**      | The initial state. At the entrance, **Payment is still open** shows.                                                                                                                                 |
| **Problem**      | The email **Problem with documents or payment** becomes due. It names the payment and asks the person to contact participant care, without details. At the entrance the payment stays open.          |
| **Done**         | The email **Payment received** becomes due. The person makes no new references and cannot be included in a new one. At the entrance the payment is no longer an open point.                          |
| **Needs review** | Set only by the [bank account sync](#bank-sync) when it could not match a transfer on its own. No email. Participants and supervisors still see **Pending**; at the entrance the payment stays open. |

Both emails only become due for people with a seat once the assignment is released, and for supervisors who attend themselves and supervise someone with a seat. Whether they go out right away or wait on the [Emails](./communication#emails) page depends on whether the kind is set to automatic. Each of these emails reaches each person at most once.

### Bank account sync {#bank-sync}

Once a day DELEGATOR reads the incoming transfers of all accounts from BuchhaltungsButler and looks for references in every payment purpose. A reference counts wherever it is in the purpose, also in lower case, without dashes or broken across lines.

- **The amount fits** and the payment is still open: the reference is confirmed as with **Mark as received**, with the booking day as the date received.
- **The amount does not fit**, too little or too much: everybody the reference covers is set to **Needs review**.
- **The payment was settled already**, e.g. transferred twice: everybody is set to **Needs review** as well; the date received stays.

A transfer naming several references has to be their sum. Under **Bank transfers** the **Fee Payment** page shows, for each reference, which transfers the sync matched to it, with amount, booking day and the transaction number in BuchhaltungsButler.

The sync handles a transfer only once and does not overwrite your decision.

### Reviewing cases {#reviewing}

Under **To review**, every transfer that set people to **Needs review** is one case, oldest first; a transfer naming two references is one case. Each case shows what was expected, what arrived and the difference, the sender and the purpose as the bank gives them, the transaction number and the people covered. Once a case is decided, it leaves the list.

- **Amount too low** or **Amount too high**: tick whose fee the transfer pays; for too little, as many people as the amount covers are ticked to begin with. **Mark … as received** sets the ticked people to **Done**, with the booking day as the date received. The others are **Pending** again and pay with a new reference. With everybody ticked, the reference is marked as received. **Mark as problem** sets everybody to **Problem**.
- **Paid already**: the reference had arrived before. **Refund needed – mark as problem** sets everybody to **Problem**, **Nothing to do – stays received** sets them back to **Done**; the date received stays. When somebody only marked the payment paid by hand and no earlier transfer is recorded, the case says so: then it was most likely this very transfer, and **Nothing to do** is right. A transfer you mark by hand before the nightly sync reads it is usually recognised by the sync, which then opens no case.
- **Message the person paying** opens the chat with the person who created the reference. Whoever sent the money (e.g. a school association) usually has no DELEGATOR account.

You can still set a single person's status in their user card.

### Undoing

The **Fee Payment** page cannot reset a confirmed reference: it then shows **The payment was already marked as received with transaction on …!** and only **Close**. You change a person's status on their user card in the **Formalities & access** tab at **Fee Payment**. Below it, under **Payment & downloads**, are their **Payment References**, whom they are shared with and whether they arrived.

:::warning What cannot be taken back
The status on the user card applies to this one person only, the reference stays marked as received. Resetting does not take back an email that was already sent. Once the person is back on **Pending**, they can create a new reference.
:::

## Application documents {#documents}

The **Application documents** tab of the **Postal Registration** page sets what participants sign in the app: the binding registration, the media consent and the terms they refer to. **Project management**, **participant care** and the **content lead** edit them.

Every new conference starts with copies of the [document templates](#document-templates) as drafts. Participants sign each document in one step; whatever should be signed separately, or put to only some people, becomes a document of its own. The list shows each document's attributes as badges: kind, who signs, when it is asked, whether guardians sign too, the published version and how many have signed. The plus above the list adds more from the templates or creates an empty document. A document is either **to be signed** or a **reference document** (such as the terms), which other documents only link to. Participants sign the documents in the order of the list. To change it, drag a document to another place, or select it and press Alt+↑ or Alt+↓.

### Text and fields

In the **Text** tab you write the document as in a word processor. Fields, placeholders and references are listed to the right of the text. A click inserts one at the cursor, or drag it with the mouse to its place in the text:

- **Fields**: checkboxes, choices, text, numbers and dates. Click a field to set it up on the right: label, help text, required and condition.
- **Placeholders** such as `{{Name}}` or `{{Gebühr}}`, filled with each person's details.
- **References** to the conference's reference documents.

Click a field in the text and the right column shows only its settings; the × or a click elsewhere closes them and brings back the lists to insert from. Each field has its own bin in the text to remove it; a required field can only be removed once you turn off **Required**. Headings structure the text; participants read it in one go.

A condition is made of rules: a minor or of age at the conference, the kind of participation, or an answer further up in the document. What someone ticked stays with the document, in the version they signed; you can read it on the person's card.

Change the title with the pen next to the heading; Enter keeps it, Escape cancels. On the right of the bar above the text of a document to sign, switch **Guardian signature** on or off. When it is on, the document is printed with all answers in the guardians' document of minors and then needs their signature on its signature page, sent by post. The change applies from the next published version. Whom a document asks follows from its fields. To put a document to only some people (for example minors only), give its fields and text blocks that condition: whoever would see nothing of a document skips it entirely. The **Preview** shows the document as participants see it. You can switch between minor and of age and the kind of participation, and the bar above keeps showing what would still be missing before signing; fields you already filled in are marked when something is off. Nothing is saved there.

### Publishing

Participants only see published versions. Changes to the draft are saved on their own shortly after you stop typing; the top then reads **Saved**. If that fails, it reads **Not saved** with **Try again**. Only **Publish** turns the draft into the next version; the button is off while the draft equals the published version. The dialog shows what changed against the last version and asks whether everyone has to sign again:

- For typos and wording, earlier signatures stay valid.
- When what people agree to changes, choose **Everyone signs again**. Their signatures become invalid and they sign the new version.

The **…** menu next to it deletes a document that was never published. **Reset to template** replaces the draft with the current template; published versions are not touched.

### Who is how far

In the participants list, the **Application documents** column shows one state per person: open, started, to sign again, awaiting guardians, problem or complete. The statistics show the same per document, with the signatures per day.

On a person's card, **Formalities** lists all their documents with state, date, PDF and answers. Participant care can, in a document's state menu:

- mark a document as a **problem**. The mark stands above any signature, and the person gets a mail about it.
- **take a signature back**. The person signs again, and a guardians' document covering it is replaced.
- record **signed on paper**: fill in the document as the paper says and give the day.
- for a minor, settle in the document's row whether each guardian signed and wrote place and date, where the scan could not tell. Unclear documents show on the overview.

From the first publication on, reminder mails count what the person still has to sign, or whether their guardians' document has not been sent or may be lost.

### Letting someone finish on a team device {#kiosk}

If someone has not finished their documents by the registration day, hand them a device of the team, ideally a tablet with a pen. On their user card, participant care starts kiosk mode with **Hand over device** in the **Formalities** tab while documents are still open:

- **This device**: you set a PIN of 4 to 6 digits and hand over your device. You only get back into your account with that PIN or, if you forgot it, by signing the device out.
- **Another tablet**: scan the QR code with a tablet nobody is signed in on. The code works once, for ten minutes.

On the device the person continues where they left off and signs with a pen or a finger. Nothing else is possible there: no other pages, no downloads, no starting over. If they are a minor, they issue their guardians' document and you print it for them. **Done, hand the device back** ends kiosk mode. It also ends after ten minutes without input or when you choose **End** on the user card. **For the team** at the top of the device leaves it with the PIN. Ideally also lock the tablet to the browser (iPad: Guided Access, Android: screen pinning).

## Document templates {#document-templates}

System admins keep the templates under **Document templates** in the account menu, with the same editor but without versions. A changed template reaches new conferences right away. Existing conferences take it over with **Reset to template** or add it again with **From templates**.

## Postal registration {#postal-registration}

### What comes by post

Once **Application documents** is on, participants sign the published [application documents](#documents) in the app. Only the guardians' document of minors comes by post, to the postal address from [Documents and templates](./configuration#documents). What that looks like for them is described under [Application documents](../participant/dashboard#documents) and [The guardians' document](../participant/dashboard#guardian-sheet).

In the guardians' document, every document ends on its own page to sign. That page carries a QR code that names the person, the conference, the document and the page's fields, and is signed by DELEGATOR. For each guardian it has a line for place and date and one for the signature.

On the [user card](./participants#user-card), the **Formalities & access** tab shows under **Documents** how many of the documents are complete, and below that:

- **Shipment**: whether the document was sent and whether it arrived. The person or their supervisor reports it as sent; it counts as arrived with the first scan.
- **Filing number**: the number the original is filed under. **Assign next filing number** gives the number after the highest one in the conference.

:::tip Write the filing number on the letter
Write the **Filing number** you assigned on the pages and file them in the order they arrived. That way you need not sort the letters by name: if you need an original later, its number is in the person's user card and you find it in the folder at once.
:::

### Storing and reading scans {#scans}

Besides the [application documents](#documents), the **Postal Registration** page has two tabs for taking in post, **Scan pages** and **Files**, and opens the one you used last. Above those two it says how many documents are on their way and how many may be lost.

In the **Files** tab you can **Drop files here or choose them** (on a phone: **Choose files**): PDFs from a scanner's feeder or photos, also of several people mixed. DELEGATOR reads the QR code of every page and stores it with the person. In a guardians' document it also reads which place and date lines are filled in and which are signed, and enters that for the person. Any other page is only stored with the person and not read. Every page is stored once, even if you scan it again; when it comes back signed, the new scan replaces the old one. Nothing is set back. Pages without a QR code are skipped; others that match nobody are not stored, but listed.

Without a scanner, the phone becomes one: open the **Scan pages** tab, tap **Start camera** and lay the phone camera down over a free surface, for instance on a stack of books or in a stand. On a phone the camera then fills the whole screen, with how many pages are read and stored above it. Slide the pages under it one after the other, without tapping anything; if the picture says **Sound off**, tap it once. The camera shows the four corner marks and tells you what to do (move closer, a corner is covered, hold still). Once a page lies still, it takes a photo. A beep and a green flash mean: the page is taken, slide the next one under it right away. The photos are read afterwards while you keep scanning; the picture shows how many are still waiting. Only the page itself is stored, cut out straight, without the desk around it. Only what is clear is entered; nothing is set back. If something is wrong, such as an unreadable field, no readable code or a page of another conference, a low double tone sounds and the picture flashes red. The camera carries on all the same, and **Problems** appears at the top: tapping it shows those pages with what is wrong; a click opens the person. **Done** ends the stack: the camera turns off and you see how many pages were stored and which ones to pick out of the stack. The list stays after a reload until you tap **New stack**. The screen stays on while the camera reads.

You check a single person on their [user card](./participants#user-card). The stored scans are there under **Formalities & access** at the very bottom in the **Scans** tab, side by side, each with a small picture. An opened guardians' document shows where it was read: green what was detected as filled in or signed, orange what was not. You can also delete scans and add more with **Upload a scan**. They are deleted with the person. Only participant care can see them. If a scan could not read a page reliably, you record yourself whether it is signed, with the [person's application documents](#documents).

So that you need not upload anything by hand:

- **Watch a folder** (only shown in Chrome or Edge on a computer): pick the folder your scanner saves to. While the page is open, every new scan in it is taken in.
- **Set up a scanner** (in your account under **Scanners**): make a login and enter it in your scanner, if it can upload over WebDAV. The device then sends the scans directly, even while nobody is signed in. If pages match nobody, you are notified. Make a login of its own for each device, so you can revoke each on its own. A login is yours and works for every conference whose participants you look after; you can scan pages of several conferences mixed. It expires after half a year unless you renew it.

:::tip Readable scans
Scan with at least 200 dpi and so that all four marks in the corners can be seen. A phone's camera switches its light on by itself when it starts; the light button turns it off.
:::

### What the documents' state does

- Once all of a person's application documents are complete, the email **Documents received** becomes due.
- If their state is **problem**, **Problem with documents or payment** becomes due. It names the application documents, not the problem. You sort that out in person.
- At the entrance, documents that are not complete are an open point (see [The entrance check](#entrance-check)).

These emails, too, only become due for people with a seat after the release, and only once the conference has published a document. 14 days before the conference starts, the email **Reminder of open documents and payment** reminds everybody whose unlocked documents or payment are still open.

## On-site check-in {#check-in}

Participants collect their nametags at the entrance. So that the queue spreads out, DELEGATOR splits them into tables by the first letter of their nation. Press, individual roles, non-state actors and supervisors always get one more table of their own. Everyone with open points is sent to participant care instead.

### Setting up the tables

On the **On-site check-in** page, **Number of nametag bins** sets how many tables there are for the nations (1 to 20). The **Split of the nametag tables** below follows the input at once: each table shows its letters, how many people it serves, and below that the nations and roles with their numbers. Only **Save** keeps the number. Only **Project Management** may save it.

- **Download QR code (PDF)** makes a notice for the entrance saying “Please scan and have ready!”. The QR code leads to the participants' check-in page.
- **Preview page** shows that page as it looks on a phone.
- **Download table signs (PDF)** makes one sign per table, with the letters large and the nations and roles below.

:::warning Save first, then print
The participants' check-in page splits by the **saved** number, the downloads by the number in the field. So save before you print the table signs. The split also follows the assignment: when the assignment changes, nations can move to another table. Print the signs only once the assignment is settled.
:::

The nametags themselves and the NSA cards come from the [Downloads](./maintenance#downloads) page.

### The participants' check-in page

Participants scan the QR code at the entrance with their own phone. Their page shows their name, role, committee and the code of their digital nametag, and at the top where to go:

- the **Table** with its letters, when nothing is open,
- **Please go to participant care** with the open points,
- **Please go to participant care** and **You have no seat assigned yet.**, while the person has no seat or the assignment is not released.

When someone on the team changes a status, the page changes along at once. After a scan in any session, it shows **Already checked in** with the time for one hour.

### The entrance check {#entrance-check}

The server makes the check, whether at the scanner or on the check-in page. Open points are, in this order:

| Open point                                                                                                                          | When                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **Team member: shown only, not scanned in.**                                                                                        | The person is on the team and does not take part.                                   |
| **This person is not part of the conference currently shown. The data displayed belongs to their account, not to this conference.** | The person takes part in this conference in no role and is not on its waiting list. |
| **Payment is still open**                                                                                                           | The payment is not **Done**, so also while it is **Problem**.                       |
| The application documents are not complete                                                                                          | The conference has published documents, and the person's are not complete.          |
| **Has not chosen …**                                                                                                                | Only in a session that [expects a survey choice](#sessions).                        |
| **This participant was already scanned in this session**                                                                            | Only when scanning in a session.                                                    |

With open points, the team can still record a person with **Record anyway**. That is not possible for team members, for people who do not take part, or for a second scan in the same session.

### The morning of the first conference day {#first-morning}

Beforehand:

1. **Project Management** saves the number of tables once the assignment is settled.
2. Download the table signs and the QR code and print them. Sort the printed nametags by the list per table.
3. Participant care starts a session of the type **Check** on **Entrance & Attendance**, such as “Check-in day 1”.
4. Everybody who scans opens the same page on their phone and clicks **Join** on that session.

At the entrance:

5. Participants scan the QR code at the entrance and go to their table or to participant care.
6. At the entrance check, apart from the tables, the team scans the code on their check-in page. If everything is in order, the check-in is recorded and the scanner is ready for the next person right away. The person's page now shows **Already checked in**.
7. With open points, you send the person to participant care and click **Dismiss** (Esc). Nothing is recorded then.

### Someone arrives without having paid {#unpaid-on-site}

1. The scan shows **Payment is still open**. Click **Dismiss** and send the person to participant care. Their check-in page tells them the same.
2. Participant care opens the person, for example with **Details** in the scan result, and sees under **Payment References** in the **Formalities & access** tab whether the person created a reference and whether it arrived.
3. If the money is there and only not confirmed, they confirm the reference on [Fee Payment](#confirming-a-payment). The person's check-in page then shows their table at once.
4. A new scan passes the check and is recorded. If the team decides to let the person in anyway, **Record anyway** records them. The scan is then marked as recorded with open points.

## The scanner {#scanner}

The **Entrance & Attendance** page scans participants at every occasion where the team wants to know who was there: at the entrance, at a ceremony, on an excursion. Every scan belongs to a session.

### Sessions {#sessions}

There are four ways to scan:

| Type            | What a scan does                                                                                                                                |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Check**       | Shows the person and open points. Without any, the scan is recorded and the next one continues right away, with open points only when asked to. |
| **Record**      | Only records that the person was scanned, without stopping and without checking.                                                                |
| **Badge based** | Shows the person and open points like the check and waits until their **Access Card ID** is entered. Card and scan are stored together.         |
| **Info**        | Shows the person and open points like the check, but stores nothing. For contact persons helping confused participants. Needs no session.       |

Only **Participant Care** and **Project Management** may **start a session**:

1. Under **Sessions**, click **New session**.
2. Enter the **Session Name** and choose the **Type of session**.
3. Except with **Record**, you can tick options of a survey under **Expected survey choice**. Whoever picked none of them gets **Has not chosen …** as an open point when scanned. This way you check, for example when boarding a bus, who signed up for this excursion.
4. Click **Start Session**.

Type and expected survey choice are fixed from the start. A session name exists only once per conference, regardless of upper and lower case. If it is taken, DELEGATOR answers **There is already a session with this name. Join it or choose another name.**

Anyone on the team can **Join**: running sessions are at the top of the list, with their type and since when they run. Several devices work in one session this way. The session itself knows who was scanned, so a person counts once, whatever the device. **Start info** is open to everybody at any time.

- **Switch session** (the arrow on the left) leaves the session on this device only. It keeps running for everybody else.
- **End Session** ends it for every device. Only participant care may do that.
- Participant care renames a session by clicking its name, in the bar at the top or in the list.
- Only participant care sees ended sessions. **Reopen** continues one, and its earlier scans stay. Do not start a new session for the same occasion, reopen the old one instead.

### What can be scanned

- the QR code of the **digital nametag** from a person's dashboard or check-in page. It is valid for ten minutes and renews itself while it is shown. An expired code answers **This code has expired. Ask the person to reopen the page and show it again.**
- the barcode of a **printed nametag**
- a person you find by name or email through the search field, or their ID. A hand scanner types into this field too.

Not accepted are the QR code of the application documents and NSA cards (**This code is not meant for this scanner.**), QR codes without a signature and codes of another conference. NSA cards are checked by MUNify CHASE.

If someone on the team opens a nametag's code with a phone's camera app, participant care lands on the user card, everybody else on this page. If a session is running there, it counts as a scan in it, otherwise the person is shown in **Info** mode.

### What a scan shows and does

With **Check**, **Badge based** and **Info**, the person appears next to the camera: name, birthday, role and committee, the **Fee Payment**, the state of the application documents and the **Attendance**, then **Everything is in order** or **Open points** with the list.

- **Everything is in order** in a **Check** session: the scan is recorded, and the scanner is ready right away. In **Info** mode nothing is recorded then either.
- **Open points** during a check: **Dismiss** (Esc) records nothing, **Record anyway** (Alt+A) records the person with the note that there were open points.
- For a team member, and for open points in **Info** mode, **Understood, continue** (Alt+A) moves on. Nothing is recorded.

Participant care can correct the given name, family name and birthday right there by clicking them. **Details** opens the user card.

With **Record**, the scanner shows nobody, every scan goes straight into the **Last scans** list. It shows the last five scans of this device with where they stand. Clicking a name shows the person again, with **Record** on their user card, and records no new scan.

What the scanner can report:

| Message                                                                     | Meaning                                                                        |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **Attendance recorded**                                                     | The scan is stored.                                                            |
| **This participant was already scanned in this session**                    | They were recorded already, on this or another device. It stays one scan.      |
| **No participant found with this ID.**                                      | With all but **Record**: the code belongs to nobody in this conference.        |
| **This user does not take part in the conference.**                         | With **Record**: the code belongs to nobody who takes part in this conference. |
| **Team members are not scanned in; the scanner records participants only.** | A team member was scanned with **Record**.                                     |
| **Network error — retrying automatically**                                  | The scan waits on the device and is sent again.                                |

The bar at the top counts this device's scans, how many are **synced**, **pending** and failed.

:::note Recording is not attendance
A scan does not set a person's **Attendance** to **Present**. Attendance decides about the certificate and is set separately, see [Certificates](#certificates).
:::

### Without a connection

The device checks the codes itself, so the scanner detects false codes offline too. For that, the page must have been online once, otherwise it says **The check for codes is not available yet (no connection so far). Try again in a moment.**

- **Record** works offline. The scans wait in the device's browser and go out once it is connected again, also after reloading the page. A session started offline comes into being with the first scan sent.
- **Check**, **Badge based** and **Info** need a connection: **Checking needs a connection. Record mode also works offline.**
- If the name of a session started offline was taken in the meantime, its scans wait until you rename it.
- **Download Backup** saves this device's scans in the session as a file.

If you leave a session with scans not sent yet, DELEGATOR asks **Some scans have not been sent yet. End the session anyway?** Confirming loses these scans on the device.

### Scanned people and the export

For participant care, the **Scanned people** list of the running session is below the scanner, with the scans of all devices. In the **Sessions** list, **Show people** opens the same list for every session, ended ones included. Each session there also shows how many scans it has.

- The search finds by name, email or access card number.
- Each line shows the time, **scanned by** and the access card ID. A warning icon marks scans recorded with open points.
- The bin removes a scan after asking **Remove the scan of … from this session? They can be scanned again afterwards.**
- **Export CSV** downloads every scan of the session, whatever the search, with **Time Stamp**, **Given Name**, **Family Name**, **E-mail**, **Access Card ID**, **Check passed**, **Scanned by** and **User ID**. For sessions of the type **Record**, **Check passed** stays empty.

All scans of a person across all sessions are in the **Attendance Log** at the very bottom of the **Formalities & access** tab of their user card.

### Access cards and a lost card {#access-cards}

In the **Formalities & access** tab of the user card, participant care enters the **Access Card ID**; at the entrance, everybody on the team does in a session of the type **Badge based**. A number belongs to one person per conference: **This access card belongs to somebody else already.** The command palette (Ctrl+K) also finds people by their card number.

When someone hands in a found card:

1. Type or scan the number into the command palette and open the person.
2. In the **Formalities & access** tab, click **Badge found** next to the number and confirm **Send notification?**.
3. The email **Badge found** goes out at once, even if nothing else is sent automatically. It asks the person to collect the card from participant care.

Every confirmation sends the email again. You change its text on the [Emails](./communication#emails) page.

## Certificates {#certificates}

Once the conference is **After the conference**, participants download their certificate of participation on the dashboard, see [After the conference](../participant/dashboard#certificate). It is printed on the template from [Documents and templates](./configuration#documents), laid out as set under [Placing the fields on a template](./configuration#document-layouts).

### Who gets a certificate

Only people whose **Attendance** is **Present** get a certificate. Everybody else gets none, and the dashboard tells them it is not available yet. No scan sets attendance. These do:

- the user card in the **Formalities & access** tab, with the **Participation** switch,
- the [Import](./maintenance#import) of attendance data,
- the [Helper](./maintenance#helper), which sets all participants to **Present** or **Absent** at once.

Participant care downloads a person's certificate on their user card in the **Formalities & access** tab at **Certificate of participation** with **Download**.

### Which sessions it lists

The certificate lists the scanner sessions the person was scanned in, in the order they started. It never mentions sessions they missed, not even in the signed data.

In the **Sessions** list on **Entrance & Attendance**, every session has the **On certificate** switch. Every session people were scanned in is on it at first. Take off sessions that do not belong there, such as test runs. Participant care may do that.

:::warning Decide before the downloads
The list is written into the certificate and signed when it is downloaded. Whoever has their certificate already keeps the list from back then. So decide which sessions belong on the certificate before the conference is set to **After the conference**.
:::

### Checking a certificate

The QR code on the certificate leads to a public page that anyone can open without signing in. It shows **The certificate is valid.** with the name, conference, dates and, under **Took part in**, the sessions, or **The certificate is invalid.** It still checks certificates that DELEGATOR issued in an older format.

### The email

The email **Certificate available** becomes due for everybody marked **Present** once the conference is **After the conference** and a certificate template is uploaded. Whoever is set to **Present** only later gets it then. When you save the status or a new template in the settings, the page offers to send the emails right away. Otherwise they wait on the [Emails](./communication#emails) page.
