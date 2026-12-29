---
title: Teilnehmende, Warteliste und Schulen
description: Die Teilnehmendentabelle, die Teilnehmendenkarte, Plätze vergeben, die Warteliste und die Schulen einer Konferenz
---

# Teilnehmende, Warteliste und Schulen

Diese Seite zeigt, wie die Teilnehmendenbetreuung mit den Menschen einer Konferenz arbeitet: wer angemeldet ist, was bei einer Person noch offen ist, wer einen Platz bekommt und von welcher Schule alle kommen. Die Seiten **Teilnehmende**, **Warteliste**, **Plätze** und **Schulen** findest du im Team-Bereich oben in der Navigation. Öffnen dürfen sie die **Projektleitung** und die **Teilnehmendenbetreuung**.

Wie Filter, Gruppen, Spalten und gespeicherte Ansichten in den Tabellen funktionieren, steht unter [Tabellen](./overview#tables) und [Gespeicherte Ansichten](./overview#saved-views). Hier geht es um das, was diese Tabellen zeigen, und um das, was du mit den Personen tust.

## Die Teilnehmendentabelle {#participants-table}

Die Seite **Teilnehmende** listet jede Person, die in der Konferenz eine Rolle hat, mit einer Zeile pro Person. Die Spalte **Teilnahmeart** sagt, als was sie dabei ist:

| Teilnahmeart             | Wer das ist                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------- |
| **Delegationsmitglied**  | Mitglied einer Delegation, egal ob die Delegation sich schon beworben hat oder eine Rolle hat                 |
| **Einzelteilnehmer\*in** | Person mit einer Einzelbewerbung oder einer Einzelrolle                                                       |
| **Betreuer\*in**         | Betreuende, die sich angemeldet haben                                                                         |
| **Teammitglied**         | Mitglied des Konferenzteams                                                                                   |
| **Warteliste**           | Person auf der Warteliste, die in der Konferenz sonst nicht angemeldet ist und noch keinen Platz bekommen hat |

Wer sich beworben hat, keinen Platz bekam und dann auf die Warteliste ging, behält die Zeile der Anmeldung. Ob die Person wartet, zeigt dann die Spalte **Auf der Warteliste**.

### Spalten und Status

Sichtbar sind anfangs Name, **E-Mail**, **Teilnahmeart**, **Nation**, **Gremium**, **Beitragszahlung**, **Postalische Anmeldung**, **Anwesenheit** und **Zugelassen**. Weitere Spalten blendest du über die Spaltenauswahl ein, etwa **Schule / Institution**, **Delegationsleiter\*in**, **Zugewiesene Rolle** (bei Einzelteilnehmenden), **Anwesenheitsplanung** (bei Betreuenden), **Ablagenummer**, **Zugangsausweis-Nr.**, **Konferenzalter** oder **Geburtstag während der Konferenz**.

- **Nation** zeigt den Staat oder den nichtstaatlichen Akteur der Delegation, **Gremium** das Gremium des Mitglieds.
- **Zugelassen** heißt: Die Person hat einen Platz. Bei Delegationsmitgliedern hat die Delegation eine Rolle, bei Einzelteilnehmenden die Person selbst, Betreuende zählen, sobald eine von ihnen betreute Person einen Platz hat, das Team zählt immer. Das Team sieht das, sobald die Zuteilung [übernommen](./assignment#finish-and-release) ist. Teilnehmende sehen ihre Rolle erst nach der Freigabe.
- **Beitragszahlung**, **Teilnahmebedingungen**, **Einwilligung der Erziehungsberechtigten** und **Fotostatus** (die Einwilligung Bildnutzung) stehen auf **Erledigt**, **Ausstehend** oder **Problem**. Für Volljährige zeigt die Einwilligung der Erziehungsberechtigten **Nicht erforderlich**.
- **Postalische Anmeldung** fasst die Unterlagen zusammen: **Problem**, sobald eine davon ein Problem hat, **Erledigt**, wenn Teilnahmebedingungen, Bildnutzung und bei Minderjährigen die Einwilligung der Erziehungsberechtigten erledigt sind, sonst **Ausstehend**.
- **Offene Probleme** markiert zugelassene Personen außerhalb des Teams, bei denen Beitragszahlung oder postalische Anmeldung noch nicht erledigt ist.
- **Auf der Warteliste seit** und **Von der Warteliste nachgerückt am** zeigen, wann die Person sich eingetragen und wann sie von der Warteliste einen Platz bekommen hat.
- **Teilnahmen** zählt, wie oft die Person in irgendeiner Konferenz einen Platz hatte.

Bei Teammitgliedern bleiben Stadt, Land, Geschlecht und Ernährungsweise leer, außer für die **Projektleitung**.

### Ansichten

Vor der **Vorbereitung** zeigt die Tabelle alle, ab der Vorbereitung nur noch die zugelassenen Personen, sortiert nach Nachname. Zwei geteilte Ansichten bringt DELEGATOR mit:

- **Warteliste**: alle, die noch auf einen Platz warten, in der Reihenfolge, in der sie sich eingetragen haben.
- **Offene Probleme**: zugelassene Personen, deren Zahlung oder Unterlagen noch nicht vollständig sind.

### Auswahl und Export

Mit den Kästchen am Zeilenanfang wählst du Zeilen aus. Über der Tabelle steht dann **3 ausgewählt** mit dem Hinweis **Der Export enthält nur die Auswahl.**, und **Auswahl aufheben** leert die Auswahl. Weitere Sammelaktionen gibt es nicht. **Exportieren** lädt die sichtbaren Spalten als **CSV** oder **JSON** herunter oder öffnet **Drucken**. Ohne Auswahl enthält der Export alle Zeilen, auf die Suche und Filter passen, nicht nur die aktuelle Seite.

Ein Klick auf eine Zeile öffnet die [Teilnehmendenkarte](#user-card) der Person.

## Die Teilnehmendenkarte {#user-card}

Die Teilnehmendenkarte bündelt alles, was die Konferenz über eine Person weiß. Sie öffnet sich als Seitenleiste, wenn du in der Teilnehmendentabelle, der Warteliste, auf der Seite **Plätze**, auf der Seite einer Schule, unter **Teammitglieder**, bei einer Zahlungsreferenz, in der Sichtung oder in der Befehlspalette (Strg+K) auf eine Person klickst. Dafür reicht ein Klick irgendwo in die Zeile. Auch in der Karte selbst öffnen die Zeilen der Delegationsmitglieder, der Betreuenden und der betreuten Schüler\*innen deren Karte, und ein Papier unter **Papiere** das Papier. Die Adresse im Browser enthält dann die Person, ein kopierter Link öffnet also dieselbe Karte. **In neuem Tab öffnen** zeigt die Karte als eigene Seite **Teilnehmendenkartei**.

Gehört die Person nicht zur angezeigten Konferenz, steht oben ein Hinweis, dass die Daten zu ihrem Konto gehören und nicht zu dieser Konferenz.

### Die linke Spalte

Links steht in jedem Reiter, wer die Person ist: Flagge oder Symbol ihrer Rolle mit dem Gremium (fahre darüber für den Namen), Name, Pronomen und, solange sie keinen Platz hat, wie weit sie gekommen ist: **Warteliste**, **Angemeldet, nicht beworben**, **Beworben** oder **Kein Platz erhalten**. Darunter siehst du Telefonnummer, E-Mail-Adresse und **Notfallkontakte**, Geburtsdatum mit dem Alter zu Beginn der Konferenz (**minderjährig** ist hervorgehoben), Geschlecht, **Ernährungsweise**, **Schule**, **Betreuer\*innen** und **Adresse**, dann das Konto: **Anmeldename**, **Sprache der E-Mails**, **Konto angelegt** und die **Newsletter**, die die Person abonniert hat. Ein Klick auf eine Angabe kopiert sie (die **Adresse** mit dem Namen, wie auf einem Brief), Telefonnummer und E-Mail-Adresse rufen an oder schreiben und haben einen Knopf zum Kopieren. Was die Person nicht eingetragen hat, obwohl ihr es braucht, steht als **fehlt** da, und bei einer unvollständigen Adresse, welcher Teil fehlt. Auf einem schmalen Bildschirm stehen Name, Flagge und offene Formalitäten über den Reitern und die Angaben im Reiter **Person**.

Die Angaben der Person ändert nur sie selbst in ihrem Konto. **Bearbeiten** siehst du nur auf deiner eigenen Karte oder als Administrator\*in. Die E-Mail-Adresse kommt vom Anmeldekonto und lässt sich hier nicht ändern. Namen und Geburtsdatum korrigiert die Teilnehmendenbetreuung beim Einlass im [Scanner](./formalities#scanner).

**Schule ändern** neben der Schule wählt eine bestehende Schule, trägt eine neue ein oder entfernt sie. Das ist die Schule dieser Person in dieser Konferenz. Sie zählt in den Zahlen pro Schule und in den [Schulregeln](./assignment) der Zuteilung. Der Name der Schule führt zu [ihrer Seite](#schools).

- **Mögliches Doppelkonto** und **Bestätigtes Doppelkonto** führen zur Seite [Plausibilität](./maintenance#duplicates), auf der ihr entscheidet, ob zwei Konten derselben Person gehören.
- Sobald die Person einen Platz hat, steht hier, welche Formalitäten noch offen sind: **Beitragszahlung**, **Verbindliche Anmeldung**, bei Minderjährigen die **Einwilligung der Erziehungsberechtigten**, die **Einwilligung Bildnutzung** und, sobald sie vorliegt, der **Fotostatus**. Ein Klick öffnet den Reiter **Formalitäten & Zugang**. Der Balken zeigt, wie viele erledigt sind. Ist alles erledigt, steht hier nichts und der Reiter trägt einen grünen Haken.
- **Globale Notizen** stehen gelb hervorgehoben in der Spalte, damit sie niemand übersieht. Notizen auf Konten, die als dieselbe Person bestätigt sind, erscheinen darunter als **Notiz auf dem verknüpften Konto (…)**.

Neben dem Namen öffnen die drei Punkte **Weitere Aktionen**:

- **Namensschild generieren** (nur wenn die Person etwas hat, das auf einem Namensschild steht) öffnet **Namensschild und Länderschild**: **Vorausgefüllt im Badge-Generator öffnen** oder **CSV herunterladen**.
- **Stellvertretung** meldet dich als diese Person an, wenn du das darfst. Mehr dazu unter [Stellvertretung](./overview#impersonation).
- **Schreiben erstellen** (Teilnehmendenbetreuung und Projektleitung) erstellt ein offizielles Schreiben: eine Einladung für das Visum, eine Anmeldebestätigung oder einen Befreiungsersuch an die Schulleitung. Siehe [Schreiben für Teilnehmende](#invitation-letter).
- **Datenauskunft (DSGVO)** (nur für Systemadministrator\*innen) stellt alles zusammen, was über die Person gespeichert ist. Siehe [Datenauskunft nach Art. 15 DSGVO](#data-export).
- **Notizen bearbeiten**, **User-ID kopieren** und **Teilnehmende\*n entfernen** (siehe [Teilnahme entfernen](#removing-a-participation)).

:::note Globale Notizen
Notizen gehören zum Konto, nicht zur Konferenz. Sie sind in allen Konferenzen da, in denen die Person später mitmacht. Lesen und schreiben darf sie nur die Teilnehmendenbetreuung und Projektleitung einer Konferenz, in der die Person angemeldet ist oder wartet. Die Person selbst sieht sie nie, und Notizen über Mitglieder des Teams liest niemand aus dem Team. Schreib zu jeder Notiz Datum, Konferenz und wer sie verfasst hat.
:::

### Die Reiter

Welche Reiter eine Karte hat, hängt davon ab, wie die Person dabei ist. Die Karte öffnet auf **Formalitäten & Zugang**, sobald die Person einen Platz hat, vorher auf **Bewerbung & Platz**. Bei Teammitgliedern ohne Teilnahmestatus gibt es nur den **Verlauf**. Wechselst du zu einer anderen Person, bleibt der Reiter offen, den du zuletzt gewählt hast, wenn sie ihn auch hat.

| Reiter                    | Wann er erscheint                                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Bewerbung & Platz**     | bei einer Anmeldung oder einem Eintrag auf der Warteliste                                                                                   |
| **Formalitäten & Zugang** | sobald die Person einen Teilnahmestatus hat                                                                                                 |
| **Programm & Papiere**    | mit Platz (Betreuende: sobald eine betreute Person einen Platz hat), nicht im Team; außerdem mit einem eingereichten Papier                 |
| **Verlauf**               | immer                                                                                                                                       |
| **Login**                 | für die Teilnehmendenbetreuung, bei Personen, als die sie auch handeln darf (nicht bei Teammitgliedern); für Systemadmins bei allen anderen |

#### Bewerbung & Platz

Was die Person eingereicht hat und was das Team daraus gemacht hat:

- Bei einem Delegationsmitglied die Delegation mit Eintrittscode, den **Schulen der Mitglieder**, der Liste **Beworbene Rollen** sowie **Motivation** und **Erfahrung**. Die Aktionen dazu stehen unter [Delegationen](#delegations).
- Bei Einzelteilnehmenden die beworbenen Rollen und Texte und, in der Bewerbungsphase, **Bewerbungsstatus zurücksetzen** oder **Bewerbung abschicken** (siehe [Delegationen](#delegations)).
- Bei Betreuenden der **Verbindungscode** (siehe [Betreuende](#supervisors)).
- Die **Sichtung**: Sterne, Markierungen und Notiz aus der [Sichtung](./assignment#sighting), nur zum Ansehen. Der Knopf **Öffnen** öffnet die Bewerbung dort.
- Der Eintrag auf der **Warteliste**: seit wann, mit welcher Schule, Motivation, Erfahrung und **Wünsche**. Wartet die Person noch, führt **Platz zuweisen** zur Seite **Plätze** (siehe [Einen Platz von der Warteliste vergeben](#seating-from-the-waiting-list)).

Dazu, was die Person in der Konferenz hat: die Rolle ihrer Delegation und die Mitglieder mit ihren Gremien, ihre Einzelrolle oder die Personen, die sie betreut. Die Aktionen beschreiben die Abschnitte [Delegationen](#delegations) und [Betreuende](#supervisors).

#### Formalitäten & Zugang

Alles, was vor der Konferenz erledigt sein muss, und während und nach der Konferenz zuoberst Teilnahme und Zugangsausweis. Wie Zahlungen und die postalische Anmeldung ablaufen, steht unter [Zahlungen](./formalities#payments) und [Postalische Anmeldung](./formalities#postal-registration).

- **Zahlung**: die **Beitragszahlung** und jede **Zahlungsreferenz** der Person: ob sie eingegangen ist, wer für sie bezahlt hat, und **In Beitragszahlung öffnen**.
- **Postalische Anmeldung**: **Verbindliche Anmeldung**, **Einwilligung der Erziehungsberechtigten** (nur bei Minderjährigen am ersten Konferenztag, nie bei Betreuenden) und **Einwilligung Bildnutzung**, daneben der **Fotostatus** (**Fotos nicht festgelegt**, **Keine Fotos**, **Fotos teilweise**, wenn die Einwilligung im Einzelnen zu prüfen ist, **Fotos erlaubt**). Darunter die **Ablagenummer**, unter der die Originale abgeheftet sind. **Nächste Ablagenummer vergeben** vergibt die Nummer nach der höchsten der Konferenz. **Unterlagen herunterladen** erzeugt die Unterlagen für die postalische Anmeldung als PDF. Ganz unten stehen als Reiter, immer offen, die **Scans**, das **Anwesenheitsprotokoll** (bei Personen mit Platz) und die **Details der Einwilligungen**.
- Jeder Status steht auf **Ausstehend**, **Problem** oder **Erledigt**. Ein Klick auf den Stand öffnet die Auswahl, bei offenen setzt der Knopf **Erledigt** ihn gleich.
- **Vor Ort**: Teilnahme, Zugangsausweis und **Download** für das **Teilnahmezertifikat** (nur bei Personen, die teilgenommen haben).

- **Teilnahme**: Der Schalter wechselt zwischen **Teilgenommen** und **Nicht teilgenommen**. Nach der Konferenz bekommt nur, wer teilgenommen hat, ein Zertifikat, und erst dann wird die E-Mail zum Zertifikat fällig.
- **Zugangsausweis-Nr.**: die Nummer des Zugangsausweises. Der Stift öffnet das Feld, **Speichern** (Diskettensymbol) übernimmt sie. Trägt schon eine andere Person diese Nummer, lehnt DELEGATOR ab.
- **Ausweis gefunden** (sobald eine Nummer eingetragen ist) schickt der Person nach **Benachrichtigung senden?** sofort eine E-Mail, dass ihr Zugangsausweis bei der Teilnehmendenbetreuung auf sie wartet. Jede Bestätigung schickt sie erneut.
- **NSA-Karte** (nur bei Mitgliedern eines nichtstaatlichen Akteurs): **Drucken** erzeugt die Karte mit ihrer aktuellen Nummer. **Neue Karte** und dann **Frühere Karten ungültig machen** ist für eine verlorene Karte: Die neue bekommt die nächste Nummer, frühere Karten lassen sich nicht mehr scannen.
- **Anwesenheitsprotokoll** (Reiter ganz unten): jeder Scan der Person mit Check-in, Zeit und wer gescannt hat. **Anwesenheitseintrag löschen** entfernt einen Scan. Mehr dazu unter [Check-in](./formalities#check-in).

:::warning Status ändern macht E-Mails fällig
Ist die Zuteilung freigegeben und hat die Person einen Platz, macht ein Status E-Mails fällig: **Erledigt** bei der Zahlung die Bestätigung des Zahlungseingangs, vollständige Unterlagen die Bestätigung der postalischen Anmeldung, und **Problem** bei Zahlung, Teilnahmebedingungen, Bildnutzung oder Einwilligung der Erziehungsberechtigten je eine E-Mail zu diesem Problem. Sie gehen beim nächsten automatischen Lauf raus, wenn diese Art auf **Automatisch verschicken** steht. Sonst warten sie auf der Seite [E-Mails](./communication#emails) und in der Karte im Reiter **Verlauf**.
:::

#### Programm & Papiere

- **Papiere**: die eingereichten Papiere der Person mit Status, **Versionen** und **Bewertungen**. Ein Klick öffnet das Papier im [Papier-Hub](./paper-hub).
- **Umfragen**: die Antworten der Person auf die [Umfragen](./communication#surveys). Du kannst für sie antworten oder mit **Antwort zurückziehen** die Antwort löschen. Die Teilnehmendenbetreuung darf dabei auch volle Optionen wählen und nach der Frist antworten.
- **Kalender**: der Zeitplan, wie die Person ihn sieht, mit den Terminen ihrer Umfrageauswahl. **Nächste Termine** zeigt, wo sie jetzt und als Nächstes sein muss.

#### Verlauf

**E-Mails zum Verschicken** zeigt der Teilnehmendenbetreuung, was die Person gerade bekommen sollte, mit **Wird automatisch verschickt** oder **Ausgeschaltet** und wann sie zuletzt verschickt wurde. **Verschicken** (bzw. **Erneut verschicken**) fragt **Diese E-Mail verschicken?** und schickt sie sofort, in der Sprache der Person und mit dem Text der Konferenz. Das hilft, wenn eine E-Mail ausgeschaltet ist, nicht angekommen ist, oder eine Erinnerung schon früher rausgehen soll. Eine von Hand verschickte E-Mail gilt als verschickt, nur eine Erinnerung geht zu ihrem Termin trotzdem noch automatisch raus. **E-Mails** darunter listet jede E-Mail, die die Konferenz der Person geschickt hat oder schicken wollte, auch fehlgeschlagene.

**Konferenzen** sind alle anderen, in denen die Person dabei war, mit Rolle und Zeitraum. Konten, die als dieselbe Person bestätigt sind, bringen ihre Konferenzen mit, gekennzeichnet mit **als …** und dem Namen des anderen Kontos. Der Name einer Konferenz öffnet die Karte der Person in dieser Konferenz.

Für die Teilnehmendenbetreuung listet der **Verlauf** außerdem die **Änderungen am Login**: was wann von wem und warum geändert wurde.

#### Login {#login}

Der Reiter **Login** zeigt das Konto der Person beim Anmeldedienst, für die Teilnehmendenbetreuung und nur bei Personen, als die sie auch handeln darf: Teilnehmende und Betreuende der Konferenz, nie Teammitglieder und nicht, wer nur auf der Warteliste steht. Systemadmins sehen ihn bei allen außer sich selbst, auch bei Teammitgliedern und Personen auf der Warteliste. Unter **Anmeldeinformationen** siehst du Benutzernamen, E-Mail-Adresse, ob es ein Passwort gibt, die letzte Anmeldung und wann das Konto angelegt wurde. **Zweite Faktoren** listet Passkeys, die Authenticator-App und die Backup-Codes, **Verknüpfte Konten** die Social Logins. **Letzte Anmeldeversuche** zeigt Zeit, Art, Ergebnis und Browser mit System, nie die Adresse, von der sie kamen.

Was du ändern kannst:

- **Passwort zurücksetzen** gibt dem Konto ein vorläufiges Passwort. Bei der nächsten Anmeldung muss die Person ein neues wählen. Das vorläufige Passwort steht in der E-Mail an die Person und wird dir einmal angezeigt, damit du es am Telefon vorlesen kannst. Wo der Anmeldedienst ein Passwort nicht ablaufen lassen kann, bekommt die Person stattdessen eine E-Mail mit einem Link, mit dem sie selbst ein neues Passwort wählt (mit einem Code an ihre Adresse); die Rückfrage sagt dir vorher, was davon passiert.
- **Zweiten Faktor entfernen** (Mülleimer) entfernt einen Passkey, die Authenticator-App oder die Backup-Codes. Mit dem letzten Passkey bzw. der letzten Authenticator-App gehen auch die Backup-Codes.
- **Verknüpfung trennen** löst ein Social Login vom Konto.
- **Überall abmelden** beendet jede Sitzung der Person, auf jedem Gerät. Eine schon geöffnete Seite merkt das erst, wenn ihre Anmeldung erneuert wird, meist innerhalb einer Stunde.
- **Konto sperren** verhindert, dass sich die Person anmeldet, und meldet sie überall ab. **Sperre aufheben** erlaubt es wieder.

Jede Änderung fragt nach einer **Begründung** (mindestens fünf Zeichen): wie du sichergestellt hast, dass wirklich die Person fragt, und worum sie gebeten hat. Sie steht im **Verlauf**, und jedes Mal geht eine E-Mail darüber an die Person, ohne die Begründung. Geht die E-Mail nicht raus, bleibt die Änderung trotzdem bestehen und du bekommst einen Hinweis: Sag der Person dann selbst Bescheid. Bricht der Anmeldedienst eine Änderung mittendrin ab, steht im Verlauf (markiert mit **nur zum Teil**) und in der E-Mail, was schon geändert wurde; die E-Mail nennt auch, was noch fehlt (ein zweiter Faktor, der noch da ist, nicht beendete Sitzungen). Wurde ein vorläufiges Passwort gesetzt, konnte aber nicht ablaufen, bleibt es gültig, bis die Person es ändert: Setz das Passwort dann noch einmal zurück. Nichts davon geht, während du als jemand anderes handelst, oder über einen KI-Assistenten.

### Schreiben für Teilnehmende {#invitation-letter}

Öffne die Karte der Person, an die das Schreiben gehen soll, und wähle unter **Weitere Aktionen** **Schreiben erstellen**. Das kann eine Lehrkraft sein, die ihre Schüler\*innen betreut, oder eine Schülerin oder ein Schüler selbst. Jedes Schreiben gibt es für eine Person oder eine Gruppe: Es nennt, wen du anhakst. Oben wählst du die Art des Schreibens:

- **Einladung**: Manche Teilnehmende aus dem Ausland brauchen für ihr Visum eine offizielle Einladung.
- **Anmeldebestätigung**: bestätigt die Anmeldung, etwa für Stipendien. Sie geht an die Person, wie die Einladung.
- **Befreiungsersuch an die Schulleitung**: bittet die Schulleitung, die genannten Personen für die Konferenztage vom Unterricht freizustellen. Es geht immer an „die Schulleitung“ der Schule der Person, mit der Anrede „Sehr geehrte Damen und Herren“. Ist keine Schule hinterlegt, siehst du einen Hinweis.

Im Fenster:

- **Im Schreiben genannte Personen**: Vorausgewählt sind die Person selbst und, bei Betreuenden, ihre betreuten Schüler\*innen, bei Delegationsmitgliedern ihre Mitdelegierten. Die Betreuenden der Person stehen dabei, sind aber nicht angehakt. Fehlt ein Geburtsdatum, steht **kein Geburtsdatum** dabei, und das Schreiben nennt nur den Namen.
- **Anschrift**: die der Schule (bei Betreuenden vorausgewählt) oder die eigene, beim Befreiungsersuch die Schulleitung. Ist sie unvollständig, siehst du einen Hinweis. **Eigene Eingabe** lässt dich die Anschrift selbst schreiben, eine Zeile je Adresszeile, etwa mit dem Namen der Schulleitung; das Feld beginnt mit der zuvor gezeigten Anschrift.
- **Sprache**: Deutsch oder Englisch, vorausgewählt nach der Sprache der Konferenz.
- **Text nach der Tabelle**: der Teil des Schreibens nach der Liste der Personen. Er beginnt mit der Vorlage der Konferenz für diese Art und Sprache, ohne Vorlage mit einem aus den Daten der Konferenz erzeugten Text. Du kannst ihn für dieses eine Schreiben ändern, etwa wenn eine Schule für ihre Behörde einen bestimmten Wortlaut braucht. **Als Vorlage speichern** macht ihn zur Vorlage der Konferenz für alle künftigen Schreiben dieser Art in dieser Sprache, **Vorlage löschen** kehrt zum erzeugten Text zurück. Absätze trennst du mit einer Leerzeile; Platzhalter wie `{place}` oder `{start}` (Liste daneben unter **Platzhalter**) werden beim Erstellen ersetzt. Anrede, Bestätigung und die Tabelle der Personen kommen immer aus den Daten.

**PDF herunterladen** erstellt das Schreiben im Design der Konferenz. Es bestätigt die Anmeldung (beim Befreiungsersuch: bittet um die Freistellung), listet die Personen mit Geburtsdatum und Rolle (die Rolle erst, wenn die Zuteilung veröffentlicht ist), beschreibt ohne eigenen Text die Konferenz mit Ort, Zeitraum, erwarteter Teilnehmendenzahl, Altersspanne, Gremien und weiteren Rollen und ist mit deinem Namen und deiner E-Mail-Adresse unterschrieben. Unten steht die Fußzeile mit den Vereinsdaten von DMUN. Prüf darum vorher, ob Ort, Website und Altersgrenzen in den Einstellungen der Konferenz stimmen.

Unten trägt das Schreiben einen QR-Code. Wer ihn scannt, etwa eine Botschaft, sieht ohne Anmeldung, welche Art von Schreiben DMUN ausgestellt hat, wann, von wem unterschrieben, für wen und welche Personen es mit Geburtsdatum nennt, nicht aber den Wortlaut des Textes. Gespeichert wird nichts: Alles steht im Code selbst.

### Datenauskunft nach Art. 15 DSGVO {#data-export}

Bittet jemand um Auskunft über die gespeicherten Daten, öffnet eine Systemadministratorin oder ein Systemadministrator die Karte der Person in einer beliebigen ihrer Konferenzen und wählt unter **Weitere Aktionen** **Datenauskunft (DSGVO)**. Im Fenster wählst du die **Sprache des Berichts** und klickst **Auskunft erstellen**. Die Auskunft entsteht im Hintergrund; du kannst das Fenster schließen, eine Meldung sagt dir, wenn sie fertig ist.

Die Auskunft umfasst alle Konferenzen, nicht nur die geöffnete: ein ZIP-Archiv mit

- einem lesbaren Bericht als PDF, mit den Angaben, die Art. 15 DSGVO verlangt (Zwecke, Empfänger, Speicherdauer, Rechte, Beschwerde, Herkunft),
- `data.json`, denselben Daten vollständig und maschinenlesbar,
- den Dateien der Person, etwa den Scans ihrer Anmeldeunterlagen.

Enthalten sind auch die Notizen und Bewertungen des Teams über die Person (globale Notizen, Bewertungen der Bewerbung, Korrekturen ihrer Papiere) und ihr Login-Konto beim Identitätsanbieter. Andere Personen erscheinen nur als Platzhalter wie „Team 1“; aus Chats stehen nur die eigenen Nachrichten der Person darin.

Unter **Bisherige Auskünfte** stehen alle Auskünfte der Person mit Status, wer sie angefordert hat und bis wann sie bereitliegen. **Herunterladen** lädt das Archiv; es liegt sieben Tage bereit und wird dann gelöscht, der Eintrag bleibt als Nachweis. Schick das Archiv der Person auf einem sicheren Weg, zum Beispiel als passwortgeschütztes Archiv mit dem Passwort auf einem anderen Weg.

### Teilnahme entfernen {#removing-a-participation}

**Teilnehmende\*n entfernen** unter **Weitere Aktionen** gibt es nur für Delegationsmitglieder, Einzelteilnehmende und Betreuende. Zur Bestätigung tippst du den vollständigen Namen ein, wie er im Fenster steht, und klickst **Unwiderruflich entfernen**.

DELEGATOR löscht dann die Delegationsmitgliedschaft, die Einzelanmeldung oder die Betreuung der Person in dieser Konferenz und ihren Teilnahmestatus mit allen Formalitäten. Nennen Papiere oder Zahlungen die Person, bleibt ihr Teilnahmestatus, damit diese Unterlagen ihr zugeordnet bleiben. Das Konto, die globalen Notizen und ein Eintrag auf der Warteliste bleiben.

:::warning Delegationsmitglieder lieber über die Delegation entfernen
**Teilnehmende\*n entfernen** bestimmt keine neue Delegationsleitung und löscht keine leere Delegation. Für Delegationsmitglieder nimm deshalb **Mitglied entfernen** im Reiter **Bewerbung & Platz** (siehe [Delegationen](#delegations)).
:::

## Delegationen, Einzelteilnehmende und Betreuende {#delegations}

Eine Delegation hat keine eigene Karte. Du bearbeitest sie in der Karte eines ihrer Mitglieder, im Reiter **Bewerbung & Platz**.

Im Reiter **Bewerbung & Platz**:

- **Eintrittscode** mit Knopf zum Kopieren. **Code erneuern** vergibt nach einer Rückfrage einen neuen Code, der alte funktioniert dann nicht mehr.
- **Beworbene Rollen**: Mit **Nach vorne** änderst du die Reihenfolge der Wünsche, mit **Löschen** entfernst du einen Wunsch.
- **Bewerbungsstatus zurücksetzen** (nur in der **Bewerbungsphase**) nimmt die abgeschlossene Bewerbung zurück. Die Delegation kann sie dann wieder ändern und neu abschließen.
- **Bewerbung abschicken** (solange Bewerbungen angenommen werden) schickt eine noch nicht abgeschlossene Bewerbung für die Delegation ab. Die Plausibilitätsprüfung hält sie dabei nicht auf: Ist jemand am ersten Konferenztag jünger als die Altersgrenze oder fehlen Angaben im Profil, geht die Bewerbung trotzdem raus. Eine Rückfrage weist vorher darauf hin. Rollenwünsche, Motivation und Erfahrung müssen vollständig sein. Danach kann die Delegation die Bewerbung nicht mehr selbst ändern.
- **Delegation löschen** löscht die Delegation nach einer Rückfrage mitsamt Mitgliedschaften, Rollenwünschen und Papieren. Die Teilnahmestatus der Mitglieder bleiben.

:::warning Delegation löschen
Das lässt sich nicht rückgängig machen. Alle Mitglieder verlieren ihre Anmeldung, und die Papiere der Delegation sind weg. Geht nur eine Person, entferne nur sie.
:::

Ebenfalls dort:

- Die Rolle der Delegation und das Gremium jedes Mitglieds (in der Mitgliederliste), oder **Noch keine Zuteilung**. Ob die Bewerbung abgeschlossen ist, steht bei **Bewerbung**.
- **Gremienzuteilung** (nur bei Staaten): Für jedes Mitglied wählst du ein Gremium, in dem der Staat sitzt. Ist das Gremium für die Delegation schon voll, tauscht DELEGATOR: Das Mitglied, dessen Platz am längsten nicht geändert wurde, bekommt den Platz, den die Person verlässt. **Zurücksetzen** nimmt allen Mitgliedern ihr Gremium, **Fertig** schließt das Fenster.
- **Delegationsleiter\*in**: Wähle ein anderes Mitglied und klicke **Bestätigen**.
- **Delegationsmitglieder**: Mit **Mitglied entfernen** nimmst du eine Person aus der Delegation. War sie Delegationsleitung, übernimmt ein anderes Mitglied. Ist danach niemand mehr übrig, wird die Delegation mitsamt ihren Papieren gelöscht. Rollenwünsche, für die die Delegation nun zu klein ist, fallen weg.
- **Zur Betreuung machen**: Ist ein Mitglied am ersten Konferenztag zu alt für eine Delegation, aber alt genug, sie zu betreuen, zeigt die Karte einen Hinweis mit diesem Knopf. Die Person verlässt die Delegation (mit neuer Delegationsleitung bzw. Löschen einer leeren Delegation), wird als Betreuer\*in angemeldet, die selbst teilnimmt, und betreut alle übrigen Mitglieder. Wer sie bisher betreut hat, betreut sie danach nicht mehr.

Rolle und Gremium einer Delegation wechselst du auf der Seite [Plätze](#seats) oder in der [Zuteilung](./assignment).

### Einzelteilnehmende {#single-participants}

Im Reiter **Bewerbung & Platz** stehen die beworbenen Rollen und die Texte, in der Bewerbungsphase mit **Bewerbungsstatus zurücksetzen** bzw. **Bewerbung abschicken** (wie bei [Delegationen](#delegations)), außerdem die Einzelrolle oder **Noch keine Zuteilung**.

### Betreuende {#supervisors}

- Im Reiter **Bewerbung & Platz** steht der **Verbindungscode**, mit dem sich Schüler\*innen mit der Betreuung verbinden. **Code erneuern** vergibt einen neuen Code. Wer schon verbunden ist, bleibt verbunden.
- Im Reiter **Bewerbung & Platz** schaltest du, ob die Person selbst zur Konferenz kommt (**Betreuer\*in plant eigene Anwesenheit**). Darunter stehen unter **Delegationen** die betreuten Delegationen mit Eintrittscode und Mitgliedern und unter **Einzelteilnehmende** die betreuten Einzelpersonen. **Betreuung entfernen** löst eine Verbindung nach einer Rückfrage.
- In der Karte einer Schülerin oder eines Schülers verbindest du links (auf schmalen Bildschirmen im Reiter **Person**) mit **Betreuung hinzufügen** eine Betreuung: Suche sie in der Liste und klicke auf **+**. Betreuende und Teammitglieder lassen sich nicht betreuen.

Eine neue Verbindung macht zwei E-Mails fällig: an die Betreuung, wer dazugekommen ist, und an die Schülerin oder den Schüler, wer sie betreut. Ab dann sieht die Betreuung die Daten und den Stand der Person.

## Plätze vergeben und tauschen {#seats}

Die Seite **Plätze** zeigt alle Rollen der Konferenz mit ihren Plätzen: die Staaten mit einer Spalte pro Gremium, die nichtstaatlichen Akteure, die Einzelrollen unter **Einzelteilnehmer\*innen** und die **Betreuer\*innen**. Initialen stehen für eine Person auf einem Platz, ein Klick öffnet ihre Karte. Das Personensymbol **Delegationsmitglieder** am Ende einer Zeile zeigt die Mitglieder der Delegation, ihre Schulen und den Eintrittscode. Neue Rollen legst du in der [Sitzplanung](./configuration#seat-planning) an.

### Jemanden auf einen Platz setzen

1. Klicke auf einen freien Platz (**+**, Tooltip **Teilnehmer\*in hinzufügen**).
2. Gib im Fenster **Email oder UserID** ein oder einen Teil des Namens, und wähle die Person aus den Vorschlägen. **Bereits in dieser Konferenz** warnt, wenn sie schon dabei ist. Darunter siehst du, auf welchen Platz sie kommt.
3. Klicke **Teilnehmende\*n hinzufügen**.

Was dann passiert, hängt vom Platz ab:

- **Staat oder nichtstaatlicher Akteur**: Die Person kommt in die Delegation mit dieser Rolle, beim Staat in das gewählte Gremium. Gibt es die Delegation noch nicht, legt DELEGATOR sie an, und die Person wird Delegationsleitung. War die Person schon in einer Delegation oder als Einzelperson angemeldet, verliert sie diese Anmeldung vorher, eine Delegationsmitgliedschaft so, als hätte sie die Delegation verlassen. DELEGATOR lehnt ab, wenn die Rolle keinen Platz mehr hat (**Die Rolle hat keinen freien Platz mehr: Die Delegation mit dieser Rolle ist schon vollständig.**), wenn das Gremium für die Delegation voll ist (**Der Ausschuss hat für diese Delegation keinen freien Platz mehr.**) oder wenn die Person Betreuer\*in oder im Team ist.
- **Einzelrolle**: Die Person wird Einzelteilnehmer\*in mit dieser Rolle. Hat die Person eine Bewerbung ohne Platz, etwa eine abgelehnte, verliert sie diese vorher, wie bei Staaten. Wer schon eine Rolle hat, Betreuer\*in oder im Team ist, wird abgelehnt (**Die Person hat in der Konferenz bereits eine andere Rolle und kann nicht als Einzelteilnehmer\*in eingetragen werden.**).
- **Betreuer\*in**: Die Person wird als Betreuung angemeldet. Im Fenster wählst du, ob sie selbst teilnimmt. Wer schon dabei ist, wird abgelehnt.

Steht die Person auf der Warteliste, bekommt ihr Eintrag das Datum, an dem sie den Platz bekam, und ihre Schule von der Warteliste wird ihre Schule in der Konferenz.

Ein gelber Platz mit Warnsymbol heißt: In der Delegation hat noch jemand kein Gremium. Eine gestrichelte Sanduhr (**Gremienzuteilung**) heißt: Die Delegation ist voll, aber ihre Gremien sind noch nicht verteilt.

### Plätze tauschen

1. Schalte oben **Plätze tauschen** ein.
2. Klicke auf eine Person in einer Delegation und dann auf eine andere Person (**Mit … tauschen**) oder auf einen freien Platz (**Hierher verschieben**).
3. Das Fenster zeigt, wer wohin geht. Ist eine Delegationsleitung betroffen, legst du unter **Delegationsleitung danach** fest, wer jede Delegation danach leitet.
4. Klicke **Bestätigen**.

Getauscht werden Delegation und Gremium. Die Person behält ihren Teilnahmestatus, ihre Betreuung und ihre Schule. Ist der Platz inzwischen besetzt, lehnt DELEGATOR ab (**Dieser Platz ist bereits besetzt.**), und du kannst es erneut versuchen. Tauschen geht nur zwischen Delegationsmitgliedern.

:::note Wer was sieht
Was du hier änderst, gilt sofort. Teilnehmende sehen Rolle und Gremium aber erst, wenn die Zuteilung [freigegeben](./assignment#finish-and-release) ist. Eine Änderung an einer einzelnen Person fragt nicht nach E-Mails. Was sie fällig macht, wartet auf der Seite [E-Mails](./communication#emails), in der Karte der Person oder auf den automatischen Versand.
:::

## Die Warteliste {#waiting-list}

Auf die Warteliste tragen sich Personen selbst ein, sobald die Bewerbungsphase samt Kulanzzeitraum vorbei ist, und bis zum Ende der **Vorbereitung** ([so sieht es für sie aus](../participant/registration#the-waiting-list)). Wer eine Bewerbung angefangen, aber nicht abgeschickt hat, kann das sofort. Wer sich beworben hat, kann das erst in der **Vorbereitung**, wenn die Zuteilung freigegeben ist und die Person keinen Platz bekommen hat. Wer einen Platz hat, kann sich nicht eintragen. Die Bewerbung abgelehnter Personen bleibt bestehen, während sie warten, sie verschwindet erst, wenn sie von der Warteliste einen Platz bekommen. Jede Person, die wartet, bekommt eine Bestätigung per E-Mail, sobald diese Art verschickt wird.

### Die Tabelle

Die Seite **Warteliste** zeigt anfangs alle, die noch warten und nicht verborgen sind, in der Reihenfolge, in der sie einen Platz bekommen sollen: zuerst alle mit **Abgelehnter Bewerbung**, also Personen, die sich rechtzeitig beworben und keinen Platz bekommen haben, danach alle, die die Frist verpasst haben, jeweils in der Reihenfolge, in der sie sich eingetragen haben. **Platz** ist ihre Position in dieser Reihenfolge. Verborgene und schon platzierte Einträge haben keine Position. Weitere Spalten sind **Abgelehnte Bewerbung**, **Bewertung** und **Sichtungsnotiz** (die Sterne und die Notiz, die die Bewerbung in der [Sichtung](./assignment#sighting) bekommen hat), **Zeitstempel** (wann eingetragen), **Platz erhalten am**, **Platz erhalten**, die Kontaktdaten, **Konferenzalter**, **Teilnahmen**, **Schule / Institution**, die Texte **Motivation**, **Erfahrung** und **Spezielle Wünsche** sowie **Versteckt**. Ein Klick auf eine Zeile öffnet die Karte der Person. Dort steht im Reiter **Bewerbung & Platz** auch die abgelehnte Bewerbung mit Wünschen, Texten und Sichtung, denn sie bleibt bestehen, solange die Person wartet. So kannst du beim Nachrücken eine gute Bewerbung, die nur keinen Platz mehr bekam, einer schwachen vorziehen. Die Reihenfolge ist ein Vorschlag, wen ihr nehmt, entscheidet ihr.

Am Ende jeder Zeile stehen drei Knöpfe:

- **Platz zuweisen** führt zur Seite **Plätze**, um der Person einen Platz zu geben.
- **Verbergen** bzw. **Anzeigen** nimmt den Eintrag aus der Liste, die ihr abarbeitet, oder holt ihn zurück. Die Person bleibt auf der Warteliste. Verbirg Einträge, die ihr vorerst nicht berücksichtigt, statt sie zu löschen.
- **Löschen** nimmt die Person nach **Bist du sicher?** von der Warteliste.

Verborgene und platzierte Einträge zeigt die Tabelle, wenn du die Filter **Versteckt** bzw. **Platz erhalten** änderst.

### Einen Platz von der Warteliste vergeben {#seating-from-the-waiting-list}

1. Klicke in der Warteliste bei der Person auf **Platz zuweisen** (oder in ihrer Karte im Reiter **Bewerbung & Platz**).
2. Die Seite **Plätze** öffnet sich mit dem Hinweis **Person zuweisen:** und dem Namen. Die **+** der freien Plätze sind hervorgehoben.
3. Klicke auf den freien Platz. Im Fenster ist die Person schon ausgewählt.
4. Klicke **Teilnehmende\*n hinzufügen**.

Danach:

- Der Eintrag auf der Warteliste bekommt das Datum (**Platz erhalten am**, in der Teilnehmendentabelle **Von der Warteliste nachgerückt am**) und verschwindet aus der Liste der Wartenden. Bekommt die Person später noch einmal einen anderen Platz, bleibt das erste Datum.
- Die Schule von der Warteliste wird die Schule der Person in der Konferenz.
- Eine frühere Bewerbung ohne Platz in einer Delegation oder als Einzelperson wird bei einem Delegationsplatz entfernt.
- Sobald die Zuteilung freigegeben ist, sieht die Person ihre Rolle, und die E-Mail **Von der Warteliste nachgerückt** wird statt der normalen Zusage fällig. Sie geht automatisch raus, wenn diese Art eingeschaltet ist, sonst schickst du sie auf der Seite [E-Mails](./communication#emails) oder in der Karte.

## Schulen {#schools}

Eine Schule gilt für alle Konferenzen. Jede Person nennt in jeder Konferenz ihre eigene Schule, auch innerhalb einer Delegation. Wer wartet, nennt sie auf der Warteliste. Delegationen haben keine eigene Schule, ihre Schulen sind die ihrer Mitglieder. Die Schule ist immer freiwillig.

### Die Schultabelle

Die Seite **Schulen** listet jede Schule aller Konferenzen, anfangs nach Teilnehmenden in dieser Konferenz sortiert. Für diese Konferenz zählt sie **Delegationen**, **Teilnehmende** (Delegationsmitglieder und Einzelteilnehmende), **Beworben**, **Mit Platz**, **Betreuer\*innen** und **Warteliste**, über alle Konferenzen **Konferenzen** und **Teilnehmende gesamt**. **Auslandsschule** zeigt, ob die Schule eine Auslandsschule ist. Ein Klick auf eine Zeile öffnet die Seite der Schule, die Kästchen vor den Zeilen wählen Schulen zum [Zusammenführen](#merging-schools) aus.

### Die Seite einer Schule

- **Kennzahlen**: wie viele Konferenzen, **Teilnehmende insgesamt**, **Zusagequote** und **Anwesenheitsquote**, und für jede Konferenz Delegationen, Teilnehmende, Beworben, Mit Platz, **Anwesend**, Betreuende, Warteliste und **Von der Warteliste**. Eine andere Konferenz kannst du öffnen, wenn du dort Teilnehmendenbetreuung oder Projektleitung bist.
- Die Angaben der Schule: Name, **Auslandsschule**, Adresse, **Ansprechperson** (etwa die betreuende Lehrkraft oder das Sekretariat) und **Notizen**. Notizen sieht nur das Team, auch bei späteren Konferenzen.
- **Personen in dieser Konferenz**: wer die Schule hier angibt, mit Teilnahmeart, Stand (**Bewerbung ausstehend**, **Beworben**, **Mit Platz**) und **Anwesend**. Ein Klick öffnet die Karte.

### Wer was darf

| Was                                                   | Wer                                                                                                            |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Name, Ort und **Auslandsschule** lesen                | alle, denn Bewerbende wählen ihre Schule aus der Liste                                                         |
| Adresse, Ansprechperson, Notizen und Kennzahlen lesen | Teilnehmendenbetreuung und Projektleitung irgendeiner Konferenz                                                |
| Eine Schule ändern                                    | Teilnehmendenbetreuung und Projektleitung einer Konferenz, in der jemand die Schule angibt oder mit ihr wartet |
| Eine Schule löschen                                   | dieselben, solange niemand aus einer anderen Konferenz die Schule angibt                                       |

Darfst du eine Schule nur ansehen, steht über dem Formular ein Hinweis, und die Felder sind gesperrt.

### Auslandsschulen

Personen einer Auslandsschule können vor der regulären Zuteilung einen garantierten Platz bekommen. Gezählt werden die Personen in Bewerbungen, die in der [Sichtung](./assignment#sighting) mit **Muss einen Platz bekommen** markiert sind. Die Konferenz begrenzt das pro Auslandsschule und für alle Auslandsschulen zusammen ([Grenzen der Schulregeln](./configuration#stages)). Die Zuteilung warnt, wenn ein Entwurf die Grenzen überschreitet, und blockiert nichts.

### Doppelte Schulen zusammenführen {#merging-schools}

Bewerber\*innen schreiben ihre Schule oft unterschiedlich. Erst wenn solche Schulen zusammengeführt sind, zeigen Statistiken, Schulregeln und die Schulseiten richtig, wie viele Personen von einer Schule kommen. Führe am besten nach dem Ende der Bewerbungsphase und vor der [Zuteilung](./assignment) zusammen, damit die Schulregeln dort stimmen.

**Vorschläge.** Beim Öffnen der Seite sucht DELEGATOR unter den Personen dieser Konferenz nach sehr ähnlichen Schulnamen, etwa mit anderer Schreibweise, Umlauten, Wortreihenfolge oder kleinen Tippfehlern. Gefundene Gruppen stehen über der Tabelle unter **Vorschläge**, die ähnlichsten zuerst. Mit den Pfeilen (oder den Pfeiltasten) blätterst du durch sie. Solange Vorschläge offen sind, trägt der Eintrag **Schulen** in der Navigation einen Punkt.

1. Wähle die Schule, die bleiben soll. Vorausgewählt ist die, die die meisten Teilnehmenden angegeben haben.
2. Passe darunter den Namen an, wenn keine der Schreibweisen stimmt.
3. **Zu „Name“ zusammenführen** (Alt+Enter) führt die Gruppe in diese Schule zusammen.

**Ignorieren** blendet die Gruppe aus. Sie erscheint nicht wieder, solange sie aus denselben Schulen besteht. In der Oberfläche lässt sich das nicht zurücknehmen.

**Von Hand.** Hake in der Tabelle die Schulen ab, die zusammengehören. Über der Tabelle gibst du den richtigen Namen ein (vorausgefüllt ist der Name der Schule mit den meisten Teilnehmenden) und wählst **Ausgewählte zusammenführen**. Ist nur eine Schule abgehakt, heißt der Knopf **Ausgewählte Schule umbenennen** und benennt sie um.

**Was das Zusammenführen bewirkt.**

- Führst du aus der Tabelle zusammen, bleibt die Schule, die über alle Konferenzen die meisten Personen angegeben haben, und bekommt den gewählten Namen. Bei einem Vorschlag bleibt die Schule, die du wählst. In beiden Fällen werden die anderen gelöscht.
- Jede Person und jeder Wartelisteneintrag, die eine der gelöschten Schulen angegeben haben, nennen danach die bleibende, in **allen** Konferenzen.
- Was der bleibenden Schule fehlt (Adresse, Website, Kontakt), übernimmt sie von den anderen. Die Notizen aller werden aneinandergehängt. Ist eine der Schulen als Auslandsschule markiert, ist es danach die zusammengeführte.
- Umbenennen ändert den Namen ebenfalls für alle Konferenzen.

Zusammenführen kannst du nur Schulen, die du ändern darfst (siehe [Wer was darf](#schools)). Sonst wird das Zusammenführen abgelehnt, und nichts ändert sich.

:::warning Nicht rückgängig zu machen
Ein Zusammenführen lässt sich nicht zurücknehmen: Die gelöschten Schulen sind weg, und welche Person welche davon angegeben hatte, weiß DELEGATOR danach nicht mehr. Prüfe die Auswahl vorher.
:::

### Eine Schule löschen

**Schule löschen** auf der Seite einer Schule ist für einen Tippfehler, den niemand braucht. Alle, die die Schule angegeben haben, stehen danach ohne Schule da.

:::warning Lieber zusammenführen als löschen
Löschen lässt sich nicht rückgängig machen, und die Personen verlieren ihre Schule. Ist es nur eine andere Schreibweise, führe die Schulen zusammen.
:::

## Typische Abläufe {#workflows}

### Jemand sagt kurz vor der Konferenz ab

1. Öffne die Karte der Person, die absagt.
2. Ist sie Delegationsmitglied, klicke im Reiter **Bewerbung & Platz** bei ihr auf **Mitglied entfernen**. Eine neue Delegationsleitung wird bestimmt, eine leere Delegation mitsamt ihren Papieren gelöscht. Sonst nimm **Teilnehmende\*n entfernen** unter **Weitere Aktionen**.
3. Öffne die **Warteliste**. Die erste Zeile (**Platz** 1) ist als Nächste dran: abgelehnte Bewerbungen vor verpassten Fristen, dann wer am längsten wartet.
4. Lies in ihrer Karte Motivation und **Wünsche** und klicke **Platz zuweisen**.
5. Setze sie auf den frei gewordenen Platz, wie unter [Einen Platz von der Warteliste vergeben](#seating-from-the-waiting-list) beschrieben.
6. Schick ihr die E-Mail **Von der Warteliste nachgerückt**, wenn sie nicht automatisch rausgeht, und denke bei einer neuen Delegationsleitung an die [Gremienzuteilung](#delegations).

### Jemand wechselt die Delegation

1. Öffne die Seite **Plätze** und schalte **Plätze tauschen** ein.
2. Klicke auf die Person und dann auf die Person, mit der sie tauscht, oder auf einen freien Platz der neuen Delegation.
3. Lege unter **Delegationsleitung danach** fest, wer die Delegationen leitet, und klicke **Bestätigen**.

Teilnahmestatus, Betreuung und Schule bleiben bei der Person. Ohne **Plätze tauschen** geht es auch über den freien Platz und **Teilnehmende\*n hinzufügen**. Die alte Mitgliedschaft endet dann wie ein Austritt, mit neuer Delegationsleitung und dem Löschen einer leeren Delegation.

### Angaben einer Person korrigieren

- Name, Kontakt, Adresse, Ernährungsweise und Notfallkontakte ändert die Person selbst in ihrem Konto. Bitte sie darum. Administrator\*innen können sie auch in der Karte mit **Bearbeiten** ändern.
- Namen und Geburtsdatum korrigiert die Teilnehmendenbetreuung beim Einlass im [Scanner](./formalities#scanner).
- Die Schule änderst du in der linken Spalte mit **Schule ändern** (Stiftsymbol).
- Status und Unterlagen änderst du im Reiter **Formalitäten & Zugang**. Denk daran, dass das [E-Mails fällig machen](#user-card) kann.

### Einer Betreuung fehlen Schüler\*innen

1. Öffne die Karte der Betreuung. Im Reiter **Bewerbung & Platz** stehen die Delegationen und Einzelteilnehmenden, die sie schon betreut.
2. Fehlt jemand, schick der Betreuung ihren **Verbindungscode** aus dem Reiter **Bewerbung & Platz**, damit die Schüler\*innen sich selbst verbinden.
3. Oder öffne die Karte der Schülerin oder des Schülers, klicke links auf **Betreuung hinzufügen** und wähle die Betreuung mit **+**.
4. Prüfe in der Karte der Betreuung, dass alle dort stehen.

Bei einer Delegation verbindest du jedes Mitglied einzeln. Jede Verbindung macht die beiden E-Mails an Betreuung und Schüler\*in fällig.
