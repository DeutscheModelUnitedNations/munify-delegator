# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: authorization/invitation-letters.spec.ts >> the person card builds the letter and downloads it
- Location: e2e/authorization/invitation-letters.spec.ts:115:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('dialog', { name: 'Einladungsschreiben' }).getByText('kein Geburtsdatum')
Expected: visible
Error: strict mode violation: getByRole('dialog', { name: 'Einladungsschreiben' }).getByText('kein Geburtsdatum') resolved to 2 elements:
    1) <span class="text-base-content/70 text-xs">kein Geburtsdatum</span> aka getByText('kein Geburtsdatum', { exact: true })
    2) <p class="bg-warning/20 rounded-box p-2 text-sm">Für manche Personen ist kein Geburtsdatum hinterl…</p> aka getByText('Für manche Personen ist kein')

Call log:
  - Expect "toBeVisible" getByRole('dialog', { name: 'Einladungsschreiben' }).getByText('kein Geburtsdatum') with timeout 5000ms
  - waiting for getByRole('dialog', { name: 'Einladungsschreiben' }).getByText('kein Geburtsdatum')

```

# Page snapshot

```yaml
- generic [ref=f1e2]:
  - link "Zum Inhalt springen" [ref=f1e3] [cursor=pointer]:
    - /url: "#main-content"
  - region "Notifications alt+T"
  - generic [ref=f1e5]:
    - banner [ref=f1e6]:
      - generic [ref=f1e7]:
        - text: 
        - generic [ref=f1e8]:
          - link "MUNify DELEGATOR" [ref=f1e9] [cursor=pointer]:
            - /url: /dashboard
          - list [ref=f1e18]:
            - listitem [ref=f1e19]:
              - link "Konferenzen" [ref=f1e20] [cursor=pointer]:
                - /url: https://localhost:4173/dashboard
                - generic [aria-hidden] [ref=f1e21]: 
              - generic [aria-hidden] [ref=f1e24] [cursor=pointer]: 
            - listitem [ref=f1e25]:
              - button "E2E Invitation Letters Conference" [ref=f1e26] [cursor=pointer]:
                - generic [aria-hidden] [ref=f1e27]: 
                - generic [aria-hidden] [ref=f1e29]: 
              - generic [aria-hidden] [ref=f1e31] [cursor=pointer]: 
            - text: 
            - listitem [ref=f1e32]:
              - generic:
                - generic [aria-hidden]: 
                - generic: Teilnehmende
              - generic [aria-hidden] [ref=f1e34] [cursor=pointer]: 
            - listitem [ref=f1e35]:
              - link "Teilnehmendenkartei" [ref=f1e36] [cursor=pointer]:
                - /url: https://localhost:4173/dashboard/e2e00000conference0000ivl/team/user/e2e-ivl-tara
                - generic [aria-hidden] [ref=f1e37]: 
        - generic [ref=f1e39]:
          - text: 
          - button "Suche Ctrl+k" [ref=f1e40] [cursor=pointer]:
            - generic [aria-hidden] [ref=f1e41]: 
            - generic [ref=f1e42]: Suche
            - generic [ref=f1e43]: Ctrl+k
          - generic [ref=f1e44]:
            - button "Hilfe" [ref=f1e45] [cursor=pointer]:
              - generic [ref=f1e46]: 
            - text:   
          - generic [ref=f1e47]:
            - button "Testperson eCe-ivl-cara" [ref=f1e48] [cursor=pointer]:
              - generic [aria-hidden] [ref=f1e49]: 
            - text:   
    - main [ref=f1e51]:
      - generic [ref=f1e52]:
        - navigation "Seitennavigation" [ref=f1e54]:
          - generic [ref=f1e55]:
            - button "Menü einklappen" [ref=f1e57] [cursor=pointer]:
              - generic [aria-hidden] [ref=f1e58]: 
            - list [ref=f1e60]:
              - listitem "Übersicht" [ref=f1e61]:
                - link "Übersicht" [ref=f1e62] [cursor=pointer]:
                  - /url: /dashboard/e2e00000conference0000ivl
                  - generic [aria-hidden] [ref=f1e63]: 
              - listitem [ref=f1e65]
              - listitem "Statistiken" [ref=f1e67]:
                - link "Statistiken" [ref=f1e68] [cursor=pointer]:
                  - /url: /dashboard/e2e00000conference0000ivl/team/stats
                  - generic [aria-hidden] [ref=f1e69]: 
              - listitem "Einstellungen" [ref=f1e71]:
                - link "Einstellungen" [ref=f1e72] [cursor=pointer]:
                  - /url: /dashboard/e2e00000conference0000ivl/team/configuration
                  - generic [aria-hidden] [ref=f1e73]: 
              - listitem "Plätze" [ref=f1e75]:
                - link "Plätze" [ref=f1e76] [cursor=pointer]:
                  - /url: /dashboard/e2e00000conference0000ivl/team/seats
                  - generic [aria-hidden] [ref=f1e77]: 
              - listitem "Teilnehmende" [ref=f1e79]:
                - link "Teilnehmende" [ref=f1e80] [cursor=pointer]:
                  - /url: /dashboard/e2e00000conference0000ivl/team/participants
                  - generic [aria-hidden] [ref=f1e81]: 
              - listitem "Warteliste" [ref=f1e83]:
                - link "Warteliste" [ref=f1e84] [cursor=pointer]:
                  - /url: /dashboard/e2e00000conference0000ivl/team/waiting-list
                  - generic [aria-hidden] [ref=f1e85]: 
              - listitem "Schulen" [ref=f1e87]:
                - link "Schulen" [ref=f1e88] [cursor=pointer]:
                  - /url: /dashboard/e2e00000conference0000ivl/team/schools
                  - generic [aria-hidden] [ref=f1e89]: 
              - listitem "Papier-Hub" [ref=f1e91]:
                - link "Papier-Hub" [ref=f1e92] [cursor=pointer]:
                  - /url: /dashboard/e2e00000conference0000ivl/paperhub
                  - generic [aria-hidden] [ref=f1e93]: 
              - listitem [ref=f1e95]:
                - generic [ref=f1e96]:
                  - generic [aria-hidden] [ref=f1e97]: 
                  - generic [ref=f1e98]: Arbeitsabläufe
                - list [ref=f1e99]:
                  - listitem "Gremien und Themen" [ref=f1e100]:
                    - link "Gremien und Themen" [ref=f1e101] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/committees
                      - generic [aria-hidden] [ref=f1e102]: 
                  - listitem "Zuteilung" [ref=f1e104]:
                    - link "Zuteilung" [ref=f1e105] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/assignment/sighting
                      - generic [aria-hidden] [ref=f1e106]: 
                  - listitem "Anmeldung vor Ort" [ref=f1e108]:
                    - link "Anmeldung vor Ort" [ref=f1e109] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/check-in
                      - generic [aria-hidden] [ref=f1e110]: 
                  - listitem "Postalische Anmeldung" [ref=f1e112]:
                    - link "Postalische Anmeldung" [ref=f1e113] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/postal-registration
                      - generic [aria-hidden] [ref=f1e114]: 
                  - listitem "Beitragszahlung" [ref=f1e116]:
                    - link "Beitragszahlung" [ref=f1e117] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/payments
                      - generic [aria-hidden] [ref=f1e118]: 
                  - listitem "Einlass & Anwesenheit" [ref=f1e120]:
                    - link "Einlass & Anwesenheit" [ref=f1e121] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/attendance
                      - generic [aria-hidden] [ref=f1e122]: 
              - listitem [ref=f1e124]:
                - generic [ref=f1e125]:
                  - generic [aria-hidden] [ref=f1e126]: 
                  - generic [ref=f1e127]: Kommunikation
                - list [ref=f1e128]:
                  - listitem "Ankündigungen" [ref=f1e129]:
                    - link "Ankündigungen" [ref=f1e130] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/announcement
                      - generic [aria-hidden] [ref=f1e131]: 
                  - listitem "Nachrichten" [ref=f1e133]:
                    - link "Nachrichten" [ref=f1e134] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/messages
                      - generic [aria-hidden] [ref=f1e135]: 
                  - listitem "Meldungen" [ref=f1e137]:
                    - link "Meldungen" [ref=f1e138] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/messages?view=reports
                      - generic [aria-hidden] [ref=f1e139]: 
                  - listitem "Kalender" [ref=f1e141]:
                    - link "Kalender" [ref=f1e142] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/calendar
                      - generic [aria-hidden] [ref=f1e143]: 
                  - listitem "Umfragen" [ref=f1e145]:
                    - link "Umfragen" [ref=f1e146] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/survey
                      - generic [aria-hidden] [ref=f1e147]: 
                  - listitem "E-Mails" [ref=f1e149]:
                    - link "E-Mails" [ref=f1e150] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/emails
                      - generic [aria-hidden] [ref=f1e151]: 
              - listitem [ref=f1e153]:
                - generic [ref=f1e154]:
                  - generic [aria-hidden] [ref=f1e155]: 
                  - generic [ref=f1e156]: Wartung
                - list [ref=f1e157]:
                  - listitem "Plausibilität" [ref=f1e158]:
                    - link "Plausibilität" [ref=f1e159] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/plausibility
                      - generic [aria-hidden] [ref=f1e160]: 
                  - listitem "Helfer" [ref=f1e162]:
                    - link "Helfer" [ref=f1e163] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/helper
                      - generic [aria-hidden] [ref=f1e164]: 
                  - listitem "Import" [ref=f1e166]:
                    - link "Import" [ref=f1e167] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/import
                      - generic [aria-hidden] [ref=f1e168]: 
                  - listitem "Downloads" [ref=f1e170]:
                    - link "Downloads" [ref=f1e171] [cursor=pointer]:
                      - /url: /dashboard/e2e00000conference0000ivl/team/downloads
                      - generic [aria-hidden] [ref=f1e172]: 
              - listitem [ref=f1e174]
              - listitem [ref=f1e176]:
                - link "Handbuch zu dieser Seite" [ref=f1e177] [cursor=pointer]:
                  - /url: /docs/user-manual/team/participants#user-card
                  - generic [aria-hidden] [ref=f1e178]: 
                  - generic [aria-hidden] [ref=f1e180]: 
              - listitem [ref=f1e181]:
                - button "Tour starten" [ref=f1e182] [cursor=pointer]:
                  - generic [aria-hidden] [ref=f1e183]: 
        - generic [ref=f1e186]:
          - generic [ref=f1e187]:
            - link "Zurück" [ref=f1e188] [cursor=pointer]:
              - /url: /dashboard/e2e00000conference0000ivl/team/participants
              - generic [aria-hidden] [ref=f1e189]: 
              - text: Zurück
            - heading "Teilnehmendenkartei" [level=1] [ref=f1e190]
          - generic [ref=f1e192]:
            - complementary "Person" [ref=f1e193]:
              - generic [ref=f1e194]:
                - group [ref=f1e195]:
                  - generic "Weitere Aktionen" [ref=f1e196] [cursor=pointer]:
                    - generic [aria-hidden] [ref=f1e197]: 
                  - text:      
                - generic [ref=f1e198]:
                  - button "Dialog schließen" [ref=f1e199] [cursor=pointer]
                  - dialog "Einladungsschreiben" [ref=f1e200]:
                    - heading "Einladungsschreiben" [level=2] [ref=f1e202]
                    - generic [ref=f1e204]:
                      - paragraph [ref=f1e205]: Ein offizielles Einladungsschreiben, wie es manche Teilnehmende aus dem Ausland für ihr Visum brauchen. Es wird mit deinem Namen und deiner E-Mail-Adresse unterschrieben und trägt einen QR-Code, über den jede*r seine Echtheit prüfen kann.
                      - group "Im Schreiben genannte Personen" [ref=f1e206]:
                        - list [ref=f1e208]:
                          - listitem [ref=f1e209]:
                            - generic [ref=f1e210] [cursor=pointer]:
                              - checkbox "Tara Teacher Empfänger*in Betreuer*in" [checked] [active] [ref=f1e211]
                              - generic [ref=f1e212]:
                                - generic [ref=f1e213]:
                                  - text: Tara Teacher
                                  - generic [ref=f1e214]: Empfänger*in
                                - generic [ref=f1e215]: Betreuer*in
                          - listitem [ref=f1e216]:
                            - generic [ref=f1e217] [cursor=pointer]:
                              - checkbox "Sven Student" [checked] [ref=f1e218]
                              - generic [ref=f1e219]: Sven Student
                          - listitem [ref=f1e221]:
                            - generic [ref=f1e222] [cursor=pointer]:
                              - checkbox "Sina Student kein Geburtsdatum" [checked] [ref=f1e223]
                              - generic [ref=f1e224]:
                                - generic [ref=f1e225]: Sina Student
                                - generic [ref=f1e226]: kein Geburtsdatum
                        - paragraph [ref=f1e227]: Für manche Personen ist kein Geburtsdatum hinterlegt. Das Schreiben nennt dann nur ihren Namen.
                        - paragraph [ref=f1e228]: Die Rollen erscheinen erst im Schreiben, wenn die Zuteilung veröffentlicht ist.
                      - group "Adresse" [ref=f1e229]:
                        - generic [ref=f1e231]:
                          - generic [ref=f1e232] [cursor=pointer]:
                            - radio "Anschrift der Schule" [checked] [ref=f1e233]
                            - text: Anschrift der Schule
                          - generic [ref=f1e234] [cursor=pointer]:
                            - radio "Eigene Anschrift" [ref=f1e235]
                            - text: Eigene Anschrift
                        - generic [ref=f1e236]:
                          - generic [ref=f1e237]: Tara Teacher
                          - generic [ref=f1e238]: E2E Liceum nr 1
                          - generic [ref=f1e239]: ul. Marszałkowska 12
                          - generic [ref=f1e240]: 00-001 Warszawa
                          - generic [ref=f1e241]: Polen
                      - generic [ref=f1e242]:
                        - generic [ref=f1e243]: Sprache
                        - combobox "Sprache" [ref=f1e244]:
                          - option "English" [selected]
                          - option "Deutsch"
                    - generic [ref=f1e245]:
                      - button "Schließen" [ref=f1e246] [cursor=pointer]
                      - button "PDF herunterladen" [ref=f1e247] [cursor=pointer]:
                        - generic [aria-hidden] [ref=f1e248]: 
                        - text: PDF herunterladen
              - generic [ref=f1e250]:
                - generic "Betreuer*in" [ref=f1e251]:
                  - generic [aria-hidden] [ref=f1e253]: 
                - generic [ref=f1e254]:
                  - heading [level=2] [ref=f1e255]:
                    - button "Teacher, Tara" [ref=f1e256] [cursor=pointer]
                  - paragraph [ref=f1e257]: Betreuer*in
                  - paragraph
              - generic [ref=f1e258]:
                - generic [ref=f1e259]:
                  - generic [ref=f1e260]:
                    - term [ref=f1e261]:
                      - generic [aria-hidden] [ref=f1e262]: 
                      - text: Telefon
                    - definition [ref=f1e263]:
                      - generic [ref=f1e264]:
                        - link "+4917612345678" [ref=f1e265] [cursor=pointer]:
                          - /url: tel:+4917612345678
                        - 'button "In Zwischenablage kopieren: Telefon" [ref=f1e266] [cursor=pointer]':
                          - generic [aria-hidden] [ref=f1e267]: 
                  - generic [ref=f1e268]:
                    - term [ref=f1e269]:
                      - generic [aria-hidden] [ref=f1e270]: 
                      - text: E-Mail
                    - definition [ref=f1e271]:
                      - generic [ref=f1e272]:
                        - link "e2e-ivl-tara@e2e.test" [ref=f1e273] [cursor=pointer]:
                          - /url: mailto:e2e-ivl-tara@e2e.test
                        - 'button "In Zwischenablage kopieren: E-Mail" [ref=f1e274] [cursor=pointer]':
                          - generic [aria-hidden] [ref=f1e275]: 
                  - generic [ref=f1e276]:
                    - term [ref=f1e277]:
                      - generic [aria-hidden] [ref=f1e278]: 
                      - text: Notfallkontakte
                    - definition [ref=f1e279]:
                      - 'button "Emergency contact: +49 176 12345678" [ref=f1e280] [cursor=pointer]'
                  - generic [ref=f1e281]:
                    - term [ref=f1e282]:
                      - generic [aria-hidden] [ref=f1e283]: 
                      - text: Geburtsdatum
                    - definition [ref=f1e284]:
                      - button "02.02.1980" [ref=f1e285] [cursor=pointer]
                      - generic "Alter zu Beginn der Konferenz" [ref=f1e286]: 46 Jahre
                - generic [ref=f1e287]:
                  - generic [ref=f1e288]:
                    - term [ref=f1e289]:
                      - generic [aria-hidden] [ref=f1e290]: 
                      - text: Geschlecht
                    - definition [ref=f1e291]:
                      - button "Weiblich" [ref=f1e292] [cursor=pointer]
                  - generic [ref=f1e293]:
                    - term [ref=f1e294]:
                      - generic [aria-hidden] [ref=f1e295]: 
                      - text: Ernährungsweise
                    - definition [ref=f1e296]:
                      - button "Omnivor" [ref=f1e297] [cursor=pointer]
                  - generic [ref=f1e298]:
                    - term [ref=f1e299]:
                      - generic [aria-hidden] [ref=f1e300]: 
                      - text: Ausweis
                    - definition [ref=f1e301]:
                      - text: –
                      - generic [ref=f1e302]: Kein Zugangsausweis
                  - generic [ref=f1e303]:
                    - term [ref=f1e304]:
                      - generic [aria-hidden] [ref=f1e305]: 
                      - text: Schule
                    - definition [ref=f1e306]:
                      - generic [ref=f1e307]:
                        - link "E2E Liceum nr 1, Warszawa" [ref=f1e308] [cursor=pointer]:
                          - /url: /dashboard/e2e00000conference0000ivl/team/schools/e2e00000ivlschool00000001
                        - button "Schule ändern" [ref=f1e309] [cursor=pointer]:
                          - generic [aria-hidden] [ref=f1e310]: 
                - generic [ref=f1e312]:
                  - term [ref=f1e313]:
                    - generic [aria-hidden] [ref=f1e314]: 
                    - text: Adresse
                  - definition [ref=f1e315]:
                    - button "Teststraße 1 24103 Kiel Deutschland" [ref=f1e316] [cursor=pointer]
                - generic [ref=f1e317]:
                  - generic [ref=f1e318]:
                    - term [ref=f1e319]:
                      - generic [aria-hidden] [ref=f1e320]: 
                      - text: Anmeldename
                    - definition [ref=f1e321]:
                      - button "Lee.McLaughlin43" [ref=f1e322] [cursor=pointer]
                  - generic [ref=f1e323]:
                    - term [ref=f1e324]:
                      - generic [aria-hidden] [ref=f1e325]: 
                      - text: Sprache der E-Mails
                    - definition [ref=f1e326]:
                      - button "Deutsch" [ref=f1e327] [cursor=pointer]
                  - generic [ref=f1e328]:
                    - term [ref=f1e329]:
                      - generic [aria-hidden] [ref=f1e330]: 
                      - text: Konto angelegt
                    - definition [ref=f1e331]:
                      - button "11.03.2026" [ref=f1e332] [cursor=pointer]
                  - generic [ref=f1e333]:
                    - term [ref=f1e334]:
                      - generic [aria-hidden] [ref=f1e335]: 
                      - text: Newsletter
                    - definition [ref=f1e336]:
                      - list [ref=f1e337]:
                        - listitem [ref=f1e338]:
                          - generic [aria-hidden] [ref=f1e339]: 
                          - text: E-Mails zu MUN-SH, MUNBW und anderen DMUN-Projekten erhalten
                        - listitem [ref=f1e340]:
                          - generic [aria-hidden] [ref=f1e341]: 
                          - text: E-Mails mit Ausschreibungen für Teampositionen erhalten
            - generic [ref=f1e342]:
              - tablist [ref=f1e345]:
                - tab "Bewerbung & Platz" [selected] [ref=f1e346] [cursor=pointer]:
                  - generic [aria-hidden] [ref=f1e347]: 
                - tab "Formalitäten & Zugang" [ref=f1e349] [cursor=pointer]:
                  - generic [aria-hidden] [ref=f1e350]: 
                - tab "Verlauf" [ref=f1e352] [cursor=pointer]:
                  - generic [aria-hidden] [ref=f1e353]: 
                - tab "Login" [ref=f1e355] [cursor=pointer]:
                  - generic [aria-hidden] [ref=f1e356]: 
              - generic [ref=f1e360]:
                - generic [ref=f1e361]:
                  - generic [aria-hidden] [ref=f1e362]: 
                  - heading "Betreuer*in" [level=3] [ref=f1e363]
                - generic [ref=f1e364]:
                  - generic [ref=f1e365]:
                    - generic [aria-hidden] [ref=f1e367]: 
                    - generic [ref=f1e368]:
                      - generic [ref=f1e369]:
                        - generic [ref=f1e370]: Anwesenheitsplanung
                        - generic [ref=f1e371]: Betreuer*in plant eigene Anwesenheit
                      - checkbox "Anwesenheitsplanung" [checked] [ref=f1e373] [cursor=pointer]
                  - generic [ref=f1e374]:
                    - generic [aria-hidden] [ref=f1e376]: 
                    - generic [ref=f1e377]:
                      - generic [ref=f1e378]:
                        - generic [ref=f1e379]: Verbindungscode
                        - generic [ref=f1e380]: IVLSUPTARA
                      - generic [ref=f1e382]:
                        - button "In Zwischenablage kopieren" [ref=f1e383] [cursor=pointer]:
                          - generic [aria-hidden] [ref=f1e384]: 
                        - button "Code erneuern" [ref=f1e385] [cursor=pointer]:
                          - generic [aria-hidden] [ref=f1e386]: 
                          - text: Code erneuern
                  - paragraph [ref=f1e387]:
                    - generic [aria-hidden] [ref=f1e388]: 
                    - text: Keine betreuten Teilnehmenden gefunden.
  - contentinfo [ref=f1e390]:
    - navigation [ref=f1e391]:
      - link "Startseite" [ref=f1e392] [cursor=pointer]:
        - /url: /
      - link "Handbuch" [ref=f1e393] [cursor=pointer]:
        - /url: /docs/user-manual/team/participants#user-card
      - link "Impressum & Datenschutz" [ref=f1e394] [cursor=pointer]:
        - /url: https://dmun.de/legal
    - generic [ref=f1e395]:
      - generic [ref=f1e396]:
        - button "English" [ref=f1e397] [cursor=pointer]
        - button "Deutsch" [pressed] [ref=f1e400] [cursor=pointer]
      - 'button "Farbschema: System" [ref=f1e403] [cursor=pointer]':
        - generic [aria-hidden] [ref=f1e405]: 
      - button "Hoher Kontrast" [ref=f1e406] [cursor=pointer]:
        - generic [aria-hidden] [ref=f1e407]: 
        - text: Hoher Kontrast
    - navigation "Social Media" [ref=f1e408]:
      - generic [ref=f1e409]:
        - link "Instagram" [ref=f1e410] [cursor=pointer]:
          - /url: https://www.instagram.com/dmun_ev/
          - generic [aria-hidden] [ref=f1e411]: 
        - link "YouTube" [ref=f1e412] [cursor=pointer]:
          - /url: https://www.youtube.com/user/DeutscheMUNeV
          - generic [aria-hidden] [ref=f1e413]: 
        - link "GitHub" [ref=f1e414] [cursor=pointer]:
          - /url: https://github.com/deutschemodelunitednations
          - generic [aria-hidden] [ref=f1e415]: 
    - generic [ref=f1e416]:
      - paragraph [ref=f1e417]: Ein Service von
      - link [ref=f1e418] [cursor=pointer]:
        - /url: https://dmun.de
        - img "DMUN – Deutsche Model United Nations e.V." [ref=f1e419]
      - paragraph [ref=f1e420]: Copyright © 2024-2026 - Alle Rechte vorbehalten von Deutsche Model United Nations e.V.
      - generic [ref=f1e421]:
        - generic [ref=f1e422]:
          - generic [ref=f1e423]: "Version:"
          - generic [ref=f1e424]: nightly
        - generic [ref=f1e425]:
          - generic [ref=f1e426]: "SHA:"
          - generic [ref=f1e427]: unknown
