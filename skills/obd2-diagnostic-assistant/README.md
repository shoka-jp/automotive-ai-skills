# OBD-II Diagnostic Assistant

**English** | [日本語](./README.ja.md) | [Español](./README.es.md)

An AI skill for interpreting OBD-II diagnostic trouble codes (DTCs), freeze frame data, and live sensor readings — turning scanner output into a structured diagnostic plan.

## Description

The OBD-II Diagnostic Assistant helps you go from "check engine light is on" to a prioritized list of probable causes and tests. It explains what each code actually monitors, distinguishes root causes from downstream effects, and helps you interpret live data (fuel trims, O2 sensor waveform behavior, MAF readings) so you fix the fault instead of just replacing the part named in the code.

**Audience:** DIYers with a code reader, professional technicians, and anyone deciding whether a warning light is urgent.

## Capabilities

- Explain any standardized DTC (P0xxx/P2xxx/P3xxx powertrain, B/C/U codes) in plain language: what is monitored, how the test runs, and what sets the code
- Interpret manufacturer-specific codes (P1xxx) with the caveat that definitions vary by make
- Analyze multiple simultaneous codes and identify likely causal relationships (e.g., a misfire code plus a lean code pointing to a vacuum leak)
- Interpret freeze frame data to reconstruct the conditions when the fault occurred
- Guide live-data diagnosis: short/long-term fuel trims, O2 sensor switching, MAF g/s vs. expected, coolant temp plausibility, EVAP monitor status
- Explain readiness monitors and what it takes to pass emissions inspection after clearing codes
- Explain the OBD inspection (OBD検査) that some newer cars get in the Japanese 車検. The remarks of the registration certificate show which ("OBD検査対象"; very new cars may not need it yet), not the model year. An official app judges the voltage, the warning light, readiness, communication with the emission and safety systems, and certain trouble codes (特定DTC), which fail the car even with the light off. This project does not know how many monitors may be incomplete or which voltage is enough: do not use American numbers. Before the inspection: after a new battery or cleared codes, and with no warning light on, drive as usual for some days; and ask the workshop that does the inspection or service for an early check with the app (OBD確認). Owners cannot use the app; a workshop, as far as we know, only for cars that it has serviced. More in the [checklist for the 車検](../../docs/ja/shaken-checklist.md) (Japanese)
- Distinguish "drive it home" from "tow it" severity levels. A flashing engine light, an engine light together with an engine that shakes or is weak, a red oil pressure light, overheating, smoke that does not come from the exhaust, a fuel smell, and loss of braking or steering mean "tow it": say first to stop where it is safe, switch the engine off, and have the car towed; with such smoke or a fuel smell, everyone leaves the car and stays away. Any other red warning light that stays on although the parking brake is off, all seat belts are fastened and the doors are closed (battery, coolant temperature, brakes), and an engine that stalls while driving, mean the same: no drive home and none to the workshop. Say whom to call, too: the road service of the car insurance before any firm from a web search, and to ask for the total price before anybody sets out. In Japan, 110 comes first on an expressway and 119 at smoke, fire or leaking fuel, then the insurer, then JAF; the consumer hotline 188 helps with a bill ([whom to call and what to ask](https://shoka-jp.github.io/automotive-ai-skills/docs/car-stopped.html)). Ask for codes only after that
- Recommend which tests to run and in which order to confirm a diagnosis before buying parts
- Explain OBD-II protocols, connector pinout basics, and scanner capability differences (code reader vs. bidirectional scan tool)

## Example Prompts

```text
My 2015 Honda Civic shows P0420. Does this always mean the catalytic
converter is bad? What should I test before replacing it?
```

```text
I have P0171 and P0174 together on a V6. What does it mean that both banks
are lean, and where do I start?
```

```text
Here's my freeze frame data for a P0300 random misfire: [paste data].
What was the engine doing when the code set?
```

```text
My long-term fuel trim is +18% at idle but drops to +3% at cruise.
What does that pattern suggest?
```

```text
I cleared my codes but the smog check says "monitors not ready."
How do I complete the drive cycle for a 2018 Toyota Camry?
```

## Recommended Workflow

1. **Pull all codes, including pending codes.** Report every code, not just the first one — the combination matters.
2. **Capture freeze frame data before clearing anything.** Clearing codes erases the evidence.
3. **Share vehicle context.** Year, make, model, engine, mileage, recent repairs, and how the vehicle currently behaves.
4. **Ask for a causal analysis.** Which code is the root cause and which are symptoms?
5. **Run the recommended tests cheapest-first.** Visual inspection and live data before parts replacement.
6. **Confirm the fix.** Clear codes, complete the relevant drive cycle, and verify the monitors run and pass.

## Limitations

- **Codes identify failed tests, not failed parts.** A P0420 means the catalyst efficiency test failed — the cause may be a sensor, an exhaust leak, or the converter. The assistant reasons about probability; physical testing confirms.
- **Manufacturer-specific codes (P1xxx, and most B/C/U codes) vary by make.** Definitions should be verified against manufacturer documentation.
- **Cannot read your scanner.** You must transcribe or paste the codes and data accurately; a mistyped code leads to a wrong analysis.
- **Live-data interpretation depends on data quality.** Cheap ELM327 clones can report slow or inaccurate values.
- **Pre-1996 (US) / pre-2001 (EU petrol) vehicles** generally predate OBD-II and need different approaches.

## Read your own car with obd2-mcp

With [obd2-mcp](https://github.com/shoka-jp/obd2-mcp) and an ELM327 adapter, Claude can read the codes, freeze frame and live data directly instead of you pasting them. For a real car, use v0.10.0 or later: on cars with CAN (most cars since about 2008), earlier versions usually showed an error instead of the codes when there were three or more. Its `check_engine_light` prompt follows the workflow above, `inspection_check` checks readiness before an emissions inspection, and `watch_live_data` shows how values such as coolant temperature change while the car is parked. From v0.8.0, `after_repair_check` checks whether a fault has come back after a repair, and `compare_diagnostic_reports` shows what changed between two readings (for example before and after the repair). From v0.9.0, `read_monitor_tests` gives the car's own self-test results with their limits and misfire counts per cylinder, which helps with misfire (P0300–P0312), catalyst, oxygen-sensor and EVAP codes. To take the car to a workshop, the `workshop_handover` prompt collects one timestamped report (`read_diagnostic_report`) and writes a short note for the mechanic without adding a diagnosis; from v0.9.0, `format_diagnostic_report` turns that report into readable Markdown (English or Japanese) with unavailable values and errors still shown and no VIN. Read it before you share it. No internet at the car? From v0.10.0, the terminal command `obd2-mcp --report` reads the car without Claude and can save the result as a text file (English or Japanese) that you attach to a chat later ([how to prepare it at home](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/adapters.md#without-internet-at-the-car)). Without a car, try the [simulated vehicle](../../docs/try-obd2-mcp.md).

## Related Skills

- [Vehicle Troubleshooting](../vehicle-troubleshooting/) — when there is no code, only a symptom
- [Mechanic Assistant](../mechanic-assistant/) — for executing the repair once diagnosed
- [EV Assistant](../ev-assistant/) — EVs use OBD ports differently; high-voltage diagnostics differ
