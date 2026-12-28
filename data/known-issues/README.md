# Known-Issues Database

**English** | [日本語](./README.ja.md)

A collection of **model-specific issue and verification entries**. Match the platform, production period, and market before using them to inform an AI conversation or a pre-purchase check.

Each entry is one Markdown file describing one issue on one platform (model/generation/engine). Entries are designed to be pasted into an AI session alongside a skill, or read directly by a buyer or owner.

## How to use these entries

1. Find entries matching your vehicle (file names are `<make>-<platform-or-model>-<issue>.md`).
2. Paste the relevant entries into your AI conversation along with your question — e.g., combine with the [Used Car Inspector](../../skills/used-car-inspector/) before a viewing.
3. Treat entries as **leads to verify**, not verdicts: production changes and regional differences mean your exact vehicle may differ.

## Contributing an entry

Copy [`TEMPLATE.md`](./TEMPLATE.md), fill in every section, add a row to [`index.yaml`](./index.yaml), name a reviewed entry under `entry_ids` of its cars in [`vehicle-profiles.yaml`](../vehicle-profiles.yaml), run `python scripts/build_brief_data.py`, and open a PR. Requirements:

- **One issue per file.** Split multi-issue write-ups.
- **Begin with what can happen.** The first sentence of “The issue” stands right below the title: it says what can happen to the driver, and the cause follows.
- **Scope precisely.** Years, engine codes, and markets. "BMW timing chains" is too broad; "N20 engines built before ~2015" is right.
- **Describe symptoms observably.** What an owner can hear, see, or measure — not just the failed part.
- **Be honest about frequency.** A campaign population is not a failure count. State when no failure rate is established; do not claim that every example fails.
- **Explain the remedy and cost evidence.** Give the region, currency, and date of any supported estimate. If no verified range is available, say so and request a quote rather than inventing a price. Distinguish recalls from warranty extensions and verify individual eligibility.
- **Prefer primary sources.** Include manufacturer/regulator URLs, notice identifiers, and a verification date; retain scope limits and corrections. Label anecdotal evidence separately. No copyrighted text dumps.
- Entries about **defeating emissions or safety systems are not accepted** (see [CONTRIBUTING.md](../../CONTRIBUTING.md)).

Japanese-language entries are welcome — use [`TEMPLATE.ja.md`](./TEMPLATE.ja.md) and a `.ja.md` suffix. Entries for Japan-market vehicles (kei cars, JDM-only models) are especially valuable.

## Current entries