```

# Test source

```ts
  28  | const codeOf = (result: GraphQLResult) => result.errors?.[0]?.extensions?.code;
  29  | 
  30  | async function signedIn(browser: Browser, id: string) {
  31  | 	const page = await (await browser.newContext()).newPage();
  32  | 	await loginAs(page, fixedTestUser(id));
  33  | 	return page;
  34  | }
  35  | 
  36  | const OPTIONS = `query ($c: ID!, $u: ID!) { invitationLetterOptions(conferenceId: $c, userId: $u) {
  37  | 	defaultLocale defaultAddressSource
  38  | 	schoolAddress { lines missing }
  39  | 	people { userId name hasBirthday ticked }
  40  | } }`;
  41  | const PDF = `mutation ($c: ID!, $r: ID!, $p: [ID!]!) {
  42  | 	invitationLetterPdf(conferenceId: $c, recipientUserId: $r, userIds: $p, locale: "en", addressSource: SCHOOL)
  43  | }`;
  44  | 
  45  | test('participant care gets the teacher, her students and her school', async ({ browser }) => {
  46  | 	const page = await signedIn(browser, ids.caraId);
  47  | 	const result = await gql<{
  48  | 		invitationLetterOptions: {
  49  | 			defaultLocale: string;
  50  | 			defaultAddressSource: string;
  51  | 			schoolAddress: { lines: string[]; missing: boolean };
  52  | 			people: { userId: string; name: string; hasBirthday: boolean; ticked: boolean }[];
  53  | 		};
  54  | 	}>(page, OPTIONS, { c: ids.conferenceId, u: ids.taraId });
  55  | 	expect(result.errors).toBeUndefined();
  56  | 	const options = result.data?.invitationLetterOptions;
  57  | 	expect(options?.defaultLocale).toBe('en');
  58  | 	expect(options?.defaultAddressSource).toBe('SCHOOL');
  59  | 	expect(options?.schoolAddress.lines).toEqual(
  60  | 		expect.arrayContaining(['E2E Liceum nr 1', 'ul. Marszałkowska 12', '00-001 Warszawa'])
  61  | 	);
  62  | 	expect(options?.people.map((person) => [person.userId, person.ticked]).sort()).toEqual(
  63  | 		[
  64  | 			[ids.sinaId, true],
  65  | 			[ids.svenId, true],
  66  | 			[ids.taraId, true]
  67  | 		].sort()
  68  | 	);
  69  | 	expect(options?.people.find((person) => person.userId === ids.sinaId)?.hasBirthday).toBe(false);
  70  | 	await page.close();
  71  | });
  72  | 
  73  | test('participant care downloads a signed letter that anybody can check', async ({
  74  | 	browser,
  75  | 	page
  76  | }) => {
  77  | 	const care = await signedIn(browser, ids.caraId);
  78  | 	const result = await gql<{ invitationLetterPdf: string }>(care, PDF, {
  79  | 		c: ids.conferenceId,
  80  | 		r: ids.taraId,
  81  | 		p: [ids.taraId, ids.svenId, ids.sinaId]
  82  | 	});
  83  | 	expect(result.errors).toBeUndefined();
  84  | 	const pdf = Buffer.from(result.data?.invitationLetterPdf ?? '', 'base64');
  85  | 	expect(pdf.subarray(0, 4).toString('latin1')).toBe('%PDF');
  86  | 	await care.close();
  87  | 
  88  | 	// a code that is not a letter is refused publicly, without a login
  89  | 	await page.goto('/validateInvitationLetter/not-a-letter');
  90  | 	await expect(page.getByText(/nicht gültig|not valid/i).first()).toBeVisible({ timeout: 15_000 });
  91  | });
  92  | 
  93  | test('the rest of the team gets no letter', async ({ browser }) => {
  94  | 	const page = await signedIn(browser, ids.moId);
  95  | 	const variables = { c: ids.conferenceId, u: ids.taraId, r: ids.taraId, p: [ids.taraId] };
  96  | 	expect(codeOf(await gql(page, OPTIONS, variables))).toBe('FORBIDDEN');
  97  | 	expect(codeOf(await gql(page, PDF, variables))).toBe('FORBIDDEN');
  98  | 	await page.close();
  99  | });
  100 | 
  101 | test('a letter names nobody from another conference', async ({ browser }) => {
  102 | 	const page = await signedIn(browser, ids.caraId);
  103 | 	const result = await gql(page, PDF, {
  104 | 		c: ids.conferenceId,
  105 | 		r: ids.taraId,
  106 | 		p: [ids.taraId, ids.ottoId]
  107 | 	});
  108 | 	expect(codeOf(result)).toBe('NOT_FOUND');
  109 | 	expect(codeOf(await gql(page, OPTIONS, { c: ids.conferenceId, u: ids.ottoId }))).toBe(
  110 | 		'NOT_FOUND'
  111 | 	);
  112 | 	await page.close();
  113 | });
  114 | 
  115 | test('the person card builds the letter and downloads it', async ({ page }) => {
  116 | 	await loginAs(page, fixedTestUser(ids.caraId));
  117 | 	await page.goto(`/dashboard/${ids.conferenceId}/team/user/${ids.taraId}`);
  118 | 	await waitForHydration(page);
  119 | 
  120 | 	const menu = page.locator('summary[aria-label="Weitere Aktionen"]').first();
  121 | 	await expect(menu).toBeVisible({ timeout: 30_000 });
  122 | 	await menu.click();
  123 | 	await page.getByRole('button', { name: 'Einladungsschreiben (Visum)' }).click();
  124 | 
  125 | 	const dialog = page.getByRole('dialog', { name: 'Einladungsschreiben' });
  126 | 	await expect(dialog).toBeVisible();
  127 | 	await expect(dialog.getByText('E2E Liceum nr 1')).toBeVisible();
> 128 | 	await expect(dialog.getByText('kein Geburtsdatum')).toBeVisible();
      |                                                      ^ Error: expect(locator).toBeVisible() failed
  129 | 
  130 | 	const download = page.waitForEvent('download');
  131 | 	await dialog.getByRole('button', { name: 'PDF herunterladen' }).click();
  132 | 	expect((await download).suggestedFilename()).toBe('invitation_letter_Tara_Teacher.pdf');
  133 | });
  134 | 
```