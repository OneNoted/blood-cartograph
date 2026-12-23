const besides = ".mast, .atlas, #charter, .chart-id"
let playback = null

function honor(v) {
    return `<div class="points"><b>${v.leg.score} points</b><span>${v.leg.ribbons.join(" · ")}</span></div>`
}

function reviewNote(v) {
    if (v.log === v.journey.log) return "Departure from Hearth"
    const key = v.log.at(-1)
    if (v.outcome === "Adrift") return "Lost at sea"
    if (/[0-6]/.test(key)) return "Sailed to " + v.port
    if (key === "d" || key === "D") return reefNews(visit(v, v.port))
    if (key === "p") return (v.year.parcel === "Aboard" ? "Collected " : "Delivered ") + letterOf(v.year).part
    if (v.year && v.log.length === v.start) {
        const name = guide.specialists.find(s => s.key === key)?.name
        return name ? "Hired " + name : "Kept the crew"
    }
    if (key === "a") return "Helped " + ports[v.port].boat + " at " + v.port
    if (key === "l") return "Lit " + v.port
    if (key === "f") return "Fished for food"
    if (key === "+") return "Bought food"
    if (key === ".") return "Waited for the tide"
    const good = goods.find(name => name[0] === key.toLowerCase())
    return (key === key.toLowerCase() ? "Bought " : "Sold ") + good
}

function seek(index, play = false) {
    const step = readVoyage(state.chart, state.log.slice(0, index))
    const now = performance.now()
    if (playback?.play && index === playback.step.log.length + 1) playOrder(step)
    const sailing = playback && index === playback.step.log.length + 1 && playback.step.port !== step.port
    animation = !quiet && sailing ? { start: now, legs: [step] } : null
    playback = { step, now, play: play && index < state.log.length }
    target = step.port
    economic = false
    const { harbors: visited, tally, score } = step.leg
    el("ports").innerHTML = harborLabels(step, step.port)
    el("mission").innerHTML = commission(step)
    el("gauges").innerHTML = gauges(step)
    el("charter").textContent = seasonTitle(step) + " ▾"
    el("scrub").value = index
    el("order-index").textContent = `Order ${index} of ${state.log.length}`
    el("step-note").textContent = reviewNote(step)
    el("readout").innerHTML = `<h3>Hold at watch ${step.watch}</h3>
        <div class="costs">${goods.map((good, i) => badge(good, titleCase(good) + " " + step.cargo[i])).join("")}</div>
        <p>${amount(tally.crossings, "crossing")} · ${watchText(tally.sailing)} at sea</p>
        <p>${amount(visited, "harbor")} · ${amount(tally.bought, "purchase")} · ${amount(tally.sold, "sale")}</p>
        <p>${amount(tally.received, "crown")} earned · ${tally.spent} spent</p>
        ${step.year ? `<div class="replay-year">${yearArt("clock")}<b>${step.year.total} points this year</b></div>` : ""}
        ${score ? honor(step) : ""}`
    illustrate(el("readout"), step)
    document.querySelector("[data-do=prev]").disabled = index === state.journey.log.length
    document.querySelector("[data-do=next]").disabled = index === state.log.length
    document.querySelector("[data-do=auto]").textContent = playback.play ? "Pause" : "Play"
    announce("Replay only. Your voyage stays at watch " + state.watch + ".")
    draw(now)
}

function review(position = state.journey.log.length) {
    dialog.close()
    for (const part of document.querySelectorAll(besides)) part.inert = true
    el("ledger").innerHTML = `<div class="place"><div class="minor">Voyage replay</div>
        <h2>Chart ${state.chart}</h2><p id="step-note" aria-live="polite"></p></div>
        <div class="transport">
            <label id="order-index" for="scrub"></label>
            <input id="scrub" type="range" min="${state.journey.log.length}" max="${state.log.length}" step="1">
            <div><button class="order" data-do="prev">Previous</button>
                <button class="order" data-do="auto">Play</button>
                <button class="order" data-do="next">Next</button></div>
        </div><div id="readout"></div>
        <button class="order primary" data-do="live">Back to voyage</button>`
    el("scrub").addEventListener("input", e => seek(Number(e.target.value)))
    seek(position)
    el("scrub").focus({ preventScroll: true })
}

function live() {
    playback = null
    for (const part of document.querySelectorAll(besides)) part.inert = false
    target = state.port
    animation = null
    display()
}

function automatic() {
    const length = playback.step.log.length
    seek(length === state.log.length ? state.journey.log.length : length, !playback.play)
}
