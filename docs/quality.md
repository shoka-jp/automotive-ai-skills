---
title: How Automotive AI Skills improves with evidence
description: What we test in the checklists, what remains unmeasured, and how model requests and documented findings improve the knowledge base.
---
# How we check quality

**English** | [日本語](./quality.ja.md) | [Español](./quality.es.md)

The [checklist page](../tools/vehicle-brief.html) puts together questions and references. It does not run an AI model, diagnose a car, or query an official recall database. Our goal is to make the next conversation more specific and easier to verify.

## What is checked automatically

- Exact vehicle aliases, model-code differences, production-year bounds and original-market scope. A match is always a **reference candidate**, never proof of eligibility or completion.
- Recall versus improvement-measure versus service-campaign versus warranty-extension versus specification/correction labels; source dates older than 180 days get a recheck notice. A fresh date still does not replace current official lookup.
- Browser/CLI output, bilingual workflows, and preset links that exclude personal notes, history, year and model code.
- A first visit on a phone: a listed car gets its recalls without further questions, a name typed freely leads to the car in the list, the button on the page of a car opens the finished checklist, and each message stands on the screen without covering a button.
- One line for each reference, with its advice always visible: the line opens what to check in place, by touch and by keyboard, and “Close” or the browser's back button returns to the line. A link from another page opens its card, and the copied, saved and printed checklists have the full text whatever is open.
- The length of the question for an AI: for every listed car, code and build year, the copied one has at most 12,000 characters in English and 8,000 in Japanese. The numbers, filing dates, links, rules and the first point to check of every reference are always in it; for “Explain a symptom”, the signs stand there instead of the points.
- Purpose-specific questions for all six goals, including vehicles without model references. The copy/print checklist does not require an AI service. Its references start with one line for each recall or other notice to ask about, with the numbers that can apply to the code and year entered and their filing dates; then come the points to check, the date of the source check, a link to the full entry and the official sources. The AI prompt also has the scope and the problem.
- The goal “Explain a symptom”, which is for the owner of a car. Its texts begin with when not to drive, in the words of the [symptom card](../tools/symptom-card.html). Then come the signs that can go with a recall of this car, for the code and year entered: what to do now, which notice, that a sign is no proof, and that no sign is no all-clear. They have the data and the words of the page of the car. No sentence speaks to a buyer, and each notice has one line with its link instead of its points and its text.
- For every car sold in Japan, the [recall lookup of its maker](./recall-lookups.md) stands first, with what its answer means. Every vehicle profile must have one. Its address and words come from one data file, whose values were read on the makers' pages.
- One page for each reviewed car in English and Japanese, made from the same data as the checklist. The checks compare its notices, dates, codes, build years, official links and the maker's recall lookup with the checklist, follow its button to a checklist with the same references, and make sure that the lists and the entries lead there.
- The warning lights and other signs on these pages, with what to do now. A light, a word or a step such as “switch off” must stand in the entry in both languages, and a light that the entry names must not be missing. The check compares words, not meanings.
- Real-browser operation in English and Japanese: samples, clipboard and manual-copy fallback, separate checklist and AI-prompt downloads, field changes, source exclusions, clearing, a page that is loaded again, a script that does not arrive, paper, contrast, and overflow on a phone, also at 200 % zoom.
- A generated data bundle that must match the reviewed source files, plus existing repository, site metadata and link checks. The filing date of every notice number must stand in the entry's English and Japanese text and must not contradict the facts stored from its sources. Every reviewed recall and improvement measure must say in both languages how to tell a finished repair from an open one: in the maker's lookup, by the mark that the maker used until March 2026 and, for older recalls, by the recall sticker with the number.
- The [explanations of trouble codes](../tools/trouble-codes.html): each code stands in one group only, no group has a code whose meaning differs by maker, both languages have every part, no text names a price or says that it is safe to drive on, and whatever can go with a danger says first to stop and to call. What the checks cannot see is whether an explanation is right: an AI wrote them, another one checked them, and no mechanic has.
- Every week, a [recall watch](./recall-watch.md) reads new MLIT notices and re-reads the reviewed sources. It opens an issue when a notice lists a reviewed model code for production years that the profile covers, or when a source's dates or counts change. A reviewed code with other production years is put at the top of a weekly digest for a decision. It does not edit data; every lead is compared with the official notice before an entry changes.

