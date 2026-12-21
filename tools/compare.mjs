import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"

const module = new WebAssembly.Module(readFileSync("build/cartograph.wasm"))
assert.deepEqual(WebAssembly.Module.imports(module), [])
const engine = new WebAssembly.Instance(module).exports
const orders = engine.blood_alloc(520, 8)
const ptr = engine.blood_alloc(400, 8)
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
    })
    return ledger.length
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

function badRequest(test, code = 255) {
    row.fill(12345)
    assert.equal(test(), code)
    assert(row.every(n => n === 12345))
}

log.write("ow6l2")
badRequest(() => engine.snapshot(17, orders, 5, ptr, 16), 5 * 256 + 3)
badRequest(() => engine.snapshot(17, orders, 513, ptr, 16))
badRequest(() => engine.snapshot(17, orders, 4, ptr, 15))
badRequest(() => engine.snapshot(-1, orders, 4, ptr, 16))
badRequest(() => engine.forecast(0, 0, 7, ptr, 98))
badRequest(() => engine.forecast(0, 65536, 0, ptr, 98))
badRequest(() => engine.forecast(0, 0, 0, ptr, 97))
badRequest(() => engine.passage_plan(0, orders, 0, 7, false, ptr, 35))
badRequest(() => engine.passage_plan(0, orders, 0, 4, false, ptr, 34))

let frames = 0
for (const path of ["owg6l1o+2l3g4wl.....0", "6161", ".".repeat(32), "oOgGwWf"]) {
    frames += compare(17, path)
}
for (const seed of [0, 1, 8, 17, 65535]) {
    for (let dest = 0; dest < 7; dest++) comparePlan(seed, "", dest)
}
for (let dest = 0; dest < 7; dest++) comparePlan(17, "owg6l1o+2l3g4wl", dest)
for (let i = 0; i < 50; i++) frames += circuit(Math.floor(i * 65535 / 49))
console.log(frames + " replay snapshots and 42 route pairs match native execution")