Looking for one car? [Recalls by car](../../cars/README.md) has a page for each checked car for the Japanese market. The [community entries](#community-entries) at the end have not been reviewed yet.

### Source-reviewed entries, by maker

Each table is sorted by car. The build years and the model codes cover all cars of the row together; the entry has the exact dates for each code. A notice can also list models and codes that are not here, and other cars that got an affected spare part. A notice for cars of two makers stands under both.

<!-- Made by scripts/build_brief_data.py. Do not edit: change the entry or index.yaml, then run it again. -->

[Toyota](#toyota) · [Nissan](#nissan) · [Honda](#honda) · [Mazda](#mazda) · [Subaru](#subaru) · [Suzuki](#suzuki) · [Mitsubishi](#mitsubishi) · [Daihatsu](#daihatsu) · [Jeep](#jeep)

#### Toyota

| Car | Notice (year filed) and what can happen |
|---|---|
| 86 / Subaru BRZ, built 2012–2013<br>ZN6, ZC6 | Recall 4361 (2018): [Valve spring recall (engine may stall while driving)](./toyota-86-subaru-brz-valve-spring.md) ([日本語](./toyota-86-subaru-brz-valve-spring.ja.md)) |
| Subaru BRZ ZC6, Toyota 86 ZN6, XV, Impreza, Forester and others, built 2012–2020<br>ZN6, ZC6, SKE, GTE | Recalls 5434 (2024), 4994 (2021): [Low-pressure fuel pump recall (engine may stall while driving)](./subaru-low-pressure-fuel-pump.md) ([日本語](./subaru-low-pressure-fuel-pump.ja.md)) |
| Aqua and Voxy, Noah, Esquire and Sienta hybrids, built 2011–2022<br>NHP10, NHP10H, NHP170G, ZWR80G, ZWR80W | Service campaign: [Brake actuator service campaign (brake assistance may weaken)](./toyota-aqua-nhp10-brake-actuator.md) ([日本語](./toyota-aqua-nhp10-brake-actuator.ja.md)) |
| Aqua and Voxy, Noah, Esquire and Sienta hybrids built 2020 to 2021<br>NHP10, NHP170G, ZWR80G, ZWR80W | Recall 4966 (2021): [Power conversion module recall (temporary loss of drive power)](./toyota-aqua-voxy-sienta-hybrid-power-module.md) ([日本語](./toyota-aqua-voxy-sienta-hybrid-power-module.ja.md)) |
| Aqua NHP10 and Sienta Hybrid NHP170G built in 2018<br>NHP10, NHP10H, NHP170G | Recall 4522 (2019): [DC-DC converter recall (12 V battery not charged, car may stop)](./toyota-aqua-nhp10-sienta-nhp170g-dc-dc-converter.md) ([日本語](./toyota-aqua-nhp10-sienta-nhp170g-dc-dc-converter.ja.md)) |
| Prius ZVW50/<wbr>ZVW51/<wbr>ZVW55, built 2015–2018 | Recall 4327 (2018): [Engine-bay wiring recall (short circuit, fire risk)](./toyota-prius-zvw50-engine-wiring.md) ([日本語](./toyota-prius-zvw50-engine-wiring.ja.md)) |
| Prius ZVW50/<wbr>ZVW51/<wbr>ZVW55, built 2015–2016 | Recall 3905 (2016): [Parking brake cable recall (parking brake may stop working)](./toyota-prius-zvw50-parking-brake.md) ([日本語](./toyota-prius-zvw50-parking-brake.ja.md)) |
| Sienta 170 series, built 2015–2021<br>NSP170G, NSP172G, NCP175G, NHP170G | Recall 5416 (2023): [Parking brake bolt and pillar clip recall (parking brake may stop working, power sliding door may open while driving)](./toyota-sienta-170-parking-brake-pillar-clip.md) ([日本語](./toyota-sienta-170-parking-brake-pillar-clip.ja.md)) |
| Sienta Hybrid NHP170G, built 2015–2022 | Recalls 5131 (2022), 4521 (2019): [Cowl louver recalls (engine may break after heavy rain)](./toyota-sienta-nhp170g-cowl-louver-water.md) ([日本語](./toyota-sienta-nhp170g-cowl-louver-water.ja.md)) |
| Voxy, Noah and Esquire 80 series, built 2013–2021<br>ZRR80G, ZRR80W, ZRR85G, ZRR85W, ZWR80G, ZWR80W | Recalls 5404 (2023), 4830, 4683 (2020): [Low-pressure fuel pump recalls (engine may stall while driving)](./toyota-voxy-noah-esquire-80-fuel-pump.md) ([日本語](./toyota-voxy-noah-esquire-80-fuel-pump.ja.md)) |
| Voxy, Noah and Esquire 80 series, built 2013–2018<br>ZWR80G, ZWR80W, ZRR80G, ZRR80W, ZRR85G, ZRR85W | Recall 4567 (2019): [Hybrid fuel pump and front seat recall (engine may stall, seatback may fall back while driving)](./toyota-voxy-noah-esquire-80-hybrid-pump-front-seats.md) ([日本語](./toyota-voxy-noah-esquire-80-hybrid-pump-front-seats.ja.md)) |
| Voxy, Noah and Esquire 80 series, petrol cars built in August and September 2019<br>ZRR80G, ZRR80W, ZRR85G, ZRR85W | Recall 4625 (2019): [Rear seat belt recall (belt may not lock)](./toyota-voxy-noah-esquire-80-rear-seat-belts.md) ([日本語](./toyota-voxy-noah-esquire-80-rear-seat-belts.ja.md)) |
| Voxy, Noah, Esquire, Sienta and Prius built in 2015<br>ZVW50, ZVW51, ZVW55, NSP170G, NSP172G, NCP175G, NHP170G, ZRR80G, ZRR80W, ZRR85G, ZRR85W, ZWR80G | Recalls 4264, 4185 (2018): [Airbag sensor recalls (airbags may not work properly)](./toyota-voxy-noah-sienta-prius-airbag-sensors.md) ([日本語](./toyota-voxy-noah-sienta-prius-airbag-sensors.ja.md)) |

#### Nissan

| Car | Notice (year filed) and what can happen |
|---|---|
| Mitsubishi eK Wagon and Nissan Dayz, built 2019–2020<br>B33W, B36W, B43W, B46W | Recalls 4956 (2021), 4735 (2020): [Two engine-computer recalls (brake assistance may be weak or late)](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.md) ([日本語](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.ja.md)) |
| Mitsubishi eK Wagon and Nissan Dayz without hybrid system, built 2019–2024<br>B33W, B36W, B43W, B46W | Recall 5912 (2026): [Alternator pulley recall (engine may stop, pulley may come off)](./mitsubishi-ek-nissan-dayz-alternator-pulley.md) ([日本語](./mitsubishi-ek-nissan-dayz-alternator-pulley.ja.md)) |
| e-POWER models and Leaf, built 2017–2023<br>HE12, SNE12, HC27, HFC27, P15 | Recall 5352 (2023): [Vehicle control module recall (car may accelerate unintentionally just after cruise control ends)](./nissan-epower-vcm-cruise-control.md) ([日本語](./nissan-epower-vcm-cruise-control.ja.md)) |
| Note e-POWER E12, Serena e-POWER C27 and Kicks P15, built 2016–2022<br>HE12, SNE12, HC27, HFC27, P15 | Recall 5350 (2023): [Blow-by hose recall (motor may stop while driving)](./nissan-epower-blowby-hose.md) ([日本語](./nissan-epower-blowby-hose.ja.md)) |
| Serena C26, built 2010–2016<br>C26, FC26, NC26, FNC26, HC26, HFC26, FPC26, FNPC26 | Recall 3803 (2016): [Back door gas stay recall (corroded stay may burst)](./nissan-serena-c26-back-door-gas-stay.md) ([日本語](./nissan-serena-c26-back-door-gas-stay.ja.md)) |
| Serena C26, built 2010–2014<br>NC26, FNC26, C26, FC26, HC26, HFC26 | Recalls 3476 (2014), 3248 (2013), 2897 (2012): [Fuel system recalls (fuel leak, engine may stall in severe cold)](./nissan-serena-c26-fuel-sensor-pump.md) ([日本語](./nissan-serena-c26-fuel-sensor-pump.ja.md)) |
| Serena C26 and Note E12 built in July to November 2013, and other models<br>C26, NC26, FNC26, HC26, HFC26 | Recall 3595 (2015): [Start button recall (engine may stop while driving)](./nissan-serena-c26-note-e12-start-button.md) ([日本語](./nissan-serena-c26-note-e12-start-button.ja.md)) |
| Serena C26 Smart Simple Hybrid (HC26/<wbr>HFC26), built 2012–2016 | Recall 5269 (2023): [ECO motor recall (engine may stop)](./nissan-serena-c26-hybrid-eco-motor-bearing.md) ([日本語](./nissan-serena-c26-hybrid-eco-motor-bearing.ja.md)) |
| Serena C26 Smart Simple Hybrid (HC26/<wbr>HFC26), built 2012–2013 | Recall 4770 (2020): [CVT recall (car may lose drive)](./nissan-serena-c26-hybrid-cvt-belt.md) ([日本語](./nissan-serena-c26-hybrid-cvt-belt.ja.md)) |
| Serena C26 without idling stop, built 2010–2016<br>C26, FC26, NC26, FNC26, FPC26, FNPC26 | Recall 5379 (2023): [Alternator pulley recall (engine may stop, fire risk)](./nissan-serena-c26-alternator-pulley.md) ([日本語](./nissan-serena-c26-alternator-pulley.ja.md)) |
| Serena C26 without Smart Simple Hybrid, built 2010–2016<br>C26, NC26, FNC26, FC26, FPC26, FNPC26 | Recalls 4517 (2019), 4164 (2017): [Power distributor recalls (short circuit, fire risk)](./nissan-serena-c26-power-distributor.md) ([日本語](./nissan-serena-c26-power-distributor.ja.md)) |
| Serena C26/<wbr>FC26/<wbr>NC26/<wbr>FNC26, built 2010–2016 | Recall 5268 (2023): [ECO motor bearing recall (engine may stop, fire risk)](./nissan-serena-c26-eco-motor-bearing.md) ([日本語](./nissan-serena-c26-eco-motor-bearing.ja.md)) |
| Serena e-POWER C27, built 2017–2021<br>HC27, HFC27 | Recall 5351 (2023): [Engine room harness recall (motor may stop while driving)](./nissan-serena-c27-epower-engine-harness.md) ([日本語](./nissan-serena-c27-epower-engine-harness.ja.md)) |

#### Honda

| Car | Notice (year filed) and what can happen |
|---|---|
| Fit and Vezel hybrids with i-DCD built up to October 2014<br>GP5, GP6, RU3, RU4 | Recalls 3630 (2015), 3457, 3391, 3312 (2014), 3278, 3254 (2013): [Gearbox, clutch and engine recalls (car may not move off, may start suddenly, or the engine may stop)](./honda-idcd-dct-judder.md) ([日本語](./honda-idcd-dct-judder.ja.md)) |
| Fit GK3–GK6 / GP5–GP6, built 2017–2019<br>GK3, GK4, GK5, GK6, GP5, GP6 | Recall 5423 (2023): [Low-pressure fuel pump recall (engine may stall while driving)](./honda-fit-gk-gp-fuel-pump.md) ([日本語](./honda-fit-gk-gp-fuel-pump.ja.md)) |
| Fit, Freed, Vezel and Step WGN hybrids, and other models, built 2013–2022<br>GP5, GP6, GB7, GB8, RU3, RU4, RP5 | Improvement measures 693 (2024), 683, 684, 661, 662 (2023): [Brake operating simulator, improvement measures (pedal may need more force)](./honda-brake-operating-simulator.md) ([日本語](./honda-brake-operating-simulator.ja.md)) |
| Fit, Vezel and Freed hybrids with i-DCD, built 2013–2018<br>GP5, GP6, GB7, GB8, RU3, RU4 | Service campaign: [First gear service campaign and longer clutch warranty (car may not move off)](./honda-idcd-first-gear-clutch.md) ([日本語](./honda-idcd-first-gear-clutch.ja.md)) |
| Freed / Freed+ GB5–GB8, built 2017–2019<br>GB5, GB6, GB7, GB8 | Recall 5423 (2023): [Low-pressure fuel pump recall (engine may stall while driving)](./honda-freed-gb5-gb8-fuel-pump.md) ([日本語](./honda-freed-gb5-gb8-fuel-pump.ja.md)) |
| N-BOX JF3/<wbr>JF4, built 2017–2020 | Recall 5423 (2023): [Low-pressure fuel pump recall (engine may stall while driving)](./honda-nbox-jf3-jf4-fuel-pump.md) ([日本語](./honda-nbox-jf3-jf4-fuel-pump.ja.md)) |
| N-BOX JF5/<wbr>JF6, built 2023–2024 | Improvement measure 711 (2025): [Brake control program, improvement measure (pedal may need more force just after starting)](./honda-nbox-jf5-jf6-vsa-brake-program.md) ([日本語](./honda-nbox-jf5-jf6-vsa-brake-program.ja.md)) |
| N-BOX, Fit, Freed, N-WGN, Vezel, Step WGN and others, built 2017–2020<br>JF3, JF4, GK3, GK4, GK5, GP5, GP6, GB5, GB6, GB7, GB8, RU1, RU2, RU3, RU4, JH1, JH2, JH3, JH4, RP1, RP2, RP3, RP4, RP5 | Recall 5823 (2026): [Redo of faulty fuel-pump recall work (gasoline may leak)](./honda-fuel-pump-recall-rework.md) ([日本語](./honda-fuel-pump-recall-rework.ja.md)) |
| N-BOX, N-WGN and N-ONE 4WD, built 2026<br>JF6, JH4 | Recall 5927 (2026): [Rear axle beam weld recall (right rear wheel may tilt)](./honda-n-series-rear-axle-beam.md) ([日本語](./honda-n-series-rear-axle-beam.ja.md)) |
| N-BOX, N-WGN, N-VAN and N-ONE, built 2017–2024<br>JF3, JF4, JF5, JF6, JH3, JH4 | Recall 5613 (2025): [EGR recall (engine may stall while driving)](./honda-n-series-egr-pipe.md) ([日本語](./honda-n-series-egr-pipe.ja.md)) |
| N-WGN JH1–JH4, built 2017 and 2019–2020<br>JH1, JH2, JH3, JH4 | Recall 5423 (2023): [Low-pressure fuel pump recall (engine may stall while driving)](./honda-nwgn-jh-fuel-pump.md) ([日本語](./honda-nwgn-jh-fuel-pump.ja.md)) |
| Odyssey, N-BOX JF4, N-WGN JH4 and others, built 2017–2020 | Recall 5667 (2025): [Wrong packing fitted during fuel-pump recall work (fuel may leak when the tank is full)](./honda-fuel-pump-wrong-packing.md) ([日本語](./honda-fuel-pump-wrong-packing.ja.md)) |
| Step WGN (RK and RP) and N-BOX+, built 2009–2018<br>RK1, RK2, RK5, RK6, RP1, RP2, RP3, RP4, RP5 | Improvement measures 614 (2021), 558 (2018): [Tailgate stays, improvement measures (tailgate may drop suddenly)](./honda-stepwgn-nbox-plus-tailgate-stay.md) ([日本語](./honda-stepwgn-nbox-plus-tailgate-stay.ja.md)) |
| Step WGN RK, built 2009–2015<br>RK1, RK2, RK5, RK6 | Manufacturer information: [Identify the transmission before investigating judder](./honda-rk-stepwgn-cvt-judder.md) ([日本語](./honda-rk-stepwgn-cvt-judder.ja.md)) |
| Step WGN RP1–RP4 and Freed GB5/<wbr>GB6, built 2015–2018<br>GB5, GB6, RP1, RP2, RP3, RP4 | Recall 4274 (2018): [Brake master cylinder recall (stopping distance may get longer)](./honda-stepwgn-freed-brake-master-cylinder.md) ([日本語](./honda-stepwgn-freed-brake-master-cylinder.ja.md)) |
| Step WGN RP1–RP5, built 2017–2019<br>RP1, RP2, RP3, RP4, RP5 | Recall 5423 (2023): [Low-pressure fuel pump recall (engine may stall while driving)](./honda-stepwgn-rp-fuel-pump.md) ([日本語](./honda-stepwgn-rp-fuel-pump.ja.md)) |
| Step WGN, Fit, Vezel and Civic built in August and September 2019<br>GK3, GK4, GK5, GK6, GP5, GP6, RU1, RU2, RU3, RU4, RP1, RP2, RP3, RP4, RP5 | Recall 4755 (2020): [Rear seat belt recall (belt may not lock)](./honda-rear-seat-belt-retractor.md) ([日本語](./honda-rear-seat-belt-retractor.ja.md)) |
| Vezel RU1–RU4, built 2017–2019<br>RU1, RU2, RU3, RU4 | Recall 5423 (2023): [Low-pressure fuel pump recall (engine may stall while driving)](./honda-vezel-ru-fuel-pump.md) ([日本語](./honda-vezel-ru-fuel-pump.ja.md)) |

#### Mazda

| Car | Notice (year filed) and what can happen |
|---|---|
| CX-5 KE2 and Atenza GH, built 2007–2015<br>KE2FW, KE2AW, GH5AS, GH5AW, GH5FS, GH5FW, GHEFS, GHEFW | Recall 3877 (2016): [Rear gate gas stay recall (corroded stay may burst)](./mazda-cx5-atenza-gh-rear-gate-gas-stay.md) ([日本語](./mazda-cx5-atenza-gh-rear-gate-gas-stay.ja.md)) |
| CX-5 KE2 diesel, built 2012–2016<br>KE2FW, KE2AW | Recall 3997 (2017): [Injector sealing and oil strainer recall (engine may seize and stall)](./mazda-cx5-ke2-injector-seal-oil-strainer.md) ([日本語](./mazda-cx5-ke2-injector-seal-oil-strainer.ja.md)) |
| CX-7 ER3P and Atenza GH, built 2006–2009<br>ER3P, GH5FP, GH5FS, GH5FW, GHEFP, GHEFS, GHEFW, GH5AP, GH5AS, GH5AW | Recalls 4291 (2018), 3938 (2016): [Takata recalls of the passenger airbag (inflator may break)](./mazda-cx7-atenza-gh-takata-passenger-airbag.md) ([日本語](./mazda-cx7-atenza-gh-takata-passenger-airbag.ja.md)) |
| RX-8 SE3P, built 2003–2008 | Recall 4045 (2017): [Recall of the fuel pump pipe and the front lower arm ball joints (fire risk, car may become undrivable)](./mazda-rx8-se3p-fuel-pump-ball-joint.md) ([日本語](./mazda-rx8-se3p-fuel-pump-ball-joint.ja.md)) |
| RX-8 SE3P and Atenza GG/<wbr>GY, built 2002–2008<br>SE3P, GG3P, GG3S, GGEP, GGES, GY3W, GYEW | Recalls 4594, 4595 (2019), 3769 (2016), 3585, 3580 (2015): [Takata airbag recalls for driver or passenger (inflator may break)](./mazda-rx8-atenza-gg-gy-takata-airbags.md) ([日本語](./mazda-rx8-atenza-gg-gy-takata-airbags.ja.md)) |
| RX-8 SE3P and four-wheel-drive Atenza, built 2003–2012<br>SE3P, GG3P, GH5AP, GH5AS, GH5AW | Recalls 5013 (2021), 3916 (2016): [Recalls of the pump rings on the fuel tank (fuel leak, fire risk)](./mazda-rx8-atenza-fuel-tank-pump-ring.md) ([日本語](./mazda-rx8-atenza-fuel-tank-pump-ring.ja.md)) |
| RX-8, Atenza and CX-7, built 2002–2012<br>SE3P, ER3P, GG3P, GG3S, GGEP, GGES, GY3W, GYEW, GH5AP, GH5AS, GH5AW, GH5FP, GH5FS, GH5FW, GHEFP, GHEFS, GHEFW | Recall 5920 (2026): [Repeat recall of the replaced passenger airbag inflator (container may break)](./mazda-rx8-atenza-cx7-airbag-inflator.md) ([日本語](./mazda-rx8-atenza-cx7-airbag-inflator.ja.md)) |

#### Subaru

| Car | Notice (year filed) and what can happen |
|---|---|
| Toyota 86 / Subaru BRZ, built 2012–2013<br>ZN6, ZC6 | Recall 4361 (2018): [Valve spring recall (engine may stall while driving)](./toyota-86-subaru-brz-valve-spring.md) ([日本語](./toyota-86-subaru-brz-valve-spring.ja.md)) |
| BRZ ZC6, Impreza GVB and WRX VAB/<wbr>VAG, built 2012–2020 | Recall 5376 (2023): [Rear spoiler bolt recall (spoiler may come off)](./subaru-brz-zc6-rear-spoiler-bolts.md) ([日本語](./subaru-brz-zc6-rear-spoiler-bolts.ja.md)) |
| BRZ ZC6, Toyota 86 ZN6, XV, Impreza, Forester and others, built 2012–2020<br>ZN6, ZC6, SKE, GTE | Recalls 5434 (2024), 4994 (2021): [Low-pressure fuel pump recall (engine may stall while driving)](./subaru-low-pressure-fuel-pump.md) ([日本語](./subaru-low-pressure-fuel-pump.ja.md)) |
| Forester SKE and XV GTE, built 2018–2019 | Recall 4937 (2021): [Rear stabilizer bolt recall (bolts may drop out, bracket may damage nearby parts)](./subaru-forester-ske-xv-gte-rear-stabilizer-bolts.md) ([日本語](./subaru-forester-ske-xv-gte-rear-stabilizer-bolts.ja.md)) |
| Forester SKE and XV GTE built in 2018 | Recall 4612 (2019): [PCV valve recall (engine burns oil and may stall)](./subaru-forester-ske-xv-gte-pcv-valve.md) ([日本語](./subaru-forester-ske-xv-gte-pcv-valve.ja.md)) |
| Forester, Crosstrek, Impreza and XV with e-BOXER, built 2018–2026<br>SKE, GTE, GUD, GUE | Recall 5910 (2026): [Belt tensioner recall (engine may stop and not restart)](./subaru-e-boxer-belt-tensioner.md) ([日本語](./subaru-e-boxer-belt-tensioner.ja.md)) |

#### Suzuki

| Car | Notice (year filed) and what can happen |
|---|---|
| Spacia / Spacia Base / Hustler, built 2019–2020 and 2022–2025<br>MK53S, MK54S, MK33V, MR52S | Recall 5843 (2026): [Crank pulley bolt recall (engine may stall)](./suzuki-spacia-hustler-crank-pulley-bolt.md) ([日本語](./suzuki-spacia-hustler-crank-pulley-bolt.ja.md)) |
| Spacia MK54S / MK94S, built 2024 | Recall 5635 (2025): [Body control module recall (engine may not start)](./suzuki-spacia-mk54s-mk94s-body-control-module.md) ([日本語](./suzuki-spacia-mk54s-mk94s-body-control-module.ja.md)) |
| Spacia MK54S / MK94S, built 2024 | Recall 5491 (2024): [360-degree view monitor controller software recall (version record does not meet the regulation)](./suzuki-spacia-mk54s-mk94s-360-monitor-software.md) ([日本語](./suzuki-spacia-mk54s-mk94s-360-monitor-software.ja.md)) |
| Wagon R MH23S, built 2008–2012 | Recalls 3765 (2016), 3162 (2013): [Air conditioner recalls (compressor may seize, engine may stall)](./suzuki-wagon-r-mh23s-ac-compressor-evaporator.md) ([日本語](./suzuki-wagon-r-mh23s-ac-compressor-evaporator.ja.md)) |
| Wagon R MH23S, built 2008–2012 | Warranty extension: [Air conditioner evaporator, warranty extension (refrigerant may leak, poor cooling)](./suzuki-wagon-r-mh23s-evaporator-leak.md) ([日本語](./suzuki-wagon-r-mh23s-evaporator-leak.ja.md)) |
| Wagon R MH23S built January to May 2010 | Recall 2673 (2010): [Back door latch recall (door may open while driving)](./suzuki-wagon-r-mh23s-back-door-latch.md) ([日本語](./suzuki-wagon-r-mh23s-back-door-latch.ja.md)) |
| Wagon R MH23S with four-wheel drive, built 2008–2010 | Recall 4154 (2018): [Rear wheel-speed sensor recall (ABS or speedometer may stop working)](./suzuki-wagon-r-mh23s-rear-wheel-speed-sensor.md) ([日本語](./suzuki-wagon-r-mh23s-rear-wheel-speed-sensor.ja.md)) |
| Wagon R MH23S with four-wheel drive, built 2008–2009 | Recall 3992 (2017): [Drive shaft recall (car may lose drive or move while parked)](./suzuki-wagon-r-mh23s-4wd-drive-shaft.md) ([日本語](./suzuki-wagon-r-mh23s-4wd-drive-shaft.ja.md)) |

#### Mitsubishi

| Car | Notice (year filed) and what can happen |
|---|---|
| eK Wagon and Nissan Dayz, built 2019–2020<br>B33W, B36W, B43W, B46W | Recalls 4956 (2021), 4735 (2020): [Two engine-computer recalls (brake assistance may be weak or late)](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.md) ([日本語](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.ja.md)) |
| eK Wagon and Nissan Dayz without hybrid system, built 2019–2024<br>B33W, B36W, B43W, B46W | Recall 5912 (2026): [Alternator pulley recall (engine may stop, pulley may come off)](./mitsubishi-ek-nissan-dayz-alternator-pulley.md) ([日本語](./mitsubishi-ek-nissan-dayz-alternator-pulley.ja.md)) |

#### Daihatsu

| Car | Notice (year filed) and what can happen |
|---|---|
| Tanto LA600S/<wbr>LA610S, built 2016–2017 | Recall 4470 (2019): [Rear drum brake adjuster recall (automatic adjustment may stop working)](./daihatsu-tanto-la600s-rear-brake-adjuster.md) ([日本語](./daihatsu-tanto-la600s-rear-brake-adjuster.ja.md)) |
| Tanto LA600S/<wbr>LA610S, built 2013–2016 | Recall 4471 (2019): [Brake booster corrosion recall (brake assistance may weaken, longer stopping distance)](./daihatsu-tanto-la600s-brake-booster-corrosion.md) ([日本語](./daihatsu-tanto-la600s-brake-booster-corrosion.ja.md)) |

#### Jeep

| Car | Notice (year filed) and what can happen |
|---|---|
| Wrangler JL and Gladiator JT imported 2020–2025<br>JL20L, JL20S, JL36L, JL36S, JT36 | Recall 外-4285 (2026): [Power steering pump recall (connector may overheat, fire risk)](./jeep-wrangler-jl-gladiator-power-steering-pump.md) ([日本語](./jeep-wrangler-jl-gladiator-power-steering-pump.ja.md)) |

<!-- End of the tables made by scripts/build_brief_data.py -->

*(The tables by maker are made from `index.yaml` and the headings of the entries. After a change, run `python scripts/build_brief_data.py` instead of editing them. Only a community entry gets its row by hand.)*

### Community entries

Older entries whose sources and scope have not been reviewed yet. Treat them as leads; the [checklist](../../tools/vehicle-brief.html) does not use them.

| Entry | Vehicle scope | Severity | 日本語 |
|---|---|---|---|
| [bmw-n20-timing-chain.md](./bmw-n20-timing-chain.md) | BMW N20/N26 2.0T (2011–2015-ish production) | Critical | [あり](./bmw-n20-timing-chain.ja.md) |
| [toyota-2az-fe-oil-consumption.md](./toyota-2az-fe-oil-consumption.md) | Toyota 2AZ-FE 2.4L (~2006–2011) | Major | [あり](./toyota-2az-fe-oil-consumption.ja.md) |
| [subaru-ej25-head-gasket.md](./subaru-ej25-head-gasket.md) | Subaru SOHC EJ25 (~1999–2011) | Major | [あり](./subaru-ej25-head-gasket.ja.md) |
| [nissan-jatco-cvt-failure.md](./nissan-jatco-cvt-failure.md) | Nissan/Jatco CVTs (~2003–2018, worst 2003–2010 & 2013–2016) | Major | [あり](./nissan-jatco-cvt-failure.ja.md) |
| [toyota-zvw30-prius-egr-head-gasket.md](./toyota-zvw30-prius-egr-head-gasket.md) | Toyota Prius ZVW30 / 2ZR-FXE (2009–2015) | Major | [あり](./toyota-zvw30-prius-egr-head-gasket.ja.md) |
| [mazda-fd3s-13b-rew-compression-loss.md](./mazda-fd3s-13b-rew-compression-loss.md) | Mazda RX-7 FD3S / 13B-REW (1991–2002, all years) | Major | [あり](./mazda-fd3s-13b-rew-compression-loss.ja.md) |
| [subaru-ej20t-ringland-bearing.md](./subaru-ej20t-ringland-bearing.md) | Subaru EJ turbo WRX/STI (GC8/GDB/GRB, EJ255/257) | Major | [あり](./subaru-ej20t-ringland-bearing.ja.md) |
| [nissan-rb26-oil-pump-drive.md](./nissan-rb26-oil-pump-drive.md) | Nissan Skyline GT-R RB26DETT (BNR32/33/34) | Critical | [あり](./nissan-rb26-oil-pump-drive.ja.md) |
| [nissan-sr20det-chain-guide-rattle.md](./nissan-sr20det-chain-guide-rattle.md) | Nissan SR20DET/DE (S13/S14/S15 etc., 1989–2002) | Annoyance | [あり](./nissan-sr20det-chain-guide-rattle.ja.md) |

## Machine-readable index

[`index.yaml`](./index.yaml) has one row for each entry with structured metadata (make, platform, years, severity, tags, file paths per language) for programmatic consumption — e.g., filtering entries for a specific vehicle before injecting them into an AI session. When contributing an entry, add its row in the same PR. `years` starts with the build years, for example `2017-2020` or `2017 and 2019-2020`, and remarks follow. The tables show these years together with those that the pages of the cars cover, for example for an older car with an affected spare part. `title` is the heading of the English file; some older entries have a shorter one. An entry about cars of two makers names both in `make`: `Toyota / Subaru`.

New or reverified entries also record optional `markets`, `evidence_type` (`recall`, `improvement_measure`, `service_campaign`, `warranty_extension`, or `manufacturer_specification`), `campaign_ids`, `source_urls`, and `last_verified` (verification date in Japan). An improvement measure (改善対策) gets the notice ID `改-` plus its number, because recalls have a separate numbering. Absence of these fields on a legacy entry means they have not been recorded, not that its evidence was rechecked. Summary years alone never establish eligibility; read the entry and use the manufacturer’s individual-vehicle lookup.

An entry with `campaign_ids` also has `filed`, the filing date of each notice, for example `'3765': '2016-03-03'`. The same date stands beside the number in both language files, as “3765 (filed 2016-03-03)” and 「3765（2016年3月3日届出）」. The first day of the repairs and the date of a correction are other dates. `scripts/validate_repo.py` compares `filed` with both texts and with the facts that `source-facts.json` has stored for the sources. The checklist shows the date with each number. If an entry has several notices, `entry_windows` in `data/vehicle-profiles.yaml` lists the codes and years of each one, so that a reader sees only the numbers that can apply to the car.
