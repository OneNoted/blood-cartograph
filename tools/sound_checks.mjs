import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { audioTrack, engine, wave } from "./wave.mjs"

const event = (seed, log, stride) => audioTrack(seed, log, false, stride)

const clock = readFileSync("examples/clockmaker.wick", "utf8").split("/")[2] + "0"
const paths = ["", "o", "ow6", ".", "f", "ow6l", "s..1D", "bgw..1oo2l..a", "cowg6l1p",
    "cowg6l1o+2l3g4wl.....0C", "owg6l1o+2l3g4wl.....0", ".".repeat(32), "6161", clock]

function samples(clip) {
    return new Int16Array(clip.pcm.buffer, clip.pcm.byteOffset, clip.frames)
}

function probe(clip) {
    const data = samples(clip)
    let top = 0, power = 0, jump = 0, bias = 0
    for (let i = 0; i < data.length; i++) {
        const n = data[i]
        top = Math.max(top, Math.abs(n))
        power += n * n
        bias += n
        if (i) jump = Math.max(jump, Math.abs(n - data[i - 1]))
    }
    assert.equal(data[0], 0)
    assert.equal(data.at(-1), 0)
    assert(top > 1000 && top < 28000, "Peak " + top)
    assert(Math.sqrt(power / data.length) > 160)
    assert(jump < 10000, "Jump " + jump)
    assert(Math.abs(bias / data.length) < 70)
}

function native(log, offset) {
    return JSON.parse(execFileSync("transfusion", ["run", "--", "cue", "17", log, String(offset)], {
        encoding: "utf8", timeout: 10000
    }))
}

for (const [i, log] of paths.entries()) {
    const audio = event(17, log, 675)
    assert.equal(audio.kind, i + 1)
    assert.equal(audio.rate, 16000)
    assert(audio.pcm.equals(event(17, log, 4096).pcm))
    probe(audio)
    for (const at of [0, Math.floor(audio.frames / 3), audio.frames - 16]) {
        const slice = native(log, at)
        assert.deepEqual(slice, {
            rate: audio.rate, kind: audio.kind, frames: audio.frames, notes: audio.notes,
            offset: at, samples: Array.from(samples(audio).subarray(at, at + 16))
        })
    }
}

const bell = event(17, "ow6l")
const packed = wave(bell)
assert.equal(packed.readUInt32LE(4) + 8, packed.length)
assert.equal(packed.readUInt16LE(34), 16)
assert.equal(packed.readUInt32LE(40), bell.frames * 2)
const first = samples(bell).subarray(90, 2370)
let strongest = 0, peak = 0
for (let freq = 200; freq < 1200; freq++) {
    let re = 0, im = 0
    for (const [t, x] of first.entries()) {
        const phase = 2 * Math.PI * freq * t / bell.rate
        re += x * Math.cos(phase)
        im += x * Math.sin(phase)
    }
    const magnitude = re ** 2 + im ** 2
    if (magnitude > peak) {
        strongest = freq
        peak = magnitude
    }
}
assert(Math.abs(strongest - 587.33) < 1)
assert.throws(() => event(17, "6l"), /Invalid order/)
console.log("14 cues agree across native and WebAssembly, with clean bounds. Vesper bell " + strongest + " Hz.")

const start = performance.now()
const harbor = audioTrack(17, "", true)
const elapsed = performance.now() - start
probe(harbor)
assert.equal(harbor.frames, 16 * engine.bar_frames())
assert.equal(harbor.frames / harbor.rate, 24)
assert(harbor.pcm.equals(audioTrack(17, "", true, 5161).pcm))
for (let i = 0; i < harbor.frames; i += engine.bar_frames()) {
    assert.equal(samples(harbor)[i], 0)
    assert.equal(samples(harbor)[i + engine.bar_frames() - 1], 0)
}
for (const [seed, log] of [[18, ""], [17, "ow6l"], [17, "r"], [17, "s..1D"], [17, clock]]) {
    const next = audioTrack(seed, log, true)
    probe(next)
    assert(!next.pcm.equals(harbor.pcm))
}
console.log("Sixteen score bars, seam checks and adaptive variations passed. Mean " + (elapsed / 16).toFixed(2) + " ms per bar.")
