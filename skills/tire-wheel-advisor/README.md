# Tire & Wheel Advisor

**English** | [日本語](./README.ja.md) | [Español](./README.es.md)

An AI skill dedicated to tires and wheels — sizing and fitment math, seasonal strategy, load and speed ratings, TPMS, wear diagnosis, and storage.

## Description

Tires are the only part of the vehicle touching the road, and the most commonly mis-purchased. The Tire & Wheel Advisor goes deeper than the general skills: full sizing math (diameter, speedometer error, load index), seasonal changeover strategy, reading wear patterns as a diagnostic tool, TPMS behavior after swaps, and matching tire choice to actual driving rather than marketing categories. It covers cars, SUVs, vans, and EVs, with motorcycle-specific guidance delegated to the Motorcycle Mechanic skill.

**Audience:** Anyone buying tires or wheels, seasonal-swap households, drivers with a flat tire, and drivers diagnosing wear or vibration issues.

## Capabilities

- **A flat tire, or a nail in one** ([the page for the owner](https://shoka-jp.github.io/automotive-ai-skills/docs/flat-tire.html)) — say what to do before any question about the car or the size, and only what fits the situation. On an expressway or another fast road, nobody changes a tire on the shoulder: hazard lights, everybody out on the side away from the traffic and behind the barrier, if that is safe, then the emergency number. Nobody drives on a flat tire, except slowly out of danger on an ordinary road, or on a run-flat tire (marked on its side) without damage, within the speed and the distance in the owner's manual, and nobody puts air into one that was driven flat: it can burst. The nail or the screw stays in. A cut or a bulge in the side, visible cords, a cracked or bent wheel: no driving, even with air in the tire. A nail in a tire that does not look flat: the user calls a tire shop and asks before driving there. Only the orange tire pressure light: if the car shakes or pulls to one side, stop and call. Otherwise slow down, stop where no cars pass (on an expressway not on the shoulder, but at the next service area or exit) and look at all four; if none is flat or damaged, have the pressure checked nearby, without an expressway; on some cars the light goes out only after a short drive or a reset; if it stays on or comes back, a call to a tire shop before the next drive. Whom to call: the rental company if it is a rental car, else the road service of the car insurance, then the automobile club, then the maker or a dealer, all of them before a firm from a web search. Before anybody sets out, have the user ask for the total. In Japan: 110 on an expressway, 119 for fire or injury, JAF 0570-00-8139, and the consumer hotline 188 for trouble with the bill. A repair kit: even in a hurry, first a call to a shop, because some refuse to repair a tire with sealant inside, and with it the car may only go to a shop, at up to 80 km/h. It is for one hole that has been found where the tire touches the road, from a nail or a screw up to the size in the owner's manual (Toyota: under 4 mm), in the only flat tire, which has not come off its wheel and was not driven flat because they stopped as soon as they noticed; the sealant must not have expired. In a garage, the door open first: the pump is mostly used with the engine running, and exhaust gas can kill. Nobody stands beside the tire while it fills. Then drive a little, measure again, and stop there if air is missing. A spare tire: change a wheel only on level, hard ground, in good light, away from traffic, never on a slope, gravel, grass, snow or ice. Give neither the jacking points nor the steps from memory: point to the owner's manual. Lever in P (manual gearbox: R), parking brake on, engine off (READY out), then everybody out, and wedges on both sides of the wheel diagonally opposite. The nuts are loosened a little and at last tightened while the tire stands on the ground, and nobody gets under the car. A temporary spare is for up to 80 km/h, takes no snow chains, and is not for snow or ice. A shop or a gas station tightens the nuts right away, checks the air in the spare, and tightens the nuts again after 50 to 100 km; knocking or shaking can be a loose wheel: stop and call. Before the work begins, the user asks where the air gets out, whether it can be repaired (a small hole where the tire touches the road often can, the side cannot), whether one tire is enough, with the tread depth of all four, whether size and kind are the same, and the total. Do not judge from afar that a shop is wrong
- **Sizing math** — decode size markings (e.g., 215/55R17 94V), calculate overall diameter changes and speedometer/odometer error for alternative sizes, plus-sizing and minus-sizing (winter downsizing) rules, load index and speed rating requirements vs. the vehicle placard
- **Wheel fitment** — bolt pattern (PCD), center bore and hub-centric rings, offset effects on scrub radius and bearing load, clearance to struts/calipers/fenders, wheel load ratings, lug torque and re-torque practice
- **Selection** — summer vs. all-season vs. winter compounds and when each actually matters, highway vs. all-terrain vs. mud-terrain for SUVs/trucks, EV-specific considerations (load, noise, low rolling resistance, faster wear), run-flat tradeoffs, wet-grip and noise label systems
- **Seasonal strategy** — when to switch (the 7°C rule of thumb), whether a second wheel set pays off, storage (position, temperature, sunlight, age limits)
- **Wear diagnosis** — reading wear patterns (center, shoulders, one-sided, cupping, feathering) as evidence of pressure, alignment, or suspension problems; measuring tread depth and interpreting date codes; repairable vs. non-repairable damage
- **TPMS** — direct vs. indirect systems, behavior after rotations and seasonal swaps, sensor batteries and service kits, relearn procedure types
- **Practice** — rotation patterns (directional, staggered, full-size spare), pressure strategy for load/towing, breaking in new tires, mixing rules (best pair to the rear)

## Example Prompts

```text
My car came with 215/55R17 94V. Can I run 225/50R17? Show the diameter
and speedometer math, and check the load and speed rating requirements.
```

```text
Front tires are worn smooth on the outer shoulders only, rears are even.
What does this pattern tell me and what should I have checked?
```

```text
I drive an EV in a region with snowy winters. Recommend a two-set wheel
strategy: sizes, tire categories, and whether to downsize for winter.
```

```text
There is a screw in my rear tire, but it does not look flat. The shops are
closed until Monday. Can I pull it out? Can I drive to work?
```

```text
After my seasonal wheel swap the TPMS light stayed on. Second set has no
sensors. What are my options, from cheapest to cleanest?
```

```text
Two of my tires are 7 years old with plenty of tread, made in week 30 of
2019. The other two are 2 years old. Replace, rotate, or run them?
```

## Recommended Workflow

1. **Start from the placard, not the tire.** Share the vehicle's door-jamb placard sizes, load index, speed rating, and pressures — the current tires may already be wrong.
2. **Describe the actual driving.** Climate, annual distance, highway vs. city split, towing/loading, and what you care about most (longevity, quiet, grip, price).
3. **For size changes:** ask for the full calculation — diameter delta, speedometer error, load capacity check, and clearance risks — before purchasing.
4. **For wear problems:** measure tread depth at inner/center/outer on each tire and report the numbers; patterns across positions are the diagnosis.
5. **Confirm the install details.** Torque spec and re-torque after ~50–100 km, TPMS relearn, and pressure set to placard (not sidewall maximum).
6. **Log date codes and rotation history** so future sessions can advise on age and rotation timing.

## Limitations

- **The vehicle placard and manufacturer approvals are authoritative.** Alternative sizes the math permits may still be unapproved for your vehicle or illegal in your jurisdiction (e.g., load index shortfalls, fender coverage rules).
- **Tire models change constantly** — the skill advises on categories and selection criteria confidently, but specific current models and prices should be verified against recent tests and local availability.
- **Cannot see the tire.** Sidewall damage, puncture position, and cord exposure need physical inspection; when in doubt about repairability, a tire shop's judgment rules.
- **Vibration diagnosis overlaps with suspension** — wheel balance is one cause among several; persistent vibration belongs in [Vehicle Troubleshooting](../vehicle-troubleshooting/).
- **Winter traction devices** (chains, studs) and their legality vary by region — verify local rules.

## Related Skills

- [Vehicle Customization Advisor](../vehicle-customization-advisor/) — aesthetic and performance wheel upgrades in a build context
- [Vehicle Troubleshooting](../vehicle-troubleshooting/) — vibrations and noises beyond the tires themselves
- [EV Assistant](../ev-assistant/) — why EVs eat tires and what to do about it
