import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const module = new WebAssembly.Module(readFileSync("build/cartograph.wasm"))
assert.deepEqual(WebAssembly.Module.imports(module), [])
const engine = new WebAssembly.Instance(module).exports
const orders = engine.blood_alloc(520, 8)
const ptr = engine.blood_alloc(544, 8)
const log = Buffer.from(engine.memory.buffer, orders, 520)
const row = new Uint32Array(engine.memory.buffer, ptr, 100)
const raw = Buffer.from(engine.memory.buffer, ptr, 400)
const native = (...args) => execFileSync("transfusion", ["run", "--", ...args.map(String)], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 15000
}).trimEnd()

function snapshot(seed, path) {
    log.write(path)
    assert.equal(engine.snapshot(seed, orders, path.length, ptr, 16), 0, path)
    return Array.from(row.slice(0, 13))
}

function compare(seed, path) {
    const ledger = native("trace", seed, path).split("\n").slice(1)
    assert.equal(ledger.length, path.length + 1)
    ledger.forEach((line, i) => {
        const actual = snapshot(seed, path.slice(0, i))
        assert.deepEqual(actual, line.split(",").map(Number), "order " + i + " of " + path)
        if (i > 0) {
            assert.equal(engine.preview(seed, orders, i - 1, path.charCodeAt(i - 1), ptr, 16), 0)
            assert.deepEqual(Array.from(row.slice(0, 13)), actual)
        }
    })
    const receipt = native("recap", seed, path)
    assert.equal(engine.debrief(seed, orders, path.length, ptr, 12), 0)
    const [sea, crossings, waits, bought, sold, spend, earned, fish, supplies, visited, score, ribbons] = row
    const values = Array.from(receipt.split("Crossings ").at(-1).matchAll(/\d+/g), m => Number(m[0]))
    assert.deepEqual(values.slice(0, 10), [crossings, visited, sea, waits, bought, sold, fish, supplies, earned, spend])
    const points = Number(receipt.match(/Home safe with (\d+) points/)?.[1] || 0)
    assert.equal(points, score)
    for (const [i, ribbon] of book.awards.entries()) {
        assert.equal(receipt.includes(ribbon.name), Boolean(ribbons & (1 << i)))
    }
    const start = path.startsWith("c") ? compareYear(seed, path) : 0
    assert.equal(engine.rescue_register(seed, orders, path.length, ptr, 19), 0)
    const calls = ledger.slice(start).map(line => line.split(",").map(Number)).filter(r => r[1] === 97)
    assert.equal(raw[0], calls.length)
    for (const [i, row] of calls.entries()) {
        const [port, at, item] = raw.subarray(1 + i * 3, 4 + i * 3)
        assert.deepEqual([port, at], [row[4], row[2]])
        const c = book.ports[port]
        assert(receipt.includes(`${at}  /  ${c.name}  /  ${c.launch}  /  ${book.goods[item]} + food`))
        assert(receipt.includes(c.signal))
    }
    assert(raw.subarray(1 + calls.length * 3, 19).every(byte => !byte))
    return ledger.length
}

function compareYear(seed, path) {
    const year = JSON.parse(native("year", seed, path, "--json"))
    assert.equal(engine.yearbook(seed, orders, path.length, ptr, 60), 0)
    const headers = ["season", "crew", "banked", "total", "parts", "parcel", "pickup", "drop", "ashore",
        "restored", "lighting", "ribbons"]
    const fields = ["start", "end", "key", "initial", "closing", "watch", "crossings", "helped", "gear",
        "status", "score", "ribbons"]
    const expected = [...headers.map(id => Number(year[id])), ...year.legs.flatMap(leg => fields.map(id => leg[id]))]
    assert.deepEqual(Array.from(row.slice(0, 60)), expected)
    return year.legs[year.season - 1].start
}

function plan(seed, path, target, frugal) {
    log.write(path)
    const result = engine.passage_plan(seed, orders, path.length, target, frugal, ptr, 35)
    if (result === 254) return null
    assert.equal(result, 0)
    return [raw.toString("ascii", 3, 3 + raw[0]), raw[1], raw[2]]
}

function comparePlan(seed, path, target) {
    const text = native("plan", seed, target, path)
    const state = snapshot(seed, path)
    const records = Array.from(text.matchAll(/([0-6.]+) +arrive (\d+) +spend (\d+)/g),
        ([, keys, time, cost]) => [keys, Number(time) - state[2], Number(cost)])
    if (text.includes("Already in port")) records.push(["", 0, 0])
    assert.deepEqual(plan(seed, path, target, false), records.at(0) ?? null)
    assert.deepEqual(plan(seed, path, target, true), records.at(-1) ?? null)
}

