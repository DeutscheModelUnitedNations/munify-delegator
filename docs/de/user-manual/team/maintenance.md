---
title: Statistiken und Wartung
description: Statistiken, Plausibilitätsprüfung, mögliche Doppelkonten, Helfer, Import und Downloads im Team-Bereich
---

# Statistiken und Wartung

Diese Seite beschreibt die Werkzeuge, mit denen das Team den Zustand einer Konferenz überblickt und ihre Daten pflegt. Die **Statistiken** stehen oben in der Navigation und sind für jedes Teammitglied offen. **Plausibilität**, **Helfer**, **Import** und **Downloads** stehen unter **Wartung** und öffnen nur die **Projektleitung** und die **Teilnehmendenbetreuung** (und Administrator\*innen des Systems). Das **KI-Protokoll** steht ebenfalls unter **Wartung**. Wie ihr KI-Assistenten nutzt, beschreibt eine [eigene Seite](./ai-access).

## Statistiken {#statistics}

Die Seite **Statistiken** zeigt Zahlen und Diagramme über die ganze Konferenz. Keine Zahl nennt eine Person.

Die Statistiken sind nach Themen geordnet. Oben wählst du die **Übersicht** oder eines der sechs Themen **Anmeldung**, **Rollen & Gremien**, **Wer kommt**, **Organisation**, **Papiere** und **Nachrichten**. Jedes Thema hat eine eigene Seite, geteilt in Kapitel, von denen jedes eine Frage beantwortet, etwa „Sind die Gremien voll?“. Links neben den Kapiteln stehen alle Fragen der Seite, ein Klick springt zum Kapitel. Den Link eines Kapitels kannst du weitergeben, er öffnet die Seite an dieser Stelle.

