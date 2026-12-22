function expedition(v) {
    if (engine.soundings(v.seed, input, v.log.length, buffer, 9)) throw Error("No soundings")
    const [mode, sites, gear, ready, fishTime, catchSize, ...parts] = cells.slice(0, 9)
    const charter = directory.charters[mode]
    const finds = charter.survey ? ports.flatMap((p, id) => {
        if (!p.channel) return []
        const part = directory.fittings.find(item => item.bit === parts[p.product])
        const done = Boolean(sites & (1 << p.product))
        return [{ id, part, done, installed: Boolean(part && gear & part.bit) }]
    }) : []
    const weather = charter.storm ? forecast(v) : {}
    return { charter, ready, fishTime, catchSize, finds, ...weather, ...seasonData(v, charter) }
}

function voyageForm() {
    return `<form id="new-chart">
        <fieldset><legend>New voyage</legend>
        <div class="learn-choice">${learnButton()}</div>
        ${[...directory.charters, directory.campaign].map((c, i) => `<label class="charter-choice">
            <input id="charter-${i}" type="radio" name="charter" value="${c.orders}" ${(state.lesson ? state.charter : state.journey) === c ? "checked" : ""}>
            <span><b>${c.name}</b>${c.brief}</span></label>`).join("")}</fieldset>
        <label for="seed">Chart number from 0 to 65535</label>
        <div class="pair"><input id="seed" name="seed" type="number" min="0" max="65535" step="1" value="${state.seed}" required>
        <button class="order" type="button" data-do="random">Random chart</button></div>
        <button class="order primary" type="submit">Set out from Hearth</button></form>`
}

function objective(v) {
    const surveyed = v.finds.filter(f => f.done).length
    const title = v.result === 1 ? "The fleet is home" : v.ready ? "Return to Hearth" : v.rescues === 0 ? "Help a crew" : "Survey & light"
    return `<div class="objective"><strong>${title}</strong>
        <button data-do="field" class="notebook-link">${surveyed}/3 reefs · Field notes ›</button></div>`
}

function visit(v, id) {
    return v.finds.find(f => f.id === id)
}

function reefNews(f) {
    const route = crew(ports[f.id].channel)
    if (!f.part) return "Search the wreck for a fitting and a passage to " + route + "."
    if (!f.done) return "A " + f.part.name.toLowerCase() + " in the wreck. Survey to open the " + route + " channel."
    return f.part.name + (f.installed ? " fitted. " : " sold. ") + route + " channel open."
}

function fieldAction(f) {
    if (f.done) return ""
    return `<button class="order primary" data-do="field">${icon("book")} Inspect the wreck</button>`
}

function recovery(install) {
    const code = engine.recovery_plan(state.seed, input, fill(state.log), install, buffer, 6)
    if (code) return { error: errors[code & 255] || "No recovery possible" }
    return { moves: decoder.decode(cells.slice(1, 1 + cells[0])), cost: cells[3], earn: cells[4], time: cells[5] }
}

function recover(install) {
    const quote = recovery(install)
    if (!quote.moves) return
    dialog.close()
    act(quote.moves)
}

function options(id) {
    const fit = recovery(true)
    const sale = recovery(false)
    const good = goods[ports[id].product]
    const use = fit.cost ? "Buy " + good + " & fit" : "Fit with 1 " + good
    const label = fit.error || (fit.cost ? fit.cost + " crowns · " : "") + watchText(fit.time)
    return `<div class="pair claim">
        <button data-do="fit" class="order primary" ${fit.error ? "disabled" : ""}>${use}<small>${label}</small></button>
        <button data-do="salvage" class="order" ${sale.error ? "disabled" : ""}>Sell the find
            <small>${sale.error || "+" + sale.earn + " crowns · " + watchText(sale.time)}</small></button>
        </div>`
}

function fieldPage(v, f, i) {
    const name = crew(f.id), route = crew(ports[f.id].channel)
    const status = !f.done ? "Unsurveyed" : f.installed ? "Fitted" : "Sold"
    const active = f.id === v.port && !v.result && !f.done
    return `<section class="field-page"><h3>${name} › ${route}<span>${status}</span></h3>
        <div><canvas width="160" height="112" data-stamp="${i}" aria-hidden="true"></canvas>
        <p>${f.part ? `<b>${f.part.name}.</b> ${f.part.note}` : reefNews(f)}</p></div>
        ${f.part && (!f.done || f.installed) ? `<p class="benefit">${f.part.benefit}</p>` : ""}
        ${active ? options(f.id) : ""}
        ${f.done ? `<p>Two watches to ${route} at any tide.</p>` : ""}
    </section>`
}

function field() {
    const v = state
    if (!v.charter.survey) return
    const pages = v.finds.map((f, i) => fieldPage(v, f, i))
    const current = v.finds.findIndex(f => f.id === v.port)
    if (current > 0) pages.unshift(...pages.splice(current, 1))
    const ending = v.finds.every(f => f.done) ? `<p class="epilogue">${directory.epilogue}</p>` : ""
    modal("The Tern’s last chart", `<div class="field"><p>${directory.opening}</p>
        ${ending}${pages.join("")}<button class="order" data-do="close">Back to the chart</button></div>`)
    if (engine.field_plate(v.seed, input, fill(v.log), chart, size)) throw Error("Cannot draw the notebook")
    for (const canvas of document.querySelectorAll("[data-stamp]")) {
        const x = 16 + 224 * Number(canvas.dataset.stamp)
        canvas.getContext("2d").putImageData(image, -x, 0, x, 0, 160, 112)
    }
}
