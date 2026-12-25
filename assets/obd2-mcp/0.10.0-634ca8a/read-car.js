import { Elm327 } from "./elm327.js";
import { carReader } from "./readings.js";
/** These sections are no error when the car stays silent, but then they hold nothing. */
const HOLDS_SOMETHING = {
    read_permanent_dtcs: data => Array.isArray(data.permanent_dtcs),
    read_freeze_frame: data => Boolean(data.freeze_frame) || String(data.note).startsWith("No freeze frame stored"),
    read_live_data: data => Object.values((data.live_data ?? {})).some(sensor => "value" in sensor),
};
/** Reads the car once, as read_diagnostic_report does, and closes the connection. A problem instead of a report in which nothing could be read. */
export async function readCar(transport, { mock = false, ...options } = {}) {
    const session = { elm: new Elm327(transport), mock };
    try {
        const collected = await carReader(session, { reportSeconds: Infinity }).collectReport(options);
        const sections = "report" in collected ? Object.entries(collected.report.sections) : [];
        if ("report" in collected && sections.some(([name, { is_error, data = {} }]) => !is_error && (HOLDS_SOMETHING[name]?.(data) ?? true)))
            return { report: { schema_version: 1, ...collected.report } };
        const { error, hint } = "failure" in collected ? JSON.parse(collected.failure.content[0].text) : sections.find(([, { is_error }]) => is_error)?.[1].data ?? {};
        return { problem: { error: error ?? "The car did not answer.", ...(hint ? { hint } : {}) } };
    }
    finally {
        await session.elm.close().catch(() => undefined);
    }
}
