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

const input = engine.blood_alloc(512, 8)
const bytes = Buffer.from(engine.memory.buffer, input, 512)
function render(path, focus = 0, tick = 0, travel = 256, expected = 0) {
    bytes.write(path)
    frame.set(home)
    const result = engine.scene(17, input, path.length, focus, tick, travel, ptr, size)
    assert.equal(result, expected)
    assert.equal(guard[0], 1234)
    assert.equal(guard.at(-1), 1234)
    if (expected !== 0) assert.deepEqual(frame, home)
    return frame.slice()
}

render("ow1", 0, 0, 256, 772)
render("", 14, 0, 256, 255)
render("", 0, 0, 257, 255)
const moving = render("ow6", 6, 8, 128)
assert.deepEqual(moving, render("ow6", 6, 8, 128))
assert(!moving.every((n, i) => n === home[i]))
const docked = render("ow6", 6, 8, 256)
assert(!moving.every((n, i) => n === docked[i]))
let changes = 0
const course = render("ow6", 2, 8)
course.forEach((n, i) => { if (docked[i] !== n) changes++ })
assert(changes > 100)
for (const path of ["owg6l1o+2l3g4wl.....0", "6161", ".".repeat(32)]) {
    const last = render(path)
    assert(last.every(n => n >>> 24 === 255))
}
const hidden = render("s", 0, 0)
const cloud = (path, travel, port) => {
    const current = render(path, 0, 0, travel)
    const [x, y] = sites.subarray(2 * port, 2 * port + 2)
    let count = 0
    for (let dy = -26; dy <= 10; dy++) {
        for (let dx = -21; dx <= 21; dx++) {
            const i = (y + dy) * width + x + dx
            if (current[i] !== hidden[i]) count++
        }
    }
    return count
}
assert.equal(cloud("s..1", 0, 1), 0)
assert(cloud("s..1", 230, 1) > 1250)
assert.equal(cloud("s..1", 230, 3), 0)
assert(cloud("s..1D31", 0, 1) > 1250)
assert.deepEqual(render("s..1", 1, 49, 160), render("s..1", 1, 49, 160))
const wreck = render("s..1", 1)
const buoys = render("s..1D", 1)
const regionDiff = (cx, cy) => {
    let count = 0
    for (let dx = -18; dx <= 18; dx++) {
        for (let dy = -25; dy <= 5; dy++) {
            const i = (cy + dy) * width + cx + dx
            if (wreck[i] !== buoys[i]) count++
        }
    }
    return count
}
assert(regionDiff(sites[2] - 63, sites[3] + 22) > 100)
assert(regionDiff(317, 118) > 50)
const surveyStart = performance.now()
for (let i = 0; i < 32; i++) render("s", 0, i)
console.log("Fog, discoveries and passage markers passed. Mean survey time " +
    ((performance.now() - surveyStart) / 32).toFixed(2) + " ms")
function stamps(log, expected = 0, length = 640 * 112) {
    bytes.write(log)
    frame.fill(1234)
    assert.equal(engine.field_plate(17, input, log.length, ptr, length), expected)
    assert(frame.subarray(expected ? 0 : length).every(n => n === 1234))
    return [96, 320, 544].map(x => {
        let print = []
        for (let y = 0; y < 112; y++) print.push(...frame.slice(y * width + x - 76, y * width + x + 76))
        return print
    })
}
stamps("s", 255, 640 * 112 - 1)
stamps("", 254)
stamps("s1", 516)
const [blank, second, third] = stamps("s")
assert.deepEqual(blank, second)
assert.deepEqual(blank, third)
const [net, waiting] = stamps("s..1")
assert.deepEqual(waiting, blank)
const [seen, chest, rack] = stamps("s..1od3gd5wd")
assert.deepEqual(seen, net)
function unlike(a, b) { return a.filter((v, i) => v !== b[i]).length > 500 }
assert(unlike(net, blank) && unlike(net, chest) && unlike(chest, rack) && unlike(rack, net))
console.log("Field plates reveal only recovered evidence")
const campaign = readFileSync("examples/clockmaker.wick", "utf8").split("/")[2] + "0"
const yearSize = width * 160
function stamp(path, result = 0, n = yearSize) {
    bytes.write(path)
    frame.fill(1234)
    assert.equal(engine.annual_plate(17, input, path.length, ptr, n), result)
    assert(guard[0] === 1234 && guard.at(-1) === 1234)
    assert(frame.subarray(result ? 0 : yearSize).every(x => x === 1234))
    return frame.slice(0, yearSize)
}
stamp("s", 254)
stamp("cC", 534)
stamp("c", 255, yearSize - 1)
const sheet = stamp("c")
const complete = stamp(campaign)
assert(complete.every(pixel => !pixel || pixel >>> 24 === 255))
assert(stampArea(complete, 0, 80, 368, 6).every(n => n === 0))
function stampArea(page, x, y, w, h) {
    const result = []
    for (let r = y; r < y + h; r++) result.push(...page.subarray(width * r + x, width * r + x + w))
    return result
}
const people = new Set()
for (let i = 0; i < 4; i++) {
    const face = stampArea(sheet, i * 96, 0, 80, 80)
    assert(face.filter(Boolean).length > 4500 && !face[0])
    people.add(face.join())
}
assert.equal(people.size, 4)
for (const [season, end] of [24, 52, 85, 123].entries()) {
    const plate = stamp(campaign.slice(0, end))
    for (let row = 0; row < 4; row++) {
        const part = page => stampArea(page, row * 96, 80, 80, 80)
        assert.deepEqual(part(plate), part(row <= season ? complete : sheet))
        assert.notDeepEqual(part(sheet), part(complete))
    }
}
const almost = stamp(campaign.slice(0, -1))
const timepiece = page => stampArea(page, 400, 0, 224, 160)
assert.notDeepEqual(timepiece(complete), timepiece(almost))
assert.deepEqual(complete, stamp(campaign))
console.log("Yearbook portraits, freight medals and the working tide clock passed")

const signal = render("bgw..1oo2l..", 2, 8)
const open = render("bgw..1oo2l..a", 2, 8)
const center = (sites[5] - 41) * width + sites[4]
assert.equal(signal[center], 0xffc4fbff)
assert.equal(open[center], 0xffc4fbff)
const hull = (sites[5] - 10) * width + sites[4] + 60
assert.notEqual(signal[hull], open[hull])
assert.deepEqual(signal, render("bgw..1oo2l..", 2, 8))
const day = render("b....")
const night = render("b............")
let noonGreen = 0, nightGreen = 0
for (let i = 0; i < size; i += 17) {
    noonGreen += (day[i] >>> 8) & 255
    nightGreen += (night[i] >>> 8) & 255
}
assert(noonGreen > nightGreen * 1.5)
const roughStart = performance.now()
for (let i = 0; i < 32; i++) {
    const scene = render("r", 1, i)
    assert(scene.every(n => n >>> 24 === 255))
}
console.log("Weather, rescue, nightfall and beacon visibility passed. Mean winter frame " +
    ((performance.now() - roughStart) / 32).toFixed(2) + " ms")
const start = performance.now()
for (let i = 0; i < 96; i++) {
    bytes.write("ow6l1")
    frame.set(home)
    assert.equal(engine.scene(17, input, 5, i % 14, 793 + i, 2 * i, ptr, size), 0)
}
console.log("Animated scene, route, victory and losses passed. Mean overlay time " +
    ((performance.now() - start) / 96).toFixed(2) + " ms")
