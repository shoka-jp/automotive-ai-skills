---
title: Weekly recall watch
description: How the repository reads new MLIT recall notices and re-checks reviewed sources automatically, and what is checked before any data changes.
---
# Weekly recall watch

**English** | [日本語](./recall-watch.ja.md) | [Español](./recall-watch.es.md)

Every Monday (09:17 JST) the [Recall watch workflow](https://github.com/shoka-jp/automotive-ai-skills/actions/workflows/recall-watch.yml) does the mechanical part of keeping model references current. It never edits entries, profiles or the checklist data. It opens GitHub issues labelled `recall-watch` for a maintainer to review.

## What it does

1. **Finds new MLIT notices.** It reads MLIT's yearly list of recall and improvement-measure notices and opens each new notice page from the last 14 days.
2. **Reads each notice table.** From the PDF list attached to each notice it extracts:
   - the notice number, filing date, part, reported defects, accidents and how the problem was found;
   - every listed vehicle row: type, name, chassis range, production period, count and note.

   Some PDFs hold more than one vehicle list, for example vehicles repaired under an earlier notice. For each list, it adds up the row counts and compares them with the total that list states. A mismatch is flagged as a misread. A list can lack production periods, for example for cars that got the part in a later repair; their years then count as unknown.

   The monthly list of small recalls has another layout, so only its text is read.
3. **Matches reviewed profiles.** Each listed code is compared with the profiles in `data/vehicle-profiles.yaml`, including whether the production period overlaps the profile years. If a profile has several year ranges for a code, overlapping one of them is enough. The row's maker, or else the filer, must be the profile's make, because some codes are used by more than one maker (Honda Fit GK3 and Subaru Impreza GK3). The text of the whole PDF is searched for the reviewed codes too, so a code is found even if its row was misread. Each notice number is compared with the `campaign_ids` in `data/known-issues/index.yaml`. Improvement measures (改善対策) have a numbering of their own, so their numbers get 改- in front, as in the index (改-711).
4. **Re-checks reviewed sources.** It reads every source URL of the source-reviewed entries and extracts their facts: dates, vehicle counts, defect counts, notice numbers and type codes. These are compared with `data/known-issues/source-facts.json`, so a page redesign does not raise an alert but a changed production date or count does. Index pages such as a manufacturer's recall top page are only checked for availability. Entries last verified more than a year ago are listed too.
5. **Opens the makers' recall lookups.** The checklist sends the reader there first, so a dead address in `_data/recall_lookups.yml` is reported like a changed source: the page is not found, or it no longer mentions recalls. The watch opens only the page and never searches for a car. A site that refuses scripts or is down for now is only named in the summary of the workflow run. A lookup marked as out of service is listed in the issue as soon as nobody has looked at it for 30 days, because a script cannot see that it works again.

## Issues it opens

| Situation | Result |
|---|---|
| A new notice lists a code of a reviewed profile, its period overlaps the profile years, and the notice number is not indexed | One issue per notice, with the extracted rows and a review checklist (up to 10 per run; any others are listed in the weekly digest) |
| A correction notice mentions a notice number that is already indexed | One issue per notice |
| A new notice names a code of a reviewed profile, but only for cars built in other or unknown years, and the notice number is not indexed | The “To decide” part at the top of the weekly digest comment, with the profile, the code, the years in the notice and the years in the profile. A maintainer decides whether to extend the profile, then ticks the box |
| The PDF of a new notice cannot be read | The “Not read” part of the digest, with the reason. A maintainer opens the PDF, looks for our cars, then ticks the box. Until then the next weekly runs read the notice again, as long as it is at most 14 days old |
| The rows of a new notice do not add up to the stated total, or it is the monthly list of small recalls, and its text names no reviewed code | The “Partly read” part of the digest, for information |
| Any other new notice | The same weekly digest comment, largest first, to help choose models to add. Notices whose number is already indexed come last, as already covered |
| A reviewed source changed or cannot be reached, has no stored facts yet, an entry is stale, or the address of a recall lookup is dead | A comment on the “Reviewed sources changed” issue, listing the facts that were added or removed |

A profile's years come from the recalls it already has. A recall for newer cars with the same model code is outside them at first, so read the “To decide” part of every digest. A notice whose box stays empty comes back there as one line in later digests (at most ten lines), until the box is ticked, the notice number is indexed or a profile covers the years. Only boxes in comments by the workflow or by people with write access count. The report in the summary of the workflow run has the same parts, without the repeated lines.

Notices already reported are recognised by a hidden marker in the issue or comment, so re-runs do not duplicate them. If a digest does not fit into one comment (a look back over many months), notices are left out from the end of the list. They get no marker, so running the workflow again with the same `since` date lists the next ones; the summary of the workflow run lists every notice. On pull requests that change the watcher, the workflow runs the same checks as a dry run and opens nothing.

## What is checked before data changes

The extracted rows are leads, not a source. Every change to the data is a pull request, and its author:

- opens the manufacturer's notice and compares codes, production dates, counts and conditions. Watch for equipment-only scope, partial chassis ranges, other makers' vehicles in the same notice, and later corrections;
- decides whether an existing entry changes, a profile gets more years, or a new entry and profile are needed, and adds boundary tests;
- writes the bilingual entry from the official wording, rebuilds the checklist data and runs the tests.

Part of this work is done with AI assistance, so the pull request says what was compared, how, and what was not checked. [Quality and limits](./quality.md) explains what this means when you use a reference.

## Running it yourself

```bash
pip install -r scripts/requirements-recall-watch.txt
python scripts/recall_watch.py scan --since 2026-11-01   # writes recall-watch-out/scan.md and scan.json
python scripts/recall_watch.py sources                    # compares sources with the stored facts
python scripts/recall_watch.py publish --repo OWNER/REPO --dry-run
```

After re-verifying a changed source, refresh the stored facts with `python scripts/recall_watch.py sources --write` and update `last_verified` in the index. Run the same command when you add a source-reviewed entry, so its sources are compared from then on. A source that cannot be read during `--write` keeps its stored facts. If you cannot run the command, the workflow run's summary lists the same data for new and changed sources under "Facts to store"; after verifying the sources, copy it into `data/known-issues/source-facts.json` in a pull request. For a dead recall lookup, read the maker's pages again, correct `_data/recall_lookups.yml` with the new date in `checked`, and run `python scripts/build_recall_lookups.py` and `python scripts/build_brief_data.py`. If a lookup is out of service, set `suspended`; the checklist then tells to call or to ask a dealer. To look further back, run the workflow manually with an earlier `since` date and a higher `limit`. Each notice takes a few seconds because requests are spaced out.

Tests run offline against real MLIT tables saved in `tests/fixtures/recall-watch/`: `python -m unittest discover -s tests -p "test_recall_watch.py"`.
