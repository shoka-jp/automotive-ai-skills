# Honda Odyssey, N-BOX JF4, N-WGN JH4 and others — wrong packing fitted during fuel-pump recall work (fuel may leak when the tank is full)

**English** | [日本語](./honda-fuel-pump-wrong-packing.ja.md)

## The issue

Fuel may leak when the tank is full. When remedy parts for the earlier low-pressure fuel-pump recalls were packed, some kits contained a packing of the wrong type. On cars where that packing was fitted during the recall work, the seal between the fuel pump and the fuel tank is insufficient. Only cars that already had the earlier fuel-pump recall work can be concerned.

## Scope

- **Vehicles:** Recall 5667 lists 12,653 Honda vehicles (8 types, 7 models). Profiled here: N-BOX / N-BOX Custom DBA-JF4 and 6BA-JF4 (2,416) and N-WGN / N-WGN Custom 6BA-JH4 (93). The notice has no JF3, JF5, JF6 or JH1–JH3 row. The rows of the other 10,144 vehicles (Odyssey RC1/RC4, Jade FR4, N-VAN JJ2) are not profiled.
- **Engines/components:** Fuel system: the packing (gasket) between a low-pressure fuel pump and the fuel tank, fitted during earlier fuel-pump recall work. Not a new pump defect.
- **Production window:** 2017-07-08 to 2020-02-25 overall. Profiled subranges: N-BOX JF4 2017-07-28 to 2020-02-11 (DBA-JF4 to 2019-09-26, 6BA-JF4 from 2019-10-02); N-WGN JH4 2019-07-04 to 2020-02-25. Honda notes that the ranges include vehicles not subject to the repair.
- **Markets:** Japan. Honda's remark says these vehicles were filed before as recalls 5395 (2023-10-13) and 5423 (2023-12-08), and are filed again because a wrong part was shipped as a remedy part. This library describes 5423 in separate entries; 5395 is not described.

## Symptoms an owner can detect

- Honda's page lists no warning signs for owners. It asks owners to book an inspection and repair (free of charge) at a Honda dealer early.
- This project's advice: a smell of gasoline, especially after filling the tank, or fuel dripping under the car can have other causes, but do not ignore it. If you are driving, stop in a safe place, switch the engine off and get everyone out of the car. Then leave the engine off, keep flames and sparks away, and call a dealer or roadside assistance. If there is smoke, fire or a leak, get everyone away from the car and call the fire service (119 in Japan). Do not look for the leak with a flame or try to open or tighten fuel-system parts yourself.

## Severity

**Critical.** The notice warns that fuel may leak when the tank is full, and a fuel leak is a fire hazard.

## Frequency (honest assessment)

MLIT's table lists 6 reported defects and no accidents at the time of filing (found from dealer information), across 12,653 vehicles. The notice covers cars that may have received the wrong part; it does not mean that every car that had fuel-pump recall work has the wrong packing, and a chassis number inside a listed range is not proof that the car is covered.

## Fix and cost

- **Repair:** On every affected vehicle, Honda replaces the low-pressure fuel-pump packing with the correct part and renews the surrounding parts, such as the lock nut. This is dealer fuel-system work; this entry gives no procedure or torque value.
- **Typical cost:** Honda's page describes the inspection and repair as free of charge at Honda dealers. Confirm the individual vehicle's status with Honda.

## Buyer checklist

- Enter the chassis number in Honda's recall lookup and look for recall 5667. A repair done since 2026-04-01 is shown there as "実施済" (done). A record of the fuel-pump recall 5423 does not rule out 5667, and recall 5823 (a later redo of fuel-pump work) is a separate record again.
- For a repair before April 2026, Honda's drawing shows a mark: yellow paint above the last digit of the chassis number stamped on the car. Recall 5423 uses the same paint above the fifth character from the front, letters included, which is the first or the second digit after the hyphen. So look at which digit is marked.
- Ask for the 5667 dealer record separately: packing replaced with the correct part and the lock nut and other surrounding parts renewed.
- Do not go by the type and build date alone: recall 5667 lists no N-BOX JF3 and no N-WGN JH1–JH3, and its ranges include vehicles not subject to the repair. Honda notifies owners by direct mail, so rely on the lookup and the dealer record.
- Ask whether anyone has noticed a smell of gasoline after refuelling and how it was handled. If the car smells of fuel, have it inspected before a test drive.

Example prompt for an evidence-based check:

```text
2018 Japan-market N-BOX Custom DBA-JF4: the seller shows a 2024 fuel-pump recall record. How do I check whether recall 5667 (wrong packing fitted during that work) also applies and was completed?
```

## Sources

- [Honda: Odyssey and 6 other models, recall 5667 (low-pressure fuel pump), 2025-06-19](https://www.honda.co.jp/recall/auto/info/250619_5667.html) and its [drawing with the mark](https://www.honda.co.jp/content/dam/site/www/recall/cq_img/rc5667.png)
- [MLIT: recall notification table for 5667 (PDF)](https://www.mlit.go.jp/report/press/content/001895222.pdf)
- [Honda: drawing for recall 5423, with the mark above another digit](https://www.honda.co.jp/content/dam/site/www/recall/cq_img/rc5423.png)
- [Honda: how a finished repair is shown since 2026-04-01](https://www.honda.co.jp/recall/auto/info/260331.html)
- [Honda: recall information and chassis-number lookup](https://www.honda.co.jp/recall/)

Sources checked: 2026-11-29; how a finished repair is shown: 2026-12-23. Neither the notice nor MLIT's table shows a correction. Recheck current official status before relying on this entry. Buyer questions are this project's evidence-review workflow.

[Recall checks](../../skills/vehicle-recall-checker/) · [Used-car inspection](../../skills/used-car-inspector/)