Unter den Themen steht eine Leiste, die auf jeder Seite gilt: der [Filter](#statistics-filter), der [Vergleich mit einem früheren Tag](#history) und, solange sie bevorstehen, die **Tage bis zur Konferenz** und **Tage bis Bewerbungsschluss**, gezählt bis zum Konferenzbeginn und bis zum Ende der Bewerbungsphase, ohne Kulanzzeitraum.

### Wie aktuell die Zahlen sind

Die Zahlen werden nicht bei jedem Aufruf neu berechnet. Der Server rechnet sie regelmäßig im Hintergrund neu, unter dem Filter steht, von wann sie sind (**Stand … Uhr, wird alle 5 Minuten aktualisiert**). Was du gerade geändert hast, erscheint also erst nach der nächsten Aktualisierung. Neu laden hilft nicht früher. Bleibt die Uhrzeit stehen, läuft die Aktualisierung auf dem Server nicht. Wende dich dann an die Administration.

### Der Filter {#statistics-filter}

In der Leiste unter den Themen wählst du unter **Filter**, welche Anmeldungen ein Großteil der Karten zählt:

- **Alle**: jede Anmeldung, beworben oder nicht.
- **Beworben** und **Nicht beworben**: nur Anmeldungen, die ihre Bewerbung abgeschickt haben, oder nur die anderen.
- **Angenommen**: Beworbene mit einer Rolle. Ein Delegationsmitglied zählt mit der Rolle seiner Delegation, ein Staat oder ein nichtstaatlicher Akteur gilt beides als Rolle.
- **Abgelehnt**: Beworbene ohne Rolle. Bevor eine Zuteilung angewendet ist, sind das also alle Beworbenen.

Betreuer\*innen zählen nach den Personen, die sie betreuen: als beworben, wenn eine davon sich beworben hat, und mit Rolle, wenn eine beworbene davon eine Rolle hat. Der Filter merkt sich deine Wahl in diesem Browser.

Immer die ganze Konferenz zeigen, egal was der Filter sagt: **Betreuer\*innen-Übersicht**, **Warteliste**, **Post- & Zahlungsfortschritt**, **Gremien-Auslastung**, **Paper-Übersicht**, alle Karten zu [Nachrichten](#statistics-messages) und das Diagramm **Gremienzuweisung**.

### Vergleichen mit einem früheren Tag {#history}

Beim Öffnen der Statistiken speichert dein Browser einmal am Tag einen Stand der wichtigsten Zahlen. Er bleibt auf deinem Gerät und geht nicht an den Server. Unter **Vergleichen mit** wählst du einen früheren Tag. Einige Karten zeigen dann unter jeder Zahl den Wert von damals und die Veränderung seitdem. Auf einem anderen Gerät oder in einem anderen Browser beginnt die Historie leer.

### Die Übersicht {#statistics-overview}

**Gerade offen** nennt, was gerade auf jemanden aus dem Team wartet: Papiere ohne Feedback, Chats, die auf eine Antwort des Teams warten, Teilnehmende, die weder Post noch Zahlung erledigt haben, und Einträge der Warteliste ohne Platz. Steht nichts davon an, steht dort **Gerade ist nichts offen.** Ein Klick führt zum Kapitel, das die Zahl erklärt.

Darunter hat jedes Thema eine Karte mit seiner wichtigsten Zahl: die Beworbenen, die Personen mit Rolle, die Schulen, wer Post und Zahlung erledigt hat, die Papiere und die Nachrichten von Teilnehmenden. Der Titel der Karte öffnet das Thema, die Fragen darunter führen direkt zu seinen Kapiteln.

### Anmeldung {#statistics-registration}

- **Bewerbungen gesamt**: alle Anmeldungen samt Betreuer\*innen, dazu **Beworben**, **Angenommen**, **Abgelehnt** und **Nicht beworben**.
- **Bewerbungsverlauf**: die Anmeldungen aufsummiert Tag für Tag. Die Mitglieder einer Delegation zählen an dem Tag, an dem die Delegation angelegt wurde.
- **Warteliste**: Einträge insgesamt, davon **Zugewiesen** (mit Platz) und **Nicht zugewiesen**, dazu **Sichtbar** und **Versteckt**.

### Rollen & Gremien {#statistics-roles}

- **Rollenwünsche**: ein drehbares 3D-Diagramm, wie oft Delegationen eine Nation oder einen nichtstaatlichen Akteur an welcher Stelle ihrer Wunschliste genannt haben. Vorne stehen die 15 meistgewünschten Rollen (die mit den meisten Erstwünschen zuerst), nach hinten die Wunschplätze. Grün ist der Teil der Delegationen, der die Rolle bekommen hat. Mit der Maus drehst und zoomst du, ohne Bewegung dreht sich das Diagramm langsam von selbst (nicht, wenn dein System weniger Bewegung wünscht). **Als Tabelle anzeigen** listet alle Rollen mit denselben Zahlen.
- **Einzelteilnehmer\*innen**: für jede Einzelrolle, wie viele sich auf sie beworben haben. Gezählt werden die Wünsche, nicht die zugeteilten Rollen.
- **Beliebtheit der Rollen**: jeder Staat und jeder nichtstaatliche Akteur mit seinen **Plätzen** (bei einem Staat die Sitze aller Gremien, in denen er sitzt, bei einem nichtstaatlichen Akteur seine Delegationsgröße), wie viele Delegationen ihn sich gewünscht haben (**Bewerbungen**), davon als **1. Wunsch**, **2. Wunsch**, **3. Wunsch** und **Später**, und die **gewichtete** Beliebtheit: ein erster Wunsch zählt 1, ein zweiter 0,5, ein dritter ⅓ und so weiter. Rollen, die sich niemand gewünscht hat, stehen mit 0 da. Ohne Sortierung sind die Rollen nach Plätzen gruppiert, in jeder Gruppe die unbeliebteste zuerst. Unter **Plätze** wählst du eine Größe, ein Klick auf eine Spalte sortiert über alle Größen. So siehst du vor dem Streichen eines Platzes, welche Rolle am wenigsten fehlt. Eine Delegation zählt mit ihrer Bewerbung und ihrer Rolle für den Filter, die Plätze sind immer die aktuellen.
- **Rollenübersicht**: wie viele Personen **Mit Rolle** und **Ohne Rolle** sind und wie viele Delegationen eine Rolle haben (**Delegationen zugewiesen**), getrennt nach **Delegationsmitglieder** und **Einzelteilnehmende**. **Gremienzuweisung** zählt Mitglieder beworbener Staatendelegationen **Mit Gremium** und **Ohne Gremium**. Nichtstaatliche Akteure fehlen dort, da nur Staaten Sitze in Gremien haben.
- **Gremien-Auslastung**: je Gremium die Sitze (Staaten mal Sitze pro Delegation) und wie viele davon Mitglieder beworbener Delegationen innehaben.

### Wer kommt {#statistics-participants}

- **Teilnehmerverteilung**: Delegationsmitglieder, Einzelteilnehmende und Betreuer\*innen.
- **Altersverteilung** und **Altersdurchschnitt nach Gremium**: das Alter am Ende der Konferenz. Wer kein Geburtsdatum hinterlegt hat, fehlt im Diagramm. Ein Hinweis darüber nennt, wie viele das sind.
- **Geschlecht**: je für Delegationsmitglieder, Einzelteilnehmer\*innen, Betreuer\*innen, die selbst kommen, und alle Teammitglieder. Die Teammitglieder zählen unabhängig vom Filter.
- **Herkunftsverteilung**: das Land der Anschrift, nicht die Staatsangehörigkeit. Personen ohne Anschrift fehlen. Das Kreisdiagramm zeigt die zehn häufigsten Länder und fasst den Rest als **Sonstige** zusammen, das Balkendiagramm die 15 häufigsten.
- **Geografische Verteilung**: eine Karte mit Markierungen je Postleitzahlbereich (die ersten drei Ziffern). Unter **3D-Säulen** kippt die Karte, und jeder Bereich wird zu einer Säule, deren Höhe und Farbe die Zahl der Personen zeigen. **Punkte** schaltet zurück. Die Schaltfläche mit den vier Ecken zeigt die Karte samt dieser Umschaltung im Vollbild (**Esc** beendet es).
- **Schulstatistik**: Delegationsmitglieder und Einzelteilnehmende nach ihrer eigenen Schule, als Balkendiagramm der 15 größten oder als Tabelle aller.
- **Betreuer\*innen-Übersicht**: Eine Betreuungsperson gilt als **Angenommen**, sobald eine betreute Person eine Rolle hat. **Plant Anwesenheit** heißt, dass sie selbst zur Konferenz kommen will. Die **Detaillierte Aufschlüsselung** kombiniert beides.

### Organisation {#statistics-organisation}

- **Post- & Zahlungsfortschritt**: der Stand der [postalischen Anmeldung](./formalities#postal-registration) und der [Beitragszahlung](./formalities#payments) als **Erledigt**, **Ausstehend** und **Problem**. Gezählt werden alle, die beides erledigen sollen: Delegationsmitglieder und Einzelteilnehmende mit Rolle und Betreuer\*innen, die selbst kommen. Wer noch gar keinen Status hat, zählt als ausstehend. Die **Abschlussübersicht** zeigt, wer **Keines**, **Nur Post**, **Nur Zahlung** oder **Beides** erledigt hat.
- **Geld unterwegs**: Überweisungen, die Zahlende als erledigt gemeldet haben, und was davon schon eingegangen ist. Siehe [Beitragszahlung](./formalities#payments).
- **Post unterwegs**: Unterlagen, die als verschickt gemeldet sind, wie lange die Post braucht und was womöglich verloren ging. Siehe [postalische Anmeldung](./formalities#postal-registration).
- **Ernährungsweise**: je für Delegationsmitglieder, Einzelteilnehmer\*innen, Betreuer\*innen, die selbst kommen, und alle Teammitglieder. Die Teammitglieder zählen unabhängig vom Filter.

Geld und Post unterwegs sind immer aktuell, sie warten nicht auf die regelmäßige Neuberechnung.

### Papiere {#statistics-papers}

- **Paper-Übersicht**: alle Papiere nach Typ, Status und Gremium, und wie viele **Mit Feedback** und **Ohne Feedback** sind. Solange es keine Papiere gibt, steht dort, dass keine Daten vorliegen.
- **Papiere nach Gremium**: wie viele Papiere es je Gremium gibt, die meisten zuerst.
- **Wie hilfreich ist das Feedback?**: wie Autor\*innen das erhaltene Feedback bewertet haben, anonym, mit den Unterschieden zwischen Reviewer\*innen (ohne Namen), siehe [Wie hilfreich ist das Feedback?](./paper-hub#review-feedback).

### Nachrichten {#statistics-messages}

Die Seite **Nachrichten** zählt, was Teilnehmende in den [Nachrichten](./communication#messages) geschrieben haben. Gezählt wird nur, was Teilnehmende geschrieben haben, nie die Antworten des Teams. Von der Teilnehmendenbetreuung ausgeblendete Nachrichten zählen mit, sie wurden ja geschrieben. Keine Karte zeigt einen Text oder einen Namen, und der Filter gilt für keine davon.

- **Nachrichten**: wie viele Nachrichten **An das Team**, **Zwischen Teilnehmenden** und in **Delegationsgruppen**, **Gremiengruppen** und **Rollengruppen** gingen, jeweils mit der Zahl der Chats. **An das Team, nach Postfach** teilt die Nachrichten ans Team auf Teilnehmendenbetreuung, Vorsitz, Gremienberatung, Vertrauenspersonen und Betreuung der Einzelrollen auf. **Vorsitz und Gremienberatung nach Gremium** zeigt dasselbe je Gremium. Die Vertrauenspersonen stehen immer nur zusammen da, nie einzeln.
- **Nachrichten pro Tag**: je Tag die Nachrichten ans Team, zwischen Teilnehmenden und in Gruppen, gestapelt.
- **Wann geschrieben wird**: eine Wärmekarte nach Wochentag und Uhrzeit. Je dunkler ein Feld, desto mehr Nachrichten fielen in diese Stunde.
- **Wer schreibt**: wie viele der Teilnehmenden mit veröffentlichter Rolle mindestens einmal geschrieben haben, insgesamt und je Art von Chat, dazu die Nachrichten pro Chat.
- **Antworten des Teams**: die mittlere Zeit (Median), bis das Team antwortet, über alle Postfächer. Eine Frage ist eine Nachricht, mit der ein Chat beginnt oder die auf eine Antwort des Teams folgt. Beantwortet ist sie mit der nächsten Nachricht des Teams. **Warten auf Antwort** zählt die Chats, in denen zuletzt die teilnehmende Person geschrieben hat und die nicht im Archiv liegen. **Archiviert** zählt die archivierten Chats.
- **Wer wem schreibt**: ein Netz aus Gremien und Einzelrollen. Ein Pfeil führt von denen, die eine Direktnachricht schreiben, zu denen, die sie lesen. Je dicker er ist, desto mehr Nachrichten. Eine Schleife steht für Nachrichten innerhalb desselben Gremiums. **Ohne Gremium** fasst Delegierte ohne Gremium und Personen ohne Platz zusammen. **Als Tabelle anzeigen** listet dieselben Zahlen.

:::note Kleine Zahlen
Die Statistiken sieht das ganze Team. Eine kleine Zahl könnte deshalb verraten, wer geschrieben hat, etwa wenn nur eine Person an die Vertrauenspersonen geschrieben hat. Die Aufteilung nach Postfach und nach Gremium zeigt Werte von 1 bis 4 deshalb nur als **<5**. Solange sich ein solcher Wert aus der Summe ausrechnen ließe, stehen weitere Werte als **verborgen**, die kleinsten zuerst. Die Summen, die Tage, die Wärmekarte und das Netz zeigen genaue Zahlen. Haben alle zusammen nur 1 bis 4 Nachrichten an das Team geschrieben, und alle an dasselbe Postfach, verrät die Summe deshalb, wie viele es dort waren.
:::

## Plausibilität {#plausibility}

Die Seite **Plausibilität** listet Personen, bei denen etwas nicht zusammenpasst. Jede Prüfung steht in einem eigenen Kasten mit ihrer Regel und der Zahl der Funde. Ein Klick auf einen Namen öffnet die [Teilnehmendenkarte](./participants#user-card) der Person. Die Prüfungen laufen über alle, die sich in dieser Konferenz angemeldet haben, auch wenn sie sich noch nicht beworben haben. Keine Prüfung ändert etwas oder verschickt etwas: Was zu tun ist, entscheidest du.

### Altersgrenzen {#age-limits}

Oben steht, welche Altersgrenzen die Konferenz hat. Gesetzt werden sie in den [Einstellungen](./configuration) im Reiter **Allgemeines** unter **Altersgrenzen**: **Mindestalter Teilnehmende**, **Höchstalter Teilnehmende** und **Mindestalter Betreuende**. Gemessen wird am ersten Konferenztag, und eine leere Grenze schaltet ihre Prüfung aus. Eine Prüfung, die die Grenzen ausschalten, fehlt auf der Seite.

:::note Was die Altersgrenzen bewirken
Wer außerhalb der Grenzen liegt, sieht beim Bewerben und auf dem Dashboard einen Hinweis und erscheint hier. Anmelden und einer Delegation beitreten kann die Person trotzdem. Eine Bewerbung lässt sich aber nicht abschicken, solange jemand darin außerhalb der Grenzen liegt, siehe [Altersgrenzen](./configuration#age-limits).
:::

- **Teilnehmende\*r zu jung**: Teilnehmende, die zu Konferenzbeginn jünger als das Mindestalter sind.
- **Teilnehmende\*r zu alt**: Teilnehmende über dem Höchstalter, die aber noch zu jung sind, um Betreuer\*in zu sein. Der Kasten fehlt, wenn es dieses Alter zwischen beiden Grenzen nicht gibt.
- **Sollte Betreuer\*in sein**: Teilnehmende über dem Höchstalter, die alt genug zum Betreuen sind.
- **Sollte kein\*e Betreuer\*in sein**: Betreuende, die jünger als das Mindestalter für Betreuende sind.

### Unvollständige oder ungültige Daten {#incomplete-data}

**Unvollständige oder ungültige Daten** listet Teilnehmende und Betreuende, deren Profil das Konto-Formular nicht mehr erfüllt: Eine Pflichtangabe fehlt oder ist ungültig. Bei ihrer nächsten Anmeldung schickt DELEGATOR diese Personen zuerst auf ihre Kontoseite, damit sie die Angaben ergänzen.

### Mögliche Doppelkonten {#duplicates}

Wer eine Betreuungsnotiz trägt und sich mit einem neuen Konto wieder anmeldet, ließe die Notiz sonst beim alten Konto zurück. Deshalb sucht DELEGATOR nach Konten, die zu derselben Person gehören könnten wie ein früheres Konto. Die Entscheidung trifft immer die Teilnehmendenbetreuung. Die betroffenen Personen erfahren davon nichts.

**Womit verglichen wird.** Verglichen werden die Personen dieser Konferenz mit allen, die an einer schon beendeten Konferenz teilgenommen haben oder eine Notiz tragen. Name, Geburtsdatum, E-Mail-Adresse, Telefonnummer, Notfallkontakt und Adresse tragen je einen Teil zur Übereinstimmung bei. Namen werden auch über verschiedene Schriften hinweg verglichen. Kein Merkmal reicht allein: Ein Paar erscheint erst ab 60 % Übereinstimmung. Ein Treffer ist ein Hinweis, kein Beweis, denn Geschwister und Zwillinge ähneln sich sehr.

**Wann gesucht wird.** Ändert eine Person ihr Profil oder ändert das Team es, vergleicht DELEGATOR dieses Konto im Hintergrund neu. Die ganze Konferenz prüfst du mit **Erneut prüfen**, am besten nach dem Ende der Bewerbungsphase und vor der [Sichtung](./assignment#sighting), damit die Notizen dort schon bei der richtigen Person stehen. Danach meldet die Seite, wie viele mögliche Doppelkonten sie hält. Eine neue Prüfung aktualisiert die Prozentwerte, ändert aber keine Entscheidung. Ein offenes Paar, das sie nicht mehr findet, verschwindet.

**Ein Paar prüfen.** Jedes Paar zeigt beide Konten nebeneinander: Name, Geburtsdatum, E-Mail-Adresse, Telefonnummer, Notfallkontakt, Adresse, **Konto seit**, die **Globale Notizen** und die Konferenzen, an denen jedes teilgenommen hat. Markiert sind die Zeilen, in denen sich die Konten ähneln, oben in der Ecke steht die Übereinstimmung in Prozent. Der Kasten **Mögliche Doppelkonten** weiter oben listet die offenen Paare, ein Klick springt zum Paar.

**Entscheiden.**

- **Gleiche Person** bestätigt das Paar. Es wandert unter **Bestätigt** und trägt ein rotes Verknüpfungssymbol.
- **Verschiedene Personen** verwirft das Paar. Es wandert unter **Verworfene Paare**, die zugeklappt am Ende stehen.
- **Wieder offen** nimmt eine Entscheidung zurück. Das Paar ist dann wieder offen, als hätte niemand entschieden.

**Was eine Bestätigung bewirkt.**

- Die Notizen folgen der Person: Die Teilnehmendenkarte zeigt oben neben der eigenen Notiz jede **Notiz auf dem verknüpften Konto**, und die Warnung in der [Sichtung](./assignment#sighting) zählt sie mit.
- Der Reiter **Verlauf** der Teilnehmendenkarte listet auch die Konferenzen der verknüpften Konten, markiert mit dem Namen des anderen Kontos.
- Bestätigungen gelten weiter: Sind A und B dieselbe Person und B und C, dann auch A und C. DELEGATOR legt solche Paare selbst an und bestätigt sie. Sie tragen den Hinweis **Über andere bestätigte Konten verknüpft** und haben keine eigenen Knöpfe. Öffnest du eines der Paare, die jemand bestätigt hat, wieder oder verwirfst es, nimmt DELEGATOR die so entstandenen Paare zurück.
- Solange ein Paar offen oder bestätigt ist, darf die Teilnehmendenbetreuung Name und Notizen auch des anderen Kontos lesen, ohne dessen Kontaktdaten.

**Was Verwerfen bewirkt.** Nichts wird verknüpft. Die Namen bleiben auf der Seite sichtbar, damit du die Entscheidung zurücknehmen kannst, die Notiz des anderen Kontos aber nicht mehr.

:::warning Widersprüchliche Entscheidungen
Würde eine Bestätigung zwei Konten zu einer Person machen, deren Paar schon als verschiedene Personen verworfen ist, lehnt DELEGATOR sie ab: „A und B sind als verschiedene Personen markiert, wären mit dieser Bestätigung aber dieselbe. Öffne das Paar der beiden zuerst wieder.“ Prüfe dann, welche der beiden Entscheidungen falsch ist.
:::

## Helfer {#helper}

Die Seite **Helfer** hat ein Werkzeug: **Anwesenheit aller Teilnehmenden umschalten**. **Alle auf "Abwesend" setzen** und **Alle auf "Anwesend" setzen** setzen die Anwesenheit aller, die in dieser Konferenz angemeldet sind (Delegationsmitglieder, Einzelteilnehmende und Betreuer\*innen), auf denselben Wert, egal was vorher eingetragen war. Vorher fragt die Seite nach einer Bestätigung.

Die Anwesenheit entscheidet, wer ein [Zertifikat](./formalities#certificates) bekommt. Ist die Konferenz beendet und das Zertifikat freigegeben, wird für alle, die als anwesend gelten, die E-Mail **Zertifikat verfügbar** fällig. Sie geht automatisch raus, wenn diese Art eingeschaltet ist, sonst wartet sie auf der Seite [E-Mails](./communication#emails).

:::warning Überschreibt jede einzelne Eintragung
Der Helfer gilt für alle Angemeldeten, auch für die ohne Rolle oder ohne abgeschickte Bewerbung, und ersetzt alles, was vorher eingetragen war. Ein Zurück gibt es nicht. Wer danach anders zählen soll, muss einzeln geändert werden, etwa über den [Import](#import).
:::

## Import {#import}

Auf der Seite **Import** übernimmst du unter **Präsenzdaten importieren** die Anwesenheit aus CHASE. CHASE erfasst während der Konferenz bei jeder Anwesenheitsfeststellung, wer im Gremium ist. Daraus setzt der Import hier, wer anwesend war, und damit, wer ein [Zertifikat](./formalities#certificates) bekommt.

### Woher die Daten kommen {#import-source}

- **Mit verbundener CHASE-Instanz** (siehe [CHASE-Verbindung](./overview#chase-link)) fragt die Seite beim Öffnen CHASE selbst. Ein Hinweis nennt, wann sie gelesen hat. **Neu lesen** fragt erneut. Hat CHASE noch nichts gemeldet oder ist es nicht erreichbar, steht das dort.
- **Ohne Verbindung** lädst du die JSON-Datei hoch, die CHASE auf seiner Statistikseite als Präsenzexport anbietet. Ist die Datei kein solcher Export, meldet die Seite **Die Datei ist kein Präsenzexport aus CHASE. Bitte lade sie in CHASE auf der Statistikseite erneut herunter.**
- Mit Verbindung steht der Datei-Upload unter **Aus einer Datei importieren**, etwa für eine Konferenz, die auf einer anderen CHASE-Instanz lief. Eine hochgeladene Datei hat Vorrang. Lade die Seite neu, um wieder die Daten aus CHASE zu sehen.

### Die Vorschau {#import-preview}

Die Seite teilt alle Personen aus CHASE in Anwesende und Abwesende, getrennt nach zwei Gruppen:

- **Delegierte** werden bei jeder Feststellung ihres Gremiums als anwesend oder abwesend erfasst. Als anwesend gilt, wer mindestens beim eingestellten **Schwellwert** (zu Beginn 20 %) der Feststellungen anwesend war. Delegierte ohne jede Feststellung erscheinen nicht.
- **Nichtstaatliche Akteure** werden nur beim Betreten eines Gremiums gescannt. Als anwesend gilt, wer die **Mindestanzahl Check-ins** (zu Beginn 3) erreicht, gleich in welchem Gremium. Wer nie gescannt wurde, steht mit 0 Check-ins unter den Abwesenden.

Schwellwert und Mindestanzahl verschieben die Personen sofort zwischen den Tabellen. Gespeichert wird dabei nichts. Ein Klick auf eine Zeile zeigt jede einzelne Erfassung der Person mit Zeit, Gremium und Status und öffnet über ihre E-Mail-Adresse die Teilnehmendentabelle.

### Speichern {#import-save}

Unter jeder Tabelle steht ein eigener Knopf **Speichern**. Er setzt nach einer Bestätigung alle Personen dieser Tabelle auf anwesend (unter **Anwesend**) oder abwesend (unter **Abwesend**). Personen werden über ihre E-Mail-Adresse gefunden. Wer in keiner Tabelle steht, bleibt unverändert. Eine E-Mail-Adresse ohne Konto in DELEGATOR lehnt DELEGATOR ab, die übrigen Zeilen werden trotzdem gespeichert.

Wie beim [Helfer](#helper) wird für alle, die danach als anwesend gelten, die E-Mail **Zertifikat verfügbar** fällig, sobald die Konferenz beendet und das Zertifikat freigegeben ist.

:::tip Alle zurücksetzen
Der Import ändert nur, wer in den Tabellen steht. Sollen vorher alle denselben Stand haben, setze sie zuerst mit dem [Helfer](#helper) zurück und importiere danach.
:::

## Downloads {#downloads}

Die Seite **Downloads** bündelt die Dateien, die das Team außerhalb von DELEGATOR braucht. Jede Datei entsteht in dem Moment, in dem du klickst, aus dem aktuellen Stand. Sie enthält, was du mit deinen Rollen lesen darfst, und das sind oft Namen und E-Mail-Adressen. Behandle die Dateien entsprechend.

### CSV-Einstellungen {#csv-settings}

Unter **CSV-Export-Einstellungen** wählst du **Trennzeichen** und **Zeichenkodierung** für die CSV-Dateien dieser Seite. Voreingestellt sind Semikolon und UTF-8. Für Excel empfiehlt die Seite UTF-8 mit BOM. Die Wahl merkt sich dein Browser. Die Dateien für den Badge-Generator nutzen immer Komma und UTF-8, da der Generator nur das liest.

### Namensschild-Daten {#badges}

**Namensschild-Daten** liefert CSV-Dateien für den Badge-Generator. Lade eine Datei herunter, öffne den Generator mit dem Pfeil daneben (**Badge-Generator öffnen**), lade die CSV dort hoch, wähle Namensschild oder Länderschild und drucke das PDF.

- **Je Gremium**: die Delegierten mit ihrem Staat und dem Kürzel des Gremiums.
- **Nichtstaatliche Akteure**, **Einzelteilnehmer\*innen** (mit zugeteilter Rolle) und **Teammitglieder**: Name und Rolle unter der UN-Flagge.
- **Betreuer\*innen**: nur, wer mindestens eine betreute Person mit Platz hat.
- **Länderschilder (alle Gremien)**: ein Schild für jeden Platz am Gremientisch, also jeden Staat des Gremiums und jeden nichtstaatlichen Akteur mit jemandem darin, ohne Namen. Nichtstaatliche Akteure ohne Gremium bekommen je ein Schild.

Jede Zeile eines Namensschilds trägt neben Name, Pronomen und Rolle die ID der Person und ihre Einwilligung zur Bildnutzung in dieser Konferenz. Sortiert ist nach Rolle, dann nach Nachname.

**NSA-Karten (PDF)** druckt für jedes Mitglied einer Delegation eines nichtstaatlichen Akteurs eine Karte im Format A6, vier auf einer A4-Seite mit Schnittlinien. Sie trägt Namen, Akteur und Symbol sowie einen signierten QR-Code, den der Scanner in CHASE prüft. Die Karte gilt bis zum Tag nach dem Konferenzende. Ein erneuter Download macht nichts ungültig und liefert dieselben Karten. Eine verlorene Karte ersetzt du einzeln in der Teilnehmendenkarte mit **Neue Karte**. Danach lassen sich die früheren Karten dieser Person nicht mehr scannen.

#### Unvollständige Anmeldungen aussortieren {#incomplete-badges}

Oben rechts in **Namensschild-Daten** und in **Namensschilder nach Tischen** steht je ein Schalter **Unvollständige Anmeldungen aussortieren**. Ist er an, fehlen in den Dateien dieses Abschnitts alle, bei denen noch etwas offen ist. Sie stehen stattdessen gesammelt in der Datei **Unvollständige Anmeldungen**, erst die Staaten, dann alle anderen. So liegt kein Namensschild auf dem Tisch, dessen Person vorher noch zur Teilnehmendenbetreuung muss.

Offen ist etwas, solange einer dieser Punkte nicht auf **Erledigt** steht: die Beitragszahlung, die verbindliche Anmeldung, bei Minderjährigen die Einwilligung der Erziehungsberechtigten und die Einwilligung zur Bildnutzung samt Fotostatus. Es zählt dasselbe wie bei den Formalitäten in der Teilnehmendenkarte. Betreuende, die nicht selbst kommen, haben nichts offen. Teammitglieder, Länderschilder und NSA-Karten betrifft der Schalter nicht.

Jede Datei zeigt den Stand beim Herunterladen. Lade die Dateien mit und ohne offene Punkte deshalb direkt nacheinander herunter. Dateien ohne die Aussortierten tragen `complete` im Namen.

Die [Prüfung am Einlass](./formalities#entrance-check) achtet auf dieselben Punkte: Wessen Namensschild aussortiert ist, den schickt die Check-in-Seite zur Teilnehmendenbetreuung statt zum Tisch.

### Namensschilder nach Tischen {#badges-by-table}

Dieselben Namensschilder, aufgeteilt auf die Tische der [Anmeldung vor Ort](./formalities#check-in): eine Datei pro Tisch, sortiert wie das Tischschild. Die Aufteilung folgt der gespeicherten Anzahl der Namensschild-Gruppen, die du über **Aufteilung ansehen** findest. Teammitglieder fehlen hier, da sie ihr Namensschild nicht am Eingang abholen. Solange niemand einen Platz hat, gibt es keine Tische.

### Registrierungslisten {#registration-lists}

Vier CSV-Dateien, sortiert nach Rolle und Namen:

- **Delegationen**: Mitglieder von Staatendelegationen mit Land und Gremium.
- **Nichtstaatliche Akteure**: Mitglieder der Delegationen nichtstaatlicher Akteure.
- **Einzelteilnehmer\*innen**: mit zugeteilter Rolle.
- **Betreuer\*innen**: alle, mit der Spalte **Betreuer\*in plant eigene Anwesenheit**.

Die Spalten **Beitragszahlung**, **Teilnahmebedingungen**, **Einwilligung der Erziehungsberechtigten** und **Einwilligung Bildnutzung** sind leer, wenn alles erledigt ist, tragen `X`, solange etwas aussteht, und `P` bei einem Problem. Für Volljährige bleibt die Einwilligung der Erziehungsberechtigten leer. **Volljährig** zeigt `Y` oder `N`.

### Teilnehmendenstatus {#participant-status}

**Teilnehmendenstatus herunterladen** liefert eine CSV mit einer Zeile je Person mit Platz: Mitglieder von Staaten- und Akteursdelegationen, Einzelteilnehmende mit Rolle und Betreuer\*innen, die selbst kommen. Sie enthält ID, E-Mail-Adresse, Name, Rolle, Gremium, die Betreuer\*innen, jeden einzelnen Status der Formalitäten, die Einwilligung zur Bildnutzung, die Zahlung, die Anwesenheit und zwei Zusammenfassungen: den Stand der postalischen Unterlagen und welche von Post und Zahlung noch offen sind. Spaltennamen und Werte sind englisch.

### QR-Code für das digitale Namensschild {#nametag-qr}

**QR-Code herunterladen (PDF)** erzeugt einen Aushang für den Schalter der Teilnehmendenbetreuung. Der QR-Code öffnet die Seite **Digitales Namensschild** der Person, die ihn scannt. Wer am Schalter etwas klären möchte, scannt den Code und steht kurz darauf ganz oben in der [Befehlspalette](./overview#command-palette) (Strg+K) der Projektleitung und der Teilnehmendenbetreuung. So findet ihr die Person, ohne dass sie ihren Namen buchstabieren muss.

Vorgeschlagen wird nur, wer über den QR-Code (oder einen anderen Link von außerhalb der App) auf die Seite kommt. Wer das Namensschild im eigenen Dashboard öffnet, erscheint nicht: Diese Person scannt den Aushang oder zeigt euch ihren Code, den ihr mit der Kamera der Befehlspalette scannt. Auch Personen auf der Warteliste und Teammitglieder erscheinen nicht. Nach 10 Minuten verschwindet der Vorschlag wieder.

### Gremiendaten und Referenzdaten {#committee-data}

- **Gremiendaten**: je Gremium eine CSV der Delegierten mit Staat (Code und Name), Vor- und Nachname und E-Mail-Adresse.
- **Alle Nationen**: jeder Staat, der in einem Gremium der Konferenz sitzt, mit Alpha-2- und Alpha-3-Code, Namen und Regionalgruppe.

### Integrationsexporte {#integration-exports}

**CHASE Seed-Daten** ist eine JSON-Datei, mit der eine CHASE-Instanz die Konferenz einliest: Gremien und Themen, Staaten und nichtstaatliche Akteure, Delegierte, Einzelteilnehmende, Betreuer\*innen und das Team, jeweils mit Namen und E-Mail-Adresse. Ist CHASE verbunden, hält die Verbindung es ohnehin aktuell. Die Datei steht dann eingeklappt darunter und wird nur ohne Verbindung gebraucht.
