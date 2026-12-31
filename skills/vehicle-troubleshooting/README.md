# Vehicle Troubleshooting

**English** | [日本語](./README.ja.md) | [Español](./README.es.md)

An AI skill for symptom-first diagnosis — noises, vibrations, smells, leaks, warning lights, and drivability problems — using structured differential diagnosis to narrow causes before any parts are bought.

## Description

Vehicle Troubleshooting starts where the OBD-II scanner cannot help: "it makes a clunk over bumps," "it smells like syrup," "it pulls left when braking." The skill applies a differential-diagnosis approach — gather the symptom's full signature (when, where, under what conditions), rank probable causes, and propose discriminating tests that split the possibilities fastest and cheapest.

**Audience:** Any driver experiencing a problem, and technicians who want a structured second opinion.

## Capabilities

- Diagnose by symptom category:
  - **Noises** — squeal, grind, clunk, knock, hum, whine, tick, hiss; correlated with speed, RPM, steering, braking, or bumps
  - **Vibrations** — by speed range, under acceleration/braking/coasting, through wheel/seat/pedal
  - **Smells** — burning oil, coolant (sweet), fuel, sulfur, burnt clutch/brakes, mildew
  - **Leaks** — identify fluid by color, texture, and location under the vehicle
  - **Warning lights** — meaning, severity, and safe-to-drive assessment
  - **Drivability** — hard start, no start, stalling, rough idle, hesitation, poor fuel economy, overheating
  - **Electrical** — battery drain, dim lights, intermittent accessories, no-crank vs. no-start
