import { adapterNote } from "./adapter-note.js";
import { Elm327 } from "./elm327.js";
import { hidePlaces } from "./hide.js";
import { atTerminal } from "./hints.js";
import { carReader } from "./readings.js";
import { isName } from "./stream.js";
import { CHASSIS_NUMBER, withoutLateNumber } from "./vin.js";
/**
 * `obd2-mcp --check`: a short, read-only test of a real adapter and car that
 * prints a Markdown summary to paste into the "Real setup report" issue form.
 * It never reads the VIN or chassis number or clears codes, and it leaves out port names,
 * network addresses and other identifying details.
 */
export const REPORT_FORM = "https://github.com/shoka-jp/obd2-mcp/issues/new?template=hardware-report.yml";
export const TROUBLESHOOTING = "https://github.com/shoka-jp/obd2-mcp/blob/main/docs/troubleshooting.md";
/** Used when the adapter did not answer and the error carries no hint of its own (for example a port that does not exist). */
const NO_ADAPTER_NEXT_STEP = "Check the connection value with obd2-mcp --list-ports, or run obd2-mcp --check without --connection to look for the adapter.";
const NO_BLE_ADAPTER_NEXT_STEP = "Check that Bluetooth is on and the extra package is installed (docs/adapters.md), turn the ignition on, keep the adapter close to the computer and disconnect it from any phone app, or run obd2-mcp --check --ble to look for it.";
/** Windows, network and POSIX paths and file: URLs. Folder names can contain spaces, so it rather removes too much than leave a part of the user's name. */
const FILE_PATH = /(?:file:\/\/|\b[a-z]:[\\/]|\\\\|(?<![\w./])\/(?=[\w.@-]))(?:[^\n"'`<>|*?:]|'(?=\w))*/gi;
/** Cut a long text between two words, unless a very long "word" would be lost, such as a sentence in Japanese. */
const shorten = (text, max) => (text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S{0,30}$/, "")}…`);
/** A text without anything that could identify the computer, network or vehicle. */
export const anonymous = (text) => hidePlaces(text, place => `<${place}>`)
    .replace(FILE_PATH, "<path>")
    .replace(/\b[A-HJ-NPR-Z0-9]{17}\b/g, "<VIN>")
    .replace(new RegExp(`\\b${CHASSIS_NUMBER.source}\\b`, "g"), "<chassis number>");
/**
 * The same for what the adapter says about itself, which can hold an address. And the answer of the car to an earlier program,
 * with the number of the car, can arrive late, in front of the adapter's name.
 */
export const aboutItself = (answer) => withoutLateNumber(anonymous(answer).replace(/(?:[\dA-F][: ]?){12,}/gi, "<data>"));
/** A text for the table of the summary: one line, and not too long. */
export function scrub(text) {
    const clean = anonymous(text)
        .replace(/\s+/g, " ")
        .trim()
        .replace(/ See docs\/\S+$/, ""); // the summary has its own next step
    return shorten(clean, 160);
}
/** The same adapter; what it says about itself is noted. */
function listenTo(inner, heard) {
    return {
        describe: () => inner.describe(), open: () => inner.open(), close: () => inner.close(),
        get hadNul() { return inner.hadNul; },
        async sendRaw(cmd, timeoutMs) {
            const answer = await inner.sendRaw(cmd, timeoutMs);
            if (cmd.startsWith("AT") && /(?:^|[\r\n])\s*\?\s*$/.test(answer))
                heard.unknown.add(cmd);
            if (cmd === "ATZ")
                heard.name = answer.split(/[\r\n]+/).filter(isName).at(-1) ?? heard.name;
            return answer;
        },
    };
}
/** `program`: what reads the car, for the first line of the summary. */
export async function checkCar(target, program, now = () => Date.now()) {
    const heard = { unknown: new Set() };
    const elm = new Elm327(listenTo(target.transport, heard));
    const car = carReader({ elm, mock: target.mock });
    const steps = [];
    const facts = {};
    // The hint of the first failed step only: later failures usually repeat it.
    let failed = false;
    let firstHint;
    const noteFailure = (hint) => {
        if (!failed && typeof hint === "string")
            firstHint = atTerminal(hint);
        failed = true;
    };
    const call = async (label, read, summarise) => {
        const started = now();
        let result;
        try {
            const response = await read();
            const data = JSON.parse(response.content[0].text);
            // Sensor support that was read only in part is marked as an error without naming one: show what was read.
            const error = response.isError ? data.error : undefined;
            if (error !== undefined)
                noteFailure(data.hint);
            result = error !== undefined ? `failed: ${scrub(String(error))}` : summarise(data);
        }
        catch (err) {
            noteFailure();
            result = `failed: ${scrub(err instanceof Error ? err.message : String(err))}`;
        }
        steps.push({ label, result, ms: now() - started });
        return result;
    };
    try {
        await call("Adapter answers (ATZ, ATI)", () => car.connectionStatus(), d => {
            facts.name = String(d.adapter ?? "unknown");
            if (typeof d.battery_voltage === "string")
                facts.voltage = scrub(d.battery_voltage);
            return "OK";
        });
        await call("Supported sensors (0100 onwards)", () => car.readSupportedPids(), d => {
            const supported = Array.isArray(d.supported_sensor_names) ? d.supported_sensor_names.length : 0;
            const unknown = Array.isArray(d.unknown_sensor_names) ? d.unknown_sensor_names.length : 0;
            return `OK: ${supported} supported${unknown ? `, ${unknown} unknown` : ""}`;
        });
        await call("Live values (01)", () => car.readLiveData({}), d => {
            const values = Object.values((d.live_data ?? {}));
            const read = values.filter(v => typeof v.value === "number").length;
            return read > 0 ? `OK: ${read} of ${values.length} read` : `none of ${values.length} read`;
        });
        await call("Trouble codes (03, 07)", () => car.readDtcs(), d => {
            const part = Array.isArray(d.stored_dtcs_incomplete) ? d.stored_dtcs_incomplete.length : undefined;
            const stored = part !== undefined ? (typeof d.dtc_count === "number" ? `${part} of ${d.dtc_count}` : `${part} or more`) : Array.isArray(d.stored_dtcs) ? d.stored_dtcs.length : "unknown";
            const pending = Array.isArray(d.pending_dtcs) ? d.pending_dtcs.length : "unknown";
            const modules = Array.isArray(d.modules) ? `, from ${d.modules.length} control module${d.modules.length === 1 ? "" : "s"}` : "";
            return `OK: ${stored} stored, ${pending} pending, warning light ${d.mil_on === true ? "on" : d.mil_on === false ? "off" : "unknown"}${modules}`;
        });
        await call("Permanent codes (0A)", () => car.readPermanentDtcs(), d => Array.isArray(d.permanent_dtcs) ? `OK: ${d.permanent_dtcs.length}` : "no answer or not supported");
        await call("Freeze frame (02)", () => car.readFreezeFrame(), d => d.freeze_frame ? "OK: stored" : typeof d.note === "string" && /^No freeze frame stored/.test(d.note) ? "OK: none stored" : "no answer");
        await call("Readiness (0101)", () => car.readReadiness(), d => {
            const engine = d.engine_type === "compression_ignition" ? "diesel" : d.engine_type === "spark_ignition" ? "petrol" : "engine type unknown";
            return `OK: ${d.complete_count} of ${d.supported_count} complete (${engine})`;
        });
        await call("Control modules (09 with headers)", () => car.readEcuInfo(), d => {
            if (typeof d.protocol === "string")
                facts.protocol = d.protocol;
            if (d.supported !== true)
                return typeof d.note === "string" ? `not supported: ${shorten(scrub(d.note), 90)}` : "not supported";
            const modules = Array.isArray(d.modules) ? d.modules : [];
            return `OK: ${modules.length} module${modules.length === 1 ? "" : "s"}`;
        });
        await call("Monitor tests (06 with headers)", () => car.readMonitorTests(), d => {
            if (d.supported !== true)
                return typeof d.note === "string" ? `not supported: ${shorten(scrub(d.note), 90)}` : "not supported";
            const c = (d.counts ?? {});
            return `OK: ${c.pass} pass, ${c.fail} fail, ${c.not_run} not run${Array.isArray(d.misfire_counts) ? `, misfire counts for ${d.misfire_counts.length} cylinders` : ""}`;
        });
    }
    finally {
        await elm.close().catch(() => undefined);
    }
    // An adapter that does not know a necessary command (ATSP0) cannot be started, but it has said its name before that.
    const name = facts.name ?? heard.name;
    const adapter = name && scrub(aboutItself(name));
    const about = adapter && adapterNote(adapter);
    const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;
    // A plain next step under the table. The hints are fixed texts (see hints.ts), so they carry no port name or address of this computer.
    const nextStep = !adapter
        ? [`**The adapter did not answer, so the other steps could not run.** What to try: ${firstHint ?? (target.kind === "ble" ? NO_BLE_ADAPTER_NEXT_STEP : NO_ADAPTER_NEXT_STEP)} More: ${TROUBLESHOOTING}`, ""]
        : firstHint
            ? [`What to try for the first failed step: ${firstHint} More: ${TROUBLESHOOTING}`, ""]
            : [];
    return [
        "### obd2-mcp check",
        "",
        `- ${program}`,
        `- Connection: ${target.kind} (${target.how})`,
        `- Adapter: ${adapter ?? "no answer"}`,
        ...(about ? [`- About this adapter: ${about}`] : []),
        ...(heard.unknown.size ? [`- Commands that it did not know: ${[...heard.unknown].join(", ")}`] : []),
        `- Voltage at the port: ${facts.voltage ?? "unknown"}`,
        `- Protocol: ${facts.protocol ?? "unknown"}`,
        ...(target.mock ? ["- **Simulated vehicle: this is not a real setup.**"] : []),
        "",
        "| Step | Result | Time |",
        "|---|---|---|",
        ...steps.map(s => `| ${s.label} | ${s.result.replace(/\|/g, "/")} | ${seconds(s.ms)} |`),
        "",
        ...nextStep,
        "Read-only: no VIN or chassis number was read and no codes were cleared. Port names and network addresses are left out.",
        `Paste this into the real setup report: ${REPORT_FORM}`,
    ].join("\n");
}
