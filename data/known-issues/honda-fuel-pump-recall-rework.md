# Honda N-BOX, Fit, Freed, N-WGN, Vezel, Step WGN and others — redo of faulty fuel-pump recall work (gasoline may leak)

**English** | [日本語](./honda-fuel-pump-recall-rework.ja.md)

## The issue

Gasoline can leak from the mounting of the fuel pump. Some low-pressure fuel pumps replaced as recall work were fitted improperly: the lock nut, a part meant to be replaced, was reused, and the parts were tightened after assembly without the specified tool. Used in this state, the seal can lose its tightness. Only cars that already had earlier fuel-pump recall work are concerned.

## Scope

- **Vehicles:** Recall 5823 lists 3,364 Honda vehicles (55 types, 23 models). Profiled here: N-BOX JF3/JF4 (1,328), Fit GK3/GK4/GK5 and GP5/GP6 (362; no GK6 row), Freed / Freed+ GB5–GB8 (335), N-WGN JH1–JH4 (343), Vezel RU1–RU4 (212) and Step WGN RP1–RP5 (192). The rows of the other 592 vehicles (earlier N-BOX JF1/JF2, N-VAN, Shuttle, Odyssey, N-ONE, Grace, Accord, Jade, S660, Clarity, Legend, Civic) are not profiled.
- **Engines/components:** Fuel system: the lock nut and packing that hold a low-pressure fuel pump fitted by earlier recall work. Not a new pump defect.
- **Production window:** 2017-05-19 to 2020-06-17 overall. Profiled subranges: N-BOX JF3 2017-07-27 to 2020-02-11, JF4 2017-08-09 to 2019-12-12; Fit 2017-07-12 to 2019-08-30; Freed 2017-07-08 to 2019-09-03; N-WGN JH1/JH2 2017-05-19 to 2019-04-24, JH3/JH4 2019-07-04 to 2020-02-10; Vezel 2017-07-07 to 2019-09-03; Step WGN 2017-07-10 to 2019-09-03. Honda notes that the ranges include vehicles not subject to the repair.
- **Markets:** Japan. Honda's remark says the matter was filed before as recalls 4751, 5159, 5328, 5423 and 5667, and is filed again because some replacement work was improper. This library describes 5423 and 5667 in separate entries.

## Symptoms an owner can detect

- Honda's page lists no warning signs for owners. It asks owners to book an inspection and repair (free of charge) at a Honda dealer early.
- This project's advice: a smell of gasoline or fuel dripping under the car can have other causes, but do not ignore it. If you are driving, stop in a safe place, switch the engine off and get everyone out of the car. Then leave the engine off, keep flames and sparks away, and call a dealer or roadside assistance. If there is smoke, fire or a leak, get everyone away from the car and call the fire service (119 in Japan). Do not look for the leak with a flame or try to tighten fuel-system parts yourself.

## Severity

**Critical.** The notice warns that gasoline can leak from the pump mounting, and a fuel leak is a fire hazard.

## Frequency (honest assessment)

MLIT's table lists 1 reported defect and no accidents at the time of filing (found from market information), across 3,364 vehicles. The recall exists because some earlier repairs were done improperly; it does not mean that every car that had fuel-pump recall work is affected, and a chassis number inside a listed range is not proof that the car is covered.

## Fix and cost

- **Repair:** On every affected vehicle, Honda replaces the lock nut and the packing with new parts and tightens them to the specified torque with the specified tool. This is dealer fuel-system work; this entry gives no procedure or torque value.
- **Typical cost:** Honda's page describes the inspection and repair as free of charge at Honda dealers. Confirm the individual vehicle's status with Honda.

## Buyer checklist

- Enter the chassis number in Honda's recall lookup and look for recall 5823. A record of the fuel-pump recall 5423, or of an older one, does not rule out 5823.
- A finished repair under recall 5823 is shown in the lookup as "実施済" (done). This recall leaves no mark on the car: since 2026-04-01, Honda uses the lookup instead. Yellow paint at the chassis number belongs to other recalls, such as 5423.
- Ask for the 5823 dealer record separately: lock nut and packing renewed and tightened with the specified tool.
- Do not go by the type and build date alone: the ranges in recall 5823 include vehicles not subject to the repair. Honda notifies owners by direct mail, so rely on the lookup and the dealer record.
- Ask whether anyone has noticed a smell of gasoline and how it was handled. If the car smells of fuel, have it inspected before a test drive.

Example prompt for an evidence-based check:

```text
2018 Japan-market Freed+ DAA-GB7: the seller shows a fuel-pump recall record from 2024. How do I check whether recall 5823 (redo of the fuel-pump work) also applies and was completed?
```

## Sources

- [Honda: N-BOX and 22 other models, recall 5823 (low-pressure fuel pump), 2026-05-28](https://www.honda.co.jp/recall/auto/info/260528_5823.html) and its [drawing, with the "実施済" marking](https://www.honda.co.jp/content/dam/site/www/recall/cq_img/rc5823.png)
- [MLIT: recall notification table for 5823 (PDF)](https://www.mlit.go.jp/report/press/content/002002842.pdf)
- [Honda: how a finished repair is shown since 2026-04-01](https://www.honda.co.jp/recall/auto/info/260331.html)
- [Honda: recall information and chassis-number lookup](https://www.honda.co.jp/recall/)

Sources checked: 2026-11-29; how a finished repair is shown: 2026-12-23. Neither the notice nor MLIT's table shows a correction. Recheck current official status before relying on this entry. Buyer questions are this project's evidence-review workflow.

[Recall checks](../../skills/vehicle-recall-checker/) · [Used-car inspection](../../skills/used-car-inspector/)
