---
title: Formalitäten und Konferenz vor Ort
description: Zahlungen und postalische Anmeldung abhaken, den Check-in vorbereiten, mit dem Scanner arbeiten und Zertifikate ausstellen
---

# Formalitäten und Konferenz vor Ort

Bevor jemand an der Konferenz teilnimmt, müssen der Beitrag bezahlt und die Unterlagen per Post eingegangen sein. Vor Ort holen die Teilnehmenden ihre Namensschilder ab, das Team scannt sie bei Check-ins, und nach der Konferenz gibt es Zertifikate. Dafür gibt es im Team-Bereich unter **Arbeitsabläufe** fünf Seiten:

| Seite                     | Wofür                                           | Wer sie öffnen darf                                                |
| ------------------------- | ----------------------------------------------- | ------------------------------------------------------------------ |
| **Beitragszahlung**       | Überweisungen zuordnen und bestätigen           | **Projektleitung**, **Teilnehmendenbetreuung**                     |
| **Anmeldeunterlagen**     | was Teilnehmende in der App unterschreiben      | **Projektleitung**, **Teilnehmendenbetreuung**, **Inhaltsleitung** |
| **Postalische Anmeldung** | eingegangene Briefe abhaken                     | **Projektleitung**, **Teilnehmendenbetreuung**                     |
| **Anmeldung vor Ort**     | Namensschild-Tische und QR-Code für den Eingang | **Projektleitung**, **Teilnehmendenbetreuung**                     |
| **Einlass & Anwesenheit** | Scanner: Personen prüfen und Check-ins erfassen | das ganze Team                                                     |

