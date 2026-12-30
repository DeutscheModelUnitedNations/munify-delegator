---
title: KI-Zugang
description: KI-Assistenten mit einer Konferenz arbeiten lassen, ohne dass personenbezogene Daten sie erreichen
---

# KI-Zugang

KI-Assistenten wie Claude oder ChatGPT werden ohnehin genutzt. Damit dafür niemand Teilnehmendenlisten herunterladen und in einen Chat kopieren muss, kann sich ein Assistent direkt mit DELEGATOR verbinden. Er arbeitet dann mit deinem Konto und darf genau das, was du darfst. Personenbezogene Daten hält DELEGATOR von ihm fern; nur im Text von Feedback zu Papieren können noch Namen stehen, siehe [Was ein Assistent sieht](#what-an-assistant-sees).

Dafür gibt es zwei Seiten:

- **KI-Zugang** unter **Mein Konto**: für jedes Teammitglied jeder Konferenz und Administrator\*innen des Systems. Hier verbindest du deinen Assistenten, siehst, in welchen Konferenzen er arbeiten kann, und was er getan hat.
- **KI-Protokoll** im Team-Bereich (Gruppe **Wartung**): nur für die **Projektleitung** und Administrator\*innen des Systems. Hier steht, was alle Assistenten in der Konferenz getan haben.

## Einschalten {#switching-on}

Der KI-Zugang ist für jede Konferenz zunächst aus. Die Projektleitung schaltet ihn auf der Seite **KI-Protokoll** mit **KI-Assistenten für diese Konferenz zulassen** ein oder auf ihrer Seite **KI-Zugang** mit dem Schalter neben der Konferenz. Der Schalter wirkt sofort, ohne Speichern. Solange er aus ist, sieht kein Assistent etwas von dieser Konferenz, egal wer ihn verbindet. Schaltest du ihn aus, lehnt DELEGATOR von da an jeden Aufruf zu dieser Konferenz ab.

Verbinden darf sich danach jedes Mitglied des Teams. Der Assistent handelt mit den Rollen der Person, die ihn verbunden hat: Wer nur die Teilnehmendenbetreuung innehat, kann über den Assistenten auch nur das, was die Teilnehmendenbetreuung darf (siehe [Wer was darf](./overview#team-roles)). Administrator\*innen des Systems zählen in jeder eingeschalteten Konferenz, als hätten sie jede Team-Rolle, auch wenn sie nicht im Team sind. Über eingeschaltete Konferenzen hinaus reicht ihr Assistent nicht.

## Einen Assistenten verbinden {#connecting}

Öffne **Mein Konto** und dort den Reiter **KI-Zugang**. Den Reiter sieht, wer im Team mindestens einer Konferenz ist, und wer Administrator\*in des Systems ist. Auf dem **KI-Protokoll** führt **Zu meinem KI-Zugang** dorthin.

Unter **Verbinden** steht die Adresse des MCP-Servers. Sie ist für alle Konferenzen dieselbe. Füge sie in deinem KI-Programm als MCP-Server hinzu (bei Claude etwa als eigenen Konnektor) und melde dich im folgenden Fenster mit deinem DELEGATOR-Konto an. Ein Assistent kann danach mit allen eingeschalteten Konferenzen arbeiten, in deren Team du bist. Frag ihn zuerst, welche das sind und welche Rollen du dort hast.

Darunter steht unter **So verbindest du dein KI-Programm** eine Anleitung für die gängigen Programme: die Chat-Apps Claude, ChatGPT und Le Chat, die Programmierwerkzeuge Claude Code, Codex, Gemini CLI, VS Code (GitHub Copilot) und Cursor und unter **Anderes Programm** eine allgemeine für alle übrigen. Wähle dein Programm, und folge den Schritten. Befehle und Konfigurationen, die die Adresse brauchen, enthalten sie schon. Der Knopf daneben kopiert den ganzen Befehl oder die ganze Konfiguration, nicht nur die Adresse.

Steht dort stattdessen, dass noch kein MCP-Server eingerichtet ist, fehlt die Einrichtung auf dem Server. Wende dich dann an die Administration.

Unter **Wo dein Assistent arbeiten kann** stehen alle Konferenzen, in deren Team du bist, die neuesten zuerst, mit deinen Rollen dort und ob dein Assistent sie gerade erreicht (**Erreichbar**) oder nicht (**Ausgeschaltet**). Den Schalter daneben kann nur ändern, wer dort die Projektleitung innehat. Administrator\*innen des Systems sehen hier jede Konferenz und können jeden Schalter umlegen.

Unter **Was dein Assistent getan hat** stehen, aufgeklappt, alle Aufrufe deines Assistenten in allen Konferenzen, die neuesten zuerst und seitenweise, mit **Konferenz**, **Werkzeug**, **Ergebnis** und **Details**. Die Aufrufe anderer siehst du dort nicht.

## Was ein Assistent sieht {#what-an-assistant-sees}

Ein Assistent liest Konferenz, Gremien, Rollen, Delegationen, Bewerbungen, Zahlungs- und Dokumentstatus, Umfragen, den Zeitplan, Papiere und Resolutionen. Personen sieht er nur als IDs mit ihrem Status, ihren Rollen und Plätzen, ob sie minderjährig sind, ihrer Schule, ihrem Wohnort, ihrer Region und ihrem Land.

Alles andere über Personen kommt als `[redacted]` an:

- Namen, E-Mail-Adressen, Telefonnummern und Anschriften
- Geburtstag, Geschlecht, Pronomen und Ernährung
- Notfallkontakte, Zugangscodes wie Eintritts- und Verbindungscodes und Einladungslinks
- alle Freitexte von oder über Personen, etwa Betreuungsnotizen, Motivationstexte, Notizen aus der Sichtung und Kommentare zu Papieren

Einzige Ausnahme ist das Feedback zu Papieren: Ein Assistent liest seinen Text, aber DELEGATOR versucht vorher, den Namen, mit dem die begutachtende Person grüßt oder unterschreibt, durch `[redacted]` zu ersetzen. Das geschieht in freiem Text und ist daher nicht garantiert. Das gilt für den Namen aus ihrem Profil, auch mit Tippfehlern, anderen Umlaut-Schreibweisen, Initialen und Zweitnamen, und für den Namen, unter dem das Feedback veröffentlicht wurde. Andere Namen im Feedback, etwa die der Delegierten oder einer Kolleg\*in, erkennt DELEGATOR nicht, sie bleiben im Text. Kann DELEGATOR ein Feedback nicht sicher maskieren, etwa weil die begutachtende Person keinen Namen hinterlegt hat, bekommt der Assistent dazu keinen Text.

Zählt ein Assistent Personen nach Geschlecht oder Ernährung, lässt er Gruppen unter fünf Personen weg und schreibt dort `<5`. Diese beiden Merkmale zählt er nur allein oder miteinander, nie zusammen mit Status, Schule, Ort, Land, Gremium oder Rolle, da er diese für jede Person kennt.

Nach geschwärzten Angaben kann ein Assistent auch nicht filtern, sortieren oder suchen. Eine Frage wie „Wer heißt Müller?“ lehnt DELEGATOR ab, bevor sie ausgeführt wird.

:::tip Mit IDs weiterarbeiten
Ein Assistent kennt Personen nur als IDs und kann dir nicht sagen, wer gemeint ist. Lass dir die Links geben: Zu jeder Person, Bewerbung oder jedem Papier, das er nennt, gibt er dir einen Link, der es in DELEGATOR öffnet (die Karte einer Person, die Bewerbung in der Sichtung, das Papier im Papier-Hub). Was der Link zeigt, entscheiden wie immer deine eigenen Rollen.
:::

## Was ein Assistent tun kann {#what-an-assistant-can-do}

Für häufige Fragen hat ein Assistent eigene Werkzeuge: was auf den Seiten, die du öffnen kannst, auf dich wartet, wie es die Übersicht des Teams zeigt (ohne die Nachrichten), eine Übersicht der Teilnehmenden mit ihren Formalitäten, Zählungen nach bis zu drei Merkmalen, die Zahlen der Seite **Statistiken** (kleine Gruppen nach Geschlecht oder Ernährung stehen auch dort als `<5`), eine Übersicht der Zuteilung mit Plätzen, Inhaber\*innen, dem Umfang des Entwurfs und Warnungen, die Papiere, die auf ein Feedback warten, die am längsten wartenden zuerst und mit den eigenen Review-Entwürfen und früherem Feedback markiert, die Fassungen eines Papiers mit dem jeweiligen Feedback, und, wer Papiere begutachtet oder den Leitfaden pflegt, ein Thema mit seinen **Punkten zur Diskussion** und dem veröffentlichten Gremientext aus dem Leitfaden. Darüber hinaus kann er jede lesende Abfrage stellen, die auch die Seiten des Team-Bereichs nutzen.

Ändern kann er vieles, was die Seiten des Teams ändern, jeweils mit einem eigenen Werkzeug:

- Gremien, Themen mit ihren Punkten zur Diskussion, Rollen und Sitzplanung
- die [Zuteilung](./assignment#draft-apply-release) im Entwurf: Sichtung (Sterne, Markierung, **Muss einen Platz bekommen**, Ausschließen, Priorität), Gewichtung, Rollen planen, Delegationen aufteilen, Einzelteilnehmende umwandeln, automatisch zuteilen, zurücksetzen und den Entwurf verwerfen
- Gremien und Plätze einzelner Delegierter
- den Zeitplan mit Tagen, Tracks, Einträgen und Orten
- Umfragen und ihre Optionen
- [Ankündigungen](./communication#announcements): schreiben, ändern, duplizieren, veröffentlichen, zurückziehen und erneut per E-Mail verschicken. Entwürfe anlegen und duplizieren geht ohne Rückfrage. Ändern, Veröffentlichen, Zurückziehen und erneutes Verschicken laufen erst über eine Vorschau. Löschen geht nur im Team-Bereich.
- Status von Teilnehmenden, ihre Schule, Zahlungen und Einträge der Warteliste
- Entscheidungen über mögliche doppelte Konten
- die Einstellungen der Konferenz
- die geteilten Ansichten der Tabellen

Eine Ansicht filtert, sortiert und gruppiert ein Assistent nur nach Spalten ohne personenbezogene Daten, persönliche Ansichten speichert er nicht. Notizen und andere Texte über Personen schreibt ein Assistent nicht, die bleiben im Team-Bereich. Die Zuteilung übernehmen oder freigeben kann er nicht, das geht nur auf der Seite [Zuteilung](./assignment#finish-and-release).

### Review-Entwürfe {#review-drafts}

Wer Papiere begutachtet, kann sich vom Assistenten Feedback vorbereiten lassen. Bei einem überarbeiteten Papier kann er das frühere Feedback lesen, um zu prüfen, ob die neue Fassung darauf eingeht. Der Assistent legt dazu einen [Review-Entwurf](./paper-hub#review-drafts) an: den Text mit Zitaten aus dem Papier und den vorgeschlagenen Status. Er antwortet mit einem Link auf das Papier und nennt die Zitate, die nicht wörtlich im Papier stehen. Der Assistent kann deine Entwürfe lesen, auch was du in DELEGATOR daran geändert hast. Abgeben kannst nur du, im Papier-Hub. Der Assistent kann kein Feedback abgeben und keinen Status ändern. Hast du den Entwurf in DELEGATOR bearbeitet, lehnt DELEGATOR es ab, wenn der Assistent ihn ersetzen oder löschen will, bis du ihm sagst, dass deine Änderungen weg dürfen. Arbeitet schon jemand anderes an einem Feedback zum Papier, erfährt der Assistent, seit wann (ohne Namen), und legt erst einen Entwurf an, wenn du zustimmst. Andere aus dem Team sehen nur, [dass du an einem Feedback arbeitest](./paper-hub#reviews-in-progress), nie, ob ein Assistent den Entwurf geschrieben hat.

### Textbausteine {#review-snippets}

Ein Assistent liest deine [Textbausteine](./paper-hub#snippets-for-assistants), aber nur die, die du dafür freigegeben hast, und nur in Konferenzen, in denen du Papiere begutachtest. So kann er beim Vorbereiten von Feedback deine Grußformel und deine Standardabsätze in deinem Wortlaut verwenden; Platzhalter füllt er für das Papier aus oder fragt nach. Auf deinen Wunsch legt er neue Textbausteine an oder ändert freigegebene. Was er anlegt, ist für ihn lesbar. Löschen kann er keinen Baustein, und ob ein Baustein freigegeben ist, entscheidest nur du in DELEGATOR.

### Dieses Handbuch {#manual}

Ein Assistent kann dieses Handbuch durchsuchen und seine Seiten lesen, auf Deutsch oder Englisch. Frag ihn, wie etwas in DELEGATOR funktioniert, wo eine Einstellung ist oder wer was darf: Er schlägt die Antwort hier nach und gibt dir Links zu den Abschnitten, die er gelesen hat. Für das, was er selbst nicht tun kann, nennt er dir die Seite im Team-Bereich, verlinkt sie für die Konferenz, in der ihr arbeitet, und sagt, ob du sie mit deinen Rollen öffnen kannst.

### Anleitung zur Papierkorrektur {#paper-correction-skill}

Der Server gibt dem Assistenten außerdem die DMUN-Anleitung zur Papierkorrektur mit (den Skill **papierkorrektur**): wie er das nächste Papier findet, wie er Gremientext und Punkte zur Diskussion aus dem Leitfaden in DELEGATOR liest, den Korrekturleitfaden und eine Vorlage für das Feedback. Bittest du ihn, ein Papier zu korrigieren, schlägt er vor, ihr zu folgen. Claude lädt sie selbst, andere Assistenten lesen sie über ein eigenes Werkzeug. Die Anleitung wird in einem eigenen Repository gepflegt. DELEGATOR behält eine Kopie eine Stunde lang. Die erste Anfrage eines Assistenten danach bekommt noch die alte Kopie und lässt DELEGATOR die Anleitung neu lesen. Sobald das geklappt hat, bekommen spätere Anfragen die Änderung; bis dahin, oder wenn es scheitert, weiter die alte Kopie.

:::warning Erst Vorschau, dann ausführen
Was Menschen außerhalb des Teams erreicht, führt ein Assistent nicht sofort aus. Dazu gehören der Konferenzstatus, der Kalender für Teilnehmende, die Nachrichten zwischen Delegationen, das Freischalten von Zahlungen, der postalischen Anmeldung und der Papiereinreichung, Status von Teilnehmenden wie Zahlung, Dokumente und Anwesenheit, der Status von Zahlungen, die Anwesenheit aller auf einmal und das Verteilen einer Umfrage. Ohne ausdrückliche Bestätigung im Aufruf ändert DELEGATOR nichts und antwortet nur mit einer Vorschau. Die Bestätigung setzt der Assistent selbst. Ob er dich vorher fragt, liegt also an ihm. Ein guter Assistent tut das. Bestätige nur, was du selbst so tun würdest.
:::

## Das Protokoll {#the-log}

Auf der Seite **KI-Protokoll** steht unter **Protokoll** jeder Aufruf eines Assistenten zu dieser Konferenz, die neuesten zuerst und seitenweise: **Zeitpunkt**, **Person**, **Werkzeug**, **Ergebnis** (**Ausgeführt**, **Abgelehnt** oder **Fehler**) und **Details** mit den Angaben des Aufrufs. Neue Aufrufe erscheinen ohne Neuladen. Auch eine Vorschau steht dort, als **Ausgeführt**.

**Abgelehnt** heißt, dass DELEGATOR den Aufruf verweigert hat, etwa weil der Assistent nach geschwärzten Angaben filtern wollte, eine Eingabe ungültig war oder die Rollen der Person nicht reichten. **Fehler** heißt, dass etwas Unerwartetes schiefging. Fragen, die keine Konferenz betreffen, etwa welche Konferenzen erreichbar sind oder Suchen in diesem Handbuch, stehen nicht im Protokoll. Die Frage, wo etwas erledigt wird, steht dort, wenn sie die Konferenz nennt. Versucht jemand ohne Platz im Team, der nicht Administrator\*in des Systems ist, oder irgendjemand bei ausgeschaltetem Schalter, die Konferenz zu erreichen, lehnt DELEGATOR das ab, ohne es hier einzutragen.
