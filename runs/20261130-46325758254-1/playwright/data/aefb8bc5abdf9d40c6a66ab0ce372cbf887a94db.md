# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard/country-information.spec.ts >> a delegate sees their country, its figures, and gets them back after a failure
- Location: e2e/dashboard/country-information.spec.ts:100:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('section').filter({ has: getByRole('heading', { name: 'Informationen zu deinem Land' }) }).last().getByText('Tansania')
Expected: visible
Error: strict mode violation: locator('section').filter({ has: getByRole('heading', { name: 'Informationen zu deinem Land' }) }).last().getByText('Tansania') resolved to 2 elements:
    1) <li class="bg-base-100 flex items-center gap-1.5 rounded-field py-0.5 pr-2 pl-0.5 text-sm">…</li> aka getByRole('listitem').filter({ hasText: 'Tansania' })
    2) <option value="TZA">Tansania</option> aka getByLabel('Vergleichen mit AfghanistanÄ')

Call log:
  - Expect "toBeVisible" locator('section').filter({ has: getByRole('heading', { name: 'Informationen zu deinem Land' }) }).last().getByText('Tansania') with timeout 5000ms
  - waiting for locator('section').filter({ has: getByRole('heading', { name: 'Informationen zu deinem Land' }) }).last().getByText('Tansania')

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
              - button "E2E Reviewer Edits" [ref=f1e26] [cursor=pointer]:
                - generic [aria-hidden] [ref=f1e27]: 
                - generic [aria-hidden] [ref=f1e29]: 
        - generic [ref=f1e30]:
          - generic [ref=f1e31]:
            - button "Hilfe" [ref=f1e32] [cursor=pointer]:
              - generic [ref=f1e33]: 
            - text:   
          - generic [ref=f1e34]:
            - button "Testperson eCe-countryinfo-delegate" [ref=f1e35] [cursor=pointer]:
              - generic [aria-hidden] [ref=f1e36]: 
            - text:   
    - main [ref=f1e38]:
      - generic [ref=f1e42]:
        - generic [ref=f1e45]:
          - generic [aria-hidden] [ref=f1e47]: 
          - generic [ref=f1e48]:
            - generic [ref=f1e49]:
              - heading "E2E Reviewer Edits" [level=1] [ref=f1e50]
              - generic [ref=f1e51]: Vorbereitung
            - paragraph [ref=f1e52]: Johns - White Konferenz
            - generic [ref=f1e53]:
              - generic [aria-hidden] [ref=f1e54]: 
              - generic [ref=f1e55]: 8. – 30. Dezember 2026
        - generic [ref=f1e57]:
          - generic [ref=f1e58]:
            - generic [aria-hidden] [ref=f1e60]: 
            - generic [ref=f1e61]:
              - heading "Am Konferenztag brauchst du MUNify DELEGATOR auf deinem Smartphone" [level=2] [ref=f1e63]
              - paragraph [ref=f1e64]: Dein digitales Namensschild und dein Check-in-Code sind hier. Richte dein Smartphone am besten schon jetzt ein.
          - list [ref=f1e65]:
            - listitem [ref=f1e66]:
              - generic [aria-hidden] [ref=f1e67]: 
              - generic [ref=f1e68]: Melde dich jetzt auf deinem Smartphone an und bleib angemeldet – vor Ort ist das WLAN oft knapp.
            - listitem [ref=f1e69]:
              - generic [aria-hidden] [ref=f1e70]: 
              - generic [ref=f1e71]: Füge MUNify DELEGATOR zum Startbildschirm hinzu (im Browser-Menü „Zum Home-Bildschirm“), dann ist es mit einem Tipp da.
            - listitem [ref=f1e72]:
              - generic [aria-hidden] [ref=f1e73]: 
              - generic [ref=f1e74]: Sieh dir dein digitales Namensschild einmal an – es ergänzt dein gedrucktes Namensschild beim Check-in und bei Fragen an das Team.
            - listitem [ref=f1e75]:
              - generic [aria-hidden] [ref=f1e76]: 
              - generic [ref=f1e77]: Lade dein Smartphone vor jedem Konferenztag auf.
          - generic [ref=f1e78]:
            - link "Digitales Namensschild ansehen" [ref=f1e79] [cursor=pointer]:
              - /url: /dashboard/e2e00000conference0000024/registration-mode
              - generic [aria-hidden] [ref=f1e80]: 
              - text: Digitales Namensschild ansehen
            - button "Erledigt, ausblenden" [ref=f1e81] [cursor=pointer]
        - generic [ref=f1e83]:
          - generic [ref=f1e84]:
            - generic [aria-hidden] [ref=f1e86]: 
            - generic [ref=f1e87]:
              - heading "Schnellzugriff" [level=2] [ref=f1e89]
              - paragraph [ref=f1e90]: Wichtige Aktionen und Ressourcen für deine Konferenzteilnahme.
          - generic [ref=f1e91]:
            - link [ref=f1e92] [cursor=pointer]:
              - /url: /dashboard/e2e00000conference0000024/registration-mode
              - generic [ref=f1e93]:
                - generic [ref=f1e94]:
                  - generic [aria-hidden] [ref=f1e95]: 
                  - heading "Digitales Namensschild" [level=2] [ref=f1e96]
                - paragraph [ref=f1e97]: Zeig dein digitales Namensschild, z. B. bei Fragen an die Teilnehmendenbetreuung, damit das Team dich schnell und sicher zuordnen kann
            - link "Beitragszahlung ! Erledige deine Beitragszahlung" [ref=f1e98] [cursor=pointer]:
              - /url: /dashboard/e2e00000conference0000024/payment
              - generic [ref=f1e99]:
                - generic [ref=f1e100]:
                  - generic [aria-hidden] [ref=f1e101]: 
                  - heading "Beitragszahlung" [level=2] [ref=f1e102]
                  - generic [ref=f1e103]: "!"
                - paragraph [ref=f1e104]: Erledige deine Beitragszahlung
            - link "Postalische Anmeldung ! Vervollständige deine postalische Anmeldung" [ref=f1e105] [cursor=pointer]:
              - /url: /dashboard/e2e00000conference0000024/postal-registration
              - generic [ref=f1e106]:
                - generic [ref=f1e107]:
                  - generic [aria-hidden] [ref=f1e108]: 
                  - heading "Postalische Anmeldung" [level=2] [ref=f1e109]
                  - generic [ref=f1e110]: "!"
                - paragraph [ref=f1e111]: Vervollständige deine postalische Anmeldung
            - link [ref=f1e112] [cursor=pointer]:
              - /url: /dashboard/e2e00000conference0000024/messages
              - generic [ref=f1e113]:
                - generic [ref=f1e114]:
                  - generic [aria-hidden] [ref=f1e115]: 
                  - heading "Nachrichten" [level=2] [ref=f1e116]
                - paragraph [ref=f1e117]: Schreibe anderen Delegierten, deiner Delegation oder dem Team.
            - link [ref=f1e118] [cursor=pointer]:
              - /url: https://general-drug.info
              - generic [ref=f1e119]:
                - generic [ref=f1e120]:
                  - generic [aria-hidden] [ref=f1e121]: 
                  - heading "Inhaltliche Vorbereitung" [level=2] [ref=f1e122]
                - paragraph [ref=f1e123]: Bereite dich auf deine Rolle und Themen vor
            - link [ref=f1e124] [cursor=pointer]:
              - /url: /dashboard/e2e00000conference0000024/paperhub
              - generic [ref=f1e125]:
                - generic [ref=f1e126]:
                  - generic [aria-hidden] [ref=f1e127]: 
                  - heading "Papier-Hub" [level=2] [ref=f1e128]
                - paragraph [ref=f1e129]: Reiche deine Positions-, Arbeits- und Vorstellungspapiere ein und lies alle eingereichten Papiere der Konferenz
            - link [ref=f1e130] [cursor=pointer]:
              - /url: /dashboard/e2e00000conference0000024/seats
              - generic [ref=f1e131]:
                - generic [ref=f1e132]:
                  - generic [aria-hidden] [ref=f1e133]: 
                  - heading "Plätze der Konferenz" [level=2] [ref=f1e134]
                - paragraph [ref=f1e135]: Gremien, Themen, vertretene Staaten und nichtstaatliche Akteure ansehen
        - generic [ref=f1e136]:
          - generic [ref=f1e138]:
            - generic [ref=f1e139]:
              - generic [aria-hidden] [ref=f1e141]: 
              - generic [ref=f1e142]:
                - heading "Persönlicher Status" [level=2] [ref=f1e144]
                - paragraph [ref=f1e145]: Hier kannst du deinen persönlichen Status verfolgen. Dieser umfasst alle formellen Schritte, die du erledigen musst. Du kannst an der Konferenz nicht teilnehmen, wenn du nicht alle Aufgaben von dieser Liste erledigt hast!
            - generic [ref=f1e146]:
              - generic [ref=f1e147]:
                - progressbar [ref=f1e148]
                - generic [ref=f1e149]: 1 von 5 erledigt
              - list [ref=f1e150]:
                - listitem [ref=f1e151]:
                  - generic [aria-hidden] [ref=f1e153]: 
                  - generic [ref=f1e154]: Bewerbung
                  - generic [ref=f1e156]: Erledigt
                - listitem [ref=f1e157]:
                  - generic [ref=f1e159]: Beitragszahlung
                  - generic [ref=f1e161]: Ausstehend
                - listitem [ref=f1e162]:
                  - generic [ref=f1e164]: Verbindliche Anmeldung
                  - generic [ref=f1e166]: Ausstehend
                - listitem [ref=f1e167]:
                  - generic [ref=f1e169]: Einwilligung der Erziehungsberechtigten
                  - generic [ref=f1e171]: Ausstehend
                - listitem [ref=f1e172]:
                  - generic [ref=f1e174]: Einwilligung Bildnutzung
                  - generic [ref=f1e176]: Ausstehend
              - list [ref=f1e177]:
                - listitem [ref=f1e178]: Ausstehend – die Aufgabe ist noch nicht erledigt worden bzw. noch nicht durch die Teilnehmendenbetreuung abgehakt
          - generic [ref=f1e180]:
            - generic [ref=f1e181]:
              - generic [aria-hidden] [ref=f1e183]: 
              - generic [ref=f1e184]:
                - heading "MUNify CHASE" [level=2] [ref=f1e186]
                - paragraph [ref=f1e187]: "In den Gremien arbeitest du mit CHASE: Redeliste, Abstimmungen, Anwesenheit und Resolutionen. Schau es dir schon vor der Konferenz an."
            - generic [ref=f1e189]:
              - link "Mein Gremium in CHASE öffnen" [ref=f1e190] [cursor=pointer]:
                - /url: https://chase.e2e.invalid/app/e2e00000conference0000024/e2e00000countryinfocommit1
                - generic [aria-hidden] [ref=f1e191]: 
                - text: Mein Gremium in CHASE öffnen
              - link "Handbuch für meine Rolle" [ref=f1e192] [cursor=pointer]:
                - /url: https://chase.e2e.invalid/docs/user-manual/participant/getting-started
                - generic [aria-hidden] [ref=f1e193]: 
                - text: Handbuch für meine Rolle
          - generic [ref=f1e195]:
            - generic [ref=f1e196]:
              - generic [aria-hidden] [ref=f1e198]: 
              - generic [ref=f1e199]:
                - heading "Delegationsstatus" [level=2] [ref=f1e201]
                - paragraph [ref=f1e202]: Wen deine Delegation vertritt, in welchen Gremien ihr sitzt und wer dazugehört.
            - generic [ref=f1e204]:
              - generic [ref=f1e208]:
                - generic [ref=f1e209]: Du vertrittst
                - heading "Kenia" [level=3] [ref=f1e210]
                - generic [ref=f1e211]: E2E Country Committee
              - generic [ref=f1e213]:
                - generic [ref=f1e214]:
                  - term [ref=f1e215]:
                    - generic [aria-hidden] [ref=f1e216]: 
                    - text: Mitglieder
                  - definition [ref=f1e217]: "1"
                - generic [ref=f1e218]:
                  - term [ref=f1e219]:
                    - generic [aria-hidden] [ref=f1e220]: 
                    - text: Delegationsname
                  - definition [ref=f1e221]: Incredibly Curious Kofi-Annan
          - generic [ref=f1e223]:
            - generic [ref=f1e224]:
              - generic [aria-hidden] [ref=f1e226]: 
              - generic [ref=f1e227]:
                - heading "Delegationsmitglieder" [level=2] [ref=f1e229]
                - paragraph [ref=f1e230]: Übersicht über alle Mitglieder deiner Delegation, ihre Ausschusszuweisungen und ihren Status.
            - table [ref=f1e232]:
              - rowgroup [ref=f1e233]:
                - row [ref=f1e234]:
                  - columnheader "Name" [ref=f1e235]
                  - columnheader "Pronomen" [ref=f1e236]
                  - columnheader "Gremium" [ref=f1e237]
                  - columnheader "E-Mail" [ref=f1e238]
                  - columnheader "Postalische Anmeldung Postalische Anmeldung" [ref=f1e239]:
                    - generic [ref=f1e240]:
                      - text: Postalische Anmeldung
                      - generic [aria-hidden] [ref=f1e241]: 
                      - generic [ref=f1e242]: Postalische Anmeldung
                  - columnheader "Beitragszahlung Beitragszahlung" [ref=f1e243]:
                    - generic [ref=f1e244]:
                      - text: Beitragszahlung
                      - generic [aria-hidden] [ref=f1e245]: 
                      - generic [ref=f1e246]: Beitragszahlung
                  - columnheader "Aktionen" [ref=f1e247]
              - rowgroup [ref=f1e249]:
                - row [ref=f1e250]:
                  - cell "Amelia Ankunding Delegationsleiter*in Delegationsleiter*in" [ref=f1e251]:
                    - text: Amelia Ankunding
                    - generic [ref=f1e252]:
                      - text: Delegationsleiter*in
                      - generic [aria-hidden] [ref=f1e253]: 
                      - generic [ref=f1e254]: Delegationsleiter*in
                  - cell [ref=f1e255]:
                    - generic [aria-hidden] [ref=f1e256]: 
                  - cell "CTRY" [ref=f1e257]
                  - cell [ref=f1e258]:
                    - link "E-Mail" [ref=f1e259] [cursor=pointer]:
                      - /url: mailto:e2e-countryinfo-delegate@e2e.test
                      - generic [aria-hidden] [ref=f1e260]: 
                  - cell "Postalische Anmeldung noch nicht abgeschlossen Postalische Anmeldung noch nicht abgeschlossen" [ref=f1e261]:
                    - generic [ref=f1e262]:
                      - text: Postalische Anmeldung noch nicht abgeschlossen
                      - generic [aria-hidden] [ref=f1e263]: 
                      - generic [ref=f1e264]: Postalische Anmeldung noch nicht abgeschlossen
                  - cell "Beitragszahlung noch nicht abgeschlossen Beitragszahlung noch nicht abgeschlossen" [ref=f1e265]:
                    - generic [ref=f1e266]:
                      - text: Beitragszahlung noch nicht abgeschlossen
                      - generic [aria-hidden] [ref=f1e267]: 
                      - generic [ref=f1e268]: Beitragszahlung noch nicht abgeschlossen
                  - cell [ref=f1e269]
          - generic [ref=f1e271]:
            - generic [ref=f1e272]:
              - generic [aria-hidden] [ref=f1e274]: 
              - generic [ref=f1e275]:
                - heading "Betreuer*innen" [level=2] [ref=f1e277]
                - paragraph [ref=f1e278]: Wenn du gemeinsam mit einer Gruppe teilnimmst, die Betreuende hat (z.B. Lehrkräfte, AG-Leiter, etc.), kannst du sie hier sehen und hinzufügen.
            - table [ref=f1e280]:
              - rowgroup [ref=f1e281]:
                - row [ref=f1e282]:
                  - columnheader "Name" [ref=f1e283]
                  - columnheader "Pronomen" [ref=f1e284]
                  - columnheader "E-Mail" [ref=f1e285]
                  - columnheader "Aktionen" [ref=f1e286]
              - rowgroup [ref=f1e288]:
                - row [ref=f1e289]:
                  - cell "Adaline Muller" [ref=f1e290]
                  - cell "they/them" [ref=f1e291]
                  - cell [ref=f1e292]:
                    - link "E-Mail" [ref=f1e293] [cursor=pointer]:
                      - /url: mailto:e2e-countryinfo-supervisor@e2e.test
                      - generic [aria-hidden] [ref=f1e294]: 
                  - cell [ref=f1e295]
            - generic [ref=f1e296]:
              - generic [ref=f1e297]: Betreuer*in verbinden
              - paragraph [ref=f1e298]: Gib den Einladecode deiner*s Betreuer*in ein, um dich mit ihr*ihm zu verbinden.
              - textbox "Betreuer*in verbinden" [ref=f1e301]
          - generic [ref=f1e303]:
            - generic [ref=f1e304]:
              - generic [aria-hidden] [ref=f1e306]: 
              - generic [ref=f1e307]:
                - heading "Informationen zu deinem Land" [level=2] [ref=f1e309]
                - paragraph [ref=f1e310]: Wichtige Fakten und Daten über das Land, das du vertreten wirst.
            - generic [ref=f1e311]:
              - generic [ref=f1e315]:
                - generic [ref=f1e316]: Offizieller Landesname
                - generic [ref=f1e317]: Kenia
              - generic [ref=f1e318]:
                - figure "Globus mit Kenia und den Nachbarstaaten" [ref=f1e319]:
                  - generic [ref=f1e320]:
                    - generic:
                      - region "Map" [ref=f1e321]
                      - generic [aria-hidden]:
                        - generic: Use Ctrl + scroll to zoom the map
                    - generic:
                      - generic:
                        - generic [ref=f1e322]:
                          - button "Zoom in" [ref=f1e323] [cursor=pointer]
                          - button "Zoom out" [ref=f1e325] [cursor=pointer]
                        - button "Zurück zu Kenia" [ref=f1e329] [cursor=pointer]:
                          - generic [ref=f1e330]:
                            - generic [aria-hidden] [ref=f1e331]: 
                            - generic [ref=f1e332]: Zurück zu Kenia
                  - generic [ref=f1e333]:
                    - generic [ref=f1e334]: Globus mit Kenia und den Nachbarstaaten
                    - generic [aria-hidden] [ref=f1e335]: Kenia
                    - generic [aria-hidden] [ref=f1e337]: Nachbarstaaten
                - generic [ref=f1e339]:
                  - generic [ref=f1e340]:
                    - heading "Geografie" [level=4] [ref=f1e341]:
                      - generic [aria-hidden] [ref=f1e342]: 
                      - text: Geografie
                    - generic [ref=f1e343]:
                      - generic [ref=f1e344]:
                        - term [ref=f1e345]: Hauptstadt
                        - definition [ref=f1e346]: Nairobi
                      - generic [ref=f1e347]:
                        - term [ref=f1e348]: Fläche
                        - definition [ref=f1e349]: 580.367 km²
                      - generic [ref=f1e350]:
                        - term [ref=f1e351]: Region
                        - definition [ref=f1e352]: Ostafrika (Afrika)
                      - generic [ref=f1e353]:
                        - term [ref=f1e354]: Binnenstaat
                        - definition [ref=f1e355]: Nein
                      - generic [ref=f1e356]:
                        - term [ref=f1e357]: Nachbarstaaten
                        - definition [ref=f1e358]:
                          - list [ref=f1e359]:
                            - listitem [ref=f1e360]: Äthiopien
                            - listitem [ref=f1e363]: Somalia
                            - listitem [ref=f1e366]: Südsudan
                            - listitem [ref=f1e369]: Tansania
                            - listitem [ref=f1e372]: Uganda
                  - generic [ref=f1e375]:
                    - heading "Menschen & Sprache" [level=4] [ref=f1e376]:
                      - generic [aria-hidden] [ref=f1e377]: 
                      - text: Menschen & Sprache
                    - generic [ref=f1e379]:
                      - term [ref=f1e380]: Sprachen
                      - definition [ref=f1e381]: Englisch, Suaheli
                  - generic [ref=f1e382]:
                    - heading "Währung & Codes" [level=4] [ref=f1e383]:
                      - generic [aria-hidden] [ref=f1e384]: 
                      - text: Währung & Codes
                    - generic [ref=f1e385]:
                      - generic [ref=f1e386]:
                        - term [ref=f1e387]: Währung
                        - definition [ref=f1e388]: Kenia-Schilling (Sh)
                      - generic [ref=f1e389]:
                        - term [ref=f1e390]: Telefonvorwahl
                        - definition [ref=f1e391]: "+254"
                      - generic [ref=f1e392]:
                        - term [ref=f1e393]: Top-Level-Domain
                        - definition [ref=f1e394]: .ke
                      - generic [ref=f1e395]:
                        - term [ref=f1e396]: ISO-3166-Codes
                        - definition [ref=f1e397]: KE · KEN · 404
              - alert [ref=f1e398]:
                - generic [aria-hidden] [ref=f1e399]: 
                - generic [ref=f1e400]: Es ist ein unbekannter Fehler aufgetreten.
                - button "Erneut versuchen" [ref=f1e401] [cursor=pointer]:
                  - generic [aria-hidden] [ref=f1e402]: 
                  - text: Erneut versuchen
              - paragraph [ref=f1e403]: "Zahlen: World Bank Open Data (CC BY 4.0), jeweils der jüngste verfügbare Wert, wöchentlich aktualisiert. Fakten: world-countries (ODbL). Karte: OpenFreeMap, © OpenStreetMap. Wir übernehmen keine Gewähr für die Richtigkeit – über Anregungen, welche Daten wir noch zeigen sollen, freuen wir uns."
              - region "Länder vergleichen" [ref=f1e404]:
                - generic [ref=f1e405]:
                  - heading "Länder vergleichen" [level=3] [ref=f1e406]:
                    - generic [aria-hidden] [ref=f1e407]: 
                    - text: Länder vergleichen
                  - paragraph [ref=f1e408]: Wo steht ein Land? Die Plätze zählen vom höchsten Wert an – das sagt nichts über besser oder schlechter, nur über die Lage.
                - group "Ansicht" [ref=f1e409]:
                  - button "Mit einem Land" [pressed] [ref=f1e410] [cursor=pointer]:
                    - generic [aria-hidden] [ref=f1e411]: 
                    - text: Mit einem Land
                  - button "Im Gremium" [ref=f1e412] [cursor=pointer]:
                    - generic [aria-hidden] [ref=f1e413]: 
                    - text: Im Gremium
                  - button "Welt & Region" [ref=f1e414] [cursor=pointer]:
                    - generic [aria-hidden] [ref=f1e415]: 
                    - text: Welt & Region
                - tablist [ref=f1e417]:
                  - tab [selected] [ref=f1e418] [cursor=pointer]:
                    - generic [ref=f1e419]:
                      - generic [aria-hidden] [ref=f1e420]: 
                      - text: Regierungsführung
                  - tab [ref=f1e421] [cursor=pointer]:
                    - generic [ref=f1e422]:
                      - generic [aria-hidden] [ref=f1e423]: 
                      - text: Wirtschaft
                  - tab [ref=f1e424] [cursor=pointer]:
                    - generic [ref=f1e425]:
                      - generic [aria-hidden] [ref=f1e426]: 
                      - text: Gesellschaft
                  - tab [ref=f1e427] [cursor=pointer]:
                    - generic [ref=f1e428]:
                      - generic [aria-hidden] [ref=f1e429]: 
                      - text: Klima & Sicherheit
                - generic [ref=f1e430]:
                  - generic [ref=f1e432]:
                    - generic [ref=f1e433]: Vergleichen mit
                    - combobox "Vergleichen mit" [ref=f1e434]:
                      - option "Afghanistan"
                      - option "Ägypten"
                      - option "Albanien"
                      - option "Algerien"
                      - option "Andorra"
                      - option "Angola"
                      - option "Antigua und Barbuda"
                      - option "Äquatorialguinea"
                      - option "Argentinien"
                      - option "Armenien"
                      - option "Aserbaidschan"
                      - option "Äthiopien"
                      - option "Australien"
                      - option "Bahamas"
                      - option "Bahrain"
                      - option "Bangladesch"
                      - option "Barbados"
                      - option "Belarus"
                      - option "Belgien"
                      - option "Belize"
                      - option "Benin"
                      - option "Bhutan"
                      - option "Bolivien"
                      - option "Bosnien und Herzegowina"
                      - option "Botswana"
                      - option "Brasilien"
                      - option "Brunei"
                      - option "Bulgarien"
                      - option "Burkina Faso"
                      - option "Burundi"
                      - option "Chile"
                      - option "China"
                      - option "Costa Rica"
                      - option "Côte d'Ivoire"
                      - option "Dänemark"
                      - option "Deutschland" [selected]
                      - option "Dominica"
                      - option "Dominikanische Republik"
                      - option "Dschibuti"
                      - option "Ecuador"
                      - option "El Salvador"
                      - option "Eritrea"
                      - option "Estland"
                      - option "Fidschi"
                      - option "Finnland"
                      - option "Frankreich"
                      - option "Gabun"
                      - option "Gambia"
                      - option "Georgien"
                      - option "Ghana"
                      - option "Grenada"
                      - option "Griechenland"
                      - option "Guatemala"
                      - option "Guinea"
                      - option "Guinea-Bissau"
                      - option "Guyana"
                      - option "Haiti"
                      - option "Honduras"
                      - option "Indien"
                      - option "Indonesien"
                      - option "Irak"
                      - option "Iran"
                      - option "Irland"
                      - option "Island"
                      - option "Israel"
                      - option "Italien"
                      - option "Jamaika"
                      - option "Japan"
                      - option "Jemen"
                      - option "Jordanien"
                      - option "Kambodscha"
                      - option "Kamerun"
                      - option "Kanada"
                      - option "Kap Verde"
                      - option "Kasachstan"
                      - option "Katar"
                      - option "Kirgisistan"
                      - option "Kiribati"
                      - option "Kolumbien"
                      - option "Komoren"
                      - option "Kongo"
                      - option "Kongo (Dem. Rep.)"
                      - option "Kroatien"
                      - option "Kuba"
                      - option "Kuwait"
                      - option "Laos"
                      - option "Lesotho"
                      - option "Lettland"
                      - option "Libanon"
                      - option "Liberia"
                      - option "Libyen"
                      - option "Liechtenstein"
                      - option "Litauen"
                      - option "Luxemburg"
                      - option "Madagaskar"
                      - option "Malawi"
                      - option "Malaysia"
                      - option "Malediven"
                      - option "Mali"
                      - option "Malta"
                      - option "Marokko"
                      - option "Marshallinseln"
                      - option "Mauretanien"
                      - option "Mauritius"
                      - option "Mexiko"
                      - option "Mikronesien"
                      - option "Moldawien"
                      - option "Monaco"
                      - option "Mongolei"
                      - option "Montenegro"
                      - option "Mosambik"
                      - option "Myanmar"
                      - option "Namibia"
                      - option "Nauru"
                      - option "Nepal"
                      - option "Neuseeland"
                      - option "Nicaragua"
                      - option "Niederlande"
                      - option "Niger"
                      - option "Nigeria"
                      - option "Nordkorea"
                      - option "Nordmazedonien"
                      - option "Norwegen"
                      - option "Oman"
                      - option "Österreich"
                      - option "Osttimor"
                      - option "Pakistan"
                      - option "Palau"
                      - option "Panama"
                      - option "Papua-Neuguinea"
                      - option "Paraguay"
                      - option "Peru"
                      - option "Philippinen"
                      - option "Polen"
                      - option "Portugal"
                      - option "Ruanda"
                      - option "Rumänien"
                      - option "Russland"
                      - option "Salomonen"
                      - option "Sambia"
                      - option "Samoa"
                      - option "San Marino"
                      - option "São Tomé und Príncipe"
                      - option "Saudi-Arabien"
                      - option "Schweden"
                      - option "Schweiz"
                      - option "Senegal"
                      - option "Serbien"
                      - option "Seychellen"
                      - option "Sierra Leone"
                      - option "Simbabwe"
                      - option "Singapur"
                      - option "Slowakei"
                      - option "Slowenien"
                      - option "Somalia"
                      - option "Spanien"
                      - option "Sri Lanka"
                      - option "St. Kitts und Nevis"
                      - option "St. Lucia"
                      - option "St. Vincent und die Grenadinen"
                      - option "Südafrika"
                      - option "Sudan"
                      - option "Südkorea"
                      - option "Südsudan"
                      - option "Suriname"
                      - option "Swasiland"
                      - option "Syrien"
                      - option "Tadschikistan"
                      - option "Tansania"
                      - option "Thailand"
                      - option "Togo"
                      - option "Tonga"
                      - option "Trinidad und Tobago"
                      - option "Tschad"
                      - option "Tschechien"
                      - option "Tunesien"
                      - option "Türkei"
                      - option "Turkmenistan"
                      - option "Tuvalu"
                      - option "Uganda"
                      - option "Ukraine"
                      - option "Ungarn"
                      - option "Uruguay"
                      - option "Usbekistan"
                      - option "Vanuatu"
                      - option "Vatikanstadt"
                      - option "Venezuela"
                      - option "Vereinigte Arabische Emirate"
                      - option "Vereinigte Staaten"
                      - option "Vereinigtes Königreich"
                      - option "Vietnam"
                      - option "Zentralafrikanische Republik"
                      - option "Zypern"
                  - generic [aria-hidden] [ref=f1e435]:
                    - generic [ref=f1e436]: Kenia
                    - generic [ref=f1e440]: Deutschland
                  - list [ref=f1e444]:
                    - listitem [ref=f1e445]:
                      - generic [ref=f1e446]:
                        - heading "Mitsprache & Rechenschaft" [level=4] [ref=f1e447]
                        - paragraph [ref=f1e448]: Meinungs-, Presse- und Versammlungsfreiheit, freie Wahlen · Skala von etwa −2,5 bis +2,5
                      - generic [ref=f1e449]:
                        - generic [ref=f1e450]:
                          - term [ref=f1e451]: Kenia
                          - definition [ref=f1e452]: "-0,33 (2025)"
                          - definition [ref=f1e453]: Platz 124 von 207
                        - generic [ref=f1e454]:
                          - term [ref=f1e455]: Deutschland
                          - definition [ref=f1e456]: "-0,33 (2025)"
                          - definition [ref=f1e457]: Platz 124 von 207
                      - generic [ref=f1e458]:
                        - 'img "Lage im Vergleich aller Länder: Kenia: Platz 124 von 207; Deutschland: Platz 124 von 207" [ref=f1e459]':
                          - 'generic "Kenia: Platz 124 von 207" [ref=f1e461]'
                          - 'generic "Deutschland: Platz 124 von 207" [ref=f1e462]'
                        - generic [aria-hidden] [ref=f1e463]:
                          - generic [ref=f1e464]: niedrigster Wert
                          - generic [ref=f1e465]: Median
                          - generic [ref=f1e466]: höchster Wert
                - generic [ref=f1e467]:
                  - heading "Weitere bekannte Rankings" [level=4] [ref=f1e468]
                  - paragraph [ref=f1e469]: Ihre Zahlen dürfen wir hier nicht zeigen – auf ihren Seiten findest du jedes Land.
                  - list [ref=f1e470]:
                    - listitem [ref=f1e471]:
                      - 'link "Freedom House: Freiheit in der Welt (öffnet in einem neuen Tab)" [ref=f1e472] [cursor=pointer]':
                        - /url: https://freedomhouse.org/countries/freedom-world/scores
                        - text: "Freedom House: Freiheit in der Welt"
                        - generic [aria-hidden] [ref=f1e473]: 
                        - generic [ref=f1e474]: (öffnet in einem neuen Tab)
                    - listitem [ref=f1e475]:
                      - 'link "Reporter ohne Grenzen: Rangliste der Pressefreiheit (öffnet in einem neuen Tab)" [ref=f1e476] [cursor=pointer]':
                        - /url: https://rsf.org/en/index
                        - text: "Reporter ohne Grenzen: Rangliste der Pressefreiheit"
                        - generic [aria-hidden] [ref=f1e477]: 
                        - generic [ref=f1e478]: (öffnet in einem neuen Tab)
                    - listitem [ref=f1e479]:
                      - 'link "Transparency International: Korruptionswahrnehmungsindex (öffnet in einem neuen Tab)" [ref=f1e480] [cursor=pointer]':
                        - /url: https://www.transparency.org/en/cpi
                        - text: "Transparency International: Korruptionswahrnehmungsindex"
                        - generic [aria-hidden] [ref=f1e481]: 
                        - generic [ref=f1e482]: (öffnet in einem neuen Tab)
                - paragraph [ref=f1e483]: "Quellen: World Bank Open Data (CC BY 4.0); HDI: UNDP Human Development Report, Wahldemokratie: V-Dem-Institut (CC BY-SA 4.0), beide über Our World in Data; Staatsverschuldung: IMF World Economic Outlook. Nur Werte der letzten zehn Jahre zählen, keine Prognosen."
  - contentinfo [ref=f1e485]:
    - navigation [ref=f1e486]:
      - link "Startseite" [ref=f1e487] [cursor=pointer]:
        - /url: /
      - link "Handbuch" [ref=f1e488] [cursor=pointer]:
        - /url: /docs/user-manual/participant/dashboard
      - link "Impressum & Datenschutz" [ref=f1e489] [cursor=pointer]:
        - /url: https://dmun.de/legal
    - generic [ref=f1e490]:
      - generic [ref=f1e491]:
        - button "English" [ref=f1e492] [cursor=pointer]
        - button "Deutsch" [pressed] [ref=f1e495] [cursor=pointer]
      - button "Hoher Kontrast" [ref=f1e498] [cursor=pointer]:
        - generic [aria-hidden] [ref=f1e499]: 
        - text: Hoher Kontrast
    - navigation "Social Media" [ref=f1e500]:
      - generic [ref=f1e501]:
        - link "Instagram" [ref=f1e502] [cursor=pointer]:
          - /url: https://www.instagram.com/dmun_ev/
          - generic [aria-hidden] [ref=f1e503]: 
        - link "YouTube" [ref=f1e504] [cursor=pointer]:
          - /url: https://www.youtube.com/user/DeutscheMUNeV
          - generic [aria-hidden] [ref=f1e505]: 
        - link "GitHub" [ref=f1e506] [cursor=pointer]:
          - /url: https://github.com/deutschemodelunitednations
          - generic [aria-hidden] [ref=f1e507]: 
    - generic [ref=f1e508]:
      - paragraph [ref=f1e509]: Ein Service von
      - link [ref=f1e510] [cursor=pointer]:
        - /url: https://dmun.de
        - img "DMUN – Deutsche Model United Nations e.V." [ref=f1e511]
      - paragraph [ref=f1e512]: Copyright © 2024-2026 - Alle Rechte vorbehalten von Deutsche Model United Nations e.V.
      - generic [ref=f1e513]:
        - generic [ref=f1e514]:
          - generic [ref=f1e515]: "Version:"
          - generic [ref=f1e516]: nightly
        - generic [ref=f1e517]:
          - generic [ref=f1e518]: "SHA:"
          - generic [ref=f1e519]: unknown
