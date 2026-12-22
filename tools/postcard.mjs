import { readFileSync, writeFileSync } from "node:fs"
import { crc32, deflateSync } from "node:zlib"

const year = process.argv[2] === "--year"
const plate = year || process.argv[2] === "--field"
const voyage = plate || process.argv[2] === "--voyage"
const [seed = "17", input = voyage ? "" : "0", focus, ...extra] = process.argv.slice(voyage ? 3 : 2)
const number = (value, limit) => /^\d+$/.test(value) && Number(value) <= limit
if (!number(seed, 65535) || extra.length || (voyage
    ? input.length > 512 || (focus && (plate || !number(focus, 6)))
    : focus !== undefined || !number(input, 65535))) {
    throw Error("Use postcard SEED WATCH or voyage-card SEED LOG [DEST] or field-card / year-card SEED LOG")
}

function word(n) {
    const b = Buffer.alloc(4)
    b.writeUInt32BE(n)
    return b
}

function chunk(name, data) {
    const packet = Buffer.concat([Buffer.from(name), data])
    return Buffer.concat([word(data.length), packet, word(crc32(packet))])
}

const wasm = new WebAssembly.Module(readFileSync("build/cartograph.wasm"))
const engine = new WebAssembly.Instance(wasm).exports
const width = engine.chart_width(), height = year ? 160 : plate ? 112 : engine.chart_height()
const size = width * height
const base = engine.blood_alloc(size * 4, 8)
let watch = Number(input)
if (voyage) {
    const bytes = Buffer.from(input)
    const log = engine.blood_alloc(512, 8)
    if (bytes.length > 512) throw Error("Log exceeds 512 bytes")
    new Uint8Array(engine.memory.buffer, log, 512).set(bytes)
    const result = engine.snapshot(Number(seed), log, bytes.length, base, 16)
    if (result) throw Error("Rejected replay at order " + (result >> 8))
    const row = new Uint32Array(engine.memory.buffer, base, 16)
    watch = row[2]
    const destination = focus ? Number(focus) : row[4]
    if (year) {
        if (engine.annual_plate(+seed, log, bytes.length, base, size)) throw Error("Choose a campaign")
    } else if (plate) {
        if (engine.field_plate(+seed, log, bytes.length, base, size)) throw Error("Choose a coastal survey")
    } else {
        if (engine.raster(+seed, watch, base, size)) throw Error("Could not draw the chart")
        if (engine.scene(+seed, log, bytes.length, destination, 8, 256, base, size)) {
            throw Error("Could not draw the cutter")
        }
    }
} else {
    if (engine.raster(Number(seed), watch, base, size)) throw Error("Could not draw the chart")
    if (engine.decorate(Number(seed), 0, 0, base, size)) throw Error("Could not draw the ports")
}
const rgba = Buffer.from(engine.memory.buffer, base, size * 4)
const stride = width * 4
const filtered = Buffer.alloc((stride + 1) * height)
for (let y = 0; y < height; y++) {
    rgba.copy(filtered, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
}

const output = (year ? "build/year-" : plate ? "build/field-" : voyage ? "build/voyage-" : "build/chart-") + Number(seed) + "-" + Number(watch) + ".png"
const header = Buffer.concat([word(width), word(height), Buffer.from([8, 6, 0, 0, 0])])
writeFileSync(output, Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(filtered)),
    chunk("IEND", Buffer.alloc(0)),
]))
console.log(output)
