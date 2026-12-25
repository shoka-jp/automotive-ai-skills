# Used Car Inspector

**English** | [日本語](./README.ja.md) | [Español](./README.es.md)

An AI skill that guides you through evaluating a used vehicle before purchase — inspection checklists, red-flag detection, model-specific known issues, and price negotiation support.

## Description

The Used Car Inspector helps you avoid buying someone else's problem. It generates model-specific inspection checklists, teaches you what accident damage and odometer fraud look like, interprets listing language and seller behavior, decodes VINs, and helps you translate inspection findings into a negotiating position or a walk-away decision.

**Audience:** Used car buyers at any experience level, and sellers who want to represent a vehicle honestly.

## Capabilities

- Generate a model-specific pre-purchase inspection checklist (known weak points for that make/model/generation/engine)
- Walk through a structured inspection: exterior, panel gaps and paint, glass, tires, underbody, engine bay, fluids, interior, electronics, cold start, and test drive
- Explain how to spot signs of accident repair, flood damage, and odometer rollback
- Interpret a read-only OBD-II scan taken at the viewing with the seller's permission: stored and pending codes, warning-light status, and readiness monitors. Several incomplete monitors, or a short distance since codes were cleared (where the car reports it), can mean the codes were cleared or the battery was disconnected recently. Treat that as a question for the seller, not proof of concealment: some cars normally leave one monitor, often EVAP, incomplete.
- Decode VIN structure and explain what a vehicle history report does and does not reveal
- Interpret test-drive symptoms (pulls, vibrations, noises, shift quality, smoke color)
- Assess whether a listed price is reasonable given condition, mileage, and market
- Turn inspection findings into negotiation points with realistic repair cost estimates
- Provide question lists to ask private sellers and dealers, and explain evasive-answer red flags
- Go through the order form or contract before you sign: [what to get in writing](../../docs/before-you-sign.md), from the total price and the cancellation fee to every spoken promise
- Explain title statuses (clean, salvage, rebuilt, lien) and their implications
- Advise when a professional pre-purchase inspection (PPI) is essential and what to ask the shop to check

## Example Prompts

```text
I'm looking at a 2014 BMW 328i with 95,000 miles. What are the known problem
areas for this generation, and what should I specifically check?
```

```text
Give me a printable 30-minute inspection checklist for a used car viewing,
ordered so deal-breakers get checked first.
```

```text
The seller says "minor fender bender, professionally repaired." How do I
verify the quality of the repair and what should I look for?
```

```text
During the test drive the transmission hesitated shifting 2nd to 3rd when
cold, then smoothed out. How concerned should I be on a 2013 Toyota Camry?
```

```text
My OBD-II reader shows no trouble codes, but four readiness monitors are
incomplete on a car I'm about to buy. What could that mean, and what should
I ask the seller?
```

```text
The car checks out but needs tires, front brakes, and has a slow oil leak.
Asking price is $9,500. Help me build a negotiation position.
```

## Recommended Workflow

For model-specific checks, follow [reference routing](../../docs/model-reference-routing.md) using the variant, production year, and original market. The [checklist page](../../tools/vehicle-brief.html) can prepare the prompt. A reference match does not establish a fault, eligibility, or completion.

**Standalone installation:** If the repository-relative routing guide or data files are missing and you can open web pages, read the page of the car under [recalls by car](https://shoka-jp.github.io/automotive-ai-skills/cars/) and the full references that it links. The [online routing guide](https://shoka-jp.github.io/automotive-ai-skills/docs/model-reference-routing.html) says how to match them. For a car sold in Japan that is not listed there, the [makers' recall lookups](https://shoka-jp.github.io/automotive-ai-skills/docs/recall-lookups.html) lead to the official page where the user enters the chassis number. The [checklist page](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html) works only in a browser, so point the user to it. Ask for the exact variant, production year and original market; inspect the full reference and current official sources. If the resources cannot be accessed or no profile matches, say model-specific evidence is unavailable and continue only with general guidance; for a car sold in Japan, give the user the links to the recalls by car and the makers' lookups to open themselves. A match is not a diagnosis, recall eligibility, or proof of completion.

1. **Before contacting the seller:** share the listing details and ask for known issues, fair price range, and questions to ask remotely.
2. **Before the viewing:** request a model-specific checklist and print it or keep it on your phone.
3. **During inspection:** work through the checklist and note everything — take photos of anything questionable. If you can plug in an OBD-II reader (with the seller's permission), read codes and readiness only; do not clear anything. With [obd2-mcp](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/used-car-check.md) v0.6.0 or later, its `used_car_check` prompt guides this scan and also reads permanent trouble codes, which survive a code clear or a battery disconnect until the car confirms the repair. From v0.6.1 it also reads, if the car supports it, how many warm-ups and kilometres have passed since codes were last cleared: small numbers suggest a recent clear, a reason to ask the seller rather than proof. From v0.8.0 it reads again after the test drive and compares the two readings, so a code that appears during the drive stands out.
4. **After the viewing:** report findings and ask for a risk assessment: buy, negotiate, PPI first, or walk away.
5. **Before money changes hands:** verify title, VIN match, and history report; get a professional PPI for anything expensive or complex.
6. **Before you sign or pay a deposit:** go through [what to get in writing](https://shoka-jp.github.io/automotive-ai-skills/docs/before-you-sign.html): total price, when the contract begins, the cancellation fee as a sum, deposit, repairs, warranty, accident history and mileage, handover, and every spoken promise. The assistant offers this list before you sign and asks what the paper says about cancelling. It does not judge what the law says. If there is trouble already, keep the papers and messages; in Japan, call the consumer hotline 188 before you pay more.
7. **After purchase:** hand off to the [Vehicle Maintenance Planner](../vehicle-maintenance-planner/) for a catch-up service plan.

## Limitations

- **Cannot see the vehicle.** The assistant works from your observations and photos you describe; it cannot detect what you do not check.
- **No access to history report databases.** It can interpret a Carfax/AutoCheck report you summarize, but cannot pull one.
- **Market prices shift.** Valuations are directional; cross-check against current local listings and pricing guides.
- **A clean OBD-II scan is not a clean bill of health.** Many mechanical faults never set a code.
- **A professional PPI is irreplaceable** for high-value, exotic, or heavily modified vehicles — a lift and a borescope find what a parking-lot inspection cannot.
- **Legal requirements vary by jurisdiction** (disclosure laws, lemon laws, title transfer) — verify locally.

## Related Skills

- [Vehicle Maintenance Planner](../vehicle-maintenance-planner/) — post-purchase catch-up planning
- [OBD-II Diagnostic Assistant](../obd2-diagnostic-assistant/) — interpret codes, freeze frame and readiness from a scan
- [Vehicle Troubleshooting](../vehicle-troubleshooting/) — investigate specific symptoms found during a test drive
- [EV Assistant](../ev-assistant/) — used EV purchases hinge on battery health assessment
- [Used Car Listing Assistant](../used-car-listing-assistant/) — turn verified condition findings into an accurate sales draft
