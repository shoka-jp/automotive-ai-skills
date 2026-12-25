# <Make> <Engine/Platform> — <Issue name>

<!-- One issue per file. File name: <make>-<platform-or-model>-<issue>.md -->
<!-- The title of a recall or another notice ends with what can happen, as the notice puts it: "… — alternator pulley recall (engine may stop)". It is what people see in search results. -->

## The issue

<2–4 sentences. The first one stands right below the title and says what can happen to the driver, like “The engine can stall while driving.” It must make sense without the scope below. Then: what fails and why.>

## Scope

- **Vehicles:** <models and generations affected; a recall or similar notice with its number and filing date, like “recall 3765 (filed 2016-03-03)”>
- **Engines/components:** <engine codes, transmission codes, part families>
- **Production window:** <years or VIN/production ranges, as precisely as known>
- **Markets:** <regions where this applies, if known to differ>

## Symptoms an owner can detect

- <observable symptom 1 — what you hear/see/measure, and under what conditions>
- <observable symptom 2>
- <what a scan tool or inspection shows, if applicable>
- <recall or another notice: which signs it names, each warning light by its name, or that it names none; and what to do now, with your own advice marked as such: first of all to stop in a safe place, if the car can stop, burn or brake badly. A reviewed entry has the same in a few words under `signs` in index.yaml, for the page of the car>

## Severity

<One of: **Critical** (catastrophic/safety consequence), **Major** (expensive but contained), **Annoyance** (cheap or cosmetic) — plus one sentence of justification.>

## Frequency (honest assessment)

<State the supported frequency or explicitly say it is unknown. Recall population is not a failure count; production scope is not a failure rate.>

## Fix and cost

- **Repair:** <what the proper fix is; note preventive options>
- **Typical cost:** <supported range with currency, region, and date, or state that a quote is needed; distinguish recall/warranty eligibility from retail costs>

## Buyer checklist

- <the first step: what to do first, and what the answer means. For a recall in Japan, begin like the other entries, “Enter the chassis number in <Maker>'s recall lookup and look for recall <number>.”, and not with “First,”. The page of a car shows only this point of each entry, without the sentences that are the same for every recall (the lookup, what "実施済" (done) means, “The repair is free.”). So what is special about this recall, such as build dates or an interim step that can be shown as done, needs sentences of its own that make sense without them. The checklist tool shows them too, below the line of each notice, so keep them to the one thing that a buyer must know or do, in about 180 characters (90 in Japanese), and give the rest in the second point. `npm test` checks this for reviewed entries>
- <what to check/ask before purchasing an affected vehicle; each point must make sense without the sections above, because readers also get the points on their own>
- <recall or improvement measure in Japan: how to tell a finished repair. The maker's lookup, which shows repairs since 2026-04-01 as "実施済" (done); the mark that the maker put on the car before, with its place (桁 counts letters too) and the marks of other recalls next to it; and for a recall filed before November 2020 the recall sticker with the number. `npm test` checks this for reviewed entries>

## Sources

<Prefer manufacturer/regulator URLs, notice numbers, and verification date. Distinguish recalls, warranty extensions, specifications, and anecdotal reports. Preserve exact production/market limits and corrections. No copyrighted text.>
