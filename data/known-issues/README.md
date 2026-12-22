# Known-Issues Database

**English** | [日本語](./README.ja.md)

A collection of **52 model-specific issue and verification entries**. Match the platform, production period, and market before using them to inform an AI conversation or a pre-purchase check.

Each entry is one Markdown file describing one issue on one platform (model/generation/engine). Entries are designed to be pasted into an AI session alongside a skill, or read directly by a buyer or owner.

## How to use these entries

1. Find entries matching your vehicle (file names are `<make>-<platform-or-model>-<issue>.md`).
2. Paste the relevant entries into your AI conversation along with your question — e.g., combine with the [Used Car Inspector](../../skills/used-car-inspector/) before a viewing.
3. Treat entries as **leads to verify**, not verdicts: production changes and regional differences mean your exact vehicle may differ.

## Contributing an entry

Copy [`TEMPLATE.md`](./TEMPLATE.md), fill in every section, and open a PR. Requirements:

- **One issue per file.** Split multi-issue write-ups.
- **Scope precisely.** Years, engine codes, and markets. "BMW timing chains" is too broad; "N20 engines built before ~2015" is right.
- **Describe symptoms observably.** What an owner can hear, see, or measure — not just the failed part.
- **Be honest about frequency.** A campaign population is not a failure count. State when no failure rate is established; do not claim that every example fails.
- **Explain the remedy and cost evidence.** Give the region, currency, and date of any supported estimate. If no verified range is available, say so and request a quote rather than inventing a price. Distinguish recalls from warranty extensions and verify individual eligibility.
- **Prefer primary sources.** Include manufacturer/regulator URLs, notice identifiers, and a verification date; retain scope limits and corrections. Label anecdotal evidence separately. No copyrighted text dumps.
- Entries about **defeating emissions or safety systems are not accepted** (see [CONTRIBUTING.md](../../CONTRIBUTING.md)).

Japanese-language entries are welcome — use [`TEMPLATE.ja.md`](./TEMPLATE.ja.md) and a `.ja.md` suffix. Entries for Japan-market vehicles (kei cars, JDM-only models) are especially valuable.

## Current entries