Was auf diesen Seiten der **Teilnehmendenbetreuung** vorbehalten ist, darf auch die **Projektleitung**. Alle Status einer Person findest du außerdem in ihrer [Teilnehmendenkarte](./participants#user-card): Zahlung, Unterlagen, Zugangsausweis und Anwesenheit im Reiter **Formalitäten & Zugang**.

## Zahlungen {#payments}

### Wie Teilnehmende zahlen

Sobald **Zahlungen** eingeschaltet ist (siehe [Status und Phasen](./configuration#stages)), erzeugen Teilnehmende auf ihrem Dashboard eine Überweisungs-Referenz und überweisen den Beitrag mit ihr als Verwendungszweck. Wie das für sie aussieht, steht unter [Zahlung](../participant/dashboard#payment).

- Eine Referenz kann mehrere Personen abdecken. Der Betrag ist dann der **Teilnahmebeitrag** mal die Zahl der Personen.
- Mitbezahlen kann man für sich selbst, die eigene Delegation, die Teilnehmenden, die man betreut, und Betreuende, mit denen man eine betreute Person teilt. Alles andere lehnt DELEGATOR ab.
- Wer schon bezahlt hat, erstellt keine neue Referenz und kann in keine neue aufgenommen werden.
- Wer eine Referenz erstellt hat, kann sie mit **Zahlung neu beginnen** verwerfen. Sie bleibt hier auffindbar und ist als verworfen markiert, damit du eine Überweisung, die doch noch mit ihr kommt, trotzdem zuordnen kannst.
- Mit **Ich habe überwiesen** sagen Teilnehmende, dass sie überwiesen haben. Die Seite zeigt das bei der Referenz an, am Zahlungsstatus ändert es nichts: Den setzt weiter nur ihr, wenn das Geld da ist.
- Ist in den [Überweisungsinformationen](./configuration#payment-details) kein Beitrag hinterlegt, lässt sich keine Referenz erstellen.

Eine Referenz besteht aus 16 Zeichen in Vierergruppen mit Bindestrichen, etwa `ACDE-FH34-…`. Sie enthält keine leicht verwechselbaren Zeichen.

### Eine Zahlung bestätigen {#confirming-a-payment}

Die Seite **Beitragszahlung** hat drei Teile: oben **Zur Prüfung**, die Fälle, die der [Abgleich mit dem Bankkonto](#bank-sync) dir überlässt (siehe [Fälle prüfen](#reviewing)), darunter **Referenz nachschlagen**, zuletzt eingeklappt **Automatisch bestätigt**, die Zahlungen, die der Abgleich selbst als erhalten markiert hat, mit Buchungstag, Referenz, abgedeckten Personen, Betrag und Umsatznummer.

**Referenz nachschlagen** ist für Überweisungen, die der Abgleich nicht erkennen konnte, etwa mit vertippter Referenz, und dafür gemacht, einen Kontoauszug Zeile für Zeile abzuarbeiten:

1. Oben steht die zuletzt bestätigte Transaktion mit Datum. So siehst du, wo du oder jemand anderes aufgehört hat.
2. Gib die Referenz aus dem Verwendungszweck in **Referenzsuche** ein, genau wie sie dort steht. Auch die Befehlspalette (Strg+K) findet Referenzen und öffnet sie auf dieser Seite.
3. Die Seite zeigt die Referenz, wann sie erstellt wurde, den Betrag, der für sie fällig ist, und unter **Referenzierte Teilnehmende** alle Personen, die sie abdeckt. Das Symbol vor jedem Namen zeigt deren Zahlungsstatus, ein Klick auf die Zeile öffnet die Teilnehmendenkarte.
4. Vergleiche den Betrag mit dem, was eingegangen ist. Passt alles, klicke **Als erhalten markieren** (Alt+A). Das Suchfeld leert sich und ist bereit für die nächste Referenz.
5. Passt etwas nicht, klicke **Als Problem markieren**.

Findet die Seite nichts, steht dort **Keine Überweisung mit dieser Referenz gefunden**. Die zuletzt geöffneten Referenzen stehen in einer Liste neben dem Ergebnis, damit du schnell zu einer zurückspringen kannst.

### Was die Knöpfe bewirken

**Als erhalten markieren** speichert den heutigen Tag als Eingangsdatum und setzt den Zahlungsstatus **jeder** Person, die die Referenz abdeckt, auf **Erledigt**. Die zahlende Person selbst zählt nur, wenn sie auch abgedeckt ist. **Als Problem markieren** setzt alle abgedeckten Personen auf **Problem**.

| Status            | Was folgt                                                                                                                                                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ausstehend**    | Der Anfangszustand. Am Einlass erscheint **Beitragszahlung ist noch offen**.                                                                                                                                               |
| **Problem**       | Die E-Mail **Problem mit Unterlagen oder Zahlung** wird fällig. Sie nennt die Zahlung und bittet, sich bei der Teilnehmendenbetreuung zu melden, ohne Details. Am Einlass bleibt die Zahlung offen.                        |
| **Erledigt**      | Die E-Mail **Zahlung eingegangen** wird fällig. Die Person erstellt keine neuen Referenzen mehr und kann in keine neue aufgenommen werden. Am Einlass ist die Zahlung kein offener Punkt mehr.                             |
| **Prüfung nötig** | Setzt nur der [Abgleich mit dem Bankkonto](#bank-sync), wenn er eine Überweisung nicht selbst zuordnen konnte. Keine E-Mail. Teilnehmende und Betreuende sehen weiter **Ausstehend**, am Einlass bleibt die Zahlung offen. |

Beide E-Mails werden nur für Personen mit Platz fällig, sobald die Zuteilung freigegeben ist, und für Betreuende, die selbst mitfahren und eine betreute Person mit Platz haben. Ob sie sofort rausgehen oder auf der Seite [E-Mails](./communication#emails) warten, hängt davon ab, ob die Art auf automatisch steht. Jede dieser E-Mails geht an jede Person höchstens einmal.

### Abgleich mit dem Bankkonto {#bank-sync}

Einmal am Tag liest DELEGATOR die eingegangenen Überweisungen aller Konten aus BuchhaltungsButler und sucht in jedem Verwendungszweck nach Referenzen. Eine Referenz zählt, wo immer sie im Verwendungszweck steht, auch kleingeschrieben, ohne Bindestriche oder über Zeilen umgebrochen.

- **Der Betrag passt** und die Zahlung ist noch offen: Die Referenz wird wie mit **Als erhalten markieren** bestätigt, mit dem Buchungstag als Eingangsdatum.
- **Der Betrag passt nicht**, zu wenig oder zu viel: Alle Personen, die die Referenz abdeckt, stehen auf **Prüfung nötig**.
- **Die Zahlung war schon erledigt**, etwa doppelt überwiesen: Auch dann stehen alle auf **Prüfung nötig**, das Eingangsdatum bleibt.

Nennt eine Überweisung mehrere Referenzen, muss sie deren Summe sein. Unter **Banküberweisungen** zeigt die Seite **Beitragszahlung** bei jeder Referenz, welche Überweisungen der Abgleich ihr zugeordnet hat, mit Betrag, Buchungstag und der Umsatznummer in BuchhaltungsButler.

Der Abgleich fasst eine Überweisung nur einmal an und überschreibt deine Entscheidung nicht.

### Fälle prüfen {#reviewing}

Unter **Zur Prüfung** steht jede Überweisung, die Personen auf **Prüfung nötig** gesetzt hat, als ein Fall, die älteste zuerst; nennt sie zwei Referenzen, ist das ein Fall. Jeder Fall zeigt, was erwartet war, was eingegangen ist und die Differenz, dazu Absender\*in und Verwendungszweck, wie die Bank sie liefert, die Umsatznummer und die abgedeckten Personen. Ist ein Fall entschieden, verschwindet er aus der Liste.

- **Betrag zu niedrig** oder **Betrag zu hoch**: Hake an, wessen Beitrag die Überweisung bezahlt; bei zu wenig sind so viele Personen vorausgewählt, wie der Betrag deckt. **… als erhalten markieren** setzt die Angehakten auf **Erledigt**, mit dem Buchungstag als Eingangsdatum. Die anderen stehen wieder auf **Ausstehend** und zahlen mit einer neuen Referenz. Sind alle angehakt, ist die Referenz als erhalten markiert. **Als Problem markieren** setzt alle auf **Problem**.
- **Schon bezahlt**: Die Referenz war schon eingegangen. **Erstattung nötig – als Problem markieren** setzt alle auf **Problem**, **Kein Handlungsbedarf – bleibt erhalten** setzt sie zurück auf **Erledigt**; das Eingangsdatum bleibt. Hat jemand die Zahlung nur von Hand als bezahlt markiert und ist keine frühere Überweisung erfasst, sagt der Fall das: dann war es meist genau diese Überweisung, und **Kein Handlungsbedarf** ist richtig. Markiert ihr eine Überweisung von Hand, bevor der nächtliche Abgleich sie liest, erkennt der Abgleich sie meist selbst und legt keinen Fall an.
- **Nachricht an überweisende Person** öffnet den Chat mit der Person, die die Referenz erstellt hat. Wer überwiesen hat (etwa ein Förderverein), hat meist kein Konto in DELEGATOR.

Den Status einer einzelnen Person kannst du auch weiter in ihrer Teilnehmendenkarte setzen.

### Rückgängig machen

Auf der Seite **Beitragszahlung** lässt sich eine bestätigte Referenz nicht zurücksetzen: Sie zeigt dann **Die Transaktion wurde mit Überweisung vom … als erhalten markiert!** und nur noch **Schließen**. Den Status einer Person änderst du in ihrer Teilnehmendenkarte im Reiter **Formalitäten & Zugang** bei **Beitragszahlung**. Darunter bei **Zahlung & Downloads** stehen ihre **Zahlungsreferenzen**, mit wem sie geteilt sind und ob sie eingegangen sind.

:::warning Was sich nicht zurückholen lässt
Der Status in der Teilnehmendenkarte gilt nur für diese eine Person, die Referenz bleibt als erhalten markiert. Eine E-Mail, die schon verschickt ist, holt das Zurücksetzen nicht zurück. Steht die Person wieder auf **Ausstehend**, kann sie eine neue Referenz erstellen.
:::

## Anmeldeunterlagen {#documents}

Auf der Seite **Anmeldeunterlagen** legst du fest, was Teilnehmende in der App unterschreiben: die verbindliche Anmeldung, die Einwilligung zur Bildnutzung und die Bedingungen, auf die sie verweisen. Bearbeiten dürfen sie **Projektleitung**, **Teilnehmendenbetreuung** und **Inhaltsleitung**.

Jede neue Konferenz startet mit Kopien der [Dokumentvorlagen](#document-templates) als Entwürfe. Mit dem Plus über der Liste fügst du weitere aus den Vorlagen hinzu oder legst ein leeres Dokument an. Ein Dokument ist entweder **zu unterschreiben** oder ein **Nachschlagedokument** (etwa die Vertragsbedingungen), das andere Dokumente nur verlinken.

### Text, Abschnitte und Felder

Im Reiter **Text** schreibst du das Dokument wie in einem Textprogramm. Dazu kommen:

- **Abschnitte**: Teilnehmende gehen sie einzeln durch. Ein Abschnitt kann eine Bedingung haben, dann erscheint er nur, wenn sie zutrifft.
- **Felder**: Ankreuzfelder, Auswahl, Text, Zahl und Datum. Wählst du ein Feld aus, stellst du es rechts daneben ein: Beschriftung, Hilfetext, Pflichtfeld, Bedingung und eine **Bedeutung**.
- **Platzhalter** wie `{{Name}}` oder `{{Gebühr}}`, die für jede Person mit ihren Angaben gefüllt werden.
- **Links** auf Nachschlagedokumente der Konferenz.

Eine Bedingung besteht aus Regeln: minderjährig oder volljährig zur Konferenz, die Teilnahmeart, oder eine Antwort weiter oben im Dokument. Die Bedeutung sagt, wofür ein Ankreuzfeld oder eine Option steht, etwa „Bildnutzung: Presse“. Namensschilder, CHASE und die Übersichten lesen Antworten über diese Bedeutungen, egal wie das Dokument aufgebaut ist.

Unter **Einstellungen** legst du fest, wer unterschreibt (Delegierte, Einzelteilnehmende, Betreuende) und ob bei Minderjährigen auch die Erziehungsberechtigten unterschreiben, mit dem Text, den sie bestätigen. Die **Vorschau** zeigt das Dokument wie für Teilnehmende; du kannst minderjährig oder volljährig und die Teilnahmeart umschalten und mit **Prüfen** sehen, was vor dem Unterschreiben noch fehlt. Gespeichert wird dabei nichts.

### Veröffentlichen

Teilnehmende sehen nur veröffentlichte Fassungen. Änderungen am Entwurf speicherst du mit **Speichern**; erst **Veröffentlichen** macht daraus die nächste Fassung. Der Dialog zeigt, was sich gegenüber der letzten Fassung geändert hat, und fragt, ob alle neu unterschreiben müssen:

- Bei Tippfehlern und Formulierungen gelten bisherige Unterschriften weiter.
- Ändert sich, wozu Personen zustimmen, wählst du **Alle unterschreiben neu**. Ihre Unterschriften werden ungültig, und sie unterschreiben die neue Fassung.

Ein Dokument, das noch nie veröffentlicht wurde, kannst du löschen. **Auf Vorlage zurücksetzen** ersetzt den Entwurf durch die aktuelle Vorlage; veröffentlichte Fassungen bleiben davon unberührt.

### Wer wie weit ist

In der Teilnehmendenliste zeigt die Spalte **Anmeldeunterlagen** für jede Person einen Stand: offen, begonnen, neu zu unterschreiben, wartet auf Erziehungsberechtigte, in Prüfung, Problem oder vollständig. Die Statistik zeigt denselben Stand pro Dokument und die Unterschriften pro Tag.

Auf der Personenkarte stehen unter **Formalitäten** alle Dokumente der Person mit Stand, Datum und PDF. Die Teilnehmendenbetreuung kann dort:

- ein Dokument **zur Prüfung** oder als **Problem** markieren. Die Markierung steht über jeder Unterschrift und taucht in der Übersicht auf.
- eine Unterschrift **zurücknehmen**. Die Person unterschreibt dann neu, und ein Blatt der Erziehungsberechtigten dazu wird ersetzt.
- **Auf Papier unterschrieben** eintragen: du füllst das Dokument so aus, wie es auf dem Papier steht, und gibst den Tag an.
- beim Blatt der Erziehungsberechtigten festhalten, ob unterschrieben und Ort und Datum eingetragen wurden, wenn der Scan es nicht sicher lesen konnte. Unklare Blätter stehen in der Übersicht.

Erinnerungsmails zählen ab der ersten Veröffentlichung, was die Person noch unterschreiben muss oder ob ihr Blatt der Erziehungsberechtigten noch nicht abgeschickt oder verloren ist.

## Dokumentvorlagen {#document-templates}

Systemadmins pflegen die Vorlagen unter **Dokumentvorlagen** im Kontomenü, mit demselben Editor, aber ohne Fassungen. Eine geänderte Vorlage erreicht neue Konferenzen sofort. Bestehende Konferenzen übernehmen sie über **Auf Vorlage zurücksetzen** oder fügen sie über **Aus Vorlagen** neu hinzu.

## Postalische Anmeldung {#postal-registration}

### Was Teilnehmende schicken

Sobald **Postalische Anmeldung** eingeschaltet ist, laden Teilnehmende ihre Unterlagen als PDF herunter, unterschreiben sie und schicken die Originale an die Postadresse aus den [Dokumenten und Vorlagen](./configuration#documents). Wie das für sie aussieht, steht unter [Postalische Anmeldung](../participant/dashboard#postal-registration). Das PDF enthält:

- die **Verbindliche Anmeldung**,
- die **Einwilligung der Erziehungsberechtigten**, wenn die Person zu Konferenzbeginn noch nicht 18 ist,
- die **Einwilligung Bildnutzung**,
- die Teilnahmebedingungen, die nur angehängt werden und keinen eigenen Status haben.

Auf jeder Seite steht ein QR-Code, der die Person und die Konferenz nennt und von DELEGATOR signiert ist. Fehlen jemandem die Unterlagen, lädt die Teilnehmendenbetreuung sie in der Teilnehmendenkarte im Reiter **Formalitäten & Zugang** mit **Unterlagen herunterladen** herunter.

### Die Status je Dokument

| Feld                                        | Werte                                                                                                                                           |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Verbindliche Anmeldung**                  | **Ausstehend**, **Problem**, **Erledigt**                                                                                                       |
| **Einwilligung der Erziehungsberechtigten** | wie oben, nur bei Minderjährigen. Bei Volljährigen steht dort **Keine Einwilligung der Erziehungsberechtigten benötigt**.                       |
| **Einwilligung Bildnutzung**                | **Ausstehend**, **Problem**, **Erledigt**                                                                                                       |
| **Fotostatus**                              | **Noch nicht festgelegt**, **Keine Fotos erlaubt**, **Teilweise erlaubt – Einwilligung im Einzelnen prüfen**, **Fotos uneingeschränkt erlaubt** |
| **Ablagenummer**                            | eine Zahl je Person                                                                                                                             |

Der **Fotostatus** sagt, was die Person auf der Einwilligung zur Bildnutzung angekreuzt hat. Er steht in den Daten für die gedruckten Namensschilder auf der Seite [Downloads](./maintenance#downloads).

### Einen Stapel Briefe abarbeiten {#processing-letters}

1. Öffne **Postalische Anmeldung**, Reiter **Person prüfen**. Die Seite hat drei Reiter, einen je Art zu arbeiten, und öffnet den, den du zuletzt benutzt hast. Du kannst mit der Kamera scannen, mit einem Handscanner, der in das Suchfeld tippt, oder nach Name, E-Mail oder ID suchen.
2. Scanne den QR-Code auf einer Seite des Briefs. Neben dem Scanner öffnet sich die Person mit Name, Geburtsdatum und allen Status, auf dem Handy von unten über dem Scanner. Vergleiche sie mit dem Brief.
3. Sind alle nötigen Dokumente unterschrieben da und erlaubt die Person Fotos ohne Einschränkung, klicke **Alle bestätigen** (Alt+A). Das setzt **Verbindliche Anmeldung** und **Einwilligung Bildnutzung** auf **Erledigt**, bei Minderjährigen auch die **Einwilligung der Erziehungsberechtigten**, und den **Fotostatus** auf **Fotos uneingeschränkt erlaubt**.
4. Hat die Person Fotos eingeschränkt, setze die Dokumente einzeln auf **Erledigt** und danach den **Fotostatus**: Alt+1 für keine Fotos, Alt+2 für teilweise, Alt+3 für uneingeschränkt.
5. Hat die Person noch keine **Ablagenummer**, ist das Feld schon offen. **Nächste Ablagenummer vergeben** (Alt+N) vergibt die Zahl nach der höchsten Nummer der Konferenz. Du kannst auch eine eigene eintragen und speichern.
6. Fehlt ein Dokument oder ist es fehlerhaft, setze nur dieses auf **Problem** und die anderen einzeln auf **Erledigt**.
7. Esc schließt die Person, der Scanner ist bereit für den nächsten Brief.

:::tip Die Ablagenummer auf den Brief schreiben
Schreib die vergebene **Ablagenummer** auf die Blätter und hefte sie in der Reihenfolge ihres Eingangs ab. So musst du die Briefe nicht nach Namen sortieren: Brauchst du später ein Original, steht seine Nummer in der Teilnehmendenkarte der Person, und du findest es im Ordner sofort.
:::

Jede Änderung speichert sofort, ohne Rückfrage. Einen falschen Klick korrigierst du, indem du den richtigen Status wählst, hier oder in der Teilnehmendenkarte.

Öffnet die Teilnehmendenbetreuung den QR-Code mit der Kamera-App des Handys, landet sie direkt auf dieser Seite bei der Person. Den Code eines digitalen Namensschilds nimmt diese Seite nicht an (**Dieser Code ist nicht für diesen Scanner gedacht.**), ebenso keine QR-Codes, die nicht von DELEGATOR signiert sind, und keine Codes einer anderen Konferenz.

### Scans speichern und auslesen {#scans}

Im Reiter **Dateien** kannst du **Dateien hierher ziehen oder auswählen** (auf dem Handy: **Dateien auswählen**): PDFs aus dem Einzug eines Scanners oder Fotos, auch von mehreren Personen gemischt. DELEGATOR liest den QR-Code jeder Seite, speichert die Seiten bei der Person und trägt ein, was unterschrieben und angekreuzt ist. Jede Seite wird nur einmal gespeichert, auch wenn du sie noch einmal scannst; kommt sie später unterschrieben zurück, ersetzt der neue Scan den alten. Nichts wird zurückgesetzt. Seiten ohne QR-Code werden übersprungen; andere, die niemandem zuzuordnen sind, werden nicht gespeichert, sondern aufgelistet.

Ohne Scanner wird das Handy zum Scanner: Öffne den Reiter **Seiten scannen**, tippe **Kamera starten** und leg das Handy mit der Kamera nach unten über eine freie Fläche, etwa auf einen Stapel Bücher oder in eine Halterung. Auf dem Handy füllt die Kamera dann den ganzen Bildschirm, darüber steht, wie viele Seiten gelesen und gespeichert sind. Schieb die Seiten nacheinander darunter, ohne etwas anzutippen; steht im Bild **Ton aus**, tippe einmal darauf. Die Kamera zeigt die vier Eckmarken und sagt dir, was zu tun ist (näher heran, eine Ecke verdeckt, still halten). Liegt eine Seite ruhig, macht sie ein Foto. Ein Piepton und ein grünes Aufleuchten heißen: Die Seite ist aufgenommen, schieb gleich die nächste darunter. Gelesen werden die Fotos danach, während du weiterscannst; wie viele noch warten, steht im Bild. Gespeichert wird nur die Seite selbst, gerade ausgeschnitten, ohne den Tisch drumherum. Es wird nur eingetragen, was eindeutig ist; nichts wird zurückgesetzt. Ist etwas nicht in Ordnung, etwa ein Feld unleserlich, kein Code lesbar oder die Seite von einer anderen Konferenz, ertönt ein tiefer Doppelton und das Bild blinkt rot. Die Kamera macht trotzdem weiter, und oben erscheint **Probleme**: Ein Tipp darauf zeigt diese Seiten mit dem, was los ist; ein Klick öffnet die Person. Mit **Fertig** endet der Stapel: Die Kamera geht aus, und du siehst, wie viele Seiten gespeichert sind und welche du im Stapel heraussuchen musst. Die Liste bleibt auch nach einem Neuladen, bis du **Neuer Stapel** tippst. Der Bildschirm bleibt an, solange die Kamera liest.

Die gespeicherten Scans stehen in der Teilnehmendenkarte unter **Formalitäten & Zugang** ganz unten im Reiter **Scans**, nebeneinander, jeder mit einem kleinen Bild. Geöffnet zeigt ein Scan, wo die Felder gelesen werden: grün, was als angekreuzt oder unterschrieben erkannt wurde, orange, was nicht. Du kannst Scans auch löschen und mit **Scan hochladen** weitere hinzufügen. Sie werden mit der Person gelöscht. Sehen kann sie nur die Teilnehmendenbetreuung.

Was im Einzelnen angekreuzt und unterschrieben ist, steht daneben im Reiter **Details der Einwilligungen**. Das Auslesen füllt sie aus, du musst dort nichts pflegen. Stimmt etwas nicht, kannst du es ändern; was du selbst setzt, ändert kein Scan mehr. Die Status oben ändern sich dadurch nicht.

Damit du nichts von Hand hochladen musst:

- **Ordner überwachen** (nur in Chrome oder Edge am Computer zu sehen): Wähle den Ordner, in den dein Scanner speichert. Solange die Seite offen ist, wird jeder neue Scan darin übernommen.
- **Scanner einrichten** (in deinem Konto unter **Scanner**): Lege einen Zugang an und trage ihn in deinem Scanner ein, sofern er per WebDAV hochladen kann. Das Gerät schickt die Scans dann direkt, auch wenn niemand angemeldet ist. Lassen sich Seiten nicht zuordnen, bekommst du eine Benachrichtigung. Lege für jedes Gerät einen eigenen Zugang an, dann kannst du jeden einzeln widerrufen. Ein Zugang gehört dir und gilt für alle Konferenzen, deren Teilnehmende du betreust; du kannst Seiten mehrerer Konferenzen gemischt scannen. Er läuft nach einem halben Jahr ab, wenn du ihn nicht verlängerst.

:::tip Lesbare Scans
Scanne mit mindestens 200 dpi und so, dass alle vier Marken in den Ecken zu sehen sind. Mit der Handykamera schaltest du bei schlechtem Licht die Taschenlampe ein.
:::

### Was die Status bewirken

- Sind **Verbindliche Anmeldung**, **Einwilligung Bildnutzung** und bei Minderjährigen die **Einwilligung der Erziehungsberechtigten** auf **Erledigt**, wird die E-Mail **Unterlagen eingegangen** fällig.
- Steht eines dieser Dokumente auf **Problem**, wird **Problem mit Unterlagen oder Zahlung** fällig, je Dokument höchstens einmal. Sie nennt das Dokument, nicht das Problem. Das klärst du persönlich.
- Am Einlass zählen nur die **Verbindliche Anmeldung** und bei Minderjährigen die **Einwilligung der Erziehungsberechtigten**. Die Einwilligung zur Bildnutzung hält dort niemanden auf.

Auch diese E-Mails werden nur für Personen mit Platz nach der Freigabe fällig. 14 Tage vor Konferenzbeginn erinnert die E-Mail **Erinnerung an offene Unterlagen und Zahlung** alle, bei denen freigeschaltete Unterlagen oder die Zahlung noch offen sind.

## Anmeldung vor Ort {#check-in}

Am Eingang holen die Teilnehmenden ihre Namensschilder ab. Damit sich die Schlange aufteilt, verteilt DELEGATOR sie nach dem Anfangsbuchstaben ihrer Nation auf Tische. Presse, Einzelrollen, nichtstaatliche Akteure und Betreuende bekommen immer einen weiteren Tisch für sich. Wer noch offene Punkte hat, wird stattdessen zur Teilnehmendenbetreuung geschickt.

### Die Tische einrichten

Auf der Seite **Anmeldung vor Ort** legst du mit **Anzahl der Namensschild-Gruppen** fest, wie viele Tische es für die Nationen gibt (1 bis 20). Die **Aufteilung der Namensschild-Tische** darunter folgt der Eingabe sofort: Jeder Tisch zeigt seine Buchstaben, wie viele Personen er bedient, und darunter die Nationen und Rollen mit ihrer Zahl. Erst **Speichern** übernimmt die Anzahl. Speichern darf nur die **Projektleitung**.

- **QR-Code herunterladen (PDF)** erzeugt ein Blatt für den Eingang mit „Bitte scannen und bereithalten!“. Der QR-Code führt zur Check-in-Seite der Teilnehmenden.
- **Seite ansehen** zeigt diese Seite, wie sie auf einem Handy aussieht.
- **Tischschilder herunterladen (PDF)** erzeugt ein Schild je Tisch mit den Buchstaben groß und den Nationen und Rollen darunter.

:::warning Erst speichern, dann drucken
Die Check-in-Seite der Teilnehmenden verteilt nach der **gespeicherten** Anzahl, die Downloads nach der Zahl im Feld. Speichere also, bevor du die Tischschilder druckst. Die Aufteilung folgt außerdem der Zuteilung: Ändert sich die Zuteilung, können Nationen den Tisch wechseln. Drucke die Schilder deshalb erst, wenn die Zuteilung steht.
:::

Die Namensschilder selbst und die NSA-Karten kommen von der Seite [Downloads](./maintenance#downloads).

### Die Check-in-Seite der Teilnehmenden

Den QR-Code am Eingang scannen Teilnehmende mit dem eigenen Handy. Ihre Seite zeigt Name, Rolle, Gremium und den Code ihres digitalen Namensschilds und oben, wohin sie gehen:

- den **Tisch** mit seinen Buchstaben, wenn nichts offen ist,
- **Bitte geh zur Teilnehmendenbetreuung** mit den offenen Punkten,
- **Bitte geh zur Teilnehmendenbetreuung** und **Dir ist noch kein Platz zugewiesen.**, solange die Person keinen Platz hat oder die Zuteilung nicht freigegeben ist.

Ändert jemand im Team einen Status, ändert sich die Seite sofort mit. Nach einem Scan in irgendeiner Sitzung zeigt sie eine Stunde lang **Bereits eingecheckt** mit der Uhrzeit.

### Die Prüfung am Einlass {#entrance-check}

Die Prüfung macht der Server, gleich ob am Scanner oder auf der Check-in-Seite. Offene Punkte sind, in dieser Reihenfolge:

| Offener Punkt                                                                                                                                    | Wann                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Teammitglied: wird nur angezeigt, nicht eingescannt.**                                                                                         | Die Person ist im Team und nimmt nicht teil.                                                                                           |
| **Diese Person nimmt an der aktuell angezeigten Konferenz nicht teil. Die angezeigten Daten gehören zu ihrem Konto, nicht zu dieser Konferenz.** | Die Person nimmt in dieser Konferenz in keiner Rolle teil und steht nicht auf ihrer Warteliste.                                        |
| **Beitragszahlung ist noch offen**                                                                                                               | Die Zahlung steht nicht auf **Erledigt**, also auch bei **Problem**.                                                                   |
| **Verbindliche Anmeldung ist noch offen**                                                                                                        | Die verbindliche Anmeldung steht nicht auf **Erledigt**.                                                                               |
| **Minderjährig, die Einverständniserklärung der Erziehungsberechtigten fehlt**                                                                   | Die Person ist am Tag des Scans unter 18 und die Einwilligung steht nicht auf **Erledigt**. Ohne Geburtsdatum gilt sie als volljährig. |
| **Hat … nicht gewählt**                                                                                                                          | Nur in einer Sitzung, die eine [Umfrageauswahl erwartet](#sessions).                                                                   |
| **Diese teilnehmende Person wurde in dieser Sitzung bereits gescannt**                                                                           | Nur beim Scannen in einer Sitzung.                                                                                                     |

Mit offenen Punkten kann das Team eine Person mit **Trotzdem erfassen** dennoch erfassen. Das geht nicht bei Teammitgliedern, bei Personen, die nicht teilnehmen, und bei einem zweiten Scan in derselben Sitzung.

### Der Morgen des ersten Konferenztags {#first-morning}

Vorher:

1. Die **Projektleitung** speichert die Anzahl der Tische, sobald die Zuteilung steht.
2. Lade die Tischschilder und den QR-Code herunter und drucke sie. Sortiere die gedruckten Namensschilder nach der Liste je Tisch.
3. Die Teilnehmendenbetreuung startet auf **Einlass & Anwesenheit** eine Sitzung der Art **Prüfen**, etwa „Check-in Tag 1“.
4. Alle, die scannen, öffnen dieselbe Seite auf ihrem Handy und klicken bei dieser Sitzung **Beitreten**.

Am Eingang:

5. Die Teilnehmenden scannen den QR-Code am Eingang und gehen an ihren Tisch oder zur Teilnehmendenbetreuung.
6. An der Einlasskontrolle, getrennt von den Tischen, scannt das Team den Code auf ihrer Check-in-Seite. Ist alles in Ordnung, ist der Check-in erfasst und der Scanner gleich bereit für die nächste Person. Die Seite der Person zeigt jetzt **Bereits eingecheckt**.
7. Bei offenen Punkten schickst du die Person zur Teilnehmendenbetreuung und klickst **Verwerfen** (Esc). Erfasst ist dann nichts.

### Jemand kommt ohne bezahlten Beitrag {#unpaid-on-site}

1. Der Scan zeigt **Beitragszahlung ist noch offen**. Klicke **Verwerfen** und schick die Person zur Teilnehmendenbetreuung. Ihre Check-in-Seite sagt ihr dasselbe.
2. Die Teilnehmendenbetreuung öffnet die Person, etwa mit **Details** im Scanergebnis, und sieht im Reiter **Formalitäten & Zugang** unter **Zahlungsreferenzen**, ob die Person eine Referenz erstellt hat und ob sie eingegangen ist.
3. Ist das Geld da und nur nicht bestätigt, bestätigt sie die Referenz auf [Beitragszahlung](#confirming-a-payment). Die Check-in-Seite der Person zeigt danach sofort ihren Tisch.
4. Ein neuer Scan besteht die Prüfung und wird erfasst. Entscheidet das Team, die Person trotzdem einzulassen, erfasst **Trotzdem erfassen** sie. Der Scan ist dann als „mit offenen Punkten“ markiert.

## Der Scanner {#scanner}

Die Seite **Einlass & Anwesenheit** scannt Teilnehmende bei jedem Anlass, an dem das Team wissen will, wer da war: am Einlass, bei einer Feier, bei einer Exkursion. Jeder Scan gehört zu einer Sitzung.

### Sitzungen {#sessions}

Es gibt vier Arten zu scannen:

| Art               | Was ein Scan tut                                                                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Prüfen**        | Zeigt die Person und offene Punkte. Ohne offene Punkte wird erfasst und es geht gleich weiter, mit offenen Punkten nur auf ausdrücklichen Wunsch.            |
| **Erfassen**      | Erfasst nur, dass die Person gescannt wurde, ohne anzuhalten und ohne zu prüfen.                                                                             |
| **Badge-basiert** | Zeigt die Person und offene Punkte wie beim Prüfen und wartet, bis ihre **Zugangsausweis-Nr.** eingegeben ist. Ausweis und Scan werden zusammen gespeichert. |
| **Info**          | Zeigt die Person und offene Punkte wie beim Prüfen, speichert aber nichts. Für Ansprechpersonen bei Fragen von Teilnehmenden. Braucht keine Sitzung.         |

**Eine Sitzung starten** dürfen nur **Teilnehmendenbetreuung** und **Projektleitung**:

1. Klicke unter **Sitzungen** auf **Neue Sitzung**.
2. Gib den **Sitzungsname** ein und wähle die **Art der Sitzung**.
3. Außer beim Erfassen kannst du unter **Erwartete Umfrageauswahl** Optionen einer Umfrage ankreuzen. Wer keine davon gewählt hat, bekommt beim Scan **Hat … nicht gewählt** als offenen Punkt. So prüfst du etwa beim Einstieg in einen Bus, wer sich für diese Exkursion angemeldet hat.
4. Klicke **Sitzung starten**.

Art und erwartete Umfrageauswahl stehen ab dem Start fest. Ein Sitzungsname gilt in der Konferenz nur einmal, ohne Rücksicht auf Groß- und Kleinschreibung. Ist er schon vergeben, antwortet DELEGATOR **Es gibt bereits eine Sitzung mit diesem Namen. Tritt ihr bei oder wähle einen anderen Namen.**

**Beitreten** kann jede\*r im Team: Laufende Sitzungen stehen oben in der Liste, mit Art und seit wann sie laufen. Mehrere Geräte arbeiten so in einer Sitzung. Die Sitzung selbst weiß, wer gescannt ist, also zählt eine Person einmal, egal an welchem Gerät. **Info starten** steht allen jederzeit offen.

- **Sitzung wechseln** (der Pfeil links) verlässt die Sitzung nur auf diesem Gerät. Für alle anderen läuft sie weiter.
- **Sitzung beenden** beendet sie für alle Geräte. Das darf nur die Teilnehmendenbetreuung.
- Den Namen ändert die Teilnehmendenbetreuung, indem sie ihn anklickt, in der Leiste oben oder in der Liste.
- Beendete Sitzungen sieht nur die Teilnehmendenbetreuung. **Wieder öffnen** setzt eine fort, ihre bisherigen Scans bleiben. Starte für denselben Anlass keine neue Sitzung, sondern öffne die alte wieder.

### Was sich scannen lässt

- der QR-Code des **digitalen Namensschilds** vom Dashboard oder von der Check-in-Seite einer Person. Er gilt zehn Minuten und erneuert sich, solange er angezeigt wird. Ein abgelaufener Code antwortet **Dieser Code ist abgelaufen. Die Person soll die Seite neu öffnen und den Code erneut zeigen.**
- der Barcode eines **gedruckten Namensschilds**
- eine Person, die du über das Suchfeld nach Name oder E-Mail findest, oder ihre ID. Ein Handscanner tippt ebenfalls in dieses Feld.

Nicht angenommen werden der QR-Code der Anmeldeunterlagen und NSA-Karten (**Dieser Code ist nicht für diesen Scanner gedacht.**), QR-Codes ohne Signatur und Codes einer anderen Konferenz. NSA-Karten prüft MUNify CHASE.

Öffnet jemand aus dem Team den Code eines Namensschilds mit der Kamera-App des Handys, landet die Teilnehmendenbetreuung in der Teilnehmendenkarte, alle anderen auf dieser Seite. Läuft dort gerade eine Sitzung, zählt das als Scan in ihr, sonst wird die Person im Modus **Info** angezeigt.

### Was ein Scan zeigt und bewirkt

Beim Prüfen, bei **Badge-basiert** und bei **Info** erscheint neben der Kamera die Person: Name, Geburtsdatum, Rolle und Gremium, die Status **Beitragszahlung**, **Verbindliche Anmeldung** und **Anwesenheit**, dann **Alles in Ordnung** oder **Offene Punkte** mit der Liste.

- **Alles in Ordnung** beim Prüfen: Der Scan ist erfasst, der Scanner ist sofort bereit. Im Modus **Info** wird auch dann nichts erfasst.
- **Offene Punkte** beim Prüfen: **Verwerfen** (Esc) erfasst nichts, **Trotzdem erfassen** (Alt+A) erfasst die Person mit dem Vermerk, dass es offene Punkte gab.
- Bei einem Teammitglied und bei offenen Punkten im Modus **Info** geht es mit **Verstanden, weiter** (Alt+A) weiter. Erfasst wird dabei nichts.

Die Teilnehmendenbetreuung kann Vor- und Nachname und Geburtsdatum hier direkt korrigieren, indem sie sie anklickt. **Details** öffnet die Teilnehmendenkarte.

Beim **Erfassen** zeigt der Scanner niemanden an, jeder Scan geht sofort in die Liste **Letzte Scans**. Sie zeigt die letzten fünf Scans dieses Geräts mit ihrem Stand. Ein Klick auf einen Namen zeigt die Person erneut, beim Erfassen in ihrer Teilnehmendenkarte, und erfasst keinen neuen Scan.

Was der Scanner melden kann:

| Meldung                                                                            | Bedeutung                                                                        |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **Anwesenheit erfasst**                                                            | Der Scan ist gespeichert.                                                        |
| **Diese teilnehmende Person wurde in dieser Sitzung bereits gescannt**             | Sie wurde schon erfasst, an diesem oder einem anderen Gerät. Es bleibt ein Scan. |
| **Kein\*e Teilnehmer\*in mit dieser ID gefunden.**                                 | Außer beim Erfassen: Der Code gehört zu niemandem in dieser Konferenz.           |
| **Diese Person nimmt nicht an der Konferenz teil.**                                | Beim Erfassen: Der Code gehört zu niemandem, der in dieser Konferenz teilnimmt.  |
| **Teammitglieder werden nicht eingescannt; der Scanner erfasst nur Teilnehmende.** | Ein Teammitglied wurde beim Erfassen gescannt.                                   |
| **Netzwerkfehler — automatischer erneuter Versuch**                                | Der Scan wartet auf dem Gerät und wird wieder gesendet.                          |

Oben in der Leiste zählt der Scanner die Scans dieses Geräts, wie viele **synchronisiert**, **ausstehend** und fehlerhaft sind.

:::note Erfassen ist nicht Anwesenheit
Ein Scan setzt die **Anwesenheit** einer Person nicht auf **Anwesend**. Sie entscheidet über das Zertifikat und wird getrennt gesetzt, siehe [Zertifikate](#certificates).
:::

### Ohne Verbindung

Die Codes prüft das Gerät selbst, der Scanner erkennt falsche Codes also auch offline. Dafür muss die Seite einmal online gewesen sein, sonst steht dort **Die Prüfung der Codes ist noch nicht verfügbar (bisher keine Verbindung). Gleich noch einmal versuchen.**

- **Erfassen** funktioniert offline. Die Scans warten im Browser des Geräts und gehen raus, sobald es wieder Verbindung hat, auch nach einem Neuladen der Seite. Eine offline gestartete Sitzung entsteht mit dem ersten gesendeten Scan.
- **Prüfen**, **Badge-basiert** und **Info** brauchen eine Verbindung: **Prüfen braucht eine Verbindung. Im Modus „Erfassen“ geht es auch offline.**
- Wurde der Name einer offline gestarteten Sitzung inzwischen vergeben, warten ihre Scans, bis du sie umbenennst.
- **Backup herunterladen** speichert die Scans dieses Geräts in der Sitzung als Datei.

Verlässt du eine Sitzung mit Scans, die noch nicht gesendet sind, fragt DELEGATOR **Es gibt noch nicht übertragene Scans. Sitzung trotzdem beenden?** Wer bestätigt, verliert diese Scans auf dem Gerät.

### Gescannte Personen und Export

Für die Teilnehmendenbetreuung steht unter dem Scanner die Liste **Gescannte Personen** der laufenden Sitzung, mit den Scans aller Geräte. In der Liste **Sitzungen** öffnet **Personen anzeigen** dieselbe Liste für jede Sitzung, auch für beendete. Jede Sitzung zeigt dort außerdem, wie viele Scans sie hat.

- Die Suche findet nach Name, E-Mail oder Ausweisnummer.
- Jede Zeile zeigt Zeit, **gescannt von** und die Zugangsausweis-Nr. Ein Warnsymbol markiert Scans, die mit offenen Punkten erfasst wurden.
- Der Papierkorb entfernt einen Scan nach der Rückfrage **Den Scan von … aus dieser Sitzung entfernen? Die Person kann danach wieder gescannt werden.**
- **CSV exportieren** lädt alle Scans der Sitzung herunter, unabhängig von der Suche, mit **Zeitstempel**, **Vorname**, **Nachname**, **E-Mail**, **Zugangsausweis-Nr.**, **Prüfung bestanden**, **Gescannt von** und **Benutzer-ID**. Bei Sitzungen der Art **Erfassen** bleibt **Prüfung bestanden** leer.

Alle Scans einer Person über alle Sitzungen stehen in ihrer Teilnehmendenkarte im Reiter **Formalitäten & Zugang** ganz unten im **Anwesenheitsprotokoll**.

### Zugangsausweise und ein verlorener Ausweis {#access-cards}

Im Reiter **Formalitäten & Zugang** der Teilnehmendenkarte trägt die Teilnehmendenbetreuung die **Zugangsausweis-Nr.** ein, am Einlass jede\*r im Team in einer Sitzung der Art **Badge-basiert**. Eine Nummer gehört in einer Konferenz nur einer Person: **Dieser Zugangsausweis gehört bereits jemand anderem.** Die Befehlspalette (Strg+K) findet Personen auch über ihre Ausweisnummer.

Gibt jemand einen gefundenen Ausweis ab:

1. Tippe oder scanne die Nummer in die Befehlspalette und öffne die Person.
2. Klicke im Reiter **Formalitäten & Zugang** neben der Nummer auf **Ausweis gefunden** und bestätige **Benachrichtigung senden?**.
3. Die E-Mail **Zugangsausweis gefunden** geht sofort raus, auch wenn sonst nichts automatisch verschickt wird. Sie bittet die Person, den Ausweis bei der Teilnehmendenbetreuung abzuholen.

Jede Bestätigung verschickt die E-Mail erneut. Ihren Text änderst du auf der Seite [E-Mails](./communication#emails).

## Zertifikate {#certificates}

Ist die Konferenz **Nach der Konferenz**, laden Teilnehmende ihr Teilnahmezertifikat auf dem Dashboard herunter, siehe [Nach der Konferenz](../participant/dashboard#certificate). Gedruckt wird es auf die Vorlage aus [Dokumente und Vorlagen](./configuration#documents), angeordnet wie unter [Felder auf der Vorlage platzieren](./configuration#document-layouts).

### Wer ein Zertifikat bekommt

Ein Zertifikat bekommt nur, wessen **Anwesenheit** auf **Anwesend** steht. Für alle anderen gibt es keines, das Dashboard sagt ihnen, dass es noch nicht zur Verfügung steht. Die Anwesenheit setzt kein Scan, sondern:

- die Teilnehmendenkarte im Reiter **Formalitäten & Zugang** mit dem Schalter **Teilnahme**,
- der [Import](./maintenance#import) von Anwesenheitsdaten,
- der [Helfer](./maintenance#helper), der alle Teilnehmenden auf einmal auf **Anwesend** oder **Abwesend** setzt.

Die Teilnehmendenbetreuung lädt das Zertifikat einer Person in ihrer Teilnehmendenkarte im Reiter **Formalitäten & Zugang** bei **Teilnahmezertifikat** mit **Download** herunter.

### Welche Sitzungen darauf stehen

Das Zertifikat listet die Sitzungen des Scanners, in denen die Person gescannt wurde, in der Reihenfolge ihres Starts. Sitzungen, die sie verpasst hat, erwähnt es nie, auch nicht in den signierten Daten.

In der Liste **Sitzungen** auf **Einlass & Anwesenheit** hat jede Sitzung den Schalter **Auf Zertifikat**. Jede Sitzung, in der gescannt wurde, steht zunächst darauf. Nimm Sitzungen heraus, die nicht darauf gehören, etwa Probeläufe. Das darf die Teilnehmendenbetreuung.

:::warning Vor dem Herunterladen entscheiden
Die Liste wird beim Herunterladen in das Zertifikat geschrieben und signiert. Wer sein Zertifikat schon hat, behält die Liste von damals. Entscheide also, welche Sitzungen auf das Zertifikat gehören, bevor die Konferenz auf **Nach der Konferenz** steht.
:::

### Die Echtheitsprüfung

Der QR-Code auf dem Zertifikat führt zu einer öffentlichen Seite, die jede\*r ohne Anmeldung öffnen kann. Sie zeigt **Das Zertifikat ist gültig.** mit Name, Konferenz, Datum und unter **Teilgenommen an** die Sitzungen, oder **Das Zertifikat ist ungültig.** Zertifikate, die DELEGATOR früher in einem älteren Format ausgestellt hat, prüft sie weiterhin.

### Die E-Mail

Die E-Mail **Zertifikat verfügbar** wird für alle mit **Anwesend** fällig, sobald die Konferenz auf **Nach der Konferenz** steht und eine Zertifikatsvorlage hinterlegt ist. Wer erst später auf **Anwesend** gesetzt wird, bekommt sie dann. Speicherst du in den Einstellungen den Status oder eine neue Vorlage, bietet die Seite an, die E-Mails gleich zu verschicken. Sonst warten sie auf der Seite [E-Mails](./communication#emails).
