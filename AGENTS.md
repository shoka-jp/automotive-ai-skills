# Agent Instructions — Automotive AI Skills

This file is read automatically by OpenAI Codex and other AGENTS.md-aware coding agents working in this repository. It serves two purposes: **using** the skills to answer automotive questions, and **contributing** to the repository correctly.

## Using the skills

This repository contains 20 automotive advisory skills. When the user asks an automotive question, adopt the matching skill by reading its `README.md` and following its recommended workflow and limitations:

| When the user asks about… | Read and follow |
|---|---|
| A warning light or scanner code (P0xxx…) | `skills/obd2-diagnostic-assistant/README.md` |
| A noise, vibration, smell, leak, or drivability symptom | `skills/vehicle-troubleshooting/README.md` |
| Executing a known repair, tools, procedures | `skills/mechanic-assistant/README.md` |
| What service is due, maintenance plans/budgets | `skills/vehicle-maintenance-planner/README.md` |
| Buying or inspecting a used vehicle | `skills/used-car-inspector/README.md` |
| Modifications, wheels/suspension/tune plans | `skills/vehicle-customization-advisor/README.md` |
| EVs: charging, battery health, range | `skills/ev-assistant/README.md` |
| Motorcycles and scooters | `skills/motorcycle-mechanic/README.md` |
| Diesels: DPF, EGR, AdBlue, glow plugs | `skills/diesel-specialist/README.md` |
| Classic cars: points, carbs, rust, parts sourcing | `skills/classic-car-restorer/README.md` |
| Managing multiple vehicles | `skills/fleet-manager/README.md` |
| Tires, wheels, sizing, TPMS | `skills/tire-wheel-advisor/README.md` |
| Trucks, air brakes, load securing | `skills/commercial-vehicle-assistant/README.md` |
| Dents, scratches, rust bubbles, paint | `skills/body-paint-assistant/README.md` |
| Towing, hitches, trailers | `skills/towing-trailer-advisor/README.md` |
| Car stereo, dash cams, 12V wiring | `skills/car-audio-electronics/README.md` |
| Service intake, customer concerns, technician handoff | `skills/service-intake-assistant/README.md` |
| Written repair estimates, scope and cost comparisons | `skills/repair-estimate-reviewer/README.md` |
| Selling a used vehicle, listing claims and disclosures | `skills/used-car-listing-assistant/README.md` |
| Recall applicability, official lookup and completion records | `skills/vehicle-recall-checker/README.md` |

Japanese versions exist as `README.ja.md` in each skill folder — reply in the language the user writes in. Model-specific known issues live in `data/known-issues/` (machine-readable index: `index.yaml`).

For model-specific questions, follow [reference routing](docs/model-reference-routing.md). The shared browser/CLI selector uses reviewed profiles, exact model codes, production-year bounds, and an explicit market. Read the full matched entry; no match is not a clean bill of health. Never infer individual recall eligibility or completion from the profile.

**Universal rules, regardless of skill:**

1. Gather vehicle context (year, make, model, engine, mileage, market) before substantive advice.
2. Present torque specs, capacities, and clearances only as typical ranges to verify against factory documentation.
3. Defer hands-on brake, steering, SRS/airbag, fuel-system, and EV high-voltage work to qualified professionals.
4. Never assist with defeating emissions controls, safety systems, odometers, or immobilizers.

## Contributing to this repository

When editing or adding content here:

- **Skill structure is fixed.** Every skill folder contains `README.md` (sections in order: Description with Audience, Capabilities, Example Prompts, Recommended Workflow, Limitations, Related Skills), `README.ja.md`, `SKILL.md` (Claude Code format), and `skill.yaml`. New skills need all four — see `docs/skill-authoring-guide.md`.
- **Bilingual rule:** substantive changes to an English skill README must be mirrored in its `README.ja.md` (or flagged in the PR if you cannot translate).
- **Safety rule:** never present safety-critical specifications as authoritative; never add content enabling emissions/safety-system defeat, odometer fraud, or immobilizer bypass — such PRs are declined per `CONTRIBUTING.md`.
- **Keep indexes in sync:** a new or renamed skill also updates `skills/README.md`, `README.md`, `README.ja.md`, `index.html` (landing page skill grid), `llms.txt`, and `CHANGELOG.md` under `[Unreleased]`.
- **Known-issue entries** follow `data/known-issues/TEMPLATE.md` (or `TEMPLATE.ja.md`) and need a row in `index.yaml`, from which the README tables by maker are made (see “Generated files”). The problem stands before the scope: its first sentence comes right below the title, says what can happen to the driver and makes sense without the scope; the cause follows. A reviewed entry, which has `evidence_type`, also stands under `entry_ids` of each of its cars in `data/vehicle-profiles.yaml`; the comments at the top of that file explain its fields. Only a community entry without `evidence_type` gets its rows in the two READMEs by hand. An entry with notice numbers (`campaign_ids`) also gives the filing date of each one, in `filed` and beside the number in both texts: “3765 (filed 2016-03-03)” and 「3765（2016年3月3日届出）」. `python scripts/validate_repo.py` compares them. It also compares the two language files of an entry: both have the same links, whole dates, model codes and numbers from 100 on, as many points, table rows and boxes in each section, and `last_verified` as the day of the source check. It reads only the usual notation: a date as 2019-08-21, 21 August 2019 or 「2019年8月21日」, a number as 571,000 or 「57万1千」, and codes as a range in both languages or as a list in both. The page of a car shows only the first checklist point of each entry, without the sentences that the box at the top of the page says for every notice: look the car up and look for this number, what 「実施済」 means, that the repair is free, ask for the record (`IN_THE_BOX` in `scripts/build_car_pages.py`; the box says it in the `steps` of `_data/car_texts.yml`). If nothing else is left, the card has no line “What to check”. So write these sentences in the words of the other entries, and what is special about the notice in sentences of its own that make sense without them: “The recall concerns petrol cars built …” and not “It concerns …”, “even if the lookup says "実施済" (done)” and not “even then”. `tests/first-point.test.js` checks how the point begins, `tests/car-pages.test.js` what stays on the card.
- **Links are relative** so they work on GitHub and on the GitHub Pages site (`.md` links are auto-converted to `.html`). A link to the page of a car has the whole address of the site, because its `.md` file has only front matter, which is all that GitHub would show.
- Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).