| Entry | Vehicle scope | Severity | 日本語 |
|---|---|---|---|
| [bmw-n20-timing-chain.md](./bmw-n20-timing-chain.md) | BMW N20/N26 2.0T (2011–2015-ish production) | Critical | [あり](./bmw-n20-timing-chain.ja.md) |
| [toyota-2az-fe-oil-consumption.md](./toyota-2az-fe-oil-consumption.md) | Toyota 2AZ-FE 2.4L (~2006–2011) | Major | [あり](./toyota-2az-fe-oil-consumption.ja.md) |
| [subaru-ej25-head-gasket.md](./subaru-ej25-head-gasket.md) | Subaru SOHC EJ25 (~1999–2011) | Major | [あり](./subaru-ej25-head-gasket.ja.md) |
| [honda-idcd-dct-judder.md](./honda-idcd-dct-judder.md) | Honda i-DCD hybrids (2013–2015 focus) | Major | [あり](./honda-idcd-dct-judder.ja.md) |
| [nissan-jatco-cvt-failure.md](./nissan-jatco-cvt-failure.md) | Nissan/Jatco CVTs (~2003–2018, worst 2003–2010 & 2013–2016) | Major | [あり](./nissan-jatco-cvt-failure.ja.md) |
| [toyota-zvw30-prius-egr-head-gasket.md](./toyota-zvw30-prius-egr-head-gasket.md) | Toyota Prius ZVW30 / 2ZR-FXE (2009–2015) | Major | [あり](./toyota-zvw30-prius-egr-head-gasket.ja.md) |
| [mazda-fd3s-13b-rew-compression-loss.md](./mazda-fd3s-13b-rew-compression-loss.md) | Mazda RX-7 FD3S / 13B-REW (1991–2002, all years) | Major | [あり](./mazda-fd3s-13b-rew-compression-loss.ja.md) |
| [subaru-ej20t-ringland-bearing.md](./subaru-ej20t-ringland-bearing.md) | Subaru EJ turbo WRX/STI (GC8/GDB/GRB, EJ255/257) | Major | [あり](./subaru-ej20t-ringland-bearing.ja.md) |
| [nissan-rb26-oil-pump-drive.md](./nissan-rb26-oil-pump-drive.md) | Nissan Skyline GT-R RB26DETT (BNR32/33/34) | Critical | [あり](./nissan-rb26-oil-pump-drive.ja.md) |
| [nissan-sr20det-chain-guide-rattle.md](./nissan-sr20det-chain-guide-rattle.md) | Nissan SR20DET/DE (S13/S14/S15 etc., 1989–2002) | Annoyance | [あり](./nissan-sr20det-chain-guide-rattle.ja.md) |
| [Step WGN transmission identification / judder](./honda-rk-stepwgn-cvt-judder.md) | RK1/2/5/6 (2009–2015; 4WD changed from 5AT to CVT) | Major if fault confirmed | [あり](./honda-rk-stepwgn-cvt-judder.ja.md) |
| [86 / BRZ valve springs](./toyota-86-subaru-brz-valve-spring.md) | Japan: ZN6 / ZC6; 2012-2013 (specified production ranges only) | Critical | [あり](./toyota-86-subaru-brz-valve-spring.ja.md) |
| [N-BOX fuel pump](./honda-nbox-jf3-jf4-fuel-pump.md) | Japan: N-BOX JF3 / JF4; 2017-2020 (listed DBA/6BA chassis subranges only) | Critical | [あり](./honda-nbox-jf3-jf4-fuel-pump.ja.md) |
| [Wagon R evaporator leak](./suzuki-wagon-r-mh23s-evaporator-leak.md) | Japan: Wagon R MH23S; 2008-2012 (specified production subranges only) | Major | [あり](./suzuki-wagon-r-mh23s-evaporator-leak.ja.md) |
| [Tanto brake booster corrosion](./daihatsu-tanto-la600s-brake-booster-corrosion.md) | Japan: Tanto LA600S / LA610S; 2013-2016 (specified production ranges only) | Critical | [あり](./daihatsu-tanto-la600s-brake-booster-corrosion.ja.md) |
| [Nissan Serena C26/FC26/NC26/FNC26 — ECO motor bearing recall (engine may stop, fire risk)](./nissan-serena-c26-eco-motor-bearing.md) | Japan: Serena C26 / FC26 / NC26 / FNC26; 2010-2016 (model-code-specific production ranges) | Critical | [あり](./nissan-serena-c26-eco-motor-bearing.ja.md) |
| [CX-5 injector sealing / oil strainer](./mazda-cx5-ke2-injector-seal-oil-strainer.md) | Japan: CX-5 KE2FW / KE2AW diesel; 2012-2016 (campaign envelope; item (1) is a subset) | Critical | [あり](./mazda-cx5-ke2-injector-seal-oil-strainer.ja.md) |
| [Toyota Aqua NHP10/NHP10H — brake actuator service campaign](./toyota-aqua-nhp10-brake-actuator.md) | Japan: NHP10 / NHP10H; 2011-2021; NHP10H from 2017 (listed subranges only) | Critical | [あり](./toyota-aqua-nhp10-brake-actuator.ja.md) |
| [Toyota Prius ZVW50/ZVW51/ZVW55 — parking brake cable recall](./toyota-prius-zvw50-parking-brake.md) | Japan: ZVW50 / ZVW51 / ZVW55; 2015-2016 (listed subranges only) | Critical | [あり](./toyota-prius-zvw50-parking-brake.ja.md) |
| [Honda Fit GK3–GK6 / GP5–GP6 — low-pressure fuel pump recall](./honda-fit-gk-gp-fuel-pump.md) | Japan: GK3 / GK4 / GK5 / GK6 / GP5 / GP6; 2017-2019 (code-specific subranges only) | Critical | [あり](./honda-fit-gk-gp-fuel-pump.ja.md) |
| [Honda Freed / Freed+ GB5–GB8 — low-pressure fuel pump recall](./honda-freed-gb5-gb8-fuel-pump.md) | Japan: GB5 / GB6 / GB7 / GB8; 2017-2019 (code-specific subranges only) | Critical | [あり](./honda-freed-gb5-gb8-fuel-pump.ja.md) |
| [Honda Vezel RU1–RU4 — low-pressure fuel pump recall](./honda-vezel-ru-fuel-pump.md) | Japan: RU1 / RU2 / RU3 / RU4; 2017-2019 (code-specific subranges only) | Critical | [あり](./honda-vezel-ru-fuel-pump.ja.md) |
| [Honda N-WGN JH1–JH4 — low-pressure fuel pump recall](./honda-nwgn-jh-fuel-pump.md) | Japan: JH1 / JH2 (July–August 2017 only) / JH3 / JH4 (2019-2020); listed subranges only | Critical | [あり](./honda-nwgn-jh-fuel-pump.ja.md) |
| [Honda Step WGN RP1–RP5 — low-pressure fuel pump recall](./honda-stepwgn-rp-fuel-pump.md) | Japan: RP1 / RP2 / RP3 / RP4 / RP5; 2017-2019 (code-specific subranges only) | Critical | [あり](./honda-stepwgn-rp-fuel-pump.ja.md) |
| [Toyota Sienta 170 series — parking brake pedal bolt and front pillar clip recall](./toyota-sienta-170-parking-brake-pillar-clip.md) | Japan: NSP170G / NSP172G / NCP175G / NHP170G; 2015-2021 (item 2 only to mid-2019) | Critical | [あり](./toyota-sienta-170-parking-brake-pillar-clip.ja.md) |
| [Suzuki Spacia / Spacia Base / Hustler — crank pulley bolt recall](./suzuki-spacia-hustler-crank-pulley-bolt.md) | Japan: MK53S / MK54S / MK33V / MR52S; 2019-2020 and 2022-2025 (code-specific subranges only) | Critical | [あり](./suzuki-spacia-hustler-crank-pulley-bolt.ja.md) |
| [Suzuki Spacia MK54S / MK94S — body control module recall](./suzuki-spacia-mk54s-mk94s-body-control-module.md) | Japan: MK54S / MK94S; December 2024 builds only (code-specific subranges) | Major | [あり](./suzuki-spacia-mk54s-mk94s-body-control-module.ja.md) |
| [Suzuki Spacia MK54S / MK94S — 360-degree view monitor controller software recall](./suzuki-spacia-mk54s-mk94s-360-monitor-software.md) | Japan: MK54S / MK94S; February 2024 builds only (MK54S with the 360-degree view monitor) | Annoyance | [あり](./suzuki-spacia-mk54s-mk94s-360-monitor-software.ja.md) |
| [Nissan Note e-POWER E12, Serena e-POWER C27 and Kicks P15 — blow-by hose recall](./nissan-epower-blowby-hose.md) | Japan: HE12 / SNE12 / HC27 / HFC27 / P15; 2016-2022 (code-specific subranges only) | Critical | [あり](./nissan-epower-blowby-hose.ja.md) |
| [Nissan Serena e-POWER C27 — engine room harness recall](./nissan-serena-c27-epower-engine-harness.md) | Japan: HC27 / HFC27 (e-POWER); 2017-2021 (code-specific subranges only) | Critical | [あり](./nissan-serena-c27-epower-engine-harness.ja.md) |
| [Nissan e-POWER models and Leaf — vehicle control module recall (acceleration after cruise control)](./nissan-epower-vcm-cruise-control.md) | Japan: HE12 / SNE12 / E13 / SNE13 / FE13 / FSNE13 / HC27 / HFC27 / ZE1 / P15; 2017-2023 (code- and equipment-specific) | Critical | [あり](./nissan-epower-vcm-cruise-control.ja.md) |
| [Honda N-BOX, N-WGN, N-VAN and N-ONE — EGR recall (engine may stall)](./honda-n-series-egr-pipe.md) | Japan: JF3 / JF4 / JF5 / JF6 / JH3 / JH4 / JJ1 / JJ2 / JG3 / JG4; 2017-2024 (code-specific subranges only) | Critical | [あり](./honda-n-series-egr-pipe.ja.md) |
| [Honda N-BOX, Fit, Freed, N-WGN, Vezel, Step WGN and others — redo of faulty fuel-pump recall work (gasoline may leak)](./honda-fuel-pump-recall-rework.md) | Japan: JF3 / JF4 / GK3–GK5 / GP5 / GP6 / GB5–GB8 / JH1–JH4 / RU1–RU4 / RP1–RP5 and other Honda types; 2017-2020 (cars that had earlier fuel-pump recall work; code-specific subranges only) | Critical | [あり](./honda-fuel-pump-recall-rework.ja.md) |
| [Honda Odyssey, N-BOX JF4, N-WGN JH4 and others — wrong packing fitted during fuel-pump recall work (fuel may leak when the tank is full)](./honda-fuel-pump-wrong-packing.md) | Japan: JF4 / JH4 / RC1 / RC4 / FR4 / JJ2; 2017-2020 (cars that had earlier fuel-pump recall work; code-specific subranges only) | Critical | [あり](./honda-fuel-pump-wrong-packing.ja.md) |
| [Subaru BRZ ZC6, Toyota 86 ZN6, XV, Impreza, Forester and others — low-pressure fuel pump recall (engine may stall)](./subaru-low-pressure-fuel-pump.md) | Japan: ZC6 / ZN6 / GT2 / GT3 / GT6 / GT7 / GTE / GK2 / GK3 / GK6 / GK7 / SK9 / SKE / SJ5 / SJG / VM4 / VMG / BS9 / BN9 / VAG; 2017-2020 (code-specific subranges only; also older cars fitted with an affected replacement pump) | Critical | [あり](./subaru-low-pressure-fuel-pump.ja.md) |
| [Honda N-BOX, N-WGN and N-ONE 4WD — rear axle beam weld recall (right rear wheel may tilt)](./honda-n-series-rear-axle-beam.md) | Japan: JF6 / JH4 / JG4 (four-wheel drive); 2026 (February to June builds; code-specific subranges only; also cars fitted with one of 13 service parts) | Critical | [あり](./honda-n-series-rear-axle-beam.ja.md) |
| [Mitsubishi eK Wagon and Nissan Dayz without hybrid system — alternator pulley recall (engine may stop, pulley may come off)](./mitsubishi-ek-nissan-dayz-alternator-pulley.md) | Japan: B33W / B36W / B43W / B46W, cars without the hybrid system; 2019-2024 (code-specific subranges only) | Critical | [あり](./mitsubishi-ek-nissan-dayz-alternator-pulley.ja.md) |
| [Subaru Forester, Crosstrek, Impreza and XV with e-BOXER — belt tensioner recall (engine may stop and not restart)](./subaru-e-boxer-belt-tensioner.md) | Japan: SKE / GUE / GUD / GTE, cars with e-BOXER; 2018-2026 (code-specific subranges only; builds before mid-June 2020 only where an affected replacement part may be fitted; also cars fitted with one of 462 service parts) | Critical | [あり](./subaru-e-boxer-belt-tensioner.ja.md) |
| [Mazda RX-8, Atenza and CX-7 — repeat recall of the replaced passenger airbag inflator (container may break)](./mazda-rx8-atenza-cx7-airbag-inflator.md) | Japan: SE3P / ER3P / GG3P / GG3S / GGEP / GGES / GY3W / GYEW / GH5AP / GH5AS / GH5AW / GH5FP / GH5FS / GH5FW / GHEFP / GHEFS / GHEFW; 2002-2012 (code-specific subranges only; cars fitted with a Takata inflator with drying agent in an earlier recall) | Critical | [あり](./mazda-rx8-atenza-cx7-airbag-inflator.ja.md) |
| [Mitsubishi eK Wagon and Nissan Dayz — two engine-computer recalls (brake assistance may be weak or late)](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.md) | Japan: B33W / B36W / B43W / B46W; 2019-2020 (code-specific subranges only; recalls 4735 and 4956, which also list 16 other eK, Dayz and Roox types) | Critical | [あり](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.ja.md) |
| [Toyota Prius ZVW50/ZVW51/ZVW55 — engine-bay wiring recall (short circuit, fire risk)](./toyota-prius-zvw50-engine-wiring.md) | Japan: ZVW50 / ZVW51 / ZVW55; 2015-2018 (code-specific subranges only; the recall also lists the Prius PHV ZVW52 and the C-HR ZYX10) | Critical | [あり](./toyota-prius-zvw50-engine-wiring.ja.md) |
| [Nissan Serena C26 — back door gas stay recall (corroded stay may burst)](./nissan-serena-c26-back-door-gas-stay.md) | Japan: Serena C26 / FC26 / NC26 / FNC26 / HC26 / HFC26 / FPC26 / FNPC26; 2010-2016 (code-specific subranges only; the recall also lists other Nissan, Suzuki, Mazda and Mitsubishi models) | Critical | [あり](./nissan-serena-c26-back-door-gas-stay.ja.md) |
| [Mazda CX-5 KE2 and Atenza GH — rear gate gas stay recall (corroded stay may burst)](./mazda-cx5-atenza-gh-rear-gate-gas-stay.md) | Japan: CX-5 KE2FW / KE2AW diesel (2012-2015); Atenza GH5AS / GH5AW / GH5FS / GH5FW / GHEFS / GHEFW (2007-2012); code-specific subranges only; the recall also lists the petrol CX-5, other Mazda models and the Nissan Lafesta | Critical | [あり](./mazda-cx5-atenza-gh-rear-gate-gas-stay.ja.md) |
| [Nissan Serena C26 without idling stop — alternator pulley recall (engine may stop, fire risk)](./nissan-serena-c26-alternator-pulley.md) | Japan: C26 / FC26 / NC26 / FNC26 / FPC26 / FNPC26, cars without idling stop; 2010-2016 (code-specific subranges only; the recall also lists the Suzuki Landy SC26 and SNC26) | Critical | [あり](./nissan-serena-c26-alternator-pulley.ja.md) |
| [Mazda RX-8 SE3P — recall of the fuel pump pipe and the front lower arm ball joints (fire risk, car may become undrivable)](./mazda-rx8-se3p-fuel-pump-ball-joint.md) | Japan: SE3P (LA- and ABA-); 2003-2008 (fuel pump: builds to February 2008; ball joints: builds to May 2004) | Critical | [あり](./mazda-rx8-se3p-fuel-pump-ball-joint.ja.md) |
| [Suzuki Wagon R MH23S with four-wheel drive — drive shaft recall (car may lose drive or move while parked)](./suzuki-wagon-r-mh23s-4wd-drive-shaft.md) | Japan: MH23S with four-wheel drive; 2008-2009 (September 2008 to October 2009 builds; the recall also lists the Palette, Alto, Alto Lapin, MR Wagon, Kei, Cervo, Nissan Moco and Pino, and Mazda AZ-Wagon, Carol and Spiano) | Critical | [あり](./suzuki-wagon-r-mh23s-4wd-drive-shaft.ja.md) |
| [Honda N-BOX JF5/JF6 — brake control program, improvement measure (pedal may need more force just after starting)](./honda-nbox-jf5-jf6-vsa-brake-program.md) | Japan: JF5 / JF6; 2023-2024 (September 2023 to November 2024 builds; also cars fitted with one of 11 service parts) | Critical | [あり](./honda-nbox-jf5-jf6-vsa-brake-program.ja.md) |
| [Nissan Serena C26 Smart Simple Hybrid (HC26/HFC26) — ECO motor recall (engine may stop)](./nissan-serena-c26-hybrid-eco-motor-bearing.md) | Japan: Serena HC26 / HFC26; 2012-2016 (June 2012 to June 2016 builds; the recall also lists the Suzuki Landy SHC26) | Critical | [あり](./nissan-serena-c26-hybrid-eco-motor-bearing.ja.md) |
| [Mazda RX-8 SE3P and four-wheel-drive Atenza — two recalls of the pump rings on the fuel tank (fuel leak, fire risk)](./mazda-rx8-atenza-fuel-tank-pump-ring.md) | Japan: RX-8 SE3P, 2003-2012; Atenza with four-wheel drive, GG3P 2005-2007 and GH5AP / GH5AS / GH5AW 2008-2012 (recall 3916 for RX-8 builds to February 2008, recall 5013 for the later RX-8 and the Atenza) | Critical | [あり](./mazda-rx8-atenza-fuel-tank-pump-ring.ja.md) |
| [Suzuki Wagon R MH23S — two air conditioner recalls (compressor may seize, engine may stall)](./suzuki-wagon-r-mh23s-ac-compressor-evaporator.md) | Japan: MH23S; 2008-2012 (recall 3765: September 2008 to August 2012 builds; recall 3162: builds to October 2008; the recalls also list the Palette, Alto Lapin, Nissan Roox, and Mazda AZ-Wagon and Flair Wagon) | Critical | [あり](./suzuki-wagon-r-mh23s-ac-compressor-evaporator.ja.md) |
| [Suzuki Wagon R MH23S built January to May 2010 — back door latch recall (door may open while driving)](./suzuki-wagon-r-mh23s-back-door-latch.md) | Japan: MH23S; 2010 (builds from 8 January to 12 May 2010 only; the recall also lists the Alto, Palette, Alto Lapin, Nissan Roox, and Mazda AZ-Wagon and Carol) | Critical | [あり](./suzuki-wagon-r-mh23s-back-door-latch.ja.md) |
| [Suzuki Wagon R MH23S with four-wheel drive — rear wheel-speed sensor recall (ABS or speedometer may stop working)](./suzuki-wagon-r-mh23s-rear-wheel-speed-sensor.md) | Japan: MH23S with four-wheel drive; 2008-2010 (September 2008 to November 2010 builds; the recall also lists the Palette, Alto Lapin, Alto, Nissan Roox, and Mazda AZ-Wagon and Carol) | Major | [あり](./suzuki-wagon-r-mh23s-rear-wheel-speed-sensor.ja.md) |

*(This index is maintained by hand — add your entry to the table in the same PR.)*

## Machine-readable index

[`index.yaml`](./index.yaml) mirrors the table above with structured metadata (make, platform, years, severity, tags, file paths per language) for programmatic consumption — e.g., filtering entries for a specific vehicle before injecting them into an AI session. When contributing an entry, add it to `index.yaml` in the same PR.

New or reverified entries also record optional `markets`, `evidence_type` (`recall`, `improvement_measure`, `service_campaign`, `warranty_extension`, or `manufacturer_specification`), `campaign_ids`, `source_urls`, and `last_verified` (verification date in Japan). An improvement measure (改善対策) gets the notice ID `改-` plus its number, because recalls have a separate numbering. Absence of these fields on a legacy entry means they have not been recorded, not that its evidence was rechecked. Summary years alone never establish eligibility; read the entry and use the manufacturer’s individual-vehicle lookup.
