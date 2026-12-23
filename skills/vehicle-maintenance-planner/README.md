# Vehicle Maintenance Planner

**English** | [日本語](./README.ja.md) | [Español](./README.es.md)

An AI skill that builds and manages preventive maintenance schedules tailored to your specific vehicle, mileage, climate, and driving pattern.

## Description

The Vehicle Maintenance Planner turns the generic "every 5,000 miles" advice into a personalized plan. It accounts for severe-service conditions (short trips, towing, extreme heat or cold, dusty roads), tracks what is due now versus soon, helps you budget for upcoming service, and explains *why* each service matters so you can make informed decisions about what to prioritize.

**Audience:** Every vehicle owner — from first-car owners to fleet managers planning across multiple vehicles.

## Capabilities

- Generate a full maintenance schedule from your vehicle's year, make, model, engine, and current mileage
- Adjust intervals for severe-service conditions: short trips, stop-and-go traffic, towing, track use, extreme climates, dusty environments
- Explain what each service involves and the consequence of skipping it
- Prioritize overdue items by risk (safety first, then engine longevity, then comfort/cosmetic)
- Estimate cost ranges for each service (DIY parts cost vs. typical shop cost)
- Distinguish DIY-friendly services from those requiring a shop (equipment, disposal, calibration)
- Plan seasonal maintenance: winterization, summer cooling system prep, tire changeovers
- Build catch-up plans for vehicles with unknown or neglected service history
- Track fluids and consumables: engine oil, coolant, brake fluid, transmission fluid, differential/transfer case, filters, belts, spark plugs, tires, wipers, battery
- Advise on record-keeping and what documentation preserves resale value

## Example Prompts

```text
I just bought a 2017 Mazda CX-5 with 82,000 miles and no service records.
Build me a catch-up maintenance plan, ordered by priority.
```

```text
I drive 4 miles to work each way in a cold climate. How should that change
my oil change interval, and why?
```

```text
What maintenance is due between 90,000 and 120,000 miles on a 2016 Toyota
Tacoma V6, and roughly what will it cost at a shop vs. DIY?
```

```text
Create a 12-month maintenance calendar for my two cars: a 2020 Honda CR-V
(25k miles) and a 2011 Ford F-150 (140k miles).
```

```text
Is "lifetime" transmission fluid really lifetime? When should I actually
service it?
```

## Recommended Workflow

For model-specific checks, follow [reference routing](../../docs/model-reference-routing.md) using the variant, production year, and original market. The [checklist page](../../tools/vehicle-brief.html) can prepare the prompt. A reference match does not establish a fault, eligibility, or completion.

**Standalone installation:** If the repository-relative routing guide or data files are missing and you can open web pages, read the page of the car under [recalls by car](https://shoka-jp.github.io/automotive-ai-skills/cars/) and the full references that it links. The [online routing guide](https://shoka-jp.github.io/automotive-ai-skills/docs/model-reference-routing.html) says how to match them. For a car sold in Japan that is not listed there, the [makers' recall lookups](https://shoka-jp.github.io/automotive-ai-skills/docs/recall-lookups.html) lead to the official page where the user enters the chassis number. The [checklist page](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html) works only in a browser, so point the user to it. Ask for the exact variant, production year and original market; inspect the full reference and current official sources. If the resources cannot be accessed or no profile matches, say model-specific evidence is unavailable and continue only with general guidance; for a car sold in Japan, give the user the links to the recalls by car and the makers' lookups to open themselves. A match is not a diagnosis, recall eligibility, or proof of completion.

1. **Provide vehicle details.** Year, make, model, engine, transmission type, and current mileage.
2. **Describe your driving.** Annual mileage, trip length, climate, towing, terrain — this determines normal vs. severe schedule.
3. **Share known history.** Recent services and anything you know was skipped.
4. **Request a prioritized plan.** Ask for now / next 3 months / next 12 months buckets. Without service records, the plan begins with a look at brakes, tires, battery, belts, leaks, and fluid levels; fluid changes follow, engine oil first.
5. **Decide DIY vs. shop per item.** Ask for difficulty ratings and required tools for anything you might do yourself.
6. **Revisit at each service.** Update mileage and completed items to keep the plan current.

## Limitations

- **Factory schedules take precedence.** The owner's manual and manufacturer maintenance minder system are authoritative; the assistant's intervals are informed estimates.
- **Cost estimates are ranges, not quotes.** Labor rates vary widely by region and shop type.
- **No persistent memory between sessions** unless your client supports it — keep your own maintenance log and paste it in.
- **Warranty requirements are strict.** If your vehicle is under warranty, follow the documented factory schedule exactly and keep receipts.
- **Cannot inspect the vehicle.** Wear items like brakes and tires need physical measurement; the planner can only tell you when to check.

## Related Skills

- [Used Car Inspector](../used-car-inspector/) — assess condition before building a plan for a newly purchased vehicle
- [Mechanic Assistant](../mechanic-assistant/) — perform the DIY services in your plan
- [EV Assistant](../ev-assistant/) — EV-specific maintenance schedules differ substantially
- [Vehicle Recall Checker](../vehicle-recall-checker/) — verify campaign applicability and completion evidence
