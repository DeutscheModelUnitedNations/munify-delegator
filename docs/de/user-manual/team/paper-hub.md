---
title: Papiere begutachten
description: Eingereichte Papiere im Papier-Hub finden, begutachten und den Fortschritt verfolgen
---

# Papiere begutachten

Im Papier-Hub begutachtet das Team die Papiere der Delegationen: Positionspapiere, Arbeitspapiere und Vorstellungspapiere. Wie die Teilnehmenden schreiben und einreichen, steht in [Papier-Hub für Teilnehmende](../participant/paper-hub).

:::tip Geführte Touren
In der Teamansicht, auf der Seite eines Papiers und bei den Textbausteinen startet **Tour starten** (in der Navigation oder hinter dem Fragezeichen in der Kopfzeile) eine Tour für Begutachtende. Sie unterscheidet sich von der Tour, die Teilnehmende beim Einreichen sehen.
:::

## Überblick {#overview}

Den Papier-Hub öffnest du im Team-Bereich über **Papier-Hub** in der Navigation. Nimmst du an der Konferenz auch selbst teil, wählst du oben die **Teamansicht**.

Ein Papier durchläuft diese Schritte:

1. Das Team öffnet die Einreichung (siehe [Die Einreichung öffnen](#opening-submission)).
2. Eine Delegation reicht ein Papier ein. Es steht auf **Eingereicht** und erscheint in deinen Listen.
3. Du begutachtest es und vergibst **Überarbeitungen angefordert** oder **Akzeptiert** (siehe [Ein Papier begutachten](#reviewing)).
4. Die Person, die es geschrieben hat, sieht dein Feedback sofort im Papier-Hub. Die E-Mail dazu wird fällig (siehe [Was die Verfasser\*innen erfahren](#author-notification)).
5. Reicht sie eine Aktualisierung ein, steht das Papier auf **Überarbeitet** und wartet wieder auf das Team. Das wiederholt sich, bis es akzeptiert ist.

Entwürfe tauchen in den Listen nicht auf und lassen sich nicht begutachten.

:::note Verbindung mit CHASE
Ist DELEGATOR mit einer CHASE-Instanz verbunden, erscheinen akzeptierte Arbeitspapiere dort als Entwürfe.
:::

## Wer begutachtet {#who-reviews}

Papiere lesen und begutachten alle Team-Rollen außer **Mitglied**: **Bewerter\*in**, **Projektleitung**, **Teilnehmendenbetreuung**, **Teamkoordinator\*in** und **Leitung Inhalt**. Administrator\*innen des Systems dürfen es auch. Wer welche Rolle hat, steht in [Wer was darf](./overview#team-roles).

Mit diesen Rollen liest du alle Papiere der Konferenz mit allen Versionen und allem Feedback und darfst jedes Papier löschen (siehe [Papiere bearbeiten und löschen](#editing-and-deleting)).

## Wer von neuen Papieren erfährt {#committee-notification}

Reicht eine Delegation ein Papier zu einem Tagesordnungspunkt ein oder eine überarbeitete Version erneut, steht es in der nächsten [Zusammenfassung](./communication#notifications) von Vorsitz und Gremienberatung dieses Gremiums, sofern es dann noch auf eine Korrektur wartet. Sofort, per E-Mail, Slack oder Webhook, erfährt es, wer dem Tagesordnungspunkt **folgt** (siehe [Tagesordnungspunkte folgen](./communication#follow-agenda-items)): nach der eingestellten Wartezeit und als eine Benachrichtigung für alle Papiere, die bis dahin eingegangen sind. Folgen kann jede\*r im Team, deren Teamrolle Papiere lesen darf, auch in Gremien ohne eigene Funktion. Mit der Rolle **Mitglied** bekommst du keine Benachrichtigung. Slack-Nachrichten gibt es nur, wenn die Konferenz einen Slack-Workspace hat (siehe [Slack einrichten](./communication#notifications)). Vorstellungspapiere ohne Tagesordnungspunkt melden sich bei niemandem. Wer ein Papier schon korrigiert hat, erfährt von seinen neuen Versionen und weiteren Korrekturen ohnehin (siehe [Papiere, die du korrigiert hast](./communication#reviewed-papers)).

Die Benachrichtigung nennt Gremium, Tagesordnungspunkt, Art des Papiers, Version, Status und die Rolle der Delegation. Der Status ist **Eingereicht**, solange das Papier noch kein Feedback hat, danach **Überarbeitet**. Ein Link führt zum Papier. Wer es verfasst hat und der Text stehen nie darin. Jede eingereichte Version meldet sich neu, ein Entwurf nicht. Mehrere Papiere auf einmal kommen als Liste in einer Benachrichtigung.

Ob Papiere eines Gremiums in deiner Zusammenfassung stehen, stellst du unter **Benachrichtigungen** in deinem Menü je Gremium und Funktion ein; welchen Tagesordnungspunkten du wie folgst, darunter (siehe [Benachrichtigungen](./communication#notifications)). Den Text der E-Mail **Papier im Gremium eingereicht** passt die Teilnehmendenbetreuung auf der Seite [E-Mails](./communication#emails) an.

## Die Einreichung öffnen {#opening-submission}

Ob Delegationen Papiere schreiben dürfen, entscheidet der Schalter **Papier-Einreichung** in den [Einstellungen](./configuration#stages). Ihn stellen die Projektleitung, die Teilnehmendenbetreuung und die Leitung Inhalt.

- **Geöffnet:** Delegierte sehen auf ihrem Dashboard die Karte **Papier-Hub** und können schreiben, sobald die Rollen ihrer Delegation veröffentlicht sind.
- **Geschlossen:** Die Karte verschwindet. Jedes Speichern eines Papiers wird abgelehnt, auch von Entwürfen und von Änderungen des Teams am Text. Begutachten kannst du weiterhin.

Eine Frist für Papiere kennt DELEGATOR nicht. Teile sie den Teilnehmenden selbst mit und schließe die Einreichung, wenn sie abgelaufen ist.

## Die Teamansicht {#team-view}

Beim ersten Besuch steht über allem der Hinweis **Neu im Papier-Hub?**: **Tour starten** führt dich durch die Teamansicht, **Benachrichtigungen einstellen** öffnet deine [Benachrichtigungen](./communication#notifications), in denen du [Tagesordnungspunkten folgst](./communication#follow-agenda-items). Mit dem Kreuz blendest du ihn aus; dein Browser merkt sich das für alle Konferenzen. Die Tour endet mit demselben Hinweis auf die Benachrichtigungen.

Darunter steht die **Papier-Status Übersicht**: wie viele Papiere eingereicht, überarbeitet, zur Überarbeitung zurückgegeben und akzeptiert sind, und unter **Deine Bewertungsstatistik** deine eigenen **Erstbewertungen** und **Folgebewertungen**. Daneben liegen der **Fokus-Modus** und **Textbausteine verwalten**. Hast du in dieser Konferenz schon Papiere korrigiert, folgt **Papiere, die du korrigiert hast** (siehe [Papiere, die du korrigiert hast](#reviewed-by-me)).

Darunter wählst du zwischen **Papiere**, **Flaggensammlung**, **Rangliste der Bewertenden** und **Detaillierte Paper-Statistiken**.

### Papiere, die du korrigiert hast {#reviewed-by-me}

Hier stehen alle Papiere, die du in dieser Konferenz korrigiert hast, mit **Land**, **Gremium**, **Tagesordnungspunkt**, **Typ** und **Deine letzte Bewertung**. Ein Klick auf das Land öffnet das Papier.

- **Oben** stehen die Papiere, die auf eine Nachkorrektur warten: Die Delegation hat nach deiner letzten Korrektur eine neue Version eingereicht, und noch niemand hat sie korrigiert. **Neue Version seit** nennt, wann sie kam; die, die am längsten wartet, steht oben. Versionen, die das Team speichert, zählen nicht. Sobald irgendjemand die neue Version korrigiert, verschwindet das Papier von hier, auch wenn nicht du es warst.
- **Weitere Papiere, die du korrigiert hast** klappt die übrigen auf, mit ihrem aktuellen **Status**, die zuletzt korrigierten zuerst.

Arbeitet schon jemand anderes an einer Korrektur der neuen Version, zeigt das Symbol neben dem Land wer (siehe [Wer gerade begutachtet](#reviews-in-progress)). Die Benachrichtigungen zu deinen korrigierten Papieren führen mit ihrem Knopf hierher, jede Zeile darin zu ihrem Papier (siehe [Papiere, die du korrigiert hast](./communication#reviewed-papers)).

### Die Papierlisten {#paper-lists}

Unter **Papiere** steht jedes Gremium als aufklappbare Zeile, auch eines, zu dem noch niemand geschrieben hat, die Vorstellungspapiere der nichtstaatlichen Akteure in einer eigenen Zeile. Jede Zeile zeigt, wie viele Papiere welchen Status haben, und in Prozent, wie viele schon mindestens ein Feedback haben. Klappst du ein Gremium auf, siehst du alle seine Tagesordnungspunkte, auch die ohne Papiere. Ein Tagesordnungspunkt öffnet die Tabelle seiner Papiere mit **Land**, **Typ**, **Status**, **Eingereicht** und **Zuletzt aktualisiert am**.

- Ein Klick auf eine Spaltenüberschrift sortiert danach. Ohne Sortierung stehen zuerst die eingereichten Papiere, dann die überarbeiteten, die zur Überarbeitung zurückgegebenen und zuletzt die akzeptierten; innerhalb eines Status das, dessen letzte Einreichung am längsten her ist, oben.
- Ein Klick auf eine Zeile öffnet das Papier.
- Welches Gremium und welcher Tagesordnungspunkt offen sind, steht in der Adresse. Ein geteilter Link öffnet dieselbe Stelle.

Die Gremien und Tagesordnungspunkte stehen sofort da, ihre Papiere werden beim Öffnen der Seite geladen; bis dahin halten graue Platzhalter ihren Platz. Um neu eingereichte Papiere zu sehen, lade die Seite neu.

### Fokus-Modus {#focus-mode}

Der **Fokus-Modus** zeigt pro Tagesordnungspunkt nur fünf Papiere: zuerst die ohne jedes Feedback, darunter jeweils die am frühesten eingereichten. Die Zahlen zum Status werden dabei unscharf. Dein Browser merkt sich, ob der Modus an ist.

### Wer braucht Hilfe {#help-status}

Vor jedem Tagesordnungspunkt steht ein Knopf, mit dem das Team sich abstimmt, wo noch Bewerter\*innen fehlen. Jeder Klick schaltet weiter: **Hilfe benötigt**, dann **Abgedeckt**, dann wieder offen. Die Angabe sehen alle, die Papiere begutachten. Am Gremium steht, wie viele seiner Themen Hilfe brauchen (**2 brauchen Hilfe**).

## Ein Papier begutachten {#reviewing}

1. Öffne das Papier aus der Liste. Oben stehen Delegation, Status, Typ, Version und die Daten der Erstellung und Einreichung. Daneben steht, die wievielte Konferenz es für die Autor\*in ist (**Erste Konferenz**, **3. Konferenz**). Frühere Konferenzen zählen, wenn sie dort einen Platz hatte. Das hilft dir, den Ton des Feedbacks zu treffen.
2. Lies den Text. Hat das Thema **Punkte zur Diskussion**, stehen sie über dem Papier: Darauf sollen Papiere zu diesem Thema eingehen, die Delegation sieht dieselben Punkte. Markierst du eine Stelle, fügt **Zitieren** sie als Zitat in dein Feedback ein. Neben jedem Zitat springt **Im Papier finden** zurück zur Stelle im Papier.
3. Schreibe deine Kommentare unter **Bewerten**. Ohne Kommentar lässt sich nichts abgeben (**Kommentare sind erforderlich**). [Textbausteine](#snippets) fügst du über das Lesezeichen in der Werkzeugleiste ein oder indem du `/` und den Namen tippst. Bei langen Kommentaren bleibt die Werkzeugleiste oben stehen, während du scrollst. Ist das Papier schon **Akzeptiert**, ist das Formular eingeklappt, damit nicht versehentlich noch ein Feedback hinausgeht; **Neues Review schreiben** öffnet es. Hast du schon einen Entwurf, ist es gleich offen.
4. Wähle unter **Neuer Status** entweder **Überarbeitungen angefordert** oder **Akzeptiert**. Soll das Papier gar nicht korrigiert werden, nimm das Verbotszeichen rechts daneben (siehe [Kein Review](#no-review)).
5. Soll dein Name nicht beim Feedback stehen, schalte **Anonym veröffentlichen** ein und wähle **Sekretariat**, **Wissenschaftlicher Dienst** oder **Eigener Name**. Bei **Eigener Name** gibst du den Namen ein, unter dem das Feedback erscheinen soll. Dein Browser merkt sich die Wahl.
6. Klicke auf **Bewertung abgeben** und bestätige im Fenster **Bewertung bestätigen**.

Danach scrollt die Seite nach oben zum Anfang des Formulars und meldet dort **Deine Bewertung wurde erfolgreich gespeichert.** Gibt es zum selben Tagesordnungspunkt noch ein Papier, das auf Feedback wartet, bringt dich **Direkt weiter bewerten und zum nächsten Papier springen** dorthin. Zuerst kommen Papiere, für die ein KI-Assistent einen Entwurf deines Feedbacks angelegt hat, dann Papiere ohne jedes Feedback, dann überarbeitete; innerhalb jeder Gruppe das, das am längsten unberührt ist. Sonst steht dort **Du hast alle offenen Papiere dieses Themas bearbeitet**. Gibt es den Knopf zum nächsten Papier, hat er schon den Fokus, mit der Eingabetaste geht es also direkt weiter. Sonst liegt der Fokus auf der Meldung. Das Formular selbst ist danach eingeklappt, damit nicht versehentlich ein zweites Feedback hinausgeht; **Weiteres Review senden** öffnet es wieder. Hast du getippt, während die Bewertung unterwegs war, bleibt es offen.

Nach deiner allerersten Korrektur sagt ein Hinweis unter der Meldung, dass du erfährst, wenn sich am Papier etwas tut, und führt zu deinen Benachrichtigungen (siehe [Papiere, die du korrigiert hast](./communication#reviewed-papers)). Er kommt nur einmal.

Hast du ein Puzzleteil gefunden oder wartet ein nächstes Papier, öffnet sich zusätzlich ein Fenster. Das Fenster mit dem Puzzleteil hat den Knopf **Zum nächsten Papier**; ist nichts mehr offen, steht dort stattdessen **Du hast alle offenen Papiere dieses Themas bearbeitet**. Ohne Puzzleteil fragt das Fenster **Bewertung abgegeben**, ob du weitergehen möchtest: **Zum nächsten Papier** oder **Hierbleiben**. Der Knopf zum nächsten Papier hat im Fenster den Fokus, die Eingabetaste bringt dich also direkt weiter. Schließt du das Fenster, liegt der Fokus wieder auf dem Knopf unter dem Formular.

Unter dem Formular steht die **Historie** des Papiers mit allen Versionen und allem bisherigen Feedback. Klickst du bei zwei Versionen auf **Mit einer anderen Version vergleichen**, siehst du, was sich zwischen ihnen geändert hat.

:::warning Feedback ist endgültig
Ein abgegebenes Feedback kannst du weder ändern noch löschen. Der neue Status gilt sofort, und die Person, die das Papier geschrieben hat, sieht das Feedback mit deinem Namen, bei anonymem Feedback mit der gewählten Bezeichnung. Das Team sieht immer, wer es geschrieben hat.
:::

Begutachten kannst du jedes eingereichte Papier, auch ein schon akzeptiertes noch einmal. Einen Entwurf lehnt DELEGATOR ab.

:::tip Dein Feedback ist gesichert
Solange du schreibst, speichert DELEGATOR dein Feedback zu diesem Papier als deinen Entwurf, sobald du kurz innehältst. Unter dem Formular steht dann **Entwurf gespeichert**. Kommst du zurück, auch an einem anderen Gerät, steht dein Entwurf mit dem gewählten Status wieder im Editor. Ein Feedback, das sich dein Browser noch auf die alte Art gemerkt hat, übernimmt DELEGATOR beim ersten Öffnen des Papiers als Entwurf, sofern es dort noch keinen gibt.
:::

### Kein Review {#no-review}

Manche Papiere korrigierst du besser gar nicht: eine Delegation hat dasselbe Papier zweimal eingereicht, es steht beim falschen Thema oder ist die falsche Papierart. Dafür gibt es neben den beiden Bewertungen das Verbotszeichen **Kein Review: ohne Feedback zurückgeben**. Ein Klick klappt es zu **Kein Review** auf, die beiden Bewertungen werden schmal.

1. Wähle einen **Grund**: **Doppelt eingereicht**, **Falscher Tagesordnungspunkt oder falsches Gremium**, **Falsche Papierart**, **Nicht korrigierbar**, **Verstoß gegen den diplomatischen Umgang** oder **Anderer Grund**. Zu jedem Grund außer dem letzten lesen die Teilnehmenden einen festen Text, den du unter der Auswahl siehst. **Anderer Grund** ist die Ausnahme: dann erklärt nur dein Kommentar, was los ist.
2. Bei **Doppelt eingereicht** wählst du unter **Papier, das stattdessen zählt** das andere Papier derselben Delegation.
3. Schreibe wie immer einen Kommentar. Er ist auch hier Pflicht.

Das Papier steht danach auf **Kein Review**. Andere Delegationen sehen es nicht mehr, nur die Delegation selbst und ihre Betreuenden, mit dem Grund. In der Statistik und in den Summen zählt es nicht mit. Die Delegation kann das Papier erneut einreichen; es steht dann wieder auf **Eingereicht**, als neue Einreichung. Bei falschem Thema oder falscher Papierart legt sie besser ein neues Papier am richtigen Ort an. Ein späteres normales Feedback ersetzt **Kein Review**.

Ein KI-Assistent darf **Kein Review** in einem [Review-Entwurf](#review-drafts) vorschlagen; abschicken kannst nur du.

### Review-Entwürfe {#review-drafts}

Pro Papier hast du höchstens einen Entwurf. Nur du liest ihn. Weder die Delegation noch andere aus dem Team, auch nicht die Projektleitung, lesen ihn. Ein Entwurf schickt keine E-Mail, ändert keinen Status und zählt nirgends als Feedback. Wer sonst Papiere begutachtet, sieht aber, dass du an einem Feedback arbeitest (siehe [Wer gerade begutachtet](#reviews-in-progress)).

Einen Entwurf kann auch ein [KI-Assistent](./ai-access#review-drafts) für dich anlegen. Dann steht über dem Editor **Entwurf (vom KI-Assistenten angelegt, …)** mit der Zeit. Lies ihn, ändere ihn wie dein eigenes Feedback und gib ihn mit **Bewertung abgeben** ab. Erst dann erfahren die Verfasser\*innen davon. Das abgegebene Feedback sieht aus wie jedes andere.

- **Im Papier finden** zeigt, ob ein Zitat wörtlich im Papier steht. Gesucht wird in jedem Absatz, jeder Überschrift und jedem Listenpunkt einzeln. Ein Zitat über zwei Absätze findet DELEGATOR deshalb nicht, auch wenn jedes Wort stimmt.
- Wurde nach dem Entwurf eine neue Version eingereicht, warnt DELEGATOR: **Dieser Entwurf bezieht sich auf Version 1, aktuell ist Version 2.** Prüfe dann, ob dein Feedback noch passt. Abgeben kannst du trotzdem.
- Ändert sich dein Entwurf woanders, während du das Papier offen hast, etwa in einem anderen Tab oder durch den Assistenten, speichert DELEGATOR deine Änderungen erst wieder, wenn du dich entschieden hast. **Neuen Entwurf laden** übernimmt die gespeicherte Fassung, **Meine Fassung behalten** ersetzt sie durch deine. So überschreibt kein Tab unbemerkt, was ein anderer gespeichert hat.
- Hast du einen Entwurf in DELEGATOR bearbeitet, überschreibt ihn der Assistent nicht ohne deine Zustimmung.
- **Entwurf verwerfen** löscht den Entwurf und leert den Editor.

Öffnest du ein Papier, für das ein Entwurf bereitliegt, bleibt die Seite oben beim Papier. Solange das Formular noch nicht zu sehen ist, steht unten am Bildschirm **Für dieses Papier liegt ein Review-Entwurf bereit**: von wem der Entwurf ist und wann er zuletzt gespeichert wurde, welchen Status er vorschlägt und, falls er für eine ältere Version geschrieben wurde, für welche. **Zum Entwurf** bringt dich zum Formular, der Cursor steht dann im Text. Sobald das Formular auf dem Bildschirm ist, verschwindet der Hinweis.

In den Papierlisten markiert ein Stift-Symbol die Papiere, für die ein Entwurf von dir bereitliegt.

### Wer gerade begutachtet {#reviews-in-progress}

Damit ein Papier nicht doppelt begutachtet wird, sehen alle, die im Team Papiere begutachten, wer schon an einem Feedback zur aktuellen Version eines Papiers arbeitet: den Namen, seit wann und wann der Entwurf zuletzt geändert wurde. Die Zeiten sind auf die Stunde gerundet. Was im Entwurf steht, welchen Status er vorschlägt und ob ihn die Person selbst oder ein KI-Assistent geschrieben hat, sieht niemand außer ihr. Die Delegation sieht davon nichts. Ein Entwurf zu einer älteren Version zählt nicht mehr.

- In den Papierlisten markiert ein Personen-Symbol diese Papiere. Fährst du darüber, steht dort, wer daran arbeitet und seit wann.
- Auf dem Papier steht über dem Formular **Jemand bewertet dieses Papier schon**. Hast du selbst noch keinen Entwurf, öffnet sich der Editor erst, wenn du **Trotzdem ein Review schreiben** wählst. Sprecht euch am besten vorher ab.
- Gibst du ein Feedback ab, während noch jemand anderes an einem arbeitet, nennt die Rückfrage vor dem Abgeben diese Personen noch einmal.
- Hat jemand anderes Feedback abgegeben, seit du deinen Entwurf begonnen hast, weist DELEGATOR dich darauf hin. Dein Entwurf bleibt. Schau dir das Feedback in der Historie an, bevor du deins abgibst.

## Was die Verfasser\*innen erfahren {#author-notification}

Im Papier-Hub sieht die Person, die das Papier geschrieben hat, den neuen Status sofort und dein Feedback unter **Historie**. Das Feedback selbst sieht außer dem Team nur sie. Ihre Betreuenden sehen den Status.

Mit jedem Feedback wird die E-Mail **Feedback zu einem Papier** an die Person fällig, die das Papier geschrieben hat, einmal pro Feedback. Sie nennt das Papier, wer das Feedback gegeben hat (bei anonymem Feedback die gewählte Bezeichnung), und den neuen Status, und verlinkt auf das Papier. Ist die Art auf der Seite [E-Mails](./communication#emails) auf automatisch gestellt, geht sie mit dem nächsten Versand von selbst hinaus. Sonst wartet sie dort, bis jemand sie verschickt.

:::warning Antworten gehen an dich
Antwortet jemand auf diese E-Mail, geht die Antwort an die Adresse der Person, die das Feedback geschrieben hat. Damit sieht sie auch deine E-Mail-Adresse. Bei anonymem Feedback hat die E-Mail keine Antwortadresse.
:::

Mit dem Knopf **Delegierte\*n anschreiben** schreibst du der Person direkt, aus der Liste oder vom Papier aus. Den Knopf gibt es, wenn die Nachrichten der Konferenz eingeschaltet sind und du ein passendes Postfach betreust. Mehr dazu unter [Kommunikation](./communication).

## Papiere bearbeiten und löschen {#editing-and-deleting}

Mit **Bearbeiten** schaltest du auf einem Papier in den Bearbeitungsmodus und korrigierst den Text selbst. **Änderungen speichern** speichert deine Fassung als neue Version und bringt dich zurück zum Papier und zur Bewertung. Der Status bleibt dabei, wie er ist, und es wird keine E-Mail fällig. In der Historie steht die Version als **bearbeitet von** dir, mit dem Abzeichen **Bearbeitet** statt eines Status. Die Person, die das Papier geschrieben hat, liest dort nur, dass ein Teammitglied sie bearbeitet hat, nicht wer. **Viewer** schaltet ohne Speichern zurück. Zitieren geht nur außerhalb des Bearbeitungsmodus.

Wer Papiere begutachtet, kann jedes Papier löschen, auch eingereichte:

1. Klappe unten auf der Seite des Papiers die **Danger Zone** auf.
2. Tippe den angezeigten Titel ab.
3. Klicke auf **Paper endgültig löschen**.

:::danger Endgültig
Das Papier verschwindet mit allen Versionen und allem Feedback. Das lässt sich nicht rückgängig machen. Löschst du einen Tagesordnungspunkt, gehen seine Papiere ebenso verloren (siehe [Gremien und Sitze](./configuration#committees-and-seats)).
:::

Zeigt ein Arbeitspapier **Ungültiges Papierformat**, lässt sich sein Inhalt nicht als Resolution lesen. Lade ihn mit **Rohdaten herunterladen** herunter, wende dich an die Administration und lösche das Papier nicht.

## Textbausteine {#snippets}

Textbausteine sind Absätze, die du in Feedback immer wieder brauchst. Sie gehören nur dir und gelten in allen Konferenzen, in denen du Papiere begutachtest.

1. Öffne in der Teamansicht **Textbausteine verwalten**.
2. Klicke auf **Textbaustein erstellen**.
3. Gib einen **Name des Textbausteins** und den **Inhalt des Textbausteins** ein und speichere. Jeder Name darf bei dir nur einmal vorkommen.

Stellen, die du jedes Mal anders füllst, schreibst du in doppelte geschweifte Klammern, etwa `{{Abschnitt}}`. Fügst du den Baustein ein, fragt DELEGATOR unter **Platzhalter ausfüllen** nach den Werten und setzt sie mit **Textbaustein einfügen** ein.

In der Liste bearbeitest oder löschst du einen Baustein über die Knöpfe in seiner Zeile.

### Textbausteine für KI-Assistenten {#snippets-for-assistants}

Ein [KI-Assistent](./ai-access#review-snippets) liest deine Textbausteine nur, wenn du es erlaubst, und zwar für jeden Baustein einzeln. Das geht über das Roboter-Symbol in der Spalte **KI** oder im Fenster des Bausteins mit **KI-Assistenten dürfen diesen Textbaustein lesen**. Neue Bausteine sind zunächst nicht freigegeben. So kann die Papierkorrektur deine Grußformel aus einem Baustein namens **Signatur** oder **Grußformel** übernehmen und deine Standardabsätze als Vorlage nehmen. Bausteine, die du nicht freigibst, sieht ein Assistent nicht, nicht einmal ihren Namen.

## Fortschritt und Statistik {#progress}

- **Flaggensammlung:** Jede Nation und jeder nichtstaatliche Akteur, den eine Delegation vertritt, ist eine Flagge aus Puzzlestücken, sobald die Zuteilung veröffentlicht ist. Rollen, die niemand vertritt, haben keine Flagge. Eine Nation hat ein Stück pro Tagesordnungspunkt ihrer Gremien. Ein nichtstaatlicher Akteur hat drei: sein Vorstellungspapier und die ersten zwei anderen Papiere, die Feedback bekommen. Ein Stück wird freigeschaltet, wenn ein Papier dazu eingereicht ist, und gefunden, wenn es Feedback hat; Entwürfe zählen nicht. Deckt dein Feedback ein neues Stück auf, zeigt DELEGATOR das gefundene Stück an. Die vollständigsten Flaggen stehen oben. Filtern kannst du nach **Alle**, **Unvollständig**, **Freigeschaltet** und **Vollständig**.
- **Rangliste der Bewertenden:** die zehn Personen, die am häufigsten als Erste ein Papier begutachtet haben, unter erfundenen Namen. Deine eigene Zeile ist mit **Du** markiert.
- **Detaillierte Paper-Statistiken:** die Papiere nach Status, Typ und Gremium, der Feedback-Fortschritt und die Annahmequote. Darunter zeigt **Paper-Verlauf nach Gremium** in 3D, wo die Papiere jedes Gremiums Woche für Woche standen: vorne die Gremien, nach hinten die Wochen, gestapelt nach Status. Gelb ist, was noch auf Feedback wartet. **Als Tabelle anzeigen** nennt die Zahlen aller Gremien je Woche.

### Wie hilfreich ist das Feedback? {#review-feedback}

Unter jedem Feedback fragt DELEGATOR die Autor\*in mit einem Klick, wie hilfreich es war (1 bis 5, danach auf Wunsch Gründe). Das Ergebnis steht für das ganze Team unter **Statistik → Papiere → Wie hilfreich ist das Feedback?**:

- **Überblick**: Durchschnitt, Median, Standardabweichung (wie weit die Bewertungen streuen) und die mittleren 50 % der Bewertungen, dazu wie viele Reviews bewertet wurden. Darunter die Verteilung der Bewertungen und die genannten Gründe.
- **Unterschiede zwischen Reviewer\*innen**: ob das Feedback ähnlich hilfreich ist, egal wer es schreibt. Gezählt werden Reviewer\*innen mit mindestens drei Bewertungen, sichtbar ab drei von ihnen: Streuung und Spannweite ihrer Durchschnitte, eine Verteilung der Durchschnitte und der **Einfluss der Reviewer\*in**, also der Anteil der Unterschiede in den Bewertungen, der darauf zurückgeht, wer das Feedback geschrieben hat. Niemand wird genannt.
- **Aufteilung** nach Ergebnis des Reviews, Papierart und Woche.

Die Bewertungen sind anonym: Gespeichert werden sie ohne Review, Papier und Autor\*in. Gruppen mit weniger als drei Bewertungen zeigen nur ihre Größe, und eine Aufteilung zeigt keinen Durchschnitt, wo sich daraus eine ausgeblendete Gruppe errechnen ließe. Der Schalter **Feedback bewerten** unter **Einstellungen → Status & Funktionen** schaltet die Frage ab.

## Exportieren {#export}

Auf der Seite eines Papiers lädst du es mit **Als PDF exportieren** oder **Typst exportieren** herunter. Ein Arbeitspapier wird als Resolution mit ihrem Kopf gesetzt, alle anderen Papiere als Textdokument im Design der Konferenz (Logo, Akzentfarbe der Konferenzreihe). Der Export nimmt den Text, der gerade im Editor steht, auch ungespeicherte Änderungen im Bearbeitungsmodus. **Text kopieren** legt den Text in die Zwischenablage, etwa um ihn beim Begutachten in ein anderes Programm einzufügen; eine Resolution mit Nummern und Gliederung wie im PDF.
