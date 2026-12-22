# Toyota Aqua NHP10 and Sienta Hybrid NHP170G built in 2018 — DC-DC converter recall (12 V battery not charged, car may stop)

**English** | [日本語](./toyota-aqua-nhp10-sienta-nhp170g-dc-dc-converter.ja.md)

## Scope

- **Vehicles:** Recall 4522 (filed 2019-06-26) covers 19,618 hybrid cars. This entry is about the Aqua DAA-NHP10 and DAA-NHP10H (11,748 cars) and the Sienta Hybrid DAA-NHP170G and 6AA-NHP170G (2,497). The notice also lists the Corolla Axio DAA-NKE165 (773), the Corolla Fielder DAA-NKE165G (2,345), the Vitz DAA-NHP130 (1,560) and the JPN TAXI DAA-NTP10 (695). The petrol Sienta has no row.
- **Engines/components:** Hybrid system: the DC-DC converter, which is built into the inverter in the engine bay.
- **Production window:** Aqua 2018-02-06 to 2018-10-31; Sienta Hybrid 2018-02-06 to 2018-09-17. The whole notice runs from 2018-02-06 to 2018-11-15. Toyota notes that the chassis ranges include cars that are not covered, and that the production period differs from the time of purchase.
- **Markets:** Japan.

## The issue

In a hybrid car, the DC-DC converter does the job of an alternator: it charges the 12 V battery that feeds the electronics. In some of these converters the control board was not soldered well enough, because the production equipment was not kept under proper control. Warming up and cooling down, again and again, can then make the solder come off. From that moment the 12 V battery is no longer charged, and a warning light comes on. At worst the hybrid system shuts down and the car cannot be driven any further.

## Symptoms an owner can detect

- The notice names a warning light but does not say which one. A warning light can have many other causes.
- The cited pages do not tell owners what to do. This project's advice: if a warning light comes on, do not drive on in the hope that it goes out. Stop in a safe place and call a Toyota dealer or roadside assistance. If the car stops on the road, switch on the hazard lights and get everyone to a safe place away from the traffic.
- Charging or replacing the 12 V battery does not repair the converter. Do not open the inverter: it works with high voltage.

## Severity

**Critical.** At worst the car stops and cannot be driven on, which is dangerous in traffic.

## Frequency (honest assessment)

The pages read for this entry give no number of defects or accidents. The 19,618 are cars to be checked. Only converters with certain serial numbers are affected, and the notice does not say how many there are.

## Fix and cost

- **Repair:** The dealer checks the serial number of the converter on every covered car and replaces the converter only if its number is affected. So the recall can be finished without a new part. It started on 2019-06-27. This is work on the high-voltage system for a dealer; this entry gives no procedure.
- **Typical cost:** Toyota describes the inspection and repair as free of charge. Confirm the individual vehicle's status with a Toyota dealer.

## Buyer checklist

- First, enter the chassis number in Toyota's recall lookup and look for recall 4522. If it is open, the work is free. This project's advice: have a Toyota dealer do it before you rely on the car, and do not drive it there yourself if a warning light is on. If it is done, ask for the record. If the lookup does not name it although type and build date fit, ask a dealer whether the car is covered.
- Ask for the dealer record. It should name recall 4522 and say whether the converter was only checked or also replaced. Both complete the recall. A new 12 V battery does not.
- Sienta Hybrid: look for recall 4521 as well. Toyota filed it on the same day for 137,016 Sienta Hybrids built 2015-05-07 to 2018-09-03: in very heavy rain, water can get into the engine and at worst break it. Its repair is a waterproof cover on the engine and seals at the cowl, and it has nothing to do with the converter. It has an entry of its own.
- For finished cars, Toyota's drawing shows yellow paint to the right of the chassis number that is stamped on the car. On a Sienta, yellow paint to the left of its first character belongs to recall 4521. Repairs up to 2020-10-31 also left a recall sticker with the recall number, usually near the striker of the driver's door. Trust the lookup and the record more than a mark.
- Aqua: the service campaign for the brake actuator is a different matter with its own record.
- Go by the build date and not by the year of purchase or first registration. A chassis number inside a range is not proof that the car is covered.

Example prompt for an evidence-based check:

```text
2018 Japan-market Toyota Aqua DAA-NHP10: a warning light came on last month, and the seller had the 12 V battery replaced. What shows whether recall 4522 (DC-DC converter) applies to this car and was completed?
```

## Sources

- [Toyota: Aqua and other hybrid cars, recall 4522 (DC-DC converter), 2019-06-26](https://toyota.jp/recall/2019/0626_3.html) and its [drawing with the mark](https://toyota.jp/recall/2019/drawing/0626_3.html)
- [Toyota: Sienta Hybrid recall 4521 (cowl louver), 2019-06-26](https://toyota.jp/recall/2019/0626_2.html) and its [drawing](https://toyota.jp/recall/2019/drawing/0626_2.html)
- [Toyota: chassis-number lookup](https://www.toyota.co.jp/recall-search/dc/search)
- [MLIT: recall stickers with the recall number, used until 2020-10-31](https://renrakuda.mlit.go.jp/renrakuda/recall-labelinfo.html)
- MLIT recall search: [4522](https://renrakuda.mlit.go.jp/renrakuda/ris-detail-car.html?selCarTp=1&model_name=DAA-NHP10&id=3009598)

Sources checked: 2026-12-23. Toyota and MLIT agree on the filing date, the text, the total, the overall production period and all chassis ranges of recall 4522, and Toyota's seven rows add up to 19,618. MLIT's page gives no build dates or counts per row, so those rest on Toyota's page. The Aqua has two chassis ranges there, one with 11,727 cars built up to 2018-10-12 and one with 21 cars built from 2018-08-10 to 2018-10-31. Toyota's drawing says that the dealer checks the chassis number or the serial number. The marks of recalls 4185, 4264, 4521 and 4966 sit at other places around the same number; those of the remaining recalls of the two cars were not compared. MLIT's page about the recall stickers was read for this project on 2026-12-23, but not again for this entry. Recheck current official status before relying on this entry. Buyer questions are this project's evidence-review workflow.

Related entries: [Aqua brake actuator service campaign](./toyota-aqua-nhp10-brake-actuator.md) · [recall 4521, rainwater in the engine of the Sienta Hybrid](./toyota-sienta-nhp170g-cowl-louver-water.md) · [recall 5416, parking brake and water entry of the Sienta](./toyota-sienta-170-parking-brake-pillar-clip.md) · [recall 4966, power conversion module of hybrids built 2020 to 2021](./toyota-aqua-voxy-sienta-hybrid-power-module.md)

[Recall checks](../../skills/vehicle-recall-checker/) · [Used-car inspection](../../skills/used-car-inspector/)
