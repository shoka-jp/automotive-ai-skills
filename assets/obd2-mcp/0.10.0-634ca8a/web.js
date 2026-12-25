import { BLE_SERVICES, selectBleLink } from "./ble-layouts.js";
import { identify } from "./identify.js";
import { StreamTransport } from "./stream.js";
const CLOSE_TIMEOUT_MS = 2000;
const reason = (err) => (err instanceof Error ? err.message : String(err)).split("\n")[0].replace(/[\s.]+$/, "");
/** Wait for cleanup, but never for long and never with an error. */
const settled = (work, ms = CLOSE_TIMEOUT_MS) => Promise.race([Promise.resolve(work).catch(() => undefined), new Promise(resolve => setTimeout(resolve, ms))]);
export class WebSerialTransport extends StreamTransport {
    port;
    baudRate;
    reader = null;
    writer = null;
    constructor(port, baudRate = 38400) {
        super();
        this.port = port;
        this.baudRate = baudRate;
    }
    describe() { return `serial:browser@${this.baudRate}`; }
    async open() {
        const gen = this.beginOpen();
        // The default buffer of 255 bytes overflows when the page is busy for a moment.
        await this.port.open({ baudRate: this.baudRate, bufferSize: 4096 });
        this.writer = this.port.writable.getWriter();
        void this.listen(gen);
    }
    /**
     * A break or a framing error, as at the wrong speed, ends the stream but not the connection: the port then has a new stream. When the
     * device is gone, it has none.
     */
    async listen(gen) {
        const text = new TextDecoder("latin1");
        let problem = new Error("Serial adapter connection closed");
        while (gen === this.generation && this.port.readable) {
            const reader = (this.reader = this.port.readable.getReader());
            try {
                for (let part = await reader.read(); !part.done; part = await reader.read())
                    this.onData(text.decode(part.value, { stream: true }), gen);
                break;
            }
            catch (err) {
                problem = new Error(`Serial adapter connection closed: ${reason(err)}`);
            }
            finally {
                reader.releaseLock();
            }
        }
        this.fail(problem, gen);
    }
    write(data) {
        const gen = this.generation;
        this.writer?.write(new TextEncoder().encode(data)).catch(err => this.fail(new Error(`Serial adapter connection closed: ${reason(err)}`), gen));
    }
    async close() {
        this.endConnection();
        const { reader, writer } = this;
        this.reader = this.writer = null;
        // close() of the port fails as long as somebody holds one of its streams.
        await settled(reader?.cancel());
        await settled(writer?.abort());
        try {
            writer?.releaseLock();
        }
        catch { /* already gone */ }
        await settled(this.port.close());
    }
}
/** For navigator.bluetooth.requestDevice(): without optionalServices the browser hides the services from the page. */
export const BLE_NAMES = ["OBD", "IOS-V", "V-LINK", "Vlink", "vLink", "Vgate", "vgate", "iCar", "VEEPEAK", "Veepeak", "Viecar", "Carista", "KONNWEI", "ELM"];
export const bleRequest = (all = false) => (all
    ? { acceptAllDevices: true, optionalServices: BLE_SERVICES }
    : { filters: [...BLE_SERVICES.map(service => ({ services: [service] })), ...BLE_NAMES.map(namePrefix => ({ namePrefix }))], optionalServices: BLE_SERVICES });
const CONNECT_TIMEOUT_MS = 25000;
const PROPERTIES = ["notify", "indicate", "write", "writeWithoutResponse"];
export class WebBluetoothTransport extends StreamTransport {
    device;
    connectTimeoutMs;
    link = null;
    writing = Promise.resolve();
    listening = new AbortController();
    constructor(device, connectTimeoutMs = CONNECT_TIMEOUT_MS) {
        super();
        this.device = device;
        this.connectTimeoutMs = connectTimeoutMs;
    }
    describe() { return "ble:browser"; }
    async open() {
        const gen = this.beginOpen();
        const { signal } = (this.listening = new AbortController());
        const timer = setTimeout(() => this.device.gatt?.disconnect(), this.connectTimeoutMs);
        this.device.addEventListener("gattserverdisconnected", () => this.fail(new Error("Bluetooth LE adapter connection closed"), gen), { signal });
        try {
            const server = await this.device.gatt.connect();
            const services = [];
            // One after the other: a second question at the same time is refused.
            for (const service of await server.getPrimaryServices()) {
                const characteristics = (await service.getCharacteristics()).map(at => ({ uuid: at.uuid, properties: PROPERTIES.filter(name => at.properties[name]), at }));
                services.push({ uuid: service.uuid, characteristics });
            }
            const link = selectBleLink(services);
            if (!link)
                throw new Error("No known serial layout on this Bluetooth LE device, so nothing was sent to it");
            const text = new TextDecoder("latin1");
            link.notify.at.addEventListener("characteristicvaluechanged", () => { const { value } = link.notify.at; if (value)
                this.onData(text.decode(value), gen); }, { signal });
            await link.notify.at.startNotifications();
            this.link = link;
            this.writing = Promise.resolve();
        }
        catch (err) {
            const error = new Error(`Could not connect to the Bluetooth LE adapter: ${reason(err)}`);
            this.fail(error, gen);
            await this.close();
            throw error;
        }
        finally {
            clearTimeout(timer);
        }
    }
    write(data) {
        const { link, generation: gen } = this;
        if (!link)
            throw new Error("Bluetooth LE adapter is not connected");
        const bytes = new TextEncoder().encode(data);
        this.writing = this.writing.then(async () => {
            for (let i = 0; i < bytes.length && this.generation === gen; i += 20) {
                const part = bytes.slice(i, i + 20);
                await (link.withoutResponse ? link.write.at.writeValueWithoutResponse(part) : link.write.at.writeValueWithResponse(part));
            }
        }).catch(err => this.fail(new Error(`Bluetooth LE adapter did not accept the data: ${reason(err)}`), gen));
    }
    async close() {
        this.endConnection();
        this.listening.abort();
        this.link = null;
        this.device.gatt?.disconnect();
    }
}
/** USB adapters are usually set to 38400 baud; some low-cost ones use 115200 or 9600. Bluetooth has no speed. */
const RATES = [38400, 115200, 9600];
/** Which speed the adapter on this port has. Asks only the adapter (ATZ), and leaves the port closed. */
export async function probeSerial(port, { rates = RATES, timeoutMs = 4000, tell = (_rate) => { } } = {}) {
    let last = { problem: "silent" };
    for (const baudRate of port.getInfo().bluetoothServiceClassId === undefined ? rates : rates.slice(0, 1)) {
        tell(baudRate);
        const transport = new WebSerialTransport(port, baudRate);
        try {
            await transport.open();
            const answer = await identify(transport, timeoutMs);
            if (answer.status !== "not_elm327")
                return { baudRate, adapter: answer.adapter };
            last = { problem: "not_elm327", detail: answer.detail };
        }
        catch (err) {
            const detail = reason(err);
            if (!/^Timeout waiting/.test(detail))
                last = { problem: "error", detail };
        }
        finally {
            await transport.close();
        }
    }
    return last;
}