function circuit(seed) {
    let path = ""
    for (const key of "g1oo2l3gg4Gwl5w6l0") {
        if (key >= "0" && key <= "6") {
            const state = snapshot(seed, path)
            assert.equal(engine.forecast(seed, state[2], state[4], ptr, 98), 0)
            const lane = row.slice(14 * Number(key), 14 * Number(key) + 14)
            assert(lane[5] > 0)
            path += ".".repeat(lane[7])
            if (state[6] < lane[5]) path += "+"
        }
        path += key
    }
    assert.equal(snapshot(seed, path)[12], 1)
    return compare(seed, path)
}

function compareMarkets(seed, path) {
    const state = snapshot(seed, path)
    const limit = row[13]
    assert.equal(engine.outlook(seed, orders, path.length, ptr, 126), 0)
    const board = Buffer.from(raw.subarray(0, 126))
    const forecasts = Array.from({ length: Math.min(6, limit - state[2]) }, (_, dt) => {
        log.write(path + ".".repeat(dt))
        assert.equal(engine.harbor_board(seed, orders, path.length + dt, ptr, 98), 0)
        return row.slice(0, 98)
    })
    for (let dest = 0; dest < 7; dest++) {
        const [canReach, elapsed, cost, ...values] = board.subarray(dest * 18, dest * 18 + 18)
        for (let dt = 0; dt < 6; dt++) {
            const lane = forecasts[dt]?.slice(14 * dest + 5, 14 * dest + 8)
            const duration = !lane ? 255 : !lane[0] ? 254 : lane[2] ? 0 : lane[0]
            assert.equal(values[9 + dt], duration)
        }
        const trip = plan(seed, path, dest, false)
        assert.equal(canReach, Number(Boolean(trip)))
        if (!trip) continue
        assert.equal(trip[1], elapsed)
        assert.equal(trip[2], cost)
        const [item, crates, margin] = values.slice(6)
        assert.equal(engine.forecast(seed, state[2] + elapsed, dest, ptr, 98), 0)
        assert.deepEqual(values.slice(0, 6), Array.from(row.slice(14 * dest + 8, 14 * dest + 14)))
        if (crates) {
            const cargo = "ogw"[item].repeat(crates)
            const moves = path + cargo + trip[0] + cargo.toUpperCase()
            assert.equal(snapshot(seed, moves)[5], state[5] + margin)
        }
    }
}

function badRequest(test, code = 255) {
    row.fill(12345)
    assert.equal(test(), code)
    assert(row.every(n => n === 12345))
}

log.write("ow6l2")
badRequest(() => engine.soundings(17, orders, 5, ptr, 9), 5 * 256 + 3)
badRequest(() => engine.soundings(17, orders, 0, ptr, 8))
badRequest(() => engine.debrief(17, orders, 5, ptr, 12), 5 * 256 + 3)
badRequest(() => engine.debrief(17, orders, 4, ptr, 11))
badRequest(() => engine.snapshot(17, orders, 5, ptr, 16), 5 * 256 + 3)
badRequest(() => engine.snapshot(17, orders, 513, ptr, 16))
badRequest(() => engine.snapshot(17, orders, 4, ptr, 15))
badRequest(() => engine.snapshot(-1, orders, 4, ptr, 16))
badRequest(() => engine.harbor_board(17, orders, 5, ptr, 98), 5 * 256 + 3)
badRequest(() => engine.harbor_board(17, orders, 0, ptr, 97))
badRequest(() => engine.forecast(0, 0, 7, ptr, 98))
badRequest(() => engine.forecast(0, 65536, 0, ptr, 98))
badRequest(() => engine.forecast(0, 0, 0, ptr, 97))
badRequest(() => engine.passage_plan(0, orders, 0, 7, false, ptr, 35))
badRequest(() => engine.passage_plan(0, orders, 0, 4, false, ptr, 34))

