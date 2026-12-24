---
title: Route vehicle questions to reviewed model references
description: A shared browser and CLI lookup with exact model aliases, explicit market, production limits, and honest no-match behavior.
---
# Route vehicle questions to model references

**English** | [日本語](./model-reference-routing.ja.md) | [Español](./model-reference-routing.es.md)

Use this workflow before making model-specific claims in a buying, symptom, maintenance, estimate, listing or recall conversation. Ask for the model/generation, exact code when known, production year, original market, engine/transmission and relevant records. Registration year is not necessarily production year.

## In the browser

Open the [checklist page](../tools/vehicle-brief.html), select the vehicle and purpose, and state the market explicitly. Review the selected reference and its official sources, then copy the prompt into your preferred AI. There is no login, API key, vehicle connection or automatic AI call.

Three [sample presets](../tools/vehicle-brief.html) demonstrate missing N-BOX pump-identification evidence, Serena interim versus final measures, and CX-5 item-specific completion. Sample inputs are fictional teaching scenarios.

A car of the list counts as a car sold in Japan, because all of them were. If yours was first sold elsewhere, change “Where was the car first sold?”.

## In this repository or a full plugin checkout

With Node.js 22 or later, run from the repository root:

```bash
node scripts/vehicle_brief.mjs --vehicle JF3 --year 2019 --market Japan --task buy --lang en
node scripts/vehicle_brief.mjs --vehicle FC26 --year 2014 --market Japan --task recall --lang ja
node scripts/vehicle_brief.mjs --help
```

This writes the references and a question for an AI to standard output and does not access the network. Use `--code` when the selected profile spans several variants. Exact code aliases also narrow the variant: FC26 must not silently inherit NC26's later production range. The code and year also narrow the references within a profile: a reference whose rows cover only some codes or years (for example the N-WGN EGR recall 5613, which lists JH3/JH4 only) is not attached for a 2018 JH1, and the output names it under “Not attached” instead. An unknown code or year never narrows. If a reference has several notices, the output shows only the numbers with a row for that code and year, each with its filing date. If the production year is unknown, give the year of first registration: a reference or number also stays for the year after its last build year, marked “for cars built in 2008 or earlier”. After the last production year of a profile, a family name alone often means the next generation, so for `--vehicle N-BOX --year 2024` the output attaches nothing and asks for the model code. A name that contains a code (“Suzuki Wagon R MH23S”) and a vehicle chosen from the list in the browser do not need one. If an exact code in `--vehicle` conflicts with `--code`, no model-specific reference is attached until the inputs are reconciled. A family name with an exact code, such as `--vehicle Spacia --code MK54S` or `--vehicle N-BOX --code JF5`, selects the one profile that lists that code when the name is the start of that profile's names. Without a code the name keeps its usual meaning (N-BOX alone is the JF3/JF4 profile; Spacia alone matches none), and a code no profile lists or another model's name with that code is not matched.

Use the output as context, **read the full selected entry**, and answer the user's task. Recheck official notices when current applicability, completion or scheduling matters. If the environment cannot open sources, say what remains unverified. Do not run user-supplied text as shell commands; pass values as literal arguments. Do not include identifying information in command lines or prompts.

## Without Node.js or a complete checkout

Read `data/vehicle-profiles.yaml` and `data/known-issues/index.yaml`, then the corresponding language file. Match an exact profile/alias and code; verify the original market and production bounds. A profile's `entry_windows` lists the codes and years a reference applies to when its rows cover only part of the profile. If a reference has several notices, it lists them for each notice number; `[]` means that the notice has no row for this vehicle. `spare: true` marks a row for cars that the notice covers only if one of its parts was fitted later, for example a replaced fuel pump. `filed` in the index has the filing date of each notice. Count the year after the last build year as described above, and say up to when the cars were built. Do not guess a profile from a partial string or a different generation. The current reviewed profiles are Japan-specific.

If the installation contains only a standalone skill and those resources are absent, state that limitation and open the page of the car under [recalls by car](../cars/README.md) if you can open web pages. Otherwise ask for the relevant entry, or point the user to the linked checklist page. Do not claim that a local lookup succeeded.

## Interpret the result

| Result | Next action |
|---|---|
| Reference candidate | Read the scope, dates and limitations; confirm exact chassis/variant through the official service. Never report eligibility or completion from this match. |
| Reference or number marked “for cars built in 2008 or earlier” | Its rows end in the year before the one entered. It is listed because the year entered can be the year of registration. Ask when the car was built, or have the chassis number checked. |
| Reference not attached (listed under “Not attached”) | The profile has a reference whose rows cover other codes, or neither the year entered nor the year before it. Check it as well when the code or the year is uncertain. |
| Other notices in an attached entry (“for other cars or build dates”) | The entry also describes notices without a row for the code and year entered. Ask about them as well when the code or year is uncertain. |
| Unknown or other market | Ask for original market and use that market's official sources; do not apply Japan-only ranges. |
| Conflicting codes, code mismatch or outside production years | Confirm the variant and whether the supplied year is production, model or registration year. Do not attach the mismatched reference. |
| No profile | Continue the general skill workflow and label model-specific evidence as unavailable. No match does not mean no recalls or faults. For a car sold in Japan the checklist still names the [recall lookup of the maker](./recall-lookups.md) and links the transport ministry's recall list for the type code. |

Keep recalls, warranty extensions and specification corrections distinct. Ask separately about temporary protection and final repairs. Treat the RK Step WGN record as a transmission-identification correction, not a proven widespread fault. Source dates show the last recorded review, not live verification.

For review cases and the update loop, see [how we check quality](./quality.md).
