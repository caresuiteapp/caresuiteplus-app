# Personalfragebögen und Abrechnungsdaten

Die Personalakte erhält die bislang fehlenden Angaben für ELStAM, Versicherungsstatus, Minijob-Rentenversicherung, Kinder und Mehrfachbeschäftigung. Drei ausfüllbare A4-PDFs für Minijob, Teilzeit und Vollzeit stehen über „Personalfragebögen“ in der Personalübersicht bereit. Die Dateien sind als Vorschau gekennzeichnet und enthalten jeweils fünf Seiten.

Die Zusatzangaben liegen in den vorhandenen, mandantenbezogenen Abrechnungstabellen. Unbekannte Angaben bleiben leer; ein unbekannter Elternstatus wird nicht als „kinderlos“ gespeichert. Einträge zu Kindern sind für nachgewiesene Ergänzungen und Abweichungen vorgesehen. Die Eingaben starten keinen ELStAM- oder DaBPV-Abruf. Gesonderte Befreiungs- und Aufhebungsanträge bleiben eigenständige Nachweise.

Weitere Beschäftigungen werden in einer Datenbanktransaktion ersetzt. Bei fehlerhaften Einträgen bleibt die vorherige Liste erhalten. Der Aufruf prüft die Anmeldung, den aktuellen Mandanten und das Bearbeitungsrecht; die vorhandenen Tabellenrichtlinien bleiben wirksam.

Die additive Migration `20261201024123_personnel_payroll_questionnaire_fields.sql` wurde zunächst in Staging getestet und am 01.12.2026 produktiv angewendet. Die anschließende Metadatenprüfung bestätigte 31 neue Spalten, die Speicherfunktion und die Validierung. Die Web-Oberfläche dieses Änderungssatzes ist noch nicht veröffentlicht.

## Prüfung

- 12 Vitest-Prüfungen für bestehende und neue Validierung sowie Mapper-Rundläufe.
- 9 SQL-Prüfungen mit dem vorhandenen PGlite: Speichern und Lesen, Transaktionsrücknahme bei Fehlern, Mandantentrennung, fehlende Rechte und anonyme Aufrufe.
- Gezielte TypeScript-Prüfung mit `tsconfig.personnel-check.json`.
- Native-Abgleich über `scripts/port-native-workspaces.mjs --write` und `--check`.
- Bestehende Prüfung der Widget-Motive bestanden.
- Alle PDFs visuell geprüft; Formularbaum, Widgets, Erscheinungsbilder und Ausfüllen/Speichern geprüft.

Die vollständige TypeScript-Prüfung des Gesamtprojekts wurde wegen des Speicherverbrauchs beendet. Die visuelle Prüfung der Softwareoberfläche in breiter und schmaler Darstellung ist offen: Der lokale Browser war nicht verfügbar; der Cloud-Browser konnte den lokalen Vorschau-Server nicht erreichen. DOM- oder Typprüfungen ersetzen diese Sichtprüfung nicht. Der verbundene Veröffentlichungsrechner war während dieses Auftrags offline. Die Download- und Druckaktionen benötigen nach Veröffentlichung einen abschließenden Browser-Test.

## Grundlagen (Prüfstand 01.12.2026)

- [§ 8 BVV: Entgeltunterlagen](https://www.gesetze-im-internet.de/beitrvv/__8.html)
- [§ 28o SGB IV: Mitwirkungspflichten](https://www.gesetze-im-internet.de/sgb_4/__28o.html)
- [ELSTER: Angaben für den ELStAM-Abruf](https://www.elster.de/eportal/helpGlobal?themaGlobal=help_arbeitnehmer_eop)
- [Minijob-Zentrale: Checkliste, Stand 30.06.2026](https://www.minijob-zentrale.de/SharedDocs/Downloads/DE/Formulare/gewerblich/Checkliste_BDA_Personalfragebogen.pdf?__blob=publicationFile&v=3)
- [DSRV: Digitaler Nachweis der Elterneigenschaft und Kinderzahl](https://www.dsrv.info/de/Navigation/20_Unsere_Verfahren/01_Nationaler_Datenaustausch/03_Arbeitgeber/12_PUEG/PUEG_node)
- [Bundesagentur für Arbeit: Tätigkeitsschlüssel](https://www.arbeitsagentur.de/unternehmen/betriebsnummern-service/taetigkeitsschluessel/haeufige-fragen-taetigkeitsschluessel)