badRequest(() => engine.outlook(0, orders, 0, ptr, 125))
for (const path of ["", ".....", "b", "bgw..1oo2l..a", "r..1od3gd", "b" + ".".repeat(25), "s..1D", "s..1od3gd5wd", "ow6l1", "owg6l1o+2l3g4wl", ".".repeat(31)]) {
    compareMarkets(17, path)
}
const book = JSON.parse(native("guide", "--json"))
badRequest(() => engine.rescue_register(17, orders, 0, ptr, 18))
for (const path of ["b", "r", "bgw..1oo2l..", "bgw..1oo2l..a", "", "o", "ow", "ow6", "ow6l", "ow6l1", "owg6l1o+2l3g4wl", ".".repeat(31)]) {
    log.write(path)
    assert.equal(engine.advise(17, orders, path.length, ptr, 3), 0)
    const [kind, port, item] = raw
    const hint = book.hints[kind].replace("{port}", book.ports[port].name)
        .replace("{pair}", book.ports[port].needs.map(id => book.goods[id]).join(" + "))
        .replace("{item}", book.goods[item])
        .replace("{source}", book.ports.find(p => p.product === item).name)
    assert.equal(hint, native("hint", 17, path))
}

function crossSave(directory, seed, path) {
    const file = join(directory, seed + "-" + path + ".wick")
    native("save", file, seed, path)
    const source = readFileSync(file)
    log.write(path)
    const length = engine.seal(seed, orders, path.length, ptr, 544)
    assert.equal(length, source.length)
    const encoded = Buffer.from(engine.memory.buffer, ptr, length)
    assert.deepEqual(encoded, source)
    writeFileSync(file, encoded)
    assert.equal(native("load", file), native("play", seed, path))
    log.set(source)
    assert.equal(engine.unseal(orders, source.length, ptr, 514), path.length + 2)
    assert.equal(raw.readUInt16LE(0), seed)
    assert.equal(raw.toString("ascii", 2, 2 + path.length), path)
    for (let i = 0; i < source.length; i++) {
        log[i] ^= 1
        badRequest(() => engine.unseal(orders, source.length, ptr, 514), 0)
        log[i] ^= 1
    }
}

for (const [path, expected] of [
    ["", [0, 0, 0, 0, 2, 4, 0, 0, 0]],
    ["s..1", [1, 0, 0, 0, 2, 4, 2, 0, 0]],
    ["s..1od", [1, 1, 2, 0, 1, 6, 2, 0, 0]],
    ["sg..1Doo2l3Dgg+4Gwl5Dw6l+0", [1, 7, 0, 1, 2, 4, 2, 4, 1]],
]) {
    log.write(path)
    assert.equal(engine.soundings(17, orders, path.length, ptr, 9), 0)
    assert.deepEqual(Array.from(raw.slice(0, 9)), expected)
}

for (const [path, install, keys] of [["s..1", true, "od"], ["s..1o", true, "d"], ["s..1", false, "D"], ["s..1D3", true, "gd"]]) {
    const start = snapshot(17, path)
    assert.equal(engine.recovery_plan(17, orders, path.length, install, ptr, 6), 0)
    const [count, , , cost, gain, time] = raw
    assert.equal(raw.toString("ascii", 1, 1 + count), keys)
    const end = snapshot(17, path + keys)
    assert.equal(start[5] - cost + gain, end[5])
    assert.equal(start[2] + time, end[2])
    for (const log of [path, path + keys]) {
        assert.match(native("field", 17, log), /Drift net/)
        assert.doesNotMatch(native("field", 17, log), /Cargo rack/)
    }
}
badRequest(() => engine.storm_calendar(17, orders, 0, ptr, 132), 254)
badRequest(() => engine.storm_calendar(17, orders, 0, ptr, 131))
for (const seed of [0, 17, 42, 65535]) {
    for (const path of ["b", "r..."]) {
        log.write(path)
        assert.equal(engine.storm_calendar(seed, orders, path.length, ptr, 132), 0)
        const lines = native("weather", seed, path).split("\n").slice(4)
        let end = raw[2]
        for (const line of lines) {
            const [span, place, request] = line.trim().split(/\s+/)
            const [first, last = first] = span.split("-").map(Number)
            assert.equal(first, end)
            for (let t = first; t <= last; t++) {
                const [port, item, left, distress] = raw.slice(4 + 4 * t, 8 + 4 * t)
                assert.equal(place, port ? book.ports[port].name : "Fair")
                if (distress) assert.equal(request, book.goods[item])
                assert.equal(Math.min(t + left, raw[3]), last + 1)
            }
            end = last + 1
        }
        assert.equal(end, raw[3])
    }
}
badRequest(() => engine.relief_plan(17, orders, 0, false, ptr, 41), 254)
badRequest(() => engine.relief_plan(17, orders, 0, false, ptr, 40))
for (const path of ["b", "b..1oooo", "bgw..1g", "bgw..1oo2l..", "bgw..1oo2l..a", "r..1od", "r..1od3gdga5wd", "b" + ".".repeat(25)]) {
    const report = native("rescue", 17, path)
    const matches = Array.from(report.matchAll(/([0-6.aogw]+) +help (\w+) at (\d+) +spend (\d+) food and (\d+) crowns/g))
    for (const thrift of [false, true]) {
        const before = snapshot(17, path)
        const code = engine.relief_plan(17, orders, path.length, thrift, ptr, 41)
        if (!matches.length) {
            assert.equal(code, 254)
            continue
        }
        assert.equal(code, 0)
        const [count, dest, item, duration, food, spent, vendor, watch] = raw
        const moves = raw.toString("ascii", 8, 8 + count)
        const actual = [moves, book.ports[dest].name, String(before[2] + duration), String(food), String(spent)]
        assert.deepEqual(actual, matches.at(thrift ? -1 : 0).slice(1))
        if (spent) {
            const index = moves.indexOf("ogw"[item])
            assert(index >= 0)
            const at = snapshot(17, path + moves.slice(0, index))
            assert.equal(vendor, at[4])
            assert.equal(watch, at[2])
        } else {
            assert.equal(vendor, 255)
            assert.equal(watch, 255)
        }
        const after = snapshot(17, path + moves)
        assert.equal(after[5], before[5] + 8 - spent)
        assert.equal(after[6], before[6] - food)
    }
}
const restoredClock = readFileSync("examples/clockmaker.wick", "utf8").split("/")[2] + "0"
const ordinaryYear = "cowg6l1o+2l3g4wl.....0Cg..1Doo2l3Dgg+4Gwl5Dw6l+0Kgw..1oo2l..a3gg+4Gwl5awo+6l0L..1od3gdga5wdwww6Wol.1o3gg4l.f.32l.0"
const campaignRuns = [ordinaryYear, restoredClock, restoredClock.slice(0, 24), restoredClock.slice(0, 25),
    restoredClock.slice(0, 85), restoredClock.slice(0, 97), "c6161", restoredClock.slice(0, 25) + ".".repeat(32)]
