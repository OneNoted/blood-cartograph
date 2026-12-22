let playback = null

function figures(v) {
    if (engine.debrief(v.seed, input, fill(v.log), buffer, 12)) throw Error("No voyage summary")
    const [sea, crossings, waits, bought, sold, spend, earned, fish, supplies, visited, score, ribbons] = words
    return { sea, crossings, waits, bought, sold, spend, earned, fish, supplies, visited, score, ribbons }
}

function honor(v) {
    const report = figures(v)
    const awards = directory.awards.filter((_, i) => report.ribbons & (1 << i)).map(r => r.name)
    return `<div class="points"><b>${report.score} points</b><span>${awards.join(" · ")}</span></div>`
}

function amount(n, label) {
    return n + " " + label + (n === 1 ? "" : "s")
}

function reviewNote(v) {
    if (v.log === v.journey.orders) return "Departure from Hearth"
    const key = v.log.at(-1)
    if (v.result === 3) return "Lost at sea"
    if (/[0-6]/.test(key)) return "Sailed to " + crew(v.port)
    if (key === "d" || key === "D") return reefNews(visit(v, v.port))
    if (key === "p") return (v.year.parcel === 1 ? "Collected " : "Delivered ") + v.year.letter.case_name
    if (v.year && v.log.length === v.start) {
        const name = directory.specialists.find(s => s.key === key)?.name
        return name ? "Hired " + name : "Kept the crew"
    }
    if (key === "a") return "Helped " + ports[v.port].launch + " at " + crew(v.port)
    if (key === "l") return "Lit " + crew(v.port)
    if (key === "f") return "Fished for food"
    if (key === "+") return "Bought food"
    if (key === ".") return "Waited for the tide"
    const item = goods.find(name => name[0] === key.toLowerCase())
    return (key === key.toLowerCase() ? "Bought " : "Sold ") + item
}

function seek(index, play = false) {
    const step = readVoyage(state.seed, state.log.slice(0, index))
    const now = performance.now()
    if (playback?.play && index === playback.step.log.length + 1) playOrder(step)
    const sailing = playback && index === playback.step.log.length + 1 && playback.step.port !== step.port
    animation = !quiet && sailing ? { start: now, legs: [step] } : null
    playback = { step, now, play: play && index < state.log.length }
    target = step.port
    economic = false
    const f = figures(step)
    el("ports").innerHTML = harborLabels(step, step.port)
    el("mission").innerHTML = commission(step)
    el("gauges").innerHTML = gauges(step)
    el("charter").textContent = seasonTitle(step) + " ▾"
    el("scrub").value = index
    el("order-index").textContent = `Order ${index} of ${state.log.length}`
    el("step-note").textContent = reviewNote(step)
    el("readout").innerHTML = `<h3>Hold at watch ${step.watch}</h3>
        <div class="costs">${goods.map((g, i) => badge(g, titleCase(g) + " " + step.cargo[i])).join("")}</div>
        <p>${amount(f.crossings, "crossing")} · ${watchText(f.sea)} at sea</p>
        <p>${amount(f.visited, "harbor")} · ${amount(f.bought, "purchase")} · ${amount(f.sold, "sale")}</p>
        <p>${amount(f.earned, "crown")} earned · ${f.spend} spent</p>
        ${step.year ? `<div class="replay-year">${yearArt("clock")}<b>${step.year.total} points this year</b></div>` : ""}
        ${f.score ? honor(step) : ""}`
    illustrate(el("readout"), step)
    document.querySelector("[data-do=prev]").disabled = index === state.journey.orders.length
    document.querySelector("[data-do=next]").disabled = index === state.log.length
    document.querySelector("[data-do=auto]").textContent = playback.play ? "Pause" : "Play"
    announce("Replay only. Your voyage stays at watch " + state.watch + ".")
    draw(now)
}

function review(position = state.journey.orders.length) {
    dialog.close()
    for (const part of document.querySelectorAll("header,.atlas,.chart-id")) part.inert = true
    el("ledger").innerHTML = `<div class="place"><div class="minor">Voyage replay</div>
        <h2>Chart ${state.seed}</h2><p id="step-note" aria-live="polite"></p></div>
        <div class="transport">
            <label id="order-index" for="scrub"></label>
            <input id="scrub" type="range" min="${state.journey.orders.length}" max="${state.log.length}" step="1">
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
    for (const part of document.querySelectorAll("header,.atlas,.chart-id")) part.inert = false
    target = state.port
    animation = null
    display()
}

function automatic() {
    const length = playback.step.log.length
    const position = length === state.log.length ? state.journey.orders.length : length
    seek(position, !playback.play)
}