- Ask targeted follow-up questions that discriminate between causes
- Rank causes by probability for the specific vehicle and mileage
- Propose the cheapest/fastest test that eliminates the most possibilities
- Give an urgency verdict: stop driving now / drive gently to a shop / monitor / cosmetic
- **Stuck in snow** (“can I sleep with the engine on?”) — say this before any question about the car. Switch the engine off: exhaust gas that gets into the car can kill, even if nobody smells anything, and a window open a little is not enough. Headache, nausea, dizziness or great sleepiness, also of a child: engine off, doors open, breathe fresh air, call the emergency number (119 in Japan). A hybrid starts its engine by itself, however quiet it is: switch the car off until READY is out. Never sleep with the engine running, and no fire inside the car. Call for help early, keep warm with clothes and blankets, and do not walk through a blizzard. Only if nobody feels ill and there is no doing without heat: first clear the snow around the exhaust pipe, and again and again while it snows; if nobody can do that, the engine stays off; never name a time that would be safe. A fully electric car makes no exhaust gas: call for help before the battery runs low
- **A car that does not go on** — first the place where it stands, again before any question about the car. On a fast road where the traffic moves: hazard lights, everybody out on the side away from the traffic and behind the barrier, if that is safe, then the emergency number; the warning triangle and the rest depend on the country. A flat tire is not changed on the shoulder there; nobody drives on it or pulls the nail out (more in [Tire & Wheel Advisor](../tire-wheel-advisor/)). Then whom to call: the rental company if it is a rental car, else the road service of the car insurance (the number is on the policy or in the app), then the automobile club, then the maker or a dealer, all of them before a firm from a web search. Before anybody sets out, have the user ask for the total with travel, night and work, for the most it can become, and for what it costs to say no on the spot, and have the sum sent as a text message. Name no towing firm and no price; for a jump start, point to the owner's manual. In Japan: 110, #9910 or the roadside phone on an expressway, 119 for smoke, fire, leaking fuel or injury, JAF 0570-00-8139 (also for people who are not members), and the consumer hotline 188 for trouble with the bill; whoever speaks no Japanese gets one short sentence for the call, in Japanese with Latin letters ([whom to call, with the questions in Japanese](https://shoka-jp.github.io/automotive-ai-skills/docs/car-stopped.html))
- **A car that does not start** — before any question about the car, say in one sentence when not to try again, and then what takes a minute and costs nothing. Not again, but a call for help (whom to call: the rule above): smoke, a smell of fuel, of something burning or of rotten eggs (everybody away from the car first; for smoke or leaking fuel, the fire service), a car that stood in water or was in an accident (a hybrid or an electric car is then neither charged nor moved), the wrong fuel, or a car that stalled or had to be stopped while driving. In a garage or in deep snow, first open the garage door and clear the exhaust pipe: exhaust gas can kill. Then only the checks that fit what the user has said, and a message on the dashboard before all others. Nothing happens, only the dashboard comes on, or no READY: the brake pedal pressed harder than usual, lever in P (manual gearbox: neutral, brake and clutch down); then the key held against the start button, because its battery may be empty (the metal key in it opens the door); then the steering wheel moved a little to both sides while trying. Still nothing, clicks or a slow turn: often a weak 12-volt battery, also on a hybrid or an electric car. A key symbol flashes: the spare key. The engine turns briskly: the fuel gauge, and no more than three tries of ten seconds; fuel, ignition or a sensor may be the reason. A loud grinding noise: no more tries. If the user has not said what happens, ask it together with the first check. A hybrid with READY on can drive, also without a sound. With a dead battery, the safest way is to have somebody come. Never give the order of the jump leads, neither from memory nor from a web page: point to the owner's manual, which is often on the maker's site, too, and say that a hybrid, an electric car or a truck with 24 volts cannot help another car, that nobody connects a battery that is cracked, swollen, leaking or frozen, and that nobody touches orange cables. Once it runs, it goes out of the garage, and nobody leaves it running in there or in deep snow; nobody drives while the red battery light stays on, or any other red light once the parking brake is off. If pressing the brake harder was what helped, somebody first looks whether the brake lights come on; if they do not, nobody drives ([the page for the owner](https://shoka-jp.github.io/automotive-ai-skills/docs/car-does-not-start.html))
- **The bill of a road service is far above its advert** — if the firm threatens the user or does not let them leave, the police come first (110 in Japan). Otherwise keep the bill, everything signed, the name of the firm and a picture of the advert, and sign nothing more. Before paying, ask the consumer office (in Japan the hotline 188) and the insurer; while nobody answers there, it is enough to tell the firm “I will ask for advice and then answer”. Do not say that the user has to pay or need not, do not judge what the law says, and do not call it fraud ([trouble with the bill](https://shoka-jp.github.io/automotive-ai-skills/docs/car-stopped.html#trouble-with-the-bill))
- Explain how to safely reproduce and characterize a symptom for diagnosis

## Example Prompts

```text
My 2016 Ford Escape makes a rhythmic humming noise above 40 mph that gets
louder in right-hand curves. What is it likely to be?
```

```text
Car cranks strongly but won't start after sitting overnight. Starts fine
when warm. 2010 VW Golf 2.5. Where do I start?
```

```text
There's a puddle of orange-pink fluid under the front of my car near the
passenger side. What is it and how urgent is this?
```

```text
Steering wheel shakes between 60-70 mph only, smooth above and below.
What does that speed-specific pattern tell you?
```

```text
Battery dies if the car sits for 3 days. Battery and alternator both test
good. How do I find a parasitic drain?
```

## Recommended Workflow

For model-specific checks, follow [reference routing](../../docs/model-reference-routing.md) using the variant, production year, and original market. The [checklist page](../../tools/vehicle-brief.html) can prepare the prompt. A reference match does not establish a fault, eligibility, or completion.

**Standalone installation:** If the repository-relative routing guide or data files are missing and you can open web pages, read the page of the car under [recalls by car](https://shoka-jp.github.io/automotive-ai-skills/cars/) and the full references that it links. The [online routing guide](https://shoka-jp.github.io/automotive-ai-skills/docs/model-reference-routing.html) says how to match them. For a car sold in Japan that is not listed there, the [makers' recall lookups](https://shoka-jp.github.io/automotive-ai-skills/docs/recall-lookups.html) lead to the official page where the user enters the chassis number. The [checklist page](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.html) works only in a browser, so point the user to it. Ask for the exact variant, production year and original market; inspect the full reference and current official sources. If the resources cannot be accessed or no profile matches, say model-specific evidence is unavailable and continue only with general guidance; for a car sold in Japan, give the user the links to the recalls by car and the makers' lookups to open themselves. A match is not a diagnosis, recall eligibility, or proof of completion.

1. **Describe the symptom's full signature.** What you sense, when it started, whether it is constant or intermittent, and what conditions trigger it (speed, RPM, temperature, steering, braking, weather).
2. **Answer the follow-up questions.** The discriminating details ("does it change when you press the clutch?") are what narrow the diagnosis.
3. **Get the ranked differential.** Ask for causes ordered by probability, with an urgency verdict.
4. **Run the discriminating tests.** Do the suggested checks and report results — each answer prunes the list.
5. **Confirm before buying parts.** Ask "what test confirms this is the cause?" before spending money.
6. **Hand off to repair.** Once confirmed, use the [Mechanic Assistant](../mechanic-assistant/) for the fix, or take the confirmed diagnosis to a shop.

## Limitations

- **Diagnosis by description is probabilistic.** Sounds and sensations are hard to describe precisely; the assistant gives likelihoods, not certainties.
- **Safety overrides diagnosis.** Brake failure symptoms, steering problems, stalling while driving, fuel smells, overheating, a red warning light that stays on (parking brake off, seat belts fastened, doors closed), a flashing warning light, and an engine light together with an engine that shakes or is weak warrant stopping the vehicle first and diagnosing second: nobody drives on, not even to a workshop. Not meant is the light with a skidding car: it flashes while it helps on a slippery road. Never try to reproduce a dangerous condition. With a fuel smell or smoke, keep everyone away from the vehicle.
- **Intermittent faults may need data logging** or professional equipment (oscilloscope, chassis ears, smoke machine) to pin down.
- **Cannot hear audio or view video** in most clients — describe the symptom, or use character of the sound (frequency, rhythm, correlation).
- **Some symptom patterns are vehicle-specific** in ways general reasoning misses; model-specific forums and TSBs remain valuable cross-checks.

## Related Skills

- [OBD-II Diagnostic Assistant](../obd2-diagnostic-assistant/) — when a warning light or stored code accompanies the symptom
- [Mechanic Assistant](../mechanic-assistant/) — executing the repair after diagnosis
- [Motorcycle Mechanic](../motorcycle-mechanic/) — two-wheeled troubleshooting
- [Service Intake Assistant](../service-intake-assistant/) — prepare a factual workshop handoff
