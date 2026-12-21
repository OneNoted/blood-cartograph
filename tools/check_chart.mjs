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
console.log("Five charts retain dry harbors as beaches retreat at high tide")
