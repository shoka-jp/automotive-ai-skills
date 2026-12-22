# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
For a documentation-first repository, "breaking" means a restructuring that
invalidates existing links or skill usage patterns.

## [Unreleased]

### Added
- Mazda RX-8 SE3P and Atenza GG/GY: recalls 3585 (filed 2015-06-04, driver's airbag, 72,949 cars built 2002-03-01 to 2008-02-16) and 4594 (filed 2019-10-31, passenger airbag again, 23,610 cars built 2002-03-01 to 2005-05-17), together with their counterparts for the later Atenza, 3580 and 3769 (driver) and 4595 (passenger). The container of a Takata inflator may break when the airbag opens. The bilingual entry comes from Mazda's pages and MLIT's recall search (checked 2026-12-23; filing dates and chassis ranges agree, and the entry names the counts that differ). A table shows for each car and build date which Takata recalls to look for on both airbags, and marks those that stop the vehicle inspection while they are open. It tells buyers that a stopgap part or a switched-off passenger airbag is not the repair, that a valid inspection proves nothing for recalls 3585, 3731, 3840, 4594 and 5920, and that the pen marks do not settle which airbag was done. The library now has 53 entries, 43 of them source-reviewed, and 34 profiles.
- Mazda RX-8 SE3P and Atenza with four-wheel drive: recalls 3916 (filed 2016-10-27, 30,753 RX-8s built 2003-02-14 to 2008-02-16) and 5013 (filed 2021-09-24, 12,491 cars built 2005-02-10 to 2012-06-23, 4,068 of them Atenzas), in one entry. The plastic pump rings on top of the fuel tank can crack and leak fuel; at worst the car catches fire. The bilingual entry comes from Mazda's pages and MLIT's recall search (checked 2026-12-23; types, chassis ranges and both totals agree). It tells buyers which chassis numbers belong to which recall, that an inspection under recall 3916 is not the repair, that the paint mark for 3916 is on the right rear door and the one for 5013 on the left, that the airbag recall 3938 uses the left one too on Atenzas built in 2008 and 2009, and that recall 4045 (the fuel pump in the same place) is a separate repair. It is attached to the RX-8 profile and both Atenza profiles; the Atenza GH5AP is now covered up to 2012.
- Nissan Serena C26 with the Smart Simple Hybrid system (HC26, HFC26): recall 5269 (filed 2023-01-27, 250,029 vehicles built 2012-06-15 to 2016-06-21, 3,196 of them Suzuki Landys). The bearings of the ECO motor are poorly sealed; the motor can fail and the engine may stop. The bilingual entry comes from the two makers' pages and MLIT's recall search (checked 2026-12-23; types and the total agree, and the entry names one date that differs). It is separate from the sister recall 5268, because the types differ and the notice for 5269 names neither a fire nor an interim heat shield. It gives Nissan's plan for the new motors by build month, the latest in the first half of 2027, so buyers can tell whether an open recall is to be expected. The 5268 entry now has the vehicle counts, Nissan's plan and the repair mark, was checked again, and carries its four type codes in the title. The Serena profile now covers HC26 builds up to 2016.
- Honda N-BOX JF5/JF6: improvement measure 711 (filed 2025-01-31, 245,739 cars built 2023-09-12 to 2024-11-20). Because of two unsuitable settings in the program of the VSA modulator, the brake pedal may need more force than usual while the car moves slowly just after the engine has started. The bilingual entry comes from Honda's pages and MLIT's recall search (checked 2026-12-23; both types, all ten chassis ranges and the total agree). It is the first entry about an improvement measure (改善対策). Such a notice is not a recall, so "there are no open recalls" does not answer the question, but the maker files it with the ministry too and repairs the car free of charge. Entries, brief and checklist now have their own label for it (`evidence_type: improvement_measure`), and its notice ID starts with 改, as in the ministry's list, because recalls have a separate numbering. The entry also tells buyers that recall 5613 puts the same yellow paint above another digit of the chassis number. It is attached to the N-BOX JF5/JF6 profile for 2023 and 2024 builds. The Spanish sentence in the quality page has not been reviewed by a native speaker.
- Vehicle brief and checklist (browser and CLI): a direct link to the transport ministry's list of recalls and improvement measures for the model code, for every car sold in Japan and not only for the 34 profiles. The attached references cover only the notices this project has reviewed. In the browser, “Another vehicle” now has a field for the model code. If a profile lists that code, the brief names the profile but does not choose it, because makers share codes (GK3 is a Honda Fit and a Subaru Impreza). The text says that the page shows “0 件” (0 results) until its rows have loaded, that other vehicles with a similar code appear too, that recent notices can be missing, and that nothing found does not mean that there is no recall. The recall checker skill and the source guide name the address as well (English, Japanese and Spanish; the Spanish text has not been reviewed by a native speaker).
- Suzuki Wagon R MH23S with four-wheel drive: recall 4154 (filed 2018-01-18, 126,171 vehicles built 2008-01-09 to 2010-11-02, 53,034 of them Wagon Rs; also the Palette, Alto Lapin, Alto, Nissan Roox, and Mazda AZ-Wagon and Carol). The plastic of the rear wheel-speed sensors can take up water and the electronics inside can short out; the ABS or the speedometer may then stop working. The bilingual entry comes from the three makers' pages and MLIT's recall search (checked 2026-12-23; all 12 types, the chassis ranges and the total agree). It tells buyers to ask about four-wheel drive first, that a cleared fault code is not the repair, and that recall 3992 for the same cars is a separate one. The entry is attached for 2008 to 2010 builds.
- Suzuki Wagon R MH23S built 2010-01-08 to 2010-05-12: recall 2673 (filed 2010-12-09, 177,692 vehicles, 69,551 of them Wagon Rs; also the Alto, Palette, Alto Lapin, Nissan Roox, and Mazda AZ-Wagon and Carol). The latch of the back door may not lock because its plastic body has the wrong dimensions; at worst the door opens while driving and the load falls out. The bilingual entry comes from the three makers' pages and MLIT's recall search (checked 2026-12-23; all 13 types, the chassis ranges and the total agree). It tells buyers that the recall can be complete without a new latch, what the repair mark looks like, and that a door that holds during a viewing proves nothing. The entry is attached for 2010 builds only.
- Suzuki Wagon R MH23S: recalls 3765 (filed 2016-03-03, 1,616,125 vehicles built 2008-01-09 to 2015-05-18, 737,981 of them Wagon Rs) and 3162 (filed 2013-06-06, 86,288 vehicles built 2008-01-09 to 2008-10-10, 15,449 of them Wagon Rs), in one entry; both also list other Suzuki and Mazda models, and 3765 the Nissan Roox. The compressor of the air conditioner can run short of oil and lock up, and at worst the engine stalls while the car is moving. Recall 3765 files the older one again with a second cause and a different repair. The bilingual entry comes from the three makers' pages and MLIT's recall search (checked 2026-12-23; all types, the Wagon R chassis ranges and the totals agree). It tells buyers which cars can be in both recalls, that a record or the red sticker of 3162 does not prove 3765 (yellow-green sticker), and that a new evaporator under Suzuki's warranty extension proves neither. The Wagon R entries on the evaporator and on recall 3992 now link to it.
- Mazda CX-5 KE2 diesel and Atenza GH: recall 3877 (filed 2016-09-01, 394,941 vehicles built 2007-12-12 to 2015-12-26; also the petrol CX-5, other Mazda models and the Nissan Lafesta). A gas stay of the rear gate that salt has corroded can burst when someone opens the gate and injure people nearby. The bilingual entry comes from the two makers' pages and MLIT's recall search (checked 2026-12-23; all types, chassis ranges and the total agree). It is separate from the similar Serena recall 3803, because filer, interim step, repair mark and the makers' lookups differ. The Atenza GH profile now covers GH5AS, GH5AW, GH5FS, GH5FW and GHEFW builds up to 2012; the airbag recall 5920 and the CX-5 injector recall 3997 keep their own years.
- Nissan Serena C26 family: recall 3803 (filed 2016-04-14, 727,585 vehicles built 2009-04-13 to 2016-03-08, 428,192 of them Serenas; also other Nissan, Suzuki, Mazda and Mitsubishi models). A corroded gas stay of the back door can burst and injure people nearby, or fly out onto the road. The bilingual entry comes from the four makers' pages and MLIT's recall search (checked 2026-12-23; all types and chassis ranges agree, but the row counts on Nissan's page add up to 100 fewer than its own total, which the entry says). It tells buyers that a stay that only passed the interim inspection still waits for the improved part. The Serena profile now also knows the codes HC26, HFC26, FPC26 and FNPC26 and C26 builds up to 2015; the ECO motor recall 5268 keeps its own four codes and years.
- Toyota Prius ZVW50/ZVW51/ZVW55: recall 4327 (filed 2018-09-05, 553,870 vehicles built 2015-10-26 to 2018-05-16, also the Prius PHV and the C-HR). Engine-bay wiring without a protective cover can touch the parts next to it; vibration can damage the insulation, and a short circuit can at worst set the car on fire. The bilingual entry comes from Toyota's pages and MLIT's recall search (checked 2026-12-23; all types, chassis ranges and the total agree). It tells buyers that an inspection alone is not the remedy and where Toyota's paint mark for this recall sits. The Prius profile now covers builds up to 2018 instead of 2016; the parking brake recall 3905 keeps its own years, 2015 and 2016.
- Mitsubishi eK Wagon (B33W/B36W) and Nissan Dayz (B43W/B46W): recalls 4735 (filed 2020-04-16, 140,682 vehicles built 2019-03-13 to 2020-03-28) and 4956 (filed 2021-05-27, 302,097 vehicles built 2019-03-13 to 2021-03-19), in one entry. The program of the engine computer can leave the brake booster with too little vacuum, or with vacuum that arrives too late; at worst the pedal needs more force than usual and the car takes longer to stop. The bilingual entry comes from the two makers' pages and MLIT's recall search (checked 2026-12-23; all types, chassis ranges and totals agree). It tells buyers that the two recalls are separate repairs, that the paint marks on the Dayz do not show which one was done, and that a Nissan service campaign of the same time also rewrites a program, but another one. It is attached to both existing profiles for 2019 and 2020 builds only.
- Suzuki Wagon R MH23S with four-wheel drive: recall 3992 (filed 2017-02-23, 71,808 vehicles built 2008-09-19 to 2009-10-19, 29,966 of them Wagon Rs; also six other Suzuki, two Nissan and three Mazda models). The right drive shaft may not be seated properly in the transfer case and can come out after a strong knock; at worst the car can no longer drive, or a parked car starts to move. The bilingual entry comes from the three makers' pages and MLIT's recall search (checked 2026-12-23; all 24 types, the chassis ranges and the total agree). It tells buyers that the type code does not show whether a car has four-wheel drive, what the repair mark looks like, and that recall 4154 for the same cars is a separate one. It is attached to the Wagon R profile for 2008 and 2009 builds.
- Mazda RX-8 SE3P: recall 4045 (filed 2017-06-01), which has two parts. Part 1 is the plastic pipe of the fuel pump (29,902 cars built 2003-02-14 to 2008-02-16): it can crack and leak fuel, at worst with a fire. Part 2 is the ball joint of the front lower arms (12,984 cars built 2003-02-14 to 2004-05-07): it can come apart after a hard knock, and at worst the car cannot be driven. The bilingual entry comes from Mazda's pages and MLIT's recall search (checked 2026-12-23; types, production periods and chassis ranges agree). It tells buyers that both repairs get the same paint mark on the left rear door, that the same mark on the right rear door belongs to recall 3916, that older recalls of the lower arms (1042, 1489) replaced only arms from affected lots, and that the fuel tank recalls 3916 and 5013 are about another part. It is attached to the RX-8 profile for builds from 2003 to 2008.
- Nissan Serena C26 without idling stop: recall 5379 (filed 2023-09-28, 48,360 vehicles built 2010-11-24 to 2016-06-17, 2,958 of them Suzuki Landys). The clutch inside the alternator pulley can break; the engine may stop, and a hot pulley that comes off can at worst cause a fire. The bilingual entry comes from the two makers' pages and MLIT's recall search (checked 2026-12-23; all types, chassis ranges and the total agree). It tells buyers how this recall differs from 5268 (cars with idling stop), and that Nissan marks 5379 and 5268 with the same white sticker, so the sticker does not say which one was done. The Serena profile now also has the codes FPC26 and FNPC26 and C26 builds up to 2016; recall 5268 keeps its own codes and years.
- Japanese versions of the skills index (`skills/README.ja.md`, all 20 skills and which one to use for which problem) and of the examples index (`examples/README.ja.md`). The Japanese menu, FAQ, getting-started guide and docs index now lead there instead of to the English pages. `scripts/validate_repo.py` checks that the Japanese skills table lists every skill.
- Mazda recall 5920 (filed 2026-12-10, 65,407 cars built 2002-03-05 to 2012-06-22): the passenger airbag inflator of the RX-8, Atenza and CX-7. The recall covers cars on which one of eight earlier recalls (2013 to 2018) fitted a Takata inflator with a drying agent; its container may break when the airbag deploys, and Mazda files again because these parts are nearing their predicted product life; no defects or accidents reported. The bilingual entry comes from Mazda's page and the MLIT table (checked 2026-12-22, all 26 rows agree) and tells buyers that "the Takata recall was done" is not an answer here. Four new Japan-market profiles cover all 17 type codes: RX-8 SE3P, CX-7 ER3P, Atenza GG/GY and Atenza GH. Atenza alone matches nothing, because it also covers the later GJ generation. The library now has 39 entries, 29 of them source-reviewed, and 34 profiles.
- Subaru recall 5910 (filed 2026-11-26, 178,007 cars with e-BOXER built 2020-06-12 to 2026-09-21; also 1,651 older cars that may have been fitted with an affected replacement part, and 462 service parts that could not be traced to a car): the belt tensioner can break, the belt may then come off and stop the water pump, and at worst the engine stops and cannot be restarted; 240 defects, no accidents. The bilingual entry comes from Subaru's page and the MLIT table (checked 2026-12-22, all nine vehicle rows agree). Three new Japan-market profiles follow the type codes, because the notice uses some codes for two models: Forester SKE, XV / Impreza GTE and Crosstrek / Impreza GUD/GUE. The model names alone match nothing. Forester SKE and XV GTE built in 2018 and 2019 also get the low-pressure fuel pump recall 5434; its entry already named these codes and now gives their dates and counts.
- Mitsubishi eK Wagon (B33W/B36W) and Nissan Dayz (B43W/B46W) without the hybrid system: recall 5912 (filed 2026-12-03, 220,075 vehicles built 2019-03-13 to 2024-10-28). The clutch inside the alternator pulley can wear out and break; the engine may stop, and the pulley may come off and obstruct other traffic; 514 defects, no accidents. The bilingual entry comes from the MLIT table and the two makers' pages (checked 2026-12-22, all four rows agree). Two new Japan-market profiles attach it; the family names alone match nothing, because they also cover other generations and hybrid cars. The library now has 37 entries, 27 of them source-reviewed, and 27 profiles.
- Honda recall 5927 (filed 2026-12-10, 11,085 four-wheel-drive N-BOX, N-BOX JOY, N-WGN and N-ONE cars built 2026-02-27 to 2026-06-12): the welds of the rear axle beam can be too weak because the welding equipment was not controlled properly, and in the worst case the right rear wheel tilts while driving; 12 defects, no accidents. The bilingual entry comes from Honda's notice and the MLIT table (checked 2026-12-22, all 10 rows agree) and is attached to the N-BOX JF5/JF6 and N-WGN JH1–JH4 profiles for 2026 JF6 and JH4 builds only. No reviewed notice lists 2025 builds, so that year stays outside the published range.
- The weekly recall watch now prints the facts of new and changed sources in its run summary, as the JSON that `sources --write` would store. Until now, storing them needed a computer with Python and access to the manufacturers' and MLIT sites, so sources of recently added entries stayed on the "No stored facts yet" list and changes to them could not be detected. The facts of the 14 waiting sources (recalls 5434, 5491, 5613, 5635, 5667 and 5823) are now stored. The issue text is unchanged and stays short. Described in `docs/recall-watch.md` (English, Japanese and Spanish; the Spanish sentence has not been reviewed by a native speaker).
- Spanish version of the service and sales verification sources page (`docs/vehicle-service-sources.es.md`). The existing page is English and Japanese on one page; the Spanish page carries the same six sources, limits and evidence-record guidance, and says the listed sources are for the United States and Japan. The four Spanish skill guides that cite the page, `docs/README.es.md` and `docs/README.md` now link to it, and the Japanese docs index (`docs/ja/README.md`) now links the bilingual page.
- Link the vehicle brief CLI pages from the getting-started guides in English, Japanese and Spanish (`docs/getting-started.md`, `docs/getting-started.ja.md`, `docs/getting-started.es.md`), next to the paragraph that introduces the browser Vehicle Brief Builder. Until now the guides did not mention the command-line version. One short paragraph per language, documentation only; it repeats what the CLI pages already say (Node.js 22 or later, no network calls, not an inspection or an individual recall check; the Spanish paragraph adds that the output is English or Japanese only). The Spanish text is not reviewed by a native speaker.

- Add a question about the vehicle brief CLI (`scripts/vehicle_brief.mjs`) to the FAQ in English, Japanese and Spanish (`docs/faq.md`, `docs/faq.ja.md`, `docs/faq.es.md`), which until now did not mention it. One question per language at the end of the usage section, documentation only; the answers repeat what the CLI pages already say (Node.js 22 or later, no network calls, AI service or API key, not an inspection or an individual recall check; the Spanish answer adds that the output is English or Japanese only). The Spanish text is not reviewed by a native speaker.
- Add a Spanish version of the weekly recall watch page (`docs/recall-watch.es.md`) and link it from the English and Japanese pages and the documentation indexes (`docs/README.md`, `docs/README.es.md`). Documentation only; the watcher itself is unchanged. The page keeps the note that the watch is repository maintenance and does not check an individual vehicle, and says that the issues, command output and MLIT notices stay in English or Japanese. The Spanish text is not reviewed by a native speaker.
- Link the vehicle brief CLI pages (English, Japanese and Spanish) from the landing page (`index.html`), in the section that introduces the browser Vehicle Brief Builder. Until now the landing page did not mention the command-line version. One line, documentation only; it repeats what the pages already say (Node.js 22 or later, offline, not an inspection or an individual recall check).
- Introduce the vehicle brief CLI (`scripts/vehicle_brief.mjs`) in the Spanish README (`README.es.md`), which until now did not mention it, with the same example command as the English README and a link to `docs/vehicle-brief-cli.es.md`. One short paragraph, documentation only; it repeats what the pages already say (Node.js 22 or later, offline, English or Japanese output only, not an inspection or a recall-eligibility check). The Spanish text is not reviewed by a native speaker.
- Link the vehicle brief CLI page from the English documentation index (`docs/README.md`, with its Japanese and Spanish versions) and the Japanese index (`docs/ja/README.md`), next to the browser Vehicle Brief Builder. Until now only the Spanish index listed it. One line each, documentation only; the descriptions repeat what the pages already say.
- List the vehicle brief CLI pages (English, Japanese and Spanish) in `llms.txt` next to the browser Vehicle Brief Builder, so assistants reading the file can find the command-line version. Three lines, documentation only; the descriptions repeat what the pages already say (Node.js 22 or later, no network calls, AI service or API key, English or Japanese output, not an inspection or a recall-eligibility check). The Spanish text is not reviewed by a native speaker.
- Add a Spanish version of the vehicle brief CLI page (`docs/vehicle-brief-cli.es.md`) and link it from the English and Japanese pages and the Spanish documentation index. It is a translation of the English page with the same commands, options and limits (a match is not a defect, recall eligibility or safety finding; `--omit-notes` is not an anonymizer), nothing weakened or added; it says the English version prevails if the two differ. It adds one factual note, checked by running the CLI: the output is English or Japanese only and `--lang es` exits with code 2. The Spanish text is not reviewed by a native speaker.
- Mention the workshop-note practice example in the Spanish documentation index (`docs/README.es.md`) entry for the obd2-mcp demo guide, so readers can find it from the index. One line, documentation only; the Spanish text is not reviewed by a native speaker.
- Point the Service Intake Assistant guide (English, Japanese and Spanish) to obd2-mcp's `workshop_handover` prompt (obd2-mcp v0.9.0 or later) from its related-skills list: a scan that was already taken can be handed over as a short note for the mechanic, and the intake records it as existing scan evidence with source and date, not as a diagnosis. One line per language, documentation only; the prompt name was checked against the obd2-mcp v0.9.0 README, nothing was run against a real car, and the Spanish text is not reviewed by a native speaker.
- Link the workshop-note example in the Spanish obd2-mcp demo guide (`docs/try-obd2-mcp.es.md`) to the "Practicar una nota para el taller" section of obd2-mcp's Spanish mock guide, which explains what the `workshop_handover` prompt asks for. One sentence, documentation only; the Spanish text is not reviewed by a native speaker.
- Mention obd2-mcp's workshop handover in the OBD-II Diagnostic Assistant guide (English, Japanese and Spanish): the `workshop_handover` prompt, the one-call `read_diagnostic_report`, and `format_diagnostic_report` (from obd2-mcp v0.9.0, English or Japanese output), with a reminder to read the report before sharing it. The names were checked against the obd2-mcp v0.7.0, v0.8.0 and v0.9.0 tags; nothing was run against a real car. The Spanish guide's simulated-vehicle link now points to the Spanish demo guide instead of the English one. The Spanish text is not reviewed by a native speaker.
- Add an "En español" block to the resources section of the landing page (`index.html`) with links to the Spanish getting-started guide, the Spanish safety disclaimer and the Spanish documentation index. Until now the landing page linked only to the Spanish README. The rest of the landing page stays in English and Japanese, and the Spanish text is not reviewed by a native speaker.
- Add a Spanish documentation index (`docs/README.es.md`) that lists the seven pages with a Spanish version, points to the Spanish skill guides and to obd2-mcp's Spanish index, names what remains English or Japanese only, and repeats the short safety notice. It is linked from the docs index, the Spanish README and `llms.txt`. It is a list of existing pages, not a translation of the English docs index, and the Spanish text is not reviewed by a native speaker.
- Add a Spanish version of the model-reference routing page (`docs/model-reference-routing.es.md`) and link it from the English and Japanese pages, the docs index, `llms.txt` and the Spanish FAQ (which previously pointed at the English page). It is a translation of the English page with the same commands, the same result table and the same limits (a match is only a reference candidate, no match does not mean no recalls or faults, the reviewed profiles are Japan-specific), nothing weakened or added; it says the English version prevails if the two differ. It adds one factual note: the CLI output and the reference entries are English or Japanese only. The Spanish text is not reviewed by a native speaker, and the commands were not re-run for this translation. The docs index now also lists the existing Japanese routing page.
- Add a Spanish version of the quality page (`docs/quality.es.md`) and link it from the English and Japanese pages, the docs index, `llms.txt`, and the Spanish FAQ and getting-started guide (which previously pointed at the English page). It is a translation of the English page with the same checks, the same limits ("passing software tests is not diagnostic accuracy", no model accuracy percentage claimed) and the same counts, nothing weakened or added; it says the English version prevails if the two differ, and marks the linked pages and forms that exist only in English or Japanese. The Spanish text is not reviewed by a native speaker. The docs index now also lists the existing Japanese quality page.
- Add a Spanish version of the car-free obd2-mcp demo guide (`docs/try-obd2-mcp.es.md`) and link it from the English and Japanese pages, the docs index, `llms.txt`, and the Spanish FAQ and getting-started guide (which previously pointed at the English page). It is a translation of the English page with the same commands, captured simulated output and limits; it says the English version prevails if the two differ and that the program output itself is not translated. It links to obd2-mcp's short Spanish pages and to the Spanish safety disclaimer. The Spanish text is not reviewed by a native speaker, and the commands were not re-run for this translation.
- Add a Spanish version of the getting-started guide (`docs/getting-started.es.md`) and link it from the English and Japanese pages, the docs index, `llms.txt` and the "Uso" section of the Spanish README. It is a translation of the English page with the same five steps; the "verify before you act" step keeps the same checks and the same list of systems to leave to a professional, with nothing weakened or added. It links to the Spanish skill guides, FAQ and safety disclaimer, and marks the linked pages that exist only in English. The Spanish text is not reviewed by a native speaker.
- Add a Japanese version of the getting-started guide (`docs/getting-started.ja.md`) and link it from the English page, the docs indexes (English and Japanese), `llms.txt` and the Japanese comparison page (which previously pointed at the English guide). It is a translation of the English page with the same five steps; the "verify before you act" step keeps the same checks and the same list of systems to leave to a professional. Links go to the Japanese skill guides, FAQ, safety disclaimer, demo guide, quality page and vehicle brief tool where those exist, and it adds one pointer to the Japan guide. There is no Spanish version yet.
- Add a Spanish version of the safety disclaimer (`docs/safety-disclaimer.es.md`) and link it from the English and Japanese pages, the docs index, `llms.txt`, and the Spanish pages that previously pointed at the English one (Spanish README, FAQ and comparison page). It is a translation of the English page with the same verification rules, professional-territory list and legal section, nothing weakened or added; it says the English version prevails if the two differ. The Spanish text is not reviewed by a native speaker.
- Add a Japanese version of the safety disclaimer (`docs/safety-disclaimer.ja.md`) and link it from the English page, the docs indexes (English and Japanese), `llms.txt`, and the Japanese pages that previously pointed at the English one (Japanese README, FAQ, comparison page, obd2-mcp demo guide, shaken checklist, and the Japanese vehicle brief tool). It is a translation of the English page with the same verification rules and professional-territory boundaries, and it says the English page governs if the two differ. There is still no Spanish version.
- Add a Spanish version of the FAQ (`docs/faq.es.md`) and link it from the English and Japanese FAQ, the docs index and `llms.txt`. It is a translation of the English page with the same verification and safety answers; it links to the Spanish comparison page, says which linked pages exist only in English, and says questions and reports can be written in Spanish. The Spanish text is not reviewed by a native speaker.
- Add one row to the comparison page (`docs/alternatives.md`, English, Japanese and Spanish): the `automotive-engineering` specialization in a5c-ai/babysitter, a set of vehicle-development process, agent and skill definitions for engineers, not for owners. The row relies only on that specialization's README, its file list and the repository details as of 2026-12-04; it was not installed or run, and the Spanish was not reviewed by a native speaker.
- Add a Japanese version of the FAQ (`docs/faq.ja.md`) and link it from the English FAQ, the docs indexes (English and Japanese) and `llms.txt`. It is a translation of the English page with the same verification and safety answers; it also points Japanese readers at the Japan guide and names MLIT and manufacturer lookups as the recall source for Japan. There is still no Spanish FAQ.
- Add a section on owner-facing skills inside general skill libraries to the comparison page (`docs/alternatives.md`, English, Japanese and Spanish): the `automotive` domain of jeffreytse/grimoire-core, the `car` skill in clawic/skills, and the car-related skills in mohitagw15856/pm-claude-skills, plus one line in "which to choose" that keeps the advice to check safety-critical steps against the factory manual or a qualified technician. The rows rely only on the skill files and repository details as of 2026-12-03; none of these libraries was installed or run, and the Spanish text is not reviewed by a native speaker. The "not listed" note now also covers catalog entries whose skill file was not found in the named repository.
- Add a Spanish version of the page comparing this repository with other automotive skill collections (`docs/alternatives.es.md`), with the same table, "which to choose" guide and limits as the English page, and link it from the English and Japanese pages, the docs index, `llms.txt` and the Spanish README (which previously pointed at the English page). The rows still rely only on each project's own description as of 2026-12-03, none of the other projects was installed or run, and the Spanish text is not reviewed by a native speaker.
- Add a FAQ entry, "How is this different from other automotive skill collections?" (`docs/faq.md`), that links to the comparison page. The FAQ is English only, so there is no Japanese or Spanish counterpart of this entry.
- Add a page comparing this repository with other public automotive skill collections (`docs/alternatives.md`, English and Japanese): engineering-standard suites, an AWS-domain library, a vehicle-data API skill and a general automotive software skill, with a short guide on which to choose. It is linked from the READMEs (English, Japanese, Spanish), the docs indexes and `llms.txt`. The rows rely only on each project's own README or skill file and repository details as of 2026-12-03; none of the other projects was installed or run, and skills whose source repository could not be opened are left out. The Spanish README sentence is not reviewed by a native speaker.
- Link the "If the demo fails" section of the obd2-mcp demo guide (`docs/try-obd2-mcp.md`, English and Japanese) to obd2-mcp's troubleshooting section for when the server does not start in Claude Desktop or no tools appear. The guide says those steps come from the MCP documentation and have not been tried in Claude Desktop.
- Link the Spanish README's obd2-mcp section and the obd2-mcp demo guide (`docs/try-obd2-mcp.md`, English and Japanese) to the short Spanish used-car check page that obd2-mcp now has (`docs/used-car-check.es.md`), so the demo guide now lists four Spanish pages. The Spanish text is not reviewed by a native speaker.
- Point Spanish readers of the obd2-mcp demo guide (`docs/try-obd2-mcp.md`, English and Japanese) and of the Spanish OBD-II Diagnostic Assistant guide at the three short Spanish pages obd2-mcp now has (mock-vehicle introduction, adapter guide, connection troubleshooting). The demo guide itself stays English and Japanese only, and the Spanish text is not reviewed by a native speaker.
- Link the Spanish README's obd2-mcp section to the short Spanish connection troubleshooting page that obd2-mcp now has (`docs/troubleshooting.es.md`). The Spanish text is not reviewed by a native speaker.
- Point the adapter link in the Spanish README's obd2-mcp section at the short Spanish adapter guide that obd2-mcp now has (`docs/adapters.es.md`) instead of the English page. The Spanish text is not reviewed by a native speaker.
- Link the Spanish README's obd2-mcp section to the short Spanish mock-vehicle introduction that obd2-mcp now has (`docs/try-mock.es.md`), and say that the rest of the obd2-mcp documentation is in English and Japanese. The sentence previously said all of it was English and Japanese only.
- Add a Spanish Vehicle Customization Advisor guide (`skills/vehicle-customization-advisor/README.es.md`) keeping the statement that the advisor cannot guarantee legality, the refusal to advise on defeating emissions controls or safety systems, the note that test fitting still matters, and the other limitations. This completes Spanish coverage: all 20 skills now have English, Japanese and Spanish guides, so the coverage wording (READMEs, skills index, FAQ, page descriptions, plugin manifests, `llms.txt`) and the roadmap item are updated, and related-skill links in the Spanish guides now all point at the Spanish versions.
- Add a Spanish Motorcycle Mechanic guide (`skills/motorcycle-mechanic/README.es.md`) keeping the statement that safety-critical margins are smaller on motorcycles, the instruction to verify all torque specs against the factory manual and have safety-critical work checked when unsure, the post-work safety check before riding, and the other limitations, update the Spanish coverage counts to nineteen skills (READMEs, FAQ, page descriptions, plugin manifests), and point the related-skill links in the older Spanish guides at the Spanish versions that now exist.
- Add a Spanish Fleet Manager guide (`skills/fleet-manager/README.es.md`) keeping the statement that cost figures are estimates, the note that compliance specifics depend on the jurisdiction, the hand-off of individual vehicle diagnosis to the other skills, and the other limitations, and update the Spanish coverage counts to eighteen skills (READMEs, FAQ, page descriptions, plugin manifests).
- Add a Spanish Diesel Specialist guide (`skills/diesel-specialist/README.es.md`) keeping the refusal to advise on removing or defeating DPF/EGR/AdBlue systems, the warning never to open a live high-pressure injector line, the statement that forced regeneration and injector coding usually need dealer-level tools, and the other limitations, and update the Spanish coverage counts to seventeen skills (READMEs, FAQ, page descriptions, plugin manifests).
- Add a Spanish Classic Car Restorer guide (`skills/classic-car-restorer/README.es.md`) keeping the rule that structural welding, brake hydraulics and steering on old cars are safety-critical work to be done or inspected by professionals, the statement that rust and metal condition cannot be judged remotely, the warning about conversion errors with obsolete units, and the other limitations, and update the Spanish coverage counts to sixteen skills (READMEs, FAQ, page descriptions, plugin manifests).
- Add a Spanish Car Audio & Electronics Assistant guide (`skills/car-audio-electronics/README.es.md`) keeping the rule that every positive wire is fused at the source, the warning against probing or tapping unknown wires on CAN-bus vehicles, the refusal to help bypass immobilizers, defeat alarms or clone keys, the rule that airbag (SRS) wiring is untouchable, and the other limitations, and update the Spanish coverage counts to fifteen skills (READMEs, FAQ, page descriptions, plugin manifests).
- Add a Spanish Body & Paint Assistant guide (`skills/body-paint-assistant/README.es.md`) keeping the refusal to coach unprotected spraying of 2K paints and isocyanate hardeners, the rule that structural, airbag and frame damage belongs to a collision shop, the statement that color and finish cannot be judged remotely, and the other limitations, and update the Spanish coverage counts to fourteen skills (READMEs, FAQ, page descriptions, plugin manifests).
- Add a Spanish Commercial Vehicle & Truck Assistant guide (`skills/commercial-vehicle-assistant/README.es.md`) keeping the rule that air brake measurement and repair belong to certified technicians, the stop-now meaning of a low air pressure warning, the statement that your jurisdiction's current rules are authoritative, and the limitations, and update the Spanish coverage counts to thirteen skills (READMEs, FAQ, page descriptions, plugin manifests).
- Add a Spanish Towing & Trailer Advisor guide (`skills/towing-trailer-advisor/README.es.md`) keeping the measure-don't-estimate tongue-weight rule, the sway response (no steering corrections, no brakes — manual trailer brake and steady throttle), the statement that the owner's manual, door placard and local road authority set the binding numbers, and the limitations, and update the Spanish coverage counts to twelve skills (READMEs, FAQ, page descriptions, plugin manifests).
- Add a Spanish Tire & Wheel Advisor guide (`skills/tire-wheel-advisor/README.es.md`) keeping the rule that the vehicle placard and manufacturer approvals are authoritative, the torque re-check and placard-pressure steps and the limitations, and update the Spanish coverage counts to eleven skills (READMEs, FAQ, page descriptions, plugin manifests).
- Add a Spanish Used Car Listing Assistant guide (`skills/used-car-listing-assistant/README.es.md`) keeping the evidence ledger, the rule that an unknown status is never written as “none”, the price-arithmetic and known-defect disclosure rules, the claim-revision steps and the limitations, and update the Spanish coverage counts to ten skills (READMEs, FAQ, page descriptions, plugin manifests).
- Add a Spanish Vehicle Recall Checker guide (`skills/vehicle-recall-checker/README.es.md`) keeping the private-identifier rule, the narrow reading of zero or missing lookup results, the official stop-driving/parking/charging instruction rule and the limitations, and update the Spanish coverage counts to nine skills (READMEs, FAQ, page descriptions, plugin manifests).
- Add a Spanish Repair Estimate Reviewer guide (`skills/repair-estimate-reviewer/README.es.md`) keeping the arithmetic, payment/credit and authorization rules, the safety-repair boundary and the limitations, and update the Spanish coverage counts to eight skills (READMEs, FAQ, page descriptions, plugin manifests). The landing page description, which still said four, now says eight.
- Subaru recall 5434 (filed 2024-01-26, 229,843 vehicles): the resin impeller of the low-pressure fuel pump can swell and deform in fuel, so the pump may stop working and, in the worst case, the engine stalls while driving; 125 defects, no accidents. The bilingual entry comes from Subaru's notice, Toyota's 86 page and the MLIT table (checked 2026-11-29) and is attached to the 86 ZN6 and BRZ ZC6 profiles. It covers the DBA/4BA-ZC6 and DBA/4BA-ZN6 rows built July 2017 to August 2019, the 64 older BRZ identified as possibly fitted with an affected replacement pump, and the untraced replacement pumps, and says that the notice extends recall 4994 (2021), whose 2018 BRZ and 86 rows lie inside its ranges. The 86 profile now has a second window (2017–2019) besides 2012–2013, and the BRZ profile runs from 2012 to 2019. The XV, Impreza, Forester, Levorg, Legacy and WRX rows are not profiled. Boundary cases keep the 2014–2016 86 outside both windows and the other Subaru codes unmatched, and check that the recall watch matches the BRZ and 86 rows only (not Subaru's GK3 Impreza to the Honda Fit). The library now has 35 entries; 25 are source-reviewed and reachable from 25 Japan-market profiles.
- Honda recall 5667 (filed 2025-06-19, 12,653 vehicles): remedy kits for the earlier low-pressure fuel-pump recalls 5395 and 5423 were packed with a packing of the wrong type, and on cars where it was fitted the seal between pump and tank is insufficient, so fuel may leak when the tank is full; 6 defects, no accidents. The bilingual entry comes from Honda's notice and the MLIT table (checked 2026-11-29) and is attached to the N-BOX JF3/JF4 and N-WGN JH1–JH4 profiles; it says that the notice lists only the JF4 and JH4 types, that a completed 5423 record does not rule out 5667, and that 5823 is another record again. The Odyssey, Jade and N-VAN rows are not profiled, and the 5823 entry now points to the 5667 entry. Boundary cases keep the JF5/JF6 N-BOX without 5667 and check that the recall watch matches the JF4 and JH4 rows only. The library now has 34 entries; 24 are source-reviewed and reachable from 25 Japan-market profiles.
- Honda recall 5823 (filed 2026-05-28, 3,364 vehicles): on some cars the earlier low-pressure fuel-pump recall work was done improperly (the lock nut was reused and the parts were tightened without the specified tool), so gasoline may leak from the pump mounting; 1 defect, no accidents. The bilingual entry comes from Honda's notice and the MLIT table (checked 2026-11-29) and is attached to the six fuel-pump profiles (N-BOX JF3/JF4, Fit GK/GP, Freed GB, N-WGN JH, Vezel RU, Step WGN RP); it tells buyers that a completed 5423 record does not rule out 5823. The N-WGN JH1/JH2 years now run to 2019 because the 5823 rows reach April 2019. The other models in the notice are not profiled. Boundary cases cover the JH1/JH2 years, keep the JF5/JF6 N-BOX without 5823, and check that the recall watch matches the profiled rows only; the concern-length test now checks the 2,000-character bound directly. The library now has 33 entries; 23 are source-reviewed and reachable from 25 Japan-market profiles.
- Suzuki recall 5491 (360-degree view monitor controller: the software version information was not updated when the software changed, so the cars do not meet UN Regulation No. 156; no defects or accidents reported), filed 2024-06-13, as a third reference for the Spacia 4AA-MK54S (360-degree view monitor only) and a second for the 5AA-MK94S, February 2024 builds only. The bilingual entry comes from Suzuki's notice and the MLIT table (checked 2026-11-29); the Mazda Flair Wagon rows are not covered. Boundary cases keep the MK94S profile to 2024 and the Mazda codes unmatched, and the recall watch matches the Suzuki rows only. The library now has 32 entries; 22 are source-reviewed and reachable from 25 Japan-market profiles.
- Honda recall 5613 (EGR on the naturally aspirated engine; in the worst case the engine stops while driving and cannot be restarted), filed 2025-01-31 for 1,556,855 vehicles, with a bilingual entry from Honda's notice and the MLIT table (checked 2026-11-29). It covers every row: N-BOX JF3/JF4, N-BOX and N-BOX JOY JF5/JF6, N-WGN JH3/JH4, N-VAN JJ1/JJ2 and N-ONE JG3/JG4. A new Japan-market profile covers the N-BOX JF5/JF6 (2023–2024); the N-BOX JF3/JF4 profile now runs to 2023 and the N-WGN JH3/JH4 years to 2024, each with both recalls. N-VAN and N-ONE are not profiled. Boundary cases keep JF5/JF6 to 2023–2024, keep the generic N-BOX name on JF3/JF4, and leave N-VAN and N-ONE codes unmatched. The library now has 31 entries; 21 are source-reviewed and reachable from 25 Japan-market profiles.
- Japan-market model check for the Suzuki Spacia 5AA-MK94S, and a second reference for the Spacia 4AA-MK54S: recall 5635 (body control module; in the worst case the engine cannot be started), December 2024 builds only, with a bilingual entry from Suzuki's notice and the MLIT table (checked 2026-11-29). The Mazda Flair Wagon rows in the same notice are not covered. Boundary cases keep MK94S to 2024 and the Mazda codes unmatched. The library now has 30 entries; 20 are source-reviewed and reachable from 24 Japan-market profiles.
- Weekly recall watch ([docs](docs/recall-watch.md)). Every Monday a workflow reads new MLIT recall and improvement notices, extracts each notice table (number, defects, accidents, vehicle rows with type, chassis range, production period and count, checked against the stated total) and matches the codes against the reviewed profiles and indexed notice numbers. It also re-reads every reviewed source and compares its dates, counts and codes with `data/known-issues/source-facts.json`. Results become `recall-watch` issues for review; nothing edits data automatically. Matching requires the row's maker to agree with the profile's make, and PDFs with several vehicle lists or rows split across two lines are read list by list. Offline tests use nine real MLIT tables.
- Japan-market model checks for Nissan e-POWER: Note e-POWER E12 (HE12 / SNE12), Serena e-POWER C27 (HC27 / HFC27) and Kicks P15, with three bilingual entries for the recalls filed on 2023-07-14 — 5350 (blow-by hose), 5351 (Serena engine room harness) and 5352 (vehicle control module: acceleration after cruise control) — from Nissan's notices and the MLIT tables (checked 2026-11-29). Each profile attaches every listed recall; gasoline and S-Hybrid types and later generations are guarded by tests. The library now has 29 entries; 19 are source-reviewed and reachable from 23 Japan-market profiles.
- Japan-market model checks for the Toyota Sienta 170 series (recall 5416: parking brake pedal bolt and front pillar clips; NSP170G / NSP172G / NCP175G / NHP170G, 2015–2021) and Suzuki Spacia MK53S / MK54S, Spacia Base MK33V and Hustler MR52S (recall 5843: crank pulley bolt; code-specific windows, MK53S only 2019–2020 and 2022–2023). Each has a bilingual entry from the manufacturer's notice and the MLIT table (checked 2026-11-29), reviewed profiles and boundary cases. The library now has 26 entries; 16 are source-reviewed and reachable from 20 Japan-market profiles.
- The vehicle selector now strips every current Japanese type prefix (for example 5BA-, 3BA-, 4AA-, 5AA-, 5BD-) before matching a chassis code, not only DBA-, 6BA-, LDA-, DAA- and 6AA-.
- Japan-market model checks for four more Honda models in fuel-pump recall 5423: Freed / Freed+ GB5–GB8, Vezel RU1–RU4, N-WGN JH1–JH4 (JH1/JH2 only for July–August 2017 builds) and Step WGN RP1–RP5. Each has a bilingual entry, a reviewed vehicle profile with code-specific production bounds, and regression cases, from Honda's table and the MLIT correction notice (checked 2026-11-29). The library now has 24 entries; 14 are source-reviewed and reachable from 15 Japan-market profiles.

### Changed
- READMEs, landing page, tool pages and site descriptions no longer quote how many entries and profiles there are; they say in words what is covered and that every other car sold in Japan gets a link to the official recall list. Only the quality page still gives the numbers, and `scripts/validate_repo.py` checks them there. Before, each new entry changed about 18 places.
- Mazda recall 5920 entry (RX-8, Atenza, CX-7): it now points to the new entry about the Takata airbags of the RX-8 and the Atenza GG/GY. Its checklist names the recalls of the driver's airbag (3585, 3580, 3769) and of passenger inflators without a drying agent (4594, 4595), and says which of the eight earlier recalls stop the vehicle inspection when they are open (3142, 3376, 3579, 3586). By the transport ministry's list (read 2026-12-23), an open recall 5920 does not, so a valid inspection does not prove that it was done.
- Menu and footer of the site: Japanese and Spanish pages now have them in their own language, and the links lead to the page in that language where there is one (the Japanese brief builder, guides, model entries and safety page; the Spanish index and safety page). Links to pages that exist in English only say “(EN)”. Before, every page had the English menu, so a reader of a Japanese page was sent to the English builder. The texts are in `_data/menu.yml`; the site validator reports a menu link that leads to another language without saying so. The Spanish words have not been reviewed by a native speaker.

- Build the documentation site in minutes instead of almost an hour. The page layout searched all pages for the other language versions of each page, and Jekyll 3 works out a page's front matter defaults again on every such read, so the build grew from 45 seconds in October to 55 minutes in December. The language versions now come from `_data/page_languages.json`, written by `scripts/build_page_languages.py` and checked by `scripts/validate_repo.py`. Two small differences on the site: a folder's README page names one address per language in its `hreflang` links instead of also naming its `README.html` alias, and the EN/JA/ES switch highlights the current language on that alias too.
- Add an example request for practising a workshop handover note on the mock vehicle to the car-free demo guide (`docs/try-obd2-mcp.md`, `.ja.md`, `.es.md`), naming obd2-mcp's `workshop_handover` prompt (v0.9.0 or later; checked against the v0.9.0 tag). The pages say the note comes from simulated data and that the request has not been tried in an AI client. No program output is shown. Documentation only; the Spanish text is not reviewed by a native speaker.
- Point the obd2-mcp link in the Spanish Used Car Inspector guide (`skills/used-car-inspector/README.es.md`) at obd2-mcp's short Spanish used-car page (`docs/used-car-check.es.md`) instead of the English and Japanese guide, and keep a link to the full guide. The other Spanish pages were scanned for links to pages that now have a Spanish version; none were left (the roadmap link in the Spanish FAQ stays, because the Spanish README has no roadmap section). The statements about the `used_car_check` prompt were checked against obd2-mcp v0.9.0 and are unchanged. Documentation only; the Spanish text is not reviewed by a native speaker.
- Name two more English/Japanese-only pages in the "Solo en inglés o japonés" section of the Spanish documentation index (`docs/README.es.md`): the verification sources page and the weekly recall watch. The note says the recall watch is repository maintenance automation that reads new MLIT (Japan) notices and opens issues for a person to review, that it does not check the reader's vehicle, and that a pending recall should be checked with the manufacturer or the official source for the reader's country. Neither page is translated, and the Spanish text is not reviewed by a native speaker.
- The built-site check (`scripts/validate_site.py`) now also requires the Spanish car-free demo guide (`docs/try-obd2-mcp.es.html`) to be built, next to the English and Japanese pages it already required. The check only confirms the page exists in the built site; it does not review the Spanish text.
- Point the "enrutamiento de referencias" link in four Spanish skill guides (`repair-estimate-reviewer`, `used-car-listing-assistant`, `vehicle-recall-checker`, `vehicle-troubleshooting`) at the Spanish routing page (`docs/model-reference-routing.es.md`) instead of the English one, as the Japanese guides already do for the Japanese page. The online fallback link for standalone installs is unchanged and still opens the English page. The Spanish text is not reviewed by a native speaker.
- State the Node.js version the `npx skills add` command needs (22.20 or later, the `engines` value of skills CLI 1.10.0) instead of just "Node.js required", and say that the CLI collects anonymous usage data and how to turn that off (`DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1`), in the English, Japanese and Spanish READMEs and the Codex guide. Both come from the skills CLI's own README and `package.json` as of 2026-12-03; the command was not run for this change. The Spanish text is not reviewed by a native speaker.
- Replace the four separate links to obd2-mcp's short Spanish pages in the Spanish README's obd2-mcp section and in the obd2-mcp demo guide (`docs/try-obd2-mcp.md`, English and Japanese) with one link to the Spanish index obd2-mcp now has (`docs/README.es.md`), so new Spanish pages there no longer need a change here. The adapter-guide link earlier in the Spanish README and the mock-vehicle link in the Spanish OBD-II Diagnostic Assistant guide are unchanged. The Spanish text is not reviewed by a native speaker.
- README (English, Japanese, Spanish), CONTRIBUTING and the landing page description now reflect the Spanish coverage: questions and translation fixes are welcome in Spanish, and the landing page says the 20 skills are in English, Japanese and Spanish. The contribution guide itself is still English and Japanese only.
- Point the car-free obd2-mcp demo command (EN/JA) to v0.9.0, and mention its `read_monitor_tests` (the car's own self-test results and misfire counts per cylinder) in the OBD-II Diagnostic Assistant (EN/JA/ES).
- Link the Skill Authoring Guide directly from the Japanese documentation index (`docs/ja/README.md`) and say that it is English only. Before, the index only pointed at the English documentation index for it. The guide itself is unchanged and still has no Japanese version.

### Fixed

- Search results showed the same general text about the whole project for 82 pages, among them most known-issue entries. Each of them now has a description made from its own title; pages with a description of their own keep it. `scripts/validate_site.py` fails when two of these pages share a description.
- Suzuki Wagon R MH23S evaporator entry: it called the notice “a warranty extension, not a recall” and did not say that the air conditioner of the same cars has two recalls in which the engine may stall, 3162 (evaporator) and 3765 (compressor, 737,981 Wagon Rs). The entry now names both and sends the buyer to Suzuki's chassis-number lookup first.
- Vehicle brief (browser and CLI): a model code typed with a Japanese long-vowel mark or minus sign as the hyphen, with a space instead of the hyphen, or with 改 at the end is now read like the plain code. Of a chassis number such as JF3-1234567 only the model code is used, so the number itself does not get into the brief. Links to other sites open in a new tab, because coming back could lose the brief.
- Vehicle brief and checklist (browser and CLI): when a reference is attached, the text now says that it is not a complete list of the car's recalls. Before, only the results without a match said that other recalls are possible, so a buyer could take one attached recall for the only one. The same line appears when the year lies outside the reviewed range.
- Recall watch: a notice that the script could not read, or that waits for a decision, no longer gets lost. A notice whose PDF cannot be opened, or has no readable text or vehicle list, now has its own part near the top of the digest, “Not read”, with the reason and a box to tick, and the next weekly runs read it again while it is at most 14 days old. Before, it stood at the end of the list “with no reviewed-profile match” and was never read again. The text of every PDF is now searched for the reviewed model codes. If it names one, a notice whose rows do not add up to the stated total goes to “To decide”; if not, to a part “Partly read” without a box, like notice 外-4272 (Caterpillar, 1,297 of 1,798 machines read). The same applies to the monthly list of small recalls, which was not looked at before. A “To decide” notice whose box stays empty comes back as one line in later digests, at most ten, until the box is ticked, the notice number is in the index or a profile covers the years; only comments by the workflow or by people with write access count, because anyone can comment on a public issue. Rows of makers that the script does not know, such as imports, are no longer matched by the model code alone. Vehicle lists without a production period are read: notice 5930 (Isuzu) has one for 22 cars that got the part in a later repair, so its rows did not add up. Described in `docs/recall-watch.md` (English, Japanese and Spanish; the Spanish sentences have not been reviewed by a native speaker).
- Vehicle brief (browser and CLI): type codes with the two-letter prefixes LA- and UA- of older cars, for example LA-SE3P, are now read like DBA- or CBA- codes. Before, such a code matched no profile, and in the code field the brief answered that it does not match the vehicle. The prefix is removed only before a letter, so LA-600S still means the Daihatsu LA600S.
- The recall watch page said that every reference the builder attaches had been checked against its sources by a person. That was not accurate: much of the work, including recent entries and their checks, is done with AI assistance. `docs/quality.md` now has a short section on who checks the references, what “source-reviewed” does not mean, and what to open before relying on an entry; `docs/recall-watch.md` says what a pull request that changes data has to state. English, Japanese and Spanish; the Spanish text has not been reviewed by a native speaker. No entry, profile or tool is changed.
- Recall watch: a new notice that lists a reviewed model code, but only for cars built in other years, is no longer hidden in the list “with no reviewed-profile match”. The weekly digest comment and the run report now start with a “To decide” part that names the profile, the code, the years in the notice and the years in the profile (its explanation is in English and Japanese). A profile's years come from the recalls it already has, so a recall for newer cars of the same code did not overlap them and was listed without a hint: MLIT notice 5927 (Honda, filed 2026-12-10, cars built February to June 2026) lists JF6 and JH4, which both have a profile (N-BOX JF5/JF6, 2023–2024; N-WGN JH1–JH4, 2019–2024), and was overlooked in the digest of 2026-12-14. Such a notice still gets no issue of its own, so the number of issues does not grow. Four more corrections in the same reports: a notice that an entry already covers is listed last with its entry, not as unmatched; all year ranges of a code are printed, not only the first (86 ZN6, Spacia MK53S); a notice whose PDF states no total is sorted by the sum of its rows; and a digest that does not fit into one comment leaves out whole notices from its end and does not mark them as reported. Before, a look back over many months marked every notice as reported but showed only part of them. Described in `docs/recall-watch.md` and `docs/quality.md` (English, Japanese and Spanish; the Spanish sentences have not been reviewed by a native speaker).
- Recall watch: a run that has to create the weekly digest issue now also posts its digest there. It looked the new issue up in GitHub's issue list, which can take a moment to show it. On 2026-11-30 the first digest was lost this way: the issue was created, the run stopped with an error and the comment was never posted. The run now uses the address that GitHub returns for the new issue.
- Stop the non-blocking external link check in CI from failing on two Subaru Japan recall notices cited in `data/known-issues` (`subaru-low-pressure-fuel-pump` and `toyota-86-subaru-brz-valve-spring`, English and Japanese). The site answers the CI link checker with 403 although both pages open normally (checked by hand on 2026-12-15). Only these two exact URLs are excluded, like the existing NHTSA exception; every other link, including the rest of `www.subaru.co.jp`, is still checked. The cited sources and the known-issue pages are unchanged.

- Vehicle brief (browser and CLI): the model code and production year now also narrow the references within a profile. Before, a profile attached every reference once the code and year were inside its outer bounds, so a 2018 N-WGN JH1 got the EGR recall 5613 (JH3/JH4 rows only) and wrong-packing recall 5667 (JH4 only), a JF3 N-BOX got 5667, a Fit GK6 got 5823 (no GK6 row), a 2018 86 or BRZ got the 2012–2013 valve-spring recall 4361, a 2023 Spacia MK54S got 5635 and 5491 (2024 builds only), a 2016 Note HE12 got 5352, and a 2021 Serena HC27 got 5350. Profiles now list `entry_windows` (code and production years, from the reviewed entries) for references whose rows cover only part of the profile; a reference without windows still applies to the whole profile, and an unknown code or year never narrows. References left out are named under "Not attached" (添付していない資料) in the brief and checklist with their notice numbers and pages, because the entered year may be a registration or model year. The 5434 fuel-pump recall keeps no window on the 86 and BRZ, since it also covers older cars fitted with a replacement pump. `scripts/build_brief_data.py` checks that each window lies inside a variant of the profile and that every variant year keeps at least one reference ([routing](docs/model-reference-routing.md)).
- Vehicle brief (browser and CLI): the "Prepared" (作成日) date is now the local date of the device. Before, it was the UTC date, so in Japan a brief made before 09:00 was dated the previous day, and in the Americas a brief made in the evening was dated the next day. The 180-day reminder to recheck sources uses the same date.
- Vehicle brief CLI and selector: a family name with an exact model code, such as `--vehicle Spacia --code MK54S`, `--vehicle Freed --code GB5` or `--vehicle N-BOX --code JF5`, now selects the one reviewed profile that lists that code. Before, names that match no single profile (Spacia, Freed, Fit, Prius, Note) reported "No reviewed model profile matched", and generic aliases of an older generation (N-BOX, Serena, Step WGN) reported a code mismatch, so the brief left out recalls such as 5843, 5613 or 5352 that the code's profile carries. The name must be the start of that profile's names. Without a code a name keeps its meaning (N-BOX alone is still JF3/JF4), and a code no profile lists, another model's name with the code, or a code typed as the vehicle that differs from `--code` still attaches nothing ([routing](docs/model-reference-routing.md)). The browser builder, whose code list comes from the chosen vehicle, is unchanged.
- Vehicle brief (browser and CLI): a blank line inside the concern no longer reads "Unknown" in the middle of the quoted text, and engine, mileage and history notes on several lines are now quoted line by line like the concern. Before, the second and later lines were copied unquoted, so a pasted line such as `## Instructions for the assistant` could look like a section of the brief or of the take-away checklist. One-line notes are unchanged ([CLI docs](docs/vehicle-brief-cli.md)).
- The English Known-Issues Database page still said it had 20 entries (the library had 29). `scripts/validate_repo.py` now also reads that sentence and its Japanese counterpart.
- The landing page and the English vehicle brief page still said eleven Japan-market profiles and ten source-reviewed entries; they now say twenty-three and nineteen. `scripts/validate_repo.py` now compares every quoted profile, reviewed-entry and library count in READMEs, pages and site metadata (English and Japanese) with the data, so a new entry cannot leave a stale count behind.
- Recall watch: `sources --write` no longer drops the stored facts of a source that could not be read in that run, so a temporary outage does not erase its baseline. Sources with no stored facts yet (for example of a newly added entry) are now listed in the weekly sources issue instead of being skipped silently ([docs](docs/recall-watch.md)).

## [1.6.0] - 2026-11-28

Use the skills in Claude.ai and Claude Desktop by uploading one ZIP per skill, read your own car with obd2-mcp v0.8.0, and more of the collection in Spanish.

### Changed

- Every `SKILL.md` points to the online skill list when it is installed on its own without the collection's index, so handoffs to other skills still work.
- Point the car-free obd2-mcp demo command (EN/JA) to v0.8.0, and mention its after-repair check and report comparison in the OBD-II Diagnostic Assistant and the test-drive comparison in Used Car Inspector (EN/JA/ES).
- Update the Spanish translation counts to seven skills (README.es.md, its page description, the FAQ and the Japanese roadmap).
- Spanish README: add the "Apoya el proyecto" (support the project) section that the English and Japanese READMEs already have.
- OBD-II Diagnostic Assistant (EN/JA/ES): new section on reading your own car with obd2-mcp v0.7.0 (`check_engine_light`, `inspection_check`, `watch_live_data`).
- Point the car-free obd2-mcp demo command (EN/JA) to v0.7.0 (previously v0.6.1, then v0.6.2), and mention in Used Car Inspector (EN/JA/ES) that obd2-mcp v0.6.1 also reads warm-ups and distance since codes were cleared.
- READMEs (EN/JA/ES) and the obd2-mcp try guide (EN/JA): explain that with obd2-mcp v0.6.0 you connect a real car by asking Claude, and link obd2-mcp's adapter choosing guide (Bluetooth LE-only adapters do not work on a computer).
- Point Used Car Inspector (EN/JA/ES) and the READMEs to obd2-mcp v0.6.0's `used_car_check` prompt and permanent trouble codes, and the car-free demo command to v0.6.0 (with `--scenario cleared`).
- Point the car-free obd2-mcp demo command (EN/JA) to the v0.5.0 release package.
- Turn on weekly Dependabot version updates for the GitHub Actions used by CI and the composite link-check action, at least 7 days after a release; update PRs wait for the maintainer.
- Point the obd2-mcp guidance (READMEs, the car-free demo pages and the site) to its v0.4.0 install paths: the Claude Desktop extension and the no-Git release-package demo, with the source build as an alternative.
- Describe obd2-mcp in `llms.txt` with the same v0.4.0 paths: the Claude Desktop extension, `npx`, and the no-Git demo command.

### Added

- Install the skills in Codex, Cursor, GitHub Copilot, Gemini CLI and other Agent Skills tools with one command, `npx skills add shoka-jp/automotive-ai-skills`, or with `gemini skills install … --path skills` (READMEs in EN/JA/ES, the integrations list and `llms.txt`). The Codex guide now starts with native skills in `~/.agents/skills`.
- Claude.ai: the READMEs (EN/JA) suggest five skills to upload first.
- Claude.ai and Claude Desktop: `scripts/package_skills.py` packages each skill as a ZIP ready to upload (`<skill>/SKILL.md` with its English, Japanese and Spanish READMEs), reproducibly. Claude.ai limits descriptions to 200 characters, so each `skill.yaml` now has a `claude_ai_description` that the packaged `SKILL.md` uses when the original is longer; `validate_repo.py` checks that every skill can be packaged. The READMEs (EN/JA/ES) and the skill authoring guide explain how to upload.
- Add a Spanish Vehicle Troubleshooting guide (`skills/vehicle-troubleshooting/README.es.md`) preserving safety boundaries and model-reference routing links.
- Add a Spanish EV Assistant guide (`skills/ev-assistant/README.es.md`) preserving high-voltage safety boundaries, charging guidance, and limitations.
- Used Car Inspector (EN/JA/ES): interpret a read-only OBD-II scan at the viewing, read but never clear codes, treat incomplete readiness monitors as a question for the seller, and note that a clean scan is not a clean bill of health.
- Add the obd2-mcp companion section (Claude Desktop extension, no-Git `npx` path) to the Spanish README.
- Add a Spanish Service Intake Assistant guide, including intake revisions, authorization limits and safety boundaries.
- Explain in the English and Japanese guides what vehicle-profile matches and no matches do—and do not—establish.

- Three bilingual worked conversations for intermittent service intake, repair scope and diagnostic credits, and evidence-based listing revisions; six new authored answer-review scenarios. The example collection now contains six English/Japanese pairs, all labeled as teaching material.

- Export human-readable vehicle checklists from the offline CLI with `--format checklist`, and optionally replace history and concern in either output format with explicit omission markers using `--omit-notes`.

- Document the issue-to-PR workflow and add structured issue and PR templates.

- Add a multilingual first-use feedback form and make contribution links visible on the site and OBD preview.

- Save the vehicle checklist as a text file for offline use, separately from the AI prompt.

- Optionally omit history and the concern from copied, saved and printed vehicle checklists; clearly mark the omissions and retain the original AI prompt.

- Add an editable, copyable simulated workshop handover note to the bilingual browser OBD preview.

- Bilingual questions for all six vehicle-brief goals, visible even without a
  matching model reference. Visitors can copy or print a human-readable
  checklist for a viewing or workshop without using an AI service; reference
  scope, sources and unknowns remain attached.

- Aqua NHP10/NHP10H, Prius ZVW50/ZVW51/ZVW55, and Fit GK/GP buyer-check
  profiles with three bilingual, primary-source-backed references: 11 profiles,
  10 reviewed references and 20 library entries in total.
- Service-campaign labels distinct from recalls, DAA/6AA model-code support,
  variant/year regression coverage and authored answer-review cases.

- English OBD-II browser preview, language switching and localized copy buttons
  with a manual-selection fallback; no installation or automatic AI submission.

- Browser-only Vehicle Brief Builder in English and Japanese: eight reviewed
  Japan-market vehicle profiles, six goals, source-linked checklists, copy,
  Markdown download, printing, and preset sharing without personal notes.
- Shared offline CLI/reference selector with exact model aliases, variant/year
  and market limits; generated knowledge bundle checked against source files.
- Deterministic contract tests, real-browser CI and screenshots, eight authored
  downstream-answer review scenarios, and public quality/limitations guidance.
- Vehicle requests and evidence/outcome issue templates; direct trial and Star
  links plus a visual overview on the README and landing page.

- Six bilingual Japan-market known-issue entries: Toyota 86/Subaru BRZ
  valve springs, Honda N-BOX JF3/JF4 fuel pump, Suzuki Wagon R MH23S
  evaporator leakage, Daihatsu Tanto LA600S/LA610S brake booster corrosion,
  Nissan Serena C26 ECO motor bearings, and Mazda CX-5 KE2 injector sealing.
  The database now has 17 entries, with 12 new copyable buyer-check prompts.
- Primary-source URLs, campaign identifiers, markets, and verification dates
  for the six new entries and the corrected RK Step WGN note; matching
  localized search metadata and landing-page links.

- Four bilingual workshop and sales skills: Service Intake Assistant,
  Repair Estimate Reviewer, Used Car Listing Assistant, and Vehicle Recall
  Checker — 20 skills total, each with routing metadata and four example
  prompts per language.
- Official verification-source guide for recall checks, repair estimates,
  and Japanese used-car advertising; clear distinctions between reported,
  verified, and unknown information.
- Reproducible companion MCP demo guides in English and Japanese, with
  captured simulated output, provenance, limitations and troubleshooting.
- Landing-page demo and developer/sponsor/contribution links; source-code
  structured data consistent with the visible project description.
- Localized descriptions for all 36 skill language pages and key entry pages;
  built-site checks for metadata, language alternates and internal links.

- Known-issue entries (EN+JA): Nissan/Jatco CVT premature failure
  (`nissan-jatco-cvt-failure`), Toyota ZVW30 Prius EGR clogging and head
  gasket failure (`toyota-zvw30-prius-egr-head-gasket`)
- Known-issue entries (EN+JA), JDM sports focus: Mazda FD3S 13B-REW rotary
  compression loss (`mazda-fd3s-13b-rew-compression-loss`), Subaru EJ turbo
  ringland/rod-bearing failure (`subaru-ej20t-ringland-bearing`),
  Nissan RB26 oil pump drive failure (`nissan-rb26-oil-pump-drive`),
  Nissan SR20 timing chain guide rattle (`nissan-sr20det-chain-guide-rattle`),
  Honda RK Step WGN transmission identification and judder checks (`honda-rk-stepwgn-cvt-judder`)
- CI (GitHub Actions): repository consistency checks
  (`scripts/validate_repo.py` — known-issues index sync, skill folder
  completeness, plugin version match, skills-table sync), a Jekyll build
  check, and internal/external link checking with lychee

### Changed

- Extend Service Intake Assistant with dated corrections and authorization handoffs, Repair Estimate Reviewer with payment/credit reconciliation, and Used Car Listing Assistant with claim revisions and publication blockers. Keep the guidance, agent instructions, and metadata aligned in both supported README languages.

- Make beginner-friendly contribution tasks and bilingual participation guidance easier to find.

- Six relevant skills and agent routing now load reviewed model references
  before model-specific claims, with explicit missing-resource/no-match handling.

- Known-issue templates require evidence for frequency and cost, distinguish
  recalls from warranty extensions, and prefer traceable primary sources.

- Skill indexes, agent routing, landing cards, localized search metadata,
  and plugin metadata cover all 20 skills; plugin version is 1.6.0.
- Language choice stays explicit; removed browser-language forced redirects.
- Teaching conversations now identify illustrative costs and outcomes;
  FAQ translation coverage now matches the repository.

### Fixed

- Show ES on the Service Intake Assistant card on the landing page, and make `scripts/validate_repo.py` fail when a card's language label disagrees with the skill's `README.es.md`.

- Keep variant matching consistent when model-code aliases contain full-width characters or spaces, and do not attach references when separately supplied codes conflict; preserve both conflicting inputs for review.

- Vehicle brief pages, modules, data and styles now share a deployment version
  in asset URLs, preventing new controls from loading cached older code/data.

- Corrected the RK Step WGN transmission article: launch FF torque-converter
  CVT versus 4WD 5AT, followed by the June 2012 4WD CVT revision. Withdrew
  unsupported start-clutch, blanket fluid, prevalence, and repair-price claims
  while preserving the existing URL.

- Duplicate `README.html` pages keep working but now use their directory
  URL consistently in canonical/Open Graph/JSON-LD metadata. The sitemap
  lists canonical pages only, fixing mismatched language alternates.
- `.claude-plugin/marketplace.json` version synced with `plugin.json` (was
  created at 1.0.0 in the 1.4.0 release commit instead of matching
  `plugin.json`)
- Repository-structure trees in `README.md`/`README.ja.md` said "12 skills"
  and omitted `SKILL.md` from the per-skill file list (now 16 skills, 4 files)
- Known-issues counts in `llms.txt` and both README roadmaps updated from
  "4 platforms" to the current 17 entries
- `CONTRIBUTING.md` PR checklist now lists the full index-sync set
  (`README.ja.md`, `index.html`, `llms.txt`) and the Japanese-mirror rule,
  matching `AGENTS.md`
- `SKILL.md` of the 4 Spanish-translated skills now mentions `README.es.md`
- Site SEO: the root README/README.ja/README.es hreflang cluster now points
  its English (and x-default) alternate at the landing page `/` with absolute
  URLs, restoring reciprocity with `index.html`; `/README.html` declares a
  canonical URL of `/` and is excluded from the sitemap
- Site: `SKILL.md` pages are no longer published (plugin inputs, not site
  content); `AGENTS.md`/`SECURITY.md` stay published for inbound links but
  are excluded from the sitemap and marked `noindex`
- Site: the GitHub Pages default plugins the site depends on
  (`jekyll-optional-front-matter`, `jekyll-readme-index`) are now declared
  explicitly in `_config.yml`

### Planned

- Complete Spanish coverage of all skills
- Motorhome/RV habitation systems skill
- Welding & fabrication basics skill

## [1.4.0] - 2026-07-03

### Added

- **Claude Code native support**: `SKILL.md` in every skill folder and a
  plugin marketplace definition (`.claude-plugin/`) — install with
  `/plugin marketplace add shoka-jp/automotive-ai-skills` followed by
  `/plugin install automotive-ai-skills@automotive-ai-skills`
- **OpenAI Codex support**: repository-level `AGENTS.md` (auto-loaded by
  Codex, routes questions to skills and enforces safety rules) and a
  Codex guide (`integrations/codex.md`) covering in-repo, global, and
  per-skill custom prompt setups
- Skill Authoring Guide now documents the `SKILL.md` requirement

- GitHub Pages documentation site with SEO metadata (`_config.yml` with
  jekyll-seo-tag and jekyll-sitemap), `robots.txt`, and an `llms.txt`
  index for AI/LLM crawlers (generative engine optimization)
- Custom site design in a factory-service-manual visual language
  (spec-plate hero, 16-section skill index, shared docs layout)
- Language auto-routing: browser-language redirect on the landing page
  (ja/es, loop-safe) and automatic `hreflang` alternates across all
  translated page pairs for search-level language targeting

## [1.3.0] - 2026-07-03

### Added

- **2 new skills** (English + Japanese): Towing & Trailer Advisor,
  Car Audio & Electronics Assistant — 16 skills total
- **Spanish skill translations** for 4 core skills: Mechanic Assistant,
  OBD-II Diagnostic Assistant, Vehicle Maintenance Planner, Used Car
  Inspector (`README.es.md`; registered in each `skill.yaml`)
- **Machine-readable known-issues index** (`data/known-issues/index.yaml`)
  with make/platform/years/severity/tags metadata per entry

### Changed

- Garage Assistant combined system prompt routes to the two new skills
- Known-issues contribution flow now includes updating `index.yaml`

## [1.2.0] - 2026-07-03

### Added

- **2 new skills** (English + Japanese): Commercial Vehicle & Truck
  Assistant, Body & Paint Assistant — 14 skills total
- **3 new known-issue entries**, all bilingual: Toyota 2AZ-FE oil
  consumption, Subaru EJ25 head gasket leaks, Honda i-DCD DCT judder
- Japanese version of the known-issues database: contribution guide
  (`README.ja.md`), entry template (`TEMPLATE.ja.md`), and a Japanese
  translation of the BMW N20 entry
- **Spanish README** (`README.es.md`) — first step toward additional
  languages; skill-content translation marked community-driven

### Changed

- Garage Assistant combined system prompt routes to the two new skills

## [1.1.0] - 2026-07-03

### Added

- **4 new skills** (English + Japanese): Diesel Specialist, Classic Car
  Restorer, Fleet Manager, Tire & Wheel Advisor — 12 skills total
- Machine-readable `skill.yaml` definitions in every skill folder, with
  schema documented in the Skill Authoring Guide
- Japanese translations of all three example conversations (`*.ja.md`)
- Community known-issues database (`data/known-issues/`) with template
  and first entry (BMW N20 timing chain)
- Integrations folder: Claude Project single-skill template and a
  combined "Garage Assistant" system prompt
- Issue templates (inaccuracy/safety report, new skill proposal) and a
  pull request template with the contribution checklist

### Changed

- Skill Authoring Guide now requires `skill.yaml` and a Japanese README
  for new skills

## [1.0.0] - 2026-07-03

### Added

- Initial release with 8 skills:
  - Mechanic Assistant
  - OBD-II Diagnostic Assistant
  - Vehicle Maintenance Planner
  - Used Car Inspector
  - Vehicle Troubleshooting
  - Vehicle Customization Advisor
  - EV Assistant
  - Motorcycle Mechanic
- Skills index with a "Which skill do I need?" selection guide
- Project documentation: README (English and Japanese), CONTRIBUTING,
  CODE_OF_CONDUCT (Contributor Covenant 2.1), SECURITY, safety disclaimer
- Guides: getting started, skill authoring guide, FAQ
- Example conversations: P0420 diagnosis, used car inspection,
  maintenance catch-up plan
- Japanese translations of all 8 skills (`README.ja.md` in each skill folder)
- Japan-specific guides in `docs/ja/`: pre-shaken (vehicle inspection)
  self-check checklist and a Japan market guide with terminology glossary
- MIT license

[Unreleased]: https://github.com/shoka-jp/automotive-ai-skills/compare/v1.6.0...HEAD
[1.6.0]: https://github.com/shoka-jp/automotive-ai-skills/compare/v1.4.0...v1.6.0
[1.4.0]: https://github.com/shoka-jp/automotive-ai-skills/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/shoka-jp/automotive-ai-skills/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/shoka-jp/automotive-ai-skills/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/shoka-jp/automotive-ai-skills/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/shoka-jp/automotive-ai-skills/releases/tag/v1.0.0
