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

## Which one to choose

- **You want help with a real car in front of you** — a warning light, a noise, a service plan, a used car to inspect, a repair estimate to check: use this repository. Start with the [Getting Started guide](./getting-started.md).
- **You write safety cases, FMEAs, cybersecurity analyses or other engineering deliverables at a car maker or supplier**: the engineering suites above are built for that work. This repository does not cover it.
- **You are building an application that needs listings, VIN data or pricing through an API**: a data-API skill such as the Auto.dev one fits. The skills here do not call any external service; they work with what you tell them and with documents you look up yourself.
- **You want the AI to read trouble codes and live data from your own car**: that needs a tool, not only a skill. See the companion [obd2-mcp server](https://github.com/shoka-jp/obd2-mcp) and its own [comparison of OBD-II MCP servers](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/alternatives.md).

These projects do not exclude each other. Skills are plain instructions, so you can install an engineering suite for work and these skills for your own car.

## What this repository does not do

- It does not connect to a vehicle, a scan tool or a recall database. You supply the codes, symptoms and records.
- It does not replace the factory service manual, an official recall lookup or a qualified technician. See the [safety disclaimer](./safety-disclaimer.md).
- It does not cover vehicle engineering standards, homologation or manufacturing.

## Not listed

Skills that appear only in third-party catalogs, and whose source repository could not be opened on 2026-12-03, are left out because there was no first-hand source to describe them from.