Run the same local checks with Python + PyYAML and Node.js 22 or later:

```bash
python scripts/build_brief_data.py --check
python scripts/validate_repo.py
npm test
```

Browser checks use a real Jekyll build in [CI](https://github.com/shoka-jp/automotive-ai-skills/actions/workflows/ci.yml). Screenshots are attached to the run. The dependency-free checklist page itself does not require Node.js or Python in a visitor's browser.

## What these checks do not prove

Passing software tests is **not diagnostic accuracy**, an AI benchmark score, or a safety validation. The downstream AI, its version, and the user's vehicle evidence vary. [Answer review cases](../evals/answer-cases.yaml) specify questions, required distinctions and unacceptable claims for reviewing actual AI outputs. They are authored scenarios, not confirmed real-world repairs; no model accuracy percentage is claimed.

Which skill an AI app opens is tried by hand, because it takes the AI models themselves. In December 2026 two Claude models, Sonnet and Haiku, saw only the names and descriptions of the 20 skills and chose one, or none, for each of [60 short messages](../evals/skill-choice.yaml) in Japanese, English and Spanish, four times each. 474 of 480 choices fitted. With nothing but the title of each skill it was 240 of 240, so the names were enough here, and **this test cannot tell a good description from a poor one**. It does show when a new skill takes messages from another one. This is no accuracy figure: an AI wrote the messages and the key, many of them hard on purpose, and each model decided about all 60 at once, outside an app. It says nothing about the answers that follow, about other AIs, or about an app with many other skills.

The full library has 75 entries. The checklists initially draw on **66 source-reviewed entries through 36 Japan-market vehicle profiles**. Older community entries remain readable in the [full database](../data/known-issues/) but are not automatically injected until their sources and scope are reviewed. Other vehicles can use the general workflows without model-specific references.

## Who checks the references

Each source-reviewed entry is compared with the official notices it links to before it is published: codes, production dates, counts and conditions. Much of this work, including recent entries and their checks, is done with AI assistance on behalf of the maintainer, who is responsible for what is published. "Source-reviewed" does not mean that a mechanic or the manufacturer has confirmed the entry.

Mistakes are possible. Every entry links its sources and gives the date they were checked. Open the official notice before you rely on a code, a date or a count, and [report anything that differs](https://github.com/shoka-jp/automotive-ai-skills/issues/new?template=inaccuracy-report.yml).

## How a finding becomes an improvement

1. Submit a [vehicle request](https://github.com/shoka-jp/automotive-ai-skills/issues/new?template=vehicle-request.yml) or a [documented finding](https://github.com/shoka-jp/automotive-ai-skills/issues/new?template=verified-finding.yml). Remove identifying details and separate observation, diagnosis, repair and outcome.
2. A maintainer verifies public sources, original market, exact variant and dates. A report stays unverified until reviewed; one case does not establish a failure rate.
3. Update both language entries and the structured index. Add a profile in `data/vehicle-profiles.yaml` only when evidence supports it. The tables of entries and the numbers on this page, the only one that quotes them, are not written by hand: `python scripts/build_brief_data.py` makes them in every language.
4. Add a regression case for the mistake or boundary. Rebuild with `python scripts/build_brief_data.py` and review the actual checklist.
5. Merge after checks and document the change. Recheck outdated sources before extending coverage.

Data stays in the user's page while drafting. It is not sent to this project or stored in browser storage. Of a finished checklist, only the car, the goal, the country, the code and the year stay with the open tab, so that it is there again when the page is reloaded. Sharing an issue or pasting a question into an AI is a separate user action and can make its contents available to that service.

## What to build next

- More source-reviewed model profiles, prioritized by concrete requests and available evidence.
- More variant boundaries and answer-review cases for mistakes found in use.
- Measured downstream-answer evaluations, with the model/version, prompts, rubric and failures published together before claiming improvement.

If this helps you prepare a viewing or workshop conversation, [star the project](https://github.com/shoka-jp/automotive-ai-skills) to find it again. Star saves the project; use GitHub's Watch controls separately if you want notifications. [GitHub explains stars here](https://docs.github.com/en/get-started/exploring-projects-on-github/saving-repositories-with-stars).
