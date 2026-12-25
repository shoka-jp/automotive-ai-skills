---
title: Other automotive AI skill collections and how this one differs
description: A dated, self-description-only comparison of Automotive AI Skills with other public automotive skill sets, so you can pick the one that fits your work.
---
# Other automotive skill collections

**English** | [日本語](./alternatives.ja.md) | [Español](./alternatives.es.md)

This repository is for people who own, maintain, buy, sell or repair vehicles. Several other public projects also call themselves automotive skills, and most of them serve a different reader: engineers at car makers and suppliers, or developers who need vehicle data. This page helps you pick.

> **How this page was written.** The rows below are based only on each project's own README or skill file and its GitHub repository details as of 2026-12-03. None of the other projects was installed or run, so nothing here is a judgment of their quality. Star counts change; treat them as a rough indication. If a row is wrong or out of date, please [open an issue](https://github.com/shoka-jp/automotive-ai-skills/issues).

## At a glance

| Project | Who it says it is for | What it contains | Needs an account or key | License |
|---|---|---|---|---|
| **Automotive AI Skills** (this repository) | Vehicle owners, DIYers, buyers and sellers, mechanics, fleet managers | 20 skills for diagnosis, maintenance, repair, buying, EVs and more, in English, Japanese and Spanish | No | MIT |
| [jherrodthomas/automotive-skills-suite](https://github.com/jherrodthomas/automotive-skills-suite) (about 2,900 stars) | Automotive engineering teams | 152 skills (76 builders, each paired with a reviewer) that produce the spreadsheet deliverables of ISO 26262, ISO/SAE 21434, SOTIF, AIAG-VDA quality, Automotive SPICE, AUTOSAR, UDS diagnostics design and related work | Not mentioned in its README | MIT |
| [shawnsehy/AutomotiveClaudeSkills](https://github.com/shawnsehy/AutomotiveClaudeSkills) (5 stars) | Car makers, Tier 1 and Tier 2 suppliers, AWS partners, platform engineers | Skill definitions, agent designs and workflows organised by seven AWS automotive and manufacturing domains (connected mobility, manufacturing, supply chain and others) | The designs assume AWS services | MIT |
| [drivly/auto-dev-skill](https://github.com/drivly/auto-dev-skill) (20 stars) | Developers and agents that need vehicle data | A skill plus a CLI, MCP server and SDK for the Auto.dev data APIs: listings, VIN decoding, photos, specifications, recalls, payments | Yes. Its README lists a free plan (VIN decode, listings and photos, 1,000 calls a month) and paid plans for the other endpoints | MIT |
| [personamanagmentlayer/pcl](https://github.com/personamanagmentlayer/pcl) `automotive-expert` (47 stars for the whole repository) | Developers of automotive software | One skill in a larger library, covering connected vehicles, fleet management, telematics, ADAS and automotive software | Not mentioned in the skill file | Apache-2.0 |
| [a5c-ai/babysitter](https://github.com/a5c-ai/babysitter/tree/main/library/specializations/domains/science/automotive-engineering) `automotive-engineering` (about 1,950 stars for the whole repository; checked on 2026-12-04) | Engineers who develop vehicles and their subsystems | One specialization in the process library of an agent-orchestration tool: 25 process definitions (for example ISO 26262 functional safety, AUTOSAR implementation, ADAS feature development, battery system design and homologation), with 15 agent definitions and 25 skill files | Not mentioned in the specialization's README | MIT |

## Owner-facing skills inside general libraries

Some large general-purpose skill libraries include a few skills for car owners. These are closer to this repository's subject than the projects in the table above. They were checked the same way: only the skill files and repository details as of 2026-12-03, nothing installed or run.

| Library | Car-related part | License |
|---|---|---|
| [jeffreytse/grimoire-core](https://github.com/jeffreytse/grimoire-core/tree/main/skills/automotive) (9 stars) | 16 skills in an `automotive` domain (buying, EV, maintenance, troubleshooting), for example `diagnose-check-engine-light`, `diagnose-brake-system-problem`, `run-pre-purchase-inspection` and `design-ev-charging-setup`. Its README describes the library as the official skill package for the grimoire tool, with more than 1,000 skills across many domains. The one skill file read for this page (the check-engine-light one) names the standards and bodies it says it is based on | MIT |
| [clawic/skills](https://github.com/clawic/skills/tree/main/skills/car) `car` (23 stars for the whole repository) | One skill, "Car", whose description covers buying, maintenance and car emergencies, with a warning-light table and a pre-trip checklist. The repository describes itself as a collection of skills for OpenClaw | MIT |
| [mohitagw15856/pm-claude-skills](https://github.com/mohitagw15856/pm-claude-skills) (about 1,600 stars) | A handful of car skills among the roughly 1,300 the repository says it contains, mostly about money and paperwork: `auto-repair-estimate-decoder`, `mechanic-quote-decoder`, `used-car-decoder`, `car-lease-decoder`, `car-buying-negotiation`, `car-tco` and `vehicle-maintenance-schedule`. The estimate decoder's file says it works from the estimate text and never diagnoses the car | MIT |

## Which one to choose

- **You want help with a real car in front of you** — a warning light, a noise, a service plan, a used car to inspect, a repair estimate to check: use this repository. Start with the [Getting Started guide](./getting-started.md).
- **You already use one of the general libraries above and only need one car topic**: the car skill it ships may be enough, and you can add skills from this repository for the topics it does not have. Whichever you use, check safety-critical steps (brakes, airbags, steering, high-voltage EV systems) against the factory service manual or with a qualified technician.
- **You write safety cases, FMEAs, cybersecurity analyses or other engineering deliverables at a car maker or supplier**: the engineering suites above are built for that work. This repository does not cover it.
- **You are building an application that needs listings, VIN data or pricing through an API**: a data-API skill such as the Auto.dev one fits. The skills here do not call any external service; they work with what you tell them and with documents you look up yourself.
- **You want the AI to read trouble codes and live data from your own car**: that needs a tool, not only a skill. To look at the codes once and paste them into any AI, [a page in the browser](../tools/obd2-reader.html) is enough, with an adapter and Chrome or Edge; nobody has tried it with a real adapter yet. For an AI that reads the car itself, see the companion [obd2-mcp server](https://github.com/shoka-jp/obd2-mcp) and its own [comparison of OBD-II MCP servers](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/alternatives.md).

These projects do not exclude each other. Skills are plain instructions, so you can install an engineering suite for work and these skills for your own car.

## What this repository does not do

- The skills do not connect to a vehicle, a scan tool or a recall database. You supply the codes, symptoms and records.
- It does not replace the factory service manual, an official recall lookup or a qualified technician. See the [safety disclaimer](./safety-disclaimer.md).
- It does not cover vehicle engineering standards, homologation or manufacturing.

## Not listed

Skills that appear only in third-party catalogs, and whose source repository could not be opened on 2026-12-03 or did not contain the skill file the catalog named, are left out because there was no first-hand source to describe them from.
