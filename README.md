<img src="./assets/automotive-ai-skills-logo.svg" alt="Automotive AI Skills logo" width="96" align="right">

# 🚗 Automotive AI Skills

A warning light, a trouble code, an estimate, a used car: see what to check and what to ask before you pay. You also get a question to paste into ChatGPT, Claude or another AI. **Free, no account.**

**A red warning light?** [What to do now](./docs/car-stopped.md#a-red-warning-light)<br>**Broke down in Japan?** [Whom to call](./docs/car-stopped.md)<br>**Does not start?** [Check for one minute](./docs/car-does-not-start.md)<br>**A flat tire?** [What to do first](./docs/flat-tire.md)

<div class="cta-row">
<a class="btn btn-primary" href="https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html">Make a checklist&nbsp;→</a>
<a class="btn btn-ghost" href="https://shoka-jp.github.io/automotive-ai-skills/cars/">See recalls by car (Japan)&nbsp;→</a>
</div>

**English** | [日本語](./README.ja.md) | [Español](./README.es.md)

## What brings you here?

- [**My car broke down in Japan, has a flat tire, does not start, or shows a red warning light**](./docs/car-stopped.md)<br>Stop in a safe place first, also with a flashing light, smoke or failing brakes. Whom to call, and what to ask before anybody comes.
- [**An orange or yellow warning light, a noise, or something feels wrong**](https://shoka-jp.github.io/automotive-ai-skills/tools/symptom-card.html)<br>Tap what you know, and get a card in Japanese to show at a workshop in Japan.
- [**I was told a trouble code, such as P0420**](https://shoka-jp.github.io/automotive-ai-skills/tools/trouble-codes.html)<br>Type it in: what the car noticed, what to check before you spend money, and what to ask the workshop.
- [**I want to see the trouble codes**](https://shoka-jp.github.io/automotive-ai-skills/tools/obd2-reader.html)<br>A practice car works at once in your browser. Your own needs an adapter, and an iPhone cannot read it; that is still an experiment.
- [**Is there a recall on my car?**](./docs/recall-lookups.md)<br>Sold in Japan: type the chassis number into the page of its maker.
- [**My car came from Japan, and I live abroad**](./docs/car-from-japan-abroad.md)<br>How to check its recalls from your country.
- [**I have an estimate for a repair or the inspection (shaken) in Japan**](./docs/before-you-say-yes.md)<br>Six questions in Japanese to show before you say yes.
- [**I want to buy a used car**](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html?task=buy)<br>What to ask the seller, and what to look at.
- [**I am about to sign for a car, or to sell mine to a dealer**](./docs/before-you-sign.md)<br>What to get in writing first, and whom to call if there is trouble afterwards.
- [**I want to ask an AI**](#skills)<br>20 skills to paste into ChatGPT, Claude or another AI.

**Outside Japan?** A smog check soon? [What has to be finished before it](https://shoka-jp.github.io/automotive-ai-skills/tools/trouble-codes.html#inspection). The [trouble codes](https://shoka-jp.github.io/automotive-ai-skills/tools/trouble-codes.html), [reading your own car](https://shoka-jp.github.io/automotive-ai-skills/tools/obd2-reader.html), the [checklist for a used car](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html?task=buy) and the [skills](#skills) work for cars everywhere. The recalls here are those of cars sold in Japan. For a car sold in the US, enter the VIN in the [lookup of its authority](https://www.nhtsa.gov/recalls).

This is also an open-source collection of **AI skills for automotive diagnostics, maintenance, repair, customization, and vehicle ownership** — for beginners and experienced mechanics alike. [Choose one of the 20 skills](#skills) or [install them](#installation) in Claude, Codex, Cursor, Copilot or Gemini CLI.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/shoka-jp/automotive-ai-skills/blob/main/LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg)](./CODE_OF_CONDUCT.md)
[![CI](https://github.com/shoka-jp/automotive-ai-skills/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/shoka-jp/automotive-ai-skills/actions/workflows/ci.yml)
[![Maintenance](https://img.shields.io/badge/Maintained%3F-yes-green.svg)](https://github.com/shoka-jp/automotive-ai-skills/graphs/commit-activity)

📖 **Browse as a website:** [shoka-jp.github.io/automotive-ai-skills](https://shoka-jp.github.io/automotive-ai-skills/)

## Make a checklist for your car

1. Choose a car and a goal: buying, symptoms, recall records, maintenance, estimates or selling.
2. Read the questions to ask and the references that fit the car. Its model code and production year narrow them down.
3. Copy or print the checklist and take it to the viewing or the workshop. To ask an AI, copy the question and paste it into ChatGPT, Claude or another AI.

Examples: [checklist for an N-BOX](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html?vehicle=nbox&task=buy&market=Japan) · [recalls of the N-BOX](https://shoka-jp.github.io/automotive-ai-skills/cars/nbox.html) · [日本語](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.ja.html)

[![Make a checklist in four steps: choose the car, see its recalls, get the questions to ask, take it along or ask an AI](./assets/vehicle-brief-overview.svg)](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html)

**No adapter needed.** Inputs are not sent, and what you write is not saved automatically. Of a finished checklist, the car, the goal, the country, the code and the year stay in the open tab, so that it is there again when the page is reloaded. Choosing Save creates a file on your device. Shared links contain only the preset vehicle, the goal and, for a car sold in Japan, the market. The checklist page itself does not run an AI diagnosis or an official eligibility lookup.

For a growing set of common used cars of the Japanese market it attaches entries on recalls and other official notices, checked against the pages of the makers and the transport ministry; [Recalls by car](https://shoka-jp.github.io/automotive-ai-skills/cars/) has one page for each of them. Every other vehicle gets the general checklist. For any car sold in Japan, the checklist starts with the [recall lookup of its maker](./docs/recall-lookups.md) and also links the official recall list. [Quality and limits](./docs/quality.md) · [Request a vehicle](https://github.com/shoka-jp/automotive-ai-skills/issues/new?template=vehicle-request.yml)

If this helps your next viewing or workshop visit, **Star** the repository to find it again and support its development. Documented findings and corrections are welcome.

## Overview

Large language models are genuinely useful in the garage — but only when prompted with structure, context, and awareness of their limits. This repository packages that structure as **skills**: curated prompt frameworks, workflows, and guardrails that turn a general-purpose AI assistant into a focused automotive helper.

Each skill defines:

- **What it can do** (capabilities, with honest limitations)
- **How to use it** (recommended workflow and context to provide)
- **Ready-to-use example prompts** you can copy and adapt

The skills are **platform-agnostic**: they work with Claude, ChatGPT, local models, or any capable AI assistant. Make a checklist in the browser or copy a skill directly; no code is required for either. Looking at other automotive skill sets too? See [how this one differs](./docs/alternatives.md).

## Features

- 🔧 **20 focused skills** covering diagnostics, repair, maintenance, buying, customization, EVs, diesels, classics, fleets, tires, trucks, bodywork, towing, car audio, motorcycles, service intake, estimates, listings, and recalls
- 📋 **Structured workflows** that gather the right vehicle context before advising
- ⚠️ **Safety-first design** — every skill states its limitations and defers safety-critical work appropriately
- 🧩 **Composable** — skills hand off to each other (troubleshoot → diagnose → repair → maintain)
- 🌍 **Platform-agnostic** — usable with any capable AI assistant, no installation required
- 📖 **Beginner-friendly and expert-useful** — workflows scale from first oil change to head gasket jobs
- 🤝 **Contribution-ready** — clear authoring guide and templates for new skills

## Skills

| Skill | What it does |
|---|---|
| 🔧 [Mechanic Assistant](./skills/mechanic-assistant/) | Repair procedures, torque specs, tools, and system explanations |
| 🔌 [OBD-II Diagnostic Assistant](./skills/obd2-diagnostic-assistant/) | Interprets trouble codes, freeze frame, and live sensor data |
| 📅 [Vehicle Maintenance Planner](./skills/vehicle-maintenance-planner/) | Personalized preventive maintenance schedules and budgets |
| 🔍 [Used Car Inspector](./skills/used-car-inspector/) | Pre-purchase checklists, red flags, and negotiation support |
| 🩺 [Vehicle Troubleshooting](./skills/vehicle-troubleshooting/) | Symptom-first diagnosis: noises, leaks, vibrations, warning lights |
| 🏁 [Vehicle Customization Advisor](./skills/vehicle-customization-advisor/) | Modification planning, fitment math, build order, legality flags |
| ⚡ [EV Assistant](./skills/ev-assistant/) | Charging strategy, battery health, range, EV-specific maintenance |
| 🏍️ [Motorcycle Mechanic](./skills/motorcycle-mechanic/) | Two-wheeled maintenance, carbs and EFI, valves, suspension setup |
| 🛢️ [Diesel Specialist](./skills/diesel-specialist/) | Common rail, DPF/EGR/SCR aftertreatment, glow plugs, turbos |
| 🕰️ [Classic Car Restorer](./skills/classic-car-restorer/) | Points ignition, carburetors, rust assessment, parts sourcing |
| 🚛 [Fleet Manager](./skills/fleet-manager/) | Multi-vehicle scheduling, cost tracking, downtime planning |
| 🛞 [Tire & Wheel Advisor](./skills/tire-wheel-advisor/) | Flat tires, sizing math, fitment, seasonal strategy, wear diagnosis, TPMS |
| 🚚 [Commercial Vehicle & Truck Assistant](./skills/commercial-vehicle-assistant/) | Air brakes, pre-trip inspections, load securing, weight awareness |
| 🎨 [Body & Paint Assistant](./skills/body-paint-assistant/) | Dent/scratch assessment, repair paths, paint matching, DIY limits |
| 🪝 [Towing & Trailer Advisor](./skills/towing-trailer-advisor/) | Hitches, tongue weight, trailer wiring and brakes, sway prevention |
| 🔊 [Car Audio & Electronics Assistant](./skills/car-audio-electronics/) | Head units, amps, dash cams, 12V wiring discipline, CAN-bus limits |
| 📝 [Service Intake Assistant](./skills/service-intake-assistant/) | Turn customer symptoms into an evidence-labeled intake note, focused follow-up questions, and a technician handoff. |
| 🧾 [Repair Estimate Reviewer](./skills/repair-estimate-reviewer/) | Compare repair estimates by scope, diagnostic evidence, parts, labor, arithmetic, and questions to resolve before authorization. |
| 🏷️ [Used Car Listing Assistant](./skills/used-car-listing-assistant/) | Draft used-vehicle listings from documented specifications, condition disclosures, and an explicit price breakdown without unsupported claims. |
| 📣 [Vehicle Recall Checker](./skills/vehicle-recall-checker/) | Guide official recall lookups, separate model-level notices from vehicle applicability, and document completion evidence or unknown status. |

Not sure which one? See the ["Which skill do I need?" guide](./skills/README.md#which-skill-do-i-need).

🇯🇵 **All skills are also available in Japanese** — open the `README.ja.md` in each skill folder, or start from the [Japanese README](./README.ja.md). Japan-specific guides (shaken inspection checklist, market notes) live in [`docs/ja/`](./docs/ja/).

See what a car records: [read a practice car in your browser](https://shoka-jp.github.io/automotive-ai-skills/tools/obd2-reader.html) — no installation, account or vehicle. One button copies the report with a question for your AI. With an adapter, the page reads your own car, too, in Chrome or Edge on a computer or in Chrome on Android; that is an experiment. [Run the MCP demo yourself](./docs/try-obd2-mcp.md) for commands, captured output and limitations.

## Installation

No installation is required to read and use the skills — browse [`skills/`](./skills/) or the [website](https://shoka-jp.github.io/automotive-ai-skills/). For deeper integration:

### Claude Code (plugin — recommended)

Inside Claude Code (2.1.275 or later, with Git installed):

```text
/plugin install automotive-ai-skills --marketplace shoka-jp/automotive-ai-skills
```

With an older version, run `/plugin marketplace add shoka-jp/automotive-ai-skills` and then `/plugin install automotive-ai-skills@automotive-ai-skills`.

All 20 skills install as native skills (`SKILL.md` in each skill folder) and trigger automatically when you ask automotive questions. They send nothing themselves: they are text and data on cars, and their look-up script works offline. What you write goes to Claude, as in any chat.

### Claude app (claude.ai and Claude Desktop)

**All 20 skills in one step,** on the web or in the desktop app:

1. Open **Plugins** in the sidebar (in the app's new look, under **Explore**) or go to [claude.ai/plugins](https://claude.ai/plugins), then choose **Add → Add marketplace**.
2. Enter `shoka-jp/automotive-ai-skills` (or the full address, `https://github.com/shoka-jp/automotive-ai-skills`), and add the plugin **automotive-ai-skills**.
3. Ask a question about a car. Claude uses the skill that fits, in chats on your phone, too. You can also type `/` and pick one.

These steps follow what Anthropic had written about [the new Plugins page](https://claude.com/changelog/plugins-page-on-enterprise-plans) by December 2026; we have not tried them in the app yet. If something looks different, please [tell us](https://github.com/shoka-jp/automotive-ai-skills/issues/new/choose). On Team and Enterprise plans, usually only an owner of the organization can add a marketplace. Skills need code execution to be turned on (**Settings → Capabilities**).

**Or only the skills you want:** each [release](https://github.com/shoka-jp/automotive-ai-skills/releases/latest) from v1.6.0 has one ZIP per skill (for example `obd2-diagnostic-assistant.zip`), with its instructions and its English, Japanese and Spanish guides. Download it and choose **Plugins → Add → Upload plugin**. If your sidebar still says **Customize**, it is **Customize → Skills**.

Three to start with: `vehicle-troubleshooting` (something is wrong), `repair-estimate-reviewer` (you have an estimate) and `vehicle-recall-checker` (is there a recall?). For buying a used car, add `used-car-inspector`; for a warning light or a code, `obd2-diagnostic-assistant`.

To build every ZIP yourself: `python scripts/package_skills.py` (Python 3 with PyYAML) writes them to `dist/claude-ai/`. The packaged `SKILL.md` has a description of at most 200 characters: the shorter `claude_ai_description` from `skill.yaml` where needed.

### Codex, Cursor, GitHub Copilot, Gemini CLI and other agents

The skills follow the open [Agent Skills](https://agentskills.io) format, so most coding agents can load them. One command installs them for the agents on your computer (Node.js 22.20 or later):

```bash
npx skills add shoka-jp/automotive-ai-skills
```

The [skills CLI](https://github.com/vercel-labs/skills) asks which agents and skills to install; add `-g` to install for your user instead of the current project, or `--skill obd2-diagnostic-assistant` for a single skill. Each skill folder is self-contained (its `SKILL.md` and READMEs), so it also works on its own. The CLI is a separate project and collects anonymous usage data; set `DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1` to turn that off ([what it collects](https://github.com/vercel-labs/skills/blob/main/docs/troubleshooting.md#telemetry)).

- **OpenAI Codex:** the command above (`-a codex`), or copy skill folders to `~/.agents/skills/`. Running `codex` inside a clone also picks up `AGENTS.md`. See the [Codex guide](./integrations/codex.md).
- **Gemini CLI:** `gemini skills install https://github.com/shoka-jp/automotive-ai-skills.git --path skills`

### Read your actual car: obd2-mcp 🔌

These skills are the *knowledge* layer. The companion [**obd2-mcp**](https://github.com/shoka-jp/obd2-mcp) MCP server is the *tool* layer — it lets the AI read real trouble codes, live data, and freeze frames from your car through a cheap ELM327 adapter (a mock vehicle is included, so no hardware is needed to try it):

**Claude Desktop:** download the `.mcpb` file from the [latest obd2-mcp release](https://github.com/shoka-jp/obd2-mcp/releases/latest) and open it. **Claude Code:** type `/plugin install obd2-mcp --marketplace shoka-jp/obd2-mcp` (Claude Code 2.1.275 or later, with Git and Node.js 22 or 24). **Other MCP clients:** [choose how to start](https://github.com/shoka-jp/obd2-mcp#choose-how-to-start) — register the release package with `npx` (no Git) or build from source. Its `check_engine_light` guided prompt pairs well with the [OBD-II Diagnostic Assistant](./skills/obd2-diagnostic-assistant/), and its `used_car_check` prompt with the [Used Car Inspector](./skills/used-car-inspector/) ([walkthrough](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/used-car-check.md)).

**With a real car:** plug in the adapter, turn the ignition on and ask Claude to connect; no port name is needed. Check [which kind to buy](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/adapters.md) first: Bluetooth LE-only models, often sold for iPhone, work neither with the Claude Desktop extension nor with the Claude Code plugin.

### Checklist on the command line

With Node.js 22 or later and this repository, one command makes the same checklist offline:

```sh
node scripts/vehicle_brief.mjs --vehicle JF3 --market Japan --year 2019 --format checklist --omit-notes > checklist.txt
```

`--omit-notes` replaces history and concern with explicit omission markers; vehicle details remain. The default output is still an AI prompt. [CLI options and examples](./docs/vehicle-brief-cli.md).

### Everything else

```bash
git clone https://github.com/shoka-jp/automotive-ai-skills.git
```

- **Claude Projects / Custom GPTs:** paste a skill's README into the project instructions or system prompt — see the [Claude Project template](./integrations/claude-project-template.md).
- **API applications / agent frameworks:** use each skill's `skill.yaml` for routing metadata and the README as the knowledge payload.

## Usage

1. **Pick a skill** that matches your situation (see the table above).
2. **Read its Recommended Workflow** — each skill tells you what context to gather (vehicle details, symptoms, measurements).
3. **Copy an example prompt** and adapt it with your vehicle's details.
4. **Work iteratively.** Report findings back; the workflows are designed as conversations, not one-shot questions.
5. **Respect the limitations section.** Verify safety-critical specs against factory documentation, and defer high-risk work to professionals.

### Quick example

> **You:** My 2015 Honda Civic shows code P0420. Does this always mean the catalytic converter is bad? What should I test before replacing it?
>
> **Assistant:** Not necessarily — P0420 means the catalyst *efficiency test* failed, and the converter is only one possible cause. Before spending $1,000+ on a converter, check: (1) the downstream O2 sensor's response, (2) exhaust leaks ahead of the sensor, (3) stored misfire or fuel-trim codes, because these faults distort the readings... *(continues with a test sequence)*

More in [`examples/`](./examples/).

## Repository Structure

```text
automotive-ai-skills/
├── README.md                 # This file
├── README.ja.md              # Japanese translation
├── LICENSE                   # MIT
├── CONTRIBUTING.md           # How to contribute
├── CODE_OF_CONDUCT.md        # Contributor Covenant v2.1
├── CHANGELOG.md              # Version history
├── SECURITY.md               # Security policy
├── docs/
│   ├── getting-started.md    # New-user walkthrough
│   ├── skill-authoring-guide.md  # How to write a new skill
│   ├── safety-disclaimer.md  # Full safety and liability notes
│   ├── faq.md                # Frequently asked questions
│   └── ja/                   # Japan-specific guides (shaken checklist, market notes)
├── data/
│   └── known-issues/         # Community model-specific known-issue entries
├── cars/                     # One page per car, generated from data/ (see AGENTS.md)
├── examples/                 # Full example conversations (EN + JA)
│   ├── README.md
│   ├── obd2-p0420-diagnosis.md       (+ .ja.md)
│   ├── used-car-inspection.md        (+ .ja.md)
│   └── maintenance-catchup-plan.md   (+ .ja.md)
├── integrations/             # Claude Project template, combined system prompt
└── skills/                   # 20 skills; each folder has README.md,
    ├── README.md             #   README.ja.md, SKILL.md, and skill.yaml
    ├── mechanic-assistant/
    ├── obd2-diagnostic-assistant/
    ├── vehicle-maintenance-planner/
    ├── used-car-inspector/
    ├── vehicle-troubleshooting/
    ├── vehicle-customization-advisor/
    ├── ev-assistant/
    ├── motorcycle-mechanic/
    ├── diesel-specialist/
    ├── classic-car-restorer/
    ├── fleet-manager/
    ├── tire-wheel-advisor/
    ├── commercial-vehicle-assistant/
    ├── body-paint-assistant/
    ├── towing-trailer-advisor/
    ├── car-audio-electronics/
    ├── service-intake-assistant/
    ├── repair-estimate-reviewer/
    ├── used-car-listing-assistant/
    └── vehicle-recall-checker/
```

## Example Conversations

Full annotated conversations live in [`examples/`](./examples/):

- [Diagnosing a P0420 without wasting money](./examples/obd2-p0420-diagnosis.md)
- [Inspecting a used car end-to-end](./examples/used-car-inspection.md)
- [Building a catch-up maintenance plan](./examples/maintenance-catchup-plan.md)
- [Updating an intake for an intermittent concern](./examples/service-intake-intermittent.md)
- [Comparing repair scope and a diagnostic credit](./examples/repair-estimate-scope-credit.md)
- [Revising a listing when evidence changes](./examples/used-car-listing-evidence.md)

## Roadmap

- [x] **Diesel Specialist** skill (common rail, DPF/EGR/SCR systems, glow plugs)
- [x] **Classic Car Restorer** skill (points ignition, carburetors, rust assessment, parts sourcing)
- [x] **Fleet Manager** skill (multi-vehicle scheduling, cost tracking, downtime planning)
- [x] **Tire & Wheel Advisor** skill (deeper sizing, seasonal strategy, TPMS)
- [x] Translated skill content — Japanese versions of all 20 skills (`README.ja.md` in each skill folder)
- [x] Structured skill definitions (`skill.yaml` per skill) for direct agent-framework consumption
- [x] Japanese translations of example conversations
- [x] Community known-issue database — structure, template, and first entry in [`data/known-issues/`](./data/known-issues/); **entries wanted!**
- [x] Example integrations: Claude Project template and combined system prompt in [`integrations/`](./integrations/)
- [x] Commercial Vehicle & Truck Assistant skill (air brakes, pre-trip inspection, load securing)
- [x] Body & Paint Assistant skill (dent assessment, paint matching, DIY correction limits)
- [x] Known-issues coverage expanded — BMW, Toyota, Subaru, Honda, Nissan, Mazda, Mitsubishi, Suzuki, and Daihatsu, all bilingual — and growing; **community entries wanted, ongoing**
- [x] Additional languages started — Spanish README ([README.es.md](./README.es.md)); skill-content translations community-driven
- [x] Towing & Trailer Advisor skill (hitches, tongue weight, wiring, sway)
- [x] Car Audio & Electronics Assistant skill (head units, 12V discipline, CAN awareness)
- [x] Spanish skill translations started — all 20 skills now available; corrections welcome from contributors
- [x] Structured known-issues data format — [`data/known-issues/index.yaml`](./data/known-issues/index.yaml)
- [x] Complete Spanish coverage of all skills
- [ ] Motorhome/RV habitation systems skill (water, gas, leisure batteries, solar)
- [ ] Welding & fabrication basics skill (safety-first, when to outsource)

Have an idea? [Open an issue](https://github.com/shoka-jp/automotive-ai-skills/issues) with the `enhancement` label.

## Contributing

**Want to contribute?** [Find a first issue](https://github.com/shoka-jp/automotive-ai-skills/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) or read the [contribution guide](./CONTRIBUTING.md). Documentation, tests and questions are welcome in English or Japanese; questions and translation fixes in Spanish are welcome too. Ask questions or share how you use it in [Discussions](https://github.com/shoka-jp/automotive-ai-skills/discussions), or [share first-use feedback](https://github.com/shoka-jp/automotive-ai-skills/issues/new?template=first-experience.yml) (a public GitHub issue).

New skills, improvements to existing ones, corrections, translations, and example conversations are all welcome. Please read:

- [CONTRIBUTING.md](./CONTRIBUTING.md) — process, style guide, and PR checklist
- [Skill Authoring Guide](./docs/skill-authoring-guide.md) — required structure for new skills
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)

Good first contributions: fixing inaccuracies, adding example prompts, and expanding the FAQ.

## Support the project

If these skills help with your automotive workflow:

- [Follow shoka-jp](https://github.com/shoka-jp) for related automotive AI projects.
- Star this repository to bookmark it, or share a skill with someone who could use it.
- Help improve the examples, correct inaccuracies, or contribute a translation using the [contribution guide](./CONTRIBUTING.md).
- [Sponsor the maintainer](https://github.com/sponsors/shoka-jp) to support this open-source work.

## Safety Disclaimer

These skills provide general automotive information, **not professional advice**. Vehicle work involves safety-critical systems. Always verify specifications against factory documentation, and defer brake, steering, airbag (SRS), fuel, and high-voltage work to qualified professionals when in doubt. See the full [safety disclaimer](./docs/safety-disclaimer.md).

## License

[MIT](https://github.com/shoka-jp/automotive-ai-skills/blob/main/LICENSE) © 2026 Sho Kamakura

## Recommended GitHub Topics

If you fork or reuse this repository, these topics help discoverability:

`ai` · `llm` · `prompt-engineering` · `automotive` · `car-maintenance` · `obd2` · `diagnostics` · `mechanic` · `ev` · `electric-vehicles` · `motorcycle` · `ai-skills` · `claude` · `chatgpt` · `assistant`
