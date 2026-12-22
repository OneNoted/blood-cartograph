import { readFileSync } from "node:fs"

export const engine = new WebAssembly.Instance(new WebAssembly.Module(readFileSync("build/cartograph.wasm"))).exports
const arg = engine.blood_alloc(512, 8)
const ptr = engine.blood_alloc(16384, 8)
const orders = Buffer.from(engine.memory.buffer, arg, 512)
const result = Buffer.from(engine.memory.buffer, ptr, 16384)

export function audioTrack(seed, path, music, stride = 4096) {
    if (Buffer.byteLength(path) > orders.length || !Number.isInteger(seed) || seed < 0 || seed > 65535) throw Error("Invalid chart or log")
    if (!Number.isInteger(stride) || stride < 1 || stride > 8192) throw Error("Invalid audio block")
    const count = orders.write(path)
    const error = engine.event_info(seed, arg, count, ptr, 4)
    if (error) throw Error("Invalid order at " + (error >> 8))
    const [rate, kind, frames, notes] = music ? [engine.music_rate(), 0, engine.music_frames(), 0] :
        new Uint32Array(engine.memory.buffer, ptr, 4)
    const render = music ? engine.music_wave : engine.event_wave
    const pcm = Buffer.alloc(frames * 2)
    for (let cursor = 0; cursor < frames; cursor += stride) {
        const bytes = 2 * Math.min(stride, frames - cursor)
        if (render(seed, arg, count, cursor, ptr, bytes)) throw Error("Audio synthesis failed")
        result.copy(pcm, cursor * 2, 0, bytes)
    }
    return { rate, kind, frames, notes, pcm }
}

export function wave({ pcm, rate }) {
    const header = Buffer.alloc(44)
    header.write("RIFF")
    header.writeUInt32LE(36 + pcm.length, 4)
    header.write("WAVEfmt ", 8)
    header.writeUInt32LE(16, 16)
    header.writeUInt16LE(1, 20)
    header.writeUInt16LE(1, 22)
    header.writeUInt32LE(rate, 24)
    header.writeUInt32LE(rate * 2, 28)
    header.writeUInt16LE(2, 32)
    header.writeUInt16LE(16, 34)
    header.write("data", 36)
    header.writeUInt32LE(pcm.length, 40)
    return Buffer.concat([header, pcm])
}