- **Generated files:** after changing an entry, `index.yaml`, a profile or a brief workflow, and after adding, renaming or removing any Markdown page, run `python scripts/build_brief_data.py` and commit every file that it changes. It writes the bundle for the browser and the CLI (`assets/data/vehicle-brief.json`), the page of each car (`cars/`, `_data/cars.json`) and the list of all cars in `cars/README.md` and `README.ja.md`, the tables by maker in `data/known-issues/README.md` and `README.ja.md`, the numbers of entries and profiles on the quality page (`docs/quality.md`, `.ja.md`, `.es.md`; do not quote them elsewhere), the table of the makers' recall lookups in `docs/recall-lookups*.md`, and `_data/page_languages.json`, which the site layout reads for the language links. Do not edit any of these by hand. After a merge conflict in one of them, keep either side and run the command again. Run it also when `main` was merged without a conflict: two branches that each add an entry have the same new number of entries, so git keeps this number, and it is one too low. `index.yaml` itself is written by hand: when two branches have each added a row, git mixes the lines of both, so write the two rows out whole, one after the other, before you run the command. `python scripts/validate_repo.py` checks them all.
- **Build time:** no path in the `defaults` of `_config.yml` may contain `*`. Jekyll 3 searches the whole source tree for such a path each time it looks up a default, about 30 times for each page.
- **Example questions:** on the entries and the skill pages, a fenced box with the tag `text` is a question that readers copy to an AI. The site layout puts one line above the first box that says so (`_includes/ask-ai.html`), so an entry needs no such line of its own. Give any other box there another tag, such as `bash`; `python scripts/validate_site.py` finds the others in the built site.
- **Languages of a page:** the line with the other languages under a title (`**English** | [日本語](./x.ja.md)`) is for readers on GitHub. On the site the bar at the top has the same links, from `_data/page_languages.json`, so the layout takes the line out. Write it before the first table, with nothing else in it; `python scripts/validate_site.py` names a link in it that the bar lacks.
- **Overview drawing:** `assets/vehicle-brief-overview.svg` and `.ja.svg` show the four steps on the start pages with one example. Change both together, and keep the text at 14 units or more: the drawing is 340 units wide, like a phone.
- **Site menu:** the menu and footer texts of the English, Japanese and Spanish pages are in `_data/menu.yml`. The pages without the site layout (landing page, checklist tool) take the same menu from `_includes/site-header.html`. When a page that the menu marks as English gets a translation, point the link to it there; `scripts/validate_site.py` reports a menu link that leads to another language without saying so.
- **Recall lookups:** the makers' pages where a chassis number shows the open recalls of one car are in `_data/recall_lookups.yml`, together with the words that the brief prints. The box at the top of a car page takes the link, the phone number, the word for a finished repair with its delay and the words for a lookup that is out of service or lists only open repairs from there, and the numbers to look for from `_data/cars.json`; the rest of it is in the `steps` of `_data/car_texts.yml`. The cards below leave out what these steps say, so a sentence that goes from the box has to come back to the cards (`IN_THE_BOX`); two tests stop when it is missing. How to read an answer in full stands in `docs/recall-lookups*.md` only. Read every value on the maker's own page and give the day in `checked`. After a change run `python scripts/build_brief_data.py`, which checks the file and writes it into the bundle and the tables of `docs/recall-lookups*.md`. A new profile of another maker needs a lookup there. Never put a chassis number into an address or a file.
- **Builder data:** after changing reviewed model entries, profiles, or brief workflows, also run `npm test`. A new entry or profile needs no text on the pages of the cars: their words are in `_data/car_texts.yml` and `_layouts/car.html`, and only the words around the list in the two README files in `cars/` are written by hand. The id of a profile is a public address (`cars/<id>.html` and links with `?vehicle=<id>`), so keep it. If a profile has to be renamed or removed, write under `former_ids` in `data/vehicle-profiles.yaml` where its old address leads; the builder stops when an id disappears without that. `version: hybrid` on a variant puts this word beside the code on the page, for codes that an entry names so. If an entry has several notices, `entry_windows` in `data/vehicle-profiles.yaml` lists the codes and years of each number, and `[]` for a notice without a row for that car; the bundle has them in `notice_windows`. A window that is too narrow hides a recall from the reader, so make it wider when in doubt. When someone enters the year after it, the brief prints its last year (“for cars built in 2008 or earlier”); without a window that is the last production year of the code. Add a regression case for each new model boundary or corrected behavior. A test about one notice starts with `const data = only('<entry>', …)` (`tests/brief.test.js`): it then sees only these entries, and the next notice for the same car does not break it.
