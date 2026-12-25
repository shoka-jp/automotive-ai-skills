# Nissan e-POWER models and Leaf — vehicle control module recall (car may accelerate unintentionally just after cruise control ends)

**English** | [日本語](./nissan-epower-vcm-cruise-control.ja.md)

## The issue

The vehicle may accelerate unintentionally if the driver makes a specific operation immediately after ending cruise control (Intelligent Cruise Control and ProPilot included). The motor output control program was not evaluated enough during development and has a flaw.

## Scope

- **Vehicles:** Nissan rows in recall 5352: Note e-POWER DAA-HE12 and DAA-SNE12 with Intelligent Cruise Control; Note 6AA-E13 and 6AA-SNE13 and Note Aura 6AA-FE13 and 6AA-FSNE13 with ProPilot; Serena e-POWER DAA-HC27 / 6AA-HC27 and DAA-HFC27 / 6AA-HFC27; Leaf ZAA-ZE1; and Kicks 6AA-P15.
- **Engines/components:** The motor output control program in the vehicle control module (VCM).
- **Production window:** HE12 from 2017-08-21 to 2020-10-05; SNE12 from 2018-06-11 to 2020-10-05; E13 from 2020-11-12 to 2022-08-31; SNE13 from 2021-02-26 to 2022-08-22; FE13 from 2021-05-14 to 2022-08-22; FSNE13 from 2021-05-17 to 2022-08-08; HC27 from 2018-01-30 to 2022-08-24; HFC27 from 2017-12-27 to 2022-08-23; ZE1 from 2017-08-23 to 2023-03-06; P15 from 2020-05-18 to 2022-03-23. Use the exact chassis row and equipment.
- **Markets:** Japan. This project's vehicle profiles currently attach this entry to Note e-POWER E12, Serena e-POWER C27 and Kicks P15. The Note E13, Note Aura and Leaf rows are listed here for reference, but those models have other notices that are not reviewed in this project.

## Symptoms an owner can detect

- The notices describe unintended acceleration immediately after cruise control ends. They describe no warning sign beforehand.
- This project's advice: if the car accelerates by itself, brake and stop in a safe place. Then do not use cruise control until a Nissan dealer has checked the car. Until the update is confirmed, ask a Nissan dealer about using cruise control, and do not try to reproduce the condition.

## Severity

**Critical.** Unintended acceleration is a safety concern.

## Frequency (honest assessment)

MLIT's notification lists 0 reported defects and no accidents at the time of filing; the issue was found from Nissan's internal information. It covers 478,255 vehicles. That is not a failure rate for an individual vehicle.

## Fix and cost

- **Repair:** Nissan corrects the VCM control program. This is dealer work; this entry gives no procedure.
- **Typical cost:** The recall remedy is carried out by Nissan dealers; confirm the individual vehicle's status.

## Buyer checklist

- Enter the chassis number in Nissan's recall lookup and look for recall 5352. A repair done since 2026-04-01 is shown there as "実施済" (done).
- For a repair before April 2026, Nissan's drawing shows a mark: a yellow sticker to the right of the model number plate. Recalls 5350, 5351 and 5352, filed on the same day, all use it, so it does not show which of them was done. Ask a Nissan dealer for the record of each number.
- Check the build date and equipment: recall 5352 lists no HE12 built before 2017-08-21, and of the Note only cars with Intelligent Cruise Control (E12) or ProPilot (E13, Aura).
- The car may accelerate unintentionally if the driver makes a certain operation right after ending cruise control. Do not try to reproduce this. Until the update is confirmed, ask a Nissan dealer about using cruise control. The update leaves no visible part, so rely on the lookup or the dealer's record.
- Nissan says the chassis ranges of recall 5352 also contain vehicles that are not covered, so a number inside a range is not proof either way.

```text
Japan-market 2020 Kicks 6AA-P15 with ProPilot: how do I confirm recalls 5350 and 5352 were completed before buying?
```

## Sources

- [Nissan: Note, Note Aura and three other models recall 5352, 2023-07-14](https://www.nissan.co.jp/RECALL/DATA/report5352.html) and its [drawing with the mark](https://www.nissan.co.jp/RECALL/DATA/figure5352.html)
- [MLIT: recall notification table for 5352 (PDF)](https://www.mlit.go.jp/report/press/content/001705894.pdf)
- Nissan: drawings with the same yellow sticker for [recall 5350](https://www.nissan.co.jp/RECALL/DATA/figure5350.html) and [recall 5351](https://www.nissan.co.jp/RECALL/DATA/figure5351.html)
- [Nissan: recall information, lookup and how completed repairs are identified](https://www.nissan.co.jp/RECALL/)

Sources checked: 2026-11-29; how a finished repair is shown: 2026-12-23. Recheck current official status. Buyer questions are this project's evidence-review workflow.

[Recall checks](../../skills/vehicle-recall-checker/) · [Used-car inspection](../../skills/used-car-inspector/)