```

# Test source

```ts
  17  | type FigureAnswer = 'figures' | 'error';
  18  | 
  19  | /** The variables of a GraphQL request, sent as GET parameters or as a POST body */
  20  | function variablesOf(request: {
  21  | 	url(): string;
  22  | 	postData(): string | null;
  23  | }): Record<string, unknown> {
  24  | 	const body = request.postData();
  25  | 	if (body) return JSON.parse(body).variables ?? {};
  26  | 	return JSON.parse(new URL(request.url()).searchParams.get('variables') ?? '{}');
  27  | }
  28  | 
  29  | /** One indicator of the asked group for the asked countries, each ranked 124th of 207 */
  30  | function comparison(request: { url(): string; postData(): string | null }) {
  31  | 	const variables = Object.values(variablesOf(request));
  32  | 	const codes = variables.find((value): value is string[] => Array.isArray(value)) ?? [];
  33  | 	return {
  34  | 		data: {
  35  | 			countryComparison: [
  36  | 				{
  37  | 					__typename: 'CountryComparisonIndicator',
  38  | 					id: `GOV_WGI_VA.EST:${codes.join(',')}`,
  39  | 					indicator: 'GOV_WGI_VA.EST',
  40  | 					group: 'governance',
  41  | 					worldCount: 207,
  42  | 					worldMedian: 0.02,
  43  | 					countries: codes.map((alpha3Code) => ({
  44  | 						__typename: 'CountryStanding',
  45  | 						id: `GOV_WGI_VA.EST.${alpha3Code}`,
  46  | 						alpha3Code,
  47  | 						value: -0.33,
  48  | 						year: 2025,
  49  | 						worldRank: 124,
  50  | 						regionalGroup: 'African Group',
  51  | 						regionRank: 15,
  52  | 						regionCount: 54,
  53  | 						regionMedian: -0.95
  54  | 					}))
  55  | 				}
  56  | 			]
  57  | 		}
  58  | 	};
  59  | }
  60  | 
  61  | /** Answers the `countryIndicators` query; every other request goes to the app as usual. */
  62  | async function answerFigures(page: Page, answer: { current: FigureAnswer }) {
  63  | 	await page.route('https://tiles.openfreemap.org/**', (route) => route.abort());
  64  | 	await page.route('**/api/graphql**', async (route) => {
  65  | 		const request = route.request();
  66  | 		const operation = decodeURIComponent(request.url()) + (request.postData() ?? '');
  67  | 		if (operation.includes('countryComparison'))
  68  | 			return route.fulfill({ json: comparison(request) });
  69  | 		if (!operation.includes('countryIndicators')) return route.continue();
  70  | 		if (answer.current === 'error') {
  71  | 			return route.fulfill({
  72  | 				json: { errors: [{ message: 'The World Bank is down', extensions: { code: 'INTERNAL' } }] }
  73  | 			});
  74  | 		}
  75  | 		const figure = (indicator: string, value: number | null, year: number | null) => ({
  76  | 			__typename: 'CountryIndicator',
  77  | 			id: `KEN.${indicator}`,
  78  | 			alpha3Code: 'KEN',
  79  | 			indicator,
  80  | 			value,
  81  | 			year
  82  | 		});
  83  | 		return route.fulfill({
  84  | 			json: {
  85  | 				data: {
  86  | 					countryIndicators: [
  87  | 						figure('SP.POP.TOTL', 57_532_493, 2025),
  88  | 						figure('NY.GDP.MKTP.CD', 135_941_278_878, 2025),
  89  | 						figure('NY.GDP.PCAP.CD', 2362.9, 2025),
  90  | 						figure('SP.DYN.LE00.IN', 63.8, 2024),
  91  | 						figure('SP.URB.TOTL.IN.ZS', null, null),
  92  | 						figure('SL.UEM.TOTL.ZS', 5.4, 2025)
  93  | 					]
  94  | 				}
  95  | 			}
  96  | 		});
  97  | 	});
  98  | }
  99  | 
  100 | test('a delegate sees their country, its figures, and gets them back after a failure', async ({
  101 | 	page
  102 | }) => {
  103 | 	const answer: { current: FigureAnswer } = { current: 'error' };
  104 | 	await answerFigures(page, answer);
  105 | 	await loginAs(page, fixedTestUser(E2E_COUNTRY_INFO_DELEGATE_ID), {
  106 | 		startUrl: `/dashboard/${E2E_COUNTRY_INFO_CONFERENCE_ID}`
  107 | 	});
  108 | 
  109 | 	// the innermost section around the heading: the dashboard section, not a page-wide one
  110 | 	const section = page
  111 | 		.locator('section', {
  112 | 			has: page.getByRole('heading', { name: 'Informationen zu deinem Land' })
  113 | 		})
  114 | 		.last();
  115 | 	// Facts are bundled and show whatever the figures do
  116 | 	await expect(section.getByText('Nairobi')).toBeVisible({ timeout: 30_000 });
> 117 | 	await expect(section.getByText('Tansania')).toBeVisible();
      |                                              ^ Error: expect(locator).toBeVisible() failed
  118 | 	await expect(section.getByText('Ostafrika (Afrika)')).toBeVisible();
  119 | 
  120 | 	// The figures failed on their own: a retry, nothing else of the section lost
  121 | 	const retry = section.getByRole('button', { name: /Erneut versuchen/ });
  122 | 	await expect(retry).toBeVisible({ timeout: 15_000 });
  123 | 	answer.current = 'figures';
  124 | 	await retry.click();
  125 | 
  126 | 	await expect(section.getByText('57,5 Mio.')).toBeVisible({ timeout: 15_000 });
  127 | 	await expect(section.getByText(/Einwohnerzahl · Stand 2025/)).toBeVisible();
  128 | 	// A figure the World Bank has none of says so
  129 | 	await expect(section.getByText('Keine Daten der World Bank')).toBeVisible();
  130 | 	await expect(section.getByText('Nairobi')).toBeVisible();
  131 | 
  132 | 	// Comparing countries: Kenya next to Germany, then in the world and its regional group
  133 | 	const comparing = section.getByRole('region', { name: 'Länder vergleichen' });
  134 | 	await expect(comparing.getByText('Mitsprache & Rechenschaft')).toBeVisible({ timeout: 15_000 });
  135 | 	await expect(comparing.getByText('Platz 124 von 207').first()).toBeVisible();
  136 | 	await comparing.getByRole('button', { name: 'Welt & Region' }).click();
  137 | 	await expect(comparing.getByText('Afrikanische Gruppe')).toBeVisible({ timeout: 15_000 });
  138 | 	await expect(comparing.getByText(/Platz 15 von 54/)).toBeVisible();
  139 | });
  140 | 
  141 | test('a supervisor opens the country information of a supervised delegation', async ({ page }) => {
  142 | 	await answerFigures(page, { current: 'figures' });
  143 | 	await loginAs(page, fixedTestUser(E2E_COUNTRY_INFO_SUPERVISOR_ID), {
  144 | 		startUrl: `/dashboard/${E2E_COUNTRY_INFO_CONFERENCE_ID}`
  145 | 	});
  146 | 
  147 | 	await page.getByRole('button', { name: 'Länderinfos' }).click({ timeout: 30_000 });
  148 | 	const drawer = page.getByRole('dialog', { name: 'Informationen zu Kenia' });
  149 | 	await expect(drawer).toBeVisible();
  150 | 	await expect(drawer.getByText('Nairobi')).toBeVisible();
  151 | 	await expect(drawer.getByText('57,5 Mio.')).toBeVisible({ timeout: 15_000 });
  152 | 
  153 | 	// Closing gives the page its scrolling back
  154 | 	await page.keyboard.press('Escape');
  155 | 	await expect(drawer).toBeHidden();
  156 | 	await expect(page.locator('body')).not.toHaveClass(/overflow-hidden/);
  157 | });
  158 | 
```