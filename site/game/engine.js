const { instance: { exports: engine } } = await load().catch(error => {
    document.getElementById("boarding").textContent = "The chart did not load. The game needs a browser with WebAssembly."
    throw error
})
engine.__wasm_call_ctors()
const encoder = new TextEncoder()
const decoder = new TextDecoder()
const canvas = document.querySelector("canvas")
const context = canvas.getContext("2d", { alpha: false })
const area = canvas.width * canvas.height
const longestText = 600
const longestReply = 1 << 16
const longestSound = 40000
const reserve = bytes => engine.blood_alloc(bytes, 16) >>> 0
const text = reserve(longestText)
const reply = reserve(longestReply)
const picture = reserve(area * 4)
const sound = reserve(longestSound * 2)
const seas = []
const view = (Type, at, length) => new Type(engine.memory.buffer, at, length)

function send(orders) {
    const bytes = typeof orders === "string" ? encoder.encode(orders) : orders
    if (bytes.length > longestText) throw Error("Too long for a voyage.")
    view(Uint8Array, text, longestText).set(bytes)
    return bytes.length
}

function ask(question, ...details) {
    const length = engine[question](...details, reply, longestReply)
    if (length > longestReply) throw Error("Reply too long")
    return JSON.parse(decoder.decode(view(Uint8Array, reply, length)))
}

const guide = ask("guide")
const goods = guide.goods
const harbors = guide.ports.map((port, key) => ({ ...port, key: String(key) }))
const ports = Object.fromEntries(harbors.map(port => [port.name, port]))
const beacons = harbors.filter(port => port.needs.length)

function open({ voyage: v, refused }) {
    if (refused) throw Object.assign(Error((refused.order ? "Order " + refused.order + " refused. " : "") + titleCase(refused.why) + "."), refused)
    const lit = [...v.lit, ...v.finds.filter(f => f.state === "Fitted" || f.state === "Sold").map(f => f.port)]
    const journey = v.year ? guide.campaign : v.lesson ? guide.lesson : v.charter
    const chart = Object.fromEntries(harbors.map((port, i) => [port.name, v.harbors[i]]))
    return { ...v, journey, harbors: chart, marked: lit, over: v.outcome !== "Underway", front: v.fronts[0] }
}

const readVoyage = (chart, log) => open(ask("voyage", chart, text, send(log)))
const restored = bytes => open(ask("resume", text, send(bytes)))

function peek(v, key) {
    try { return readVoyage(v.chart, v.log + key) }
    catch (error) { return { blocked: error.why } }
}

function show(paint, v, ...details) {
    if (!engine[paint](v.chart, text, send(v.log), ...details, picture, area)) throw Error("Could not paint the " + paint)
    return new ImageData(view(Uint8ClampedArray, picture, area * 4), canvas.width, canvas.height)
}

function waters(v) {
    const key = v.chart + ":" + v.tide
    let sea = seas.find(sea => sea.key === key)
    if (!sea) {
        sea = seas.length < 4 ? { at: reserve(area * 4) } : seas.shift()
        sea.key = key
        engine.paint_water(v.chart, v.watch, sea.at, area)
        seas.push(sea)
    }
    return sea.at
}

function paint(v, toward, frugal, tick, travel) {
    const port = toward === v.port ? harbors.length : ports[toward].key
    context.putImageData(show("paint_scene", v, port, frugal, tick, travel, waters(v), area), 0, 0)
}
