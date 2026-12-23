const isDone = find => find.state === "Fitted" || find.state === "Sold"
const visit = (v, port) => v.finds.find(find => find.port === port)

function voyageForm() {
    return `<form id="new-chart">
        <fieldset><legend>New voyage</legend>
        <div class="learn-choice">${learnButton()}</div>
        ${[...guide.charters, guide.campaign].map((c, i) => `<label class="charter-choice">
            <input id="charter-${i}" type="radio" name="charter" value="${c.log}" ${(state.lesson ? "" : state.journey.log) === c.log ? "checked" : ""}>
            <span><b>${c.name}</b>${c.brief}</span></label>`).join("")}</fieldset>
        <label for="seed">Chart number from 0 to 65535</label>
        <div class="pair"><input id="seed" name="seed" type="number" min="0" max="65535" step="1" value="${state.chart}" required>
        <button class="order" type="button" data-do="random">Random chart</button></div>
        <button class="order primary" type="submit">Set out from Hearth</button></form>`
}

function objective(v) {
    const title = v.outcome === "Safe" ? "The fleet is home" : v.ready ? "Return to Hearth" : needsRescue(v) ? "Help a crew" : "Survey & light"
    return `<div class="objective"><strong>${title}</strong>
        <button data-do="field" class="notebook-link">${v.finds.filter(isDone).length}/3 reefs · Field notes ›</button></div>`
}

function reefNews(find) {
    const { part, channel } = find
    if (!part) return "Search the wreck for a fitting and a passage to " + channel + "."
    if (!isDone(find)) return "A " + part.name.toLowerCase() + " in the wreck. Survey to open the " + channel + " channel."
    return part.name + (find.state === "Fitted" ? " fitted. " : " sold. ") + channel + " channel open."
}

function fieldAction(find) {
    if (isDone(find)) return ""
    return `<button class="order primary" data-do="field">${icon("book")} Inspect the wreck</button>`
}

function recover(choice) {
    const quote = state.recovery?.[choice].quote
    if (!quote) return
    dialog.close()
    act(quote.log)
}

function choices({ recovery: { fit, sell }, port }) {
    const good = ports[port].product
    const use = fit.quote?.cost ? "Buy " + good + " & fit" : "Fit with 1 " + good
    const price = fit.quote?.cost ? fit.quote.cost + " crowns · " : ""
    return `<div class="pair claim">
        <button data-do="fit" class="order primary" ${fit.refused ? "disabled" : ""}>${use}<small>${fit.refused || price + watchText(fit.quote.watches)}</small></button>
        <button data-do="salvage" class="order" ${sell.refused ? "disabled" : ""}>Sell the find
            <small>${sell.refused || "+" + sell.quote.earned + " crowns · " + watchText(sell.quote.watches)}</small></button>
        </div>`
}

function fieldPage(v, find, i) {
    const { part, port, channel, state } = find
    const done = isDone(find)
    return `<section class="field-page"><h3>${port} › ${channel}<span>${done ? state : "Unsurveyed"}</span></h3>
        <div><canvas width="160" height="112" data-stamp="${i}" aria-hidden="true"></canvas>
        <p>${part ? `<b>${part.name}.</b> ${part.note}` : reefNews(find)}</p></div>
        ${part && state !== "Sold" ? `<p class="benefit">${part.benefit}</p>` : ""}
        ${v.recovery && port === v.port && !v.over ? choices(v) : ""}
        ${done ? `<p>Two watches to ${channel} at any tide.</p>` : ""}
    </section>`
}

function field() {
    const v = state
    if (!v.finds.length) return
    const pages = v.finds.map((find, i) => fieldPage(v, find, i))
    const current = v.finds.findIndex(find => find.port === v.port)
    if (current > 0) pages.unshift(...pages.splice(current, 1))
    modal("The Tern’s last chart", `<div class="field"><p>${guide.opening}</p>
        ${v.finds.every(isDone) ? `<p class="epilogue">${guide.ending}</p>` : ""}
        ${pages.join("")}<button class="order" data-do="close">Back to the chart</button></div>`)
    const sheet = show("paint_field", v)
    for (const stamp of document.querySelectorAll("[data-stamp]")) {
        const x = 16 + 224 * Number(stamp.dataset.stamp)
        stamp.getContext("2d").putImageData(sheet, -x, 0, x, 0, 160, 112)
    }
}
