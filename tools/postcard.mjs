import { readFileSync, writeFileSync } from "node:fs"
import { crc32, deflateSync } from "node:zlib"

const [seed = "17", watch = "0", ...extra] = process.argv.slice(2)
if (extra.length || [seed, watch].some(n => !/^\d+$/.test(n) || Number(n) > 65535)) {
    throw Error("Use postcard SEED WATCH with integers in 0 through 65535")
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
const width = engine.chart_width(), height = engine.chart_height()
const size = width * height
const base = engine.blood_alloc(size * 4, 8)
if (engine.raster(Number(seed), Number(watch), base, size)) throw Error("Could not draw the chart")
if (engine.decorate(Number(seed), 0, 0, base, size)) throw Error("Could not draw the ports")
const rgba = Buffer.from(engine.memory.buffer, base, size * 4)
const stride = width * 4
const filtered = Buffer.alloc((stride + 1) * height)
for (let y = 0; y < height; y++) {
    rgba.copy(filtered, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
}

const output = "build/chart-" + Number(seed) + "-" + Number(watch) + ".png"
const header = Buffer.concat([word(width), word(height), Buffer.from([8, 6, 0, 0, 0])])
writeFileSync(output, Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(filtered)),
    chunk("IEND", Buffer.alloc(0)),
]))
console.log(output)
