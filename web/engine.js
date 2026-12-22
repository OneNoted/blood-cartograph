const encoder = new TextEncoder()
const decoder = new TextDecoder()
const engine = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(binary), c => c.charCodeAt(0)))).exports
const canvas = document.querySelector("canvas")
const context = canvas.getContext("2d", { alpha: false })
const size = engine.chart_width() * engine.chart_height()
const chart = engine.blood_alloc(size * 4, 8)
const buffer = engine.blood_alloc(544, 8)
const input = engine.blood_alloc(544, 8)
const pcmBytes = 72000
const audioBuffer = engine.blood_alloc(pcmBytes, 8)
const orders = new Uint8Array(engine.memory.buffer, input, 544)
const cells = new Uint8Array(engine.memory.buffer, buffer, 544)
const words = new Uint32Array(engine.memory.buffer, buffer, 136)
const pixels = new Uint8ClampedArray(engine.memory.buffer, chart, size * 4)
const image = new ImageData(pixels, canvas.width, canvas.height)
const seas = new Map()
const { goods, ports, hints, errors } = directory
const beacons = ports.filter(port => port.lamp)

function fill(text) {
    const bytes = encoder.encode(text)
    if (bytes.length > 512) throw Error("Voyage log too long")
    orders.set(bytes)
    return bytes.length
}

function decodeRow() {
    const [, , watch, tide, port, crowns, food, oil, glass, wick, lights, visited, result, limit, hold, stores] = words
    return { watch, tide, port, crowns, food, cargo: [oil, glass, wick], lights, visited, result, limit, hold, stores }
}

function readVoyage(seed, log) {
    const code = engine.snapshot(seed, input, fill(log), buffer, 16)
    if (code) throw Error("Order " + (code >> 8) + " refused. " + (errors[code & 255] || "Invalid entry"))
    const state = decodeRow()
    engine.island_centers(seed, buffer, 14)
    const centers = ports.map((_, i) => words.slice(i * 2, i * 2 + 2))
    engine.harbor_board(seed, input, log.length, buffer, 98)
    const markets = ports.map((_, i) => words.slice(i * 14, i * 14 + 14))
    const advice = !engine.advise(seed, input, log.length, buffer, 3) ? cells.slice(0, 3) : null
    const outlook = !engine.outlook(seed, input, log.length, buffer, 126)
        ? ports.map((_, i) => cells.slice(i * 18, i * 18 + 18)) : []
    const v = { seed, log, ...state, centers, markets, advice, outlook }
    return { ...v, ...expedition(v) }
}

function peek(v, key) {
    const code = engine.preview(v.seed, input, fill(v.log), key.charCodeAt(0), buffer, 16)
    return code ? { blocked: errors[code & 255] || "Invalid order" } : decodeRow()
}

function pilot(v, dest, lean) {
    if (engine.passage_plan(v.seed, input, fill(v.log), dest, lean, buffer, 35)) return null
    return { moves: decoder.decode(cells.slice(3, 3 + cells[0])), time: cells[1], cost: cells[2] }
}

function arrivalMarket(v, dest, route) {
    const arrival = v.watch + route.time
    if (engine.forecast(v.seed, arrival, v.port, buffer, 98)) throw Error("No forecast")
    return words.slice(14 * dest + 8, 14 * dest + 14)
}

function sealed(v) {
    const n = engine.seal(v.seed, input, fill(v.log), buffer, 544)
    if (!n) throw Error("Cannot encode this voyage.")
    return decoder.decode(cells.slice(0, n))
}

function restored(bytes) {
    if (bytes.length > orders.length) throw Error("Save file too large.")
    orders.set(bytes)
    const length = engine.unseal(input, bytes.length, buffer, 514)
    if (!length) throw Error("That save is damaged or from a different game.")
    return readVoyage(cells[0] + 256 * cells[1], decoder.decode(cells.slice(2, length)))
}

function paint(v, focus, tick, travel) {
    const key = v.seed * 4 + v.tide
    if (!seas.has(key)) {
        if (engine.raster(v.seed, v.watch, chart, size)) throw Error("Chart failed")
        if (seas.size === 4) seas.clear()
        seas.set(key, pixels.slice())
    }
    pixels.set(seas.get(key))
    if (engine.scene(v.seed, input, fill(v.log), focus, tick, travel, chart, size)) throw Error("Scene failed")
    context.putImageData(image, 0, 0)
}
