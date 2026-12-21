import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const module = new WebAssembly.Module(readFileSync("build/cartograph.wasm"))
const engine = new WebAssembly.Instance(module).exports
const width = engine.chart_width(), height = engine.chart_height()
const size = width * height
const base = engine.blood_alloc(size * 4 + 8, 8)
const ptr = base + 4
const guard = new Uint32Array(engine.memory.buffer, base, size + 2)
const frame = guard.subarray(1, size + 1)
const centers = engine.blood_alloc(56, 8)
const sites = new Uint32Array(engine.memory.buffer, centers, 14)

guard.fill(1234)
assert.equal(engine.raster(17, 0, ptr, size - 1), 255)
assert.equal(engine.raster(-1, 0, ptr, size), 255)
assert.equal(engine.raster(17, 65536, ptr, size), 255)
assert(guard.every(n => n === 1234))

function draw(seed, watch) {
    assert.equal(engine.raster(seed, watch, ptr, size), 0)
    assert.equal(guard[0], 1234)
    assert.equal(guard.at(-1), 1234)
    assert(frame.every(n => n >>> 24 === 255))
    assert.equal(engine.island_centers(seed, centers, 14), 0)
    return frame.slice()
}

function sand(chart) {
    let count = 0
    for (const n of chart) {
        if (n === 0xff91daf3 || n === 0xffa5e5f7 || n === 0xff77bee7) count++
    }
    return count
}

const home = draw(17, 0)
assert.deepEqual(draw(17, 6), home)
for (const seed of [0, 1, 17, 86, 65535]) {
    const low = draw(seed, 0)
    const high = draw(seed, 3)
    assert(sand(low) > sand(high))
    assert(!low.every((n, i) => n === high[i]))
    if (seed !== 17) assert(!low.every((n, i) => n === home[i]))
    for (let i = 0; i < 7; i++) {
        const [x, y] = sites.subarray(2 * i, 2 * i + 2)
        assert(x > 75 && x < width - 75 && y > 70 && y < height - 70)
        const anchor = width * y + x
        assert.equal(low[anchor], high[anchor])
    }
}
function decorate(lights, tick) {
    frame.set(home)
    assert.equal(engine.decorate(17, lights, tick, ptr, size), 0)
    assert.equal(guard[0], 1234)
    assert.equal(guard.at(-1), 1234)
    return frame.slice()
}

draw(17, 0)
const village = decorate(0, 0)
assert.deepEqual(decorate(0, 576), village)
assert(!decorate(0, 8).every((n, i) => n === village[i]))
for (let port = 0; port < 7; port++) {
    const [x, y] = sites.subarray(2 * port, 2 * port + 2)
    let blocks = 0
    for (let j = y - 64; j < y + 30; j++) {
        for (let i = x - 40; i < x + 40; i++) {
            if (village[j * width + i] !== home[j * width + i]) blocks++
        }
    }
    assert(blocks > 700, "sparse harbor " + port)
    if (!port || port % 2) continue
    const light = decorate(1 << (port / 2 - 1), 0)
    let changes = 0
    light.forEach((value, i) => {
        if (value === village[i]) return
        assert(Math.abs(i % width - x) <= 18)
        assert(Math.abs(Math.floor(i / width) - (y - 41)) <= 5)
        changes++
    })
    assert(changes > 70)
}
assert.equal(engine.decorate(17, 8, 0, ptr, size), 255)
console.log("Five tidal charts, seven populated ports and three local lanterns passed")
