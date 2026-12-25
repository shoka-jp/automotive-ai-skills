# Checklist on the command line

[日本語](./vehicle-brief-cli.ja.md) | [Español](./vehicle-brief-cli.es.md) | [README](../README.md)

Use Node.js 22 or later from a copy of this repository. The CLI reads the bundled references without network calls, an AI service or an API key. It does not refresh source information, perform an inspection or check an individual vehicle's recall eligibility.

## Create a workshop checklist

```sh
node scripts/vehicle_brief.mjs --vehicle JF3 --market Japan --year 2019 --task buy --format checklist > checklist.txt
```

This writes the vehicle context, the questions for the visit and the applicable reference candidates to a text file. For a car sold in Japan, the [recall lookup of its maker](./recall-lookups.md) stands before the questions: it is the first thing to do, with the chassis number and not with this tool. The references start with one line for each recall or other notice to ask about, with its number and filing date. The newest comes first; if some are less serious, those come last. Each one then has its points to check, the date of the source check, a link to the full entry and the official sources. The full entry names the covered cars and build dates and describes the problem. The AI prompt includes those details; the checklist omits them and the instructions intended for an AI assistant. Questions are not completed inspections or safety findings. Review the saved text before sharing it.

With `--task symptom`, the text is for the owner of the car. Both formats begin with when not to drive, followed by the signs that can go with a recall of this car. Instead of the full references they have one line with a link for each notice, so the prompt is the same as the one that the page copies.

For Japanese output, add `--lang ja`. These are sample vehicle details; replace them with information you have confirmed. `--year` is the production year; if you do not know it, use the year of first registration. The checklist also considers the year before.

## Choose what to include

| Option | Behavior |
|---|---|
| `--format prompt` | Default. Generate the question for an AI with the full references, as the page saves it in a file. The question that the page copies is shorter, so that the message fits into a free AI app. |
| `--format checklist` | Generate a human-readable checklist. |
| `--omit-notes` | Replace the engine/mileage/history field and concern with `[Omitted for sharing]` in the selected output format. Takes no value. |
| `--code MK54S` | Supply the exact model code. With a family name such as `--vehicle Spacia` or `--vehicle N-BOX`, it selects the one profile that lists that code. Optional. |
| `--market Japan` / `other` / `unknown` | Say where the car was first sold. Without it, a car of the list counts as sold in Japan, because all of them were; the CLI then says so on standard error. Any other car stays `unknown`. |
| `--context "..."` | Supply known engine, mileage and history details. Optional; text on several lines is quoted like the concern. |
| `--concern "..."` | Supply the question or concern. Optional; treated as quoted data. |
| `--lang en` / `--lang ja` | Choose the output language; English is the default. |
| `--help` | List vehicle presets, goals and options. |

The vehicle, model code, production year and market remain when `--omit-notes` is used. It is not an anonymizer. Do not enter VINs, names or contact details in command arguments; your shell may retain them. The flag applies to either CLI format. The browser's omission checkbox applies only to its checklist.

```sh
node scripts/vehicle_brief.mjs --vehicle JF3 --market Japan --year 2019 --lang ja --format checklist --omit-notes > checklist-ja.txt
```

Existing calls without `--format` still produce an AI prompt. Invalid formats, missing values, repeated options and invalid years fail with exit code 2 and no generated output. A shell's `>` redirection can create or truncate the destination file before a command fails, so use a new filename and check the exit code.

## Keep uncertainty visible

Add `--market other` if the car was first sold outside Japan: a car of the list otherwise counts as a car sold in Japan. `other` and `unknown` retain the general questions without attaching Japan-only references. If a typed name or code has no match but can mean a car of the list, such as `--vehicle "Honda N-BOX 2019"`, the output names that car first, with its build years and a link to its recalls, and leaves the choice to you. Model codes and production-year boundaries use the same selector as the browser. A matching reference does not establish a defect, recall eligibility, repair completion or safety; an unmatched vehicle is not cleared of problems. See [reference routing](./model-reference-routing.md) and [quality and limits](./quality.md).