badRequest(() => engine.yearbook(17, orders, 0, ptr, 59))
log.write("cC")
raw.fill(71)
assert.equal(engine.yearbook(17, orders, 2, ptr, 60), 534)
assert(raw.every(b => b === 71))

const temp = mkdtempSync(join(tmpdir(), "cartograph-"))
try {
    for (const path of [ordinaryYear, restoredClock, restoredClock.slice(0, 52)]) crossSave(temp, 17, path)
    for (const [seed, path] of [[0, ""], [17, "towg.6l.1o+"], [17, "ow6l"], [17, "s..1odf"], [17, "bgw..1oo2l..a"], [17, "r..1od3gdga5wd"], [17, "6161"], [17, "owg6l1o+2l3g4wl.....0"], [65535, ".".repeat(32)]]) {
        crossSave(temp, seed, path)
    }
} finally {
    rmSync(temp, { recursive: true, force: true })
}
console.log("Save files and damage detection agree in both runtimes")

let frames = 0
for (const path of campaignRuns) frames += compare(17, path)
console.log("Campaign scores, yearbooks, boundaries, freight and crew agree over " + frames + " frames")
for (const path of ["bgw..1oo2l..a3gg+4Gwl5awo+6l0", "rg..1Doo2l3Dgg+4Gwlga+5Dw6l0",
    "r..1od3gdga5wdwww6Wol1o3gg4lf.32l0", "b..6161", "b" + ".".repeat(26)]) {
    frames += compare(17, path)
}
for (const path of ["towg.6l.1o+.2l.3g4wl.....0", "towg.O", "t6161", "owg6l1o+2l3g4wl.....0", "6161", ".".repeat(32), "oOgGwWf", "s..1odf", "s..1od3gd5wdwww6Wol1o3gg4lf02l.0", "sg..1Doo2l3Dgg+4Gwl5Dw6l+0"]) {
    frames += compare(17, path)
}
for (const seed of [0, 1, 8, 17, 65535]) {
    for (let dest = 0; dest < 7; dest++) comparePlan(seed, "", dest)
}
for (const path of ["owg6l1o+2l3g4wl", "s..1D", "s..1od3gd5wd", "b", "bgw..1oo2l..a", "r..1od3gd"]) {
    for (let dest = 0; dest < 7; dest++) comparePlan(17, path, dest)
}
for (let i = 0; i < 50; i++) frames += circuit(Math.floor(i * 65535 / 49))
console.log(frames + " replay snapshots and 77 route pairs match native execution")
