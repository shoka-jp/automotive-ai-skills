import { aboutItself, anonymous, connectionOf, IN_A_BROWSER, isSimulated } from "./check-car.js";
import { NOT_SHOWN, withoutLateNumber } from "./vin.js";
/**
 * Writes down what was sent to the adapter and what came back, so that a
 * problem with a real car can be looked into, and tried again, without that car (test/replay.mjs plays such a file back). Nothing
 * more is sent for it. In a page the lines are in a list; in a terminal they go into a file (record.ts).
 *
 * One line for each message: the seconds since the start, then ">" and what was sent, "<" and what came back, or "!" and why
 * nothing came back. A line end inside a message is written as \r, any other unusual character as \xNN. "# end" stands at the
 * end: without it, the program was stopped or could not write.
 */
export class Recording {
    /** What has been written down, unless `write` gets it. */
    lines = [];
    inner;
    started;
    now;
    write;
    /** `command`: whether a check or a report is recorded, in the words of a terminal. `program`: what reads the car, and where. */
    constructor(target, { command = "--check", program = IN_A_BROWSER, now = () => performance.now(), write = line => { this.lines.push(line); } } = {}) {
        this.inner = target.transport;
        this.now = now;
        this.write = write;
        this.started = now();
        this.write(`# ${program} · recording of ${command} · ${isSimulated(target) ? "simulated car" : connectionOf(target)}`);
        this.write("# Holds trouble codes, sensor values, and names and software numbers of the control modules. No VIN or chassis number was asked for, and no codes were cleared.");
        this.write("# seconds, then > sent, < received, ! no answer");
    }
    get hadNul() {
        return this.inner.hadNul;
    }
    describe() {
        return this.inner.describe();
    }
    open() {
        return this.note(() => this.inner.open());
    }
    async sendRaw(cmd, timeoutMs) {
        this.line(">", cmd);
        const answer = await this.note(() => this.inner.sendRaw(cmd, timeoutMs));
        this.line("<", `${printable(forEverybody(cmd, answer))}${this.inner.hadNul ? " (with NUL)" : ""}`);
        return answer;
    }
    close() {
        return this.inner.close();
    }
    /** The car has been read. */
    end() {
        this.write("# end");
    }
    /** Errors name the port or the address, which nobody else needs to know. */
    async note(action) {
        try {
            return await action();
        }
        catch (err) {
            this.line("!", printable(anonymous(messageOf(err))));
            throw err;
        }
    }
    line(mark, text) {
        this.write(`${((this.now() - this.started) / 1000).toFixed(3)} ${mark} ${text}`);
    }
}
export const messageOf = (err) => (err instanceof Error ? err.message : String(err));
/** What the car says is needed as it is. Neither command asks for its number, but the answer to an earlier program can arrive late. */
const forEverybody = (cmd, answer) => /^09 ?02/.test(cmd) ? NOT_SHOWN : cmd.startsWith("AT") ? aboutItself(answer) : withoutLateNumber(answer, cmd.startsWith("09"));
const printable = (text) => text.replace(/[^ -[\]-~]/g, c => (c === "\r" ? "\\r" : c === "\n" ? "\\n" : c === "\\" ? "\\\\" : `\\x${(c.charCodeAt(0) & 0xff).toString(16).padStart(2, "0")}`));
