function forecast(v) {
    if (engine.storm_calendar(v.seed, input, v.log.length, buffer, 132)) throw Error("No weather signal")
    const [shelters, rescues] = cells
    const calendar = Array.from({ length: v.limit }, (_, t) => {
        const [port, item, left, distress] = cells.subarray(4 + t * 4, 8 + t * 4)
        return { port, item, left, distress }
    })
    return { shelters, rescues, calendar, front: calendar[v.watch] }
}

function weatherButton(v) {
    if (!v.front || v.result) return ""
    const front = v.front
    const title = front.port === 0 ? "Clear water" : (front.distress ? "Squall · " : "Safe · ") + crew(front.port)
    return `<button class="weather-open ${front.distress ? "stormy" : ""}" data-do="weather" title="Weather forecast (B)">${title} ›</button>`
}

function weather() {
    if (!state.front || state.result) return
    const rows = []
    for (let t = state.watch; t < state.limit;) {
        const { port, item, left, distress } = state.calendar[t]
        const end = Math.min(t + left, state.limit)
        const span = t + 1 === end ? t : t + "–" + (end - 1)
        const label = !port ? "Clear water" : crew(port)
        const goodsText = distress ? badge(goods[item], goods[item]) + " + 1 food" : port ? "Sheltered" : ""
        rows.push(`<button class="gale-row" ${port ? `data-port="${port}"` : "disabled"}>
            <span>${span}</span><b>${label}</b><span>${goodsText}</span></button>`)
        t = end
    }
    modal("Weather signals", `<p>${state.charter.brief}</p>
        <p>Squalls close inlets and add one watch on exposed coastal routes. Deliver the requested crate and one food while the storm is overhead. The crew pays eight crowns and keeps the harbor safe in future storms.</p>
        <h3>Crews helped · ${state.rescues}<span>Watch ${state.watch} of ${state.limit}</span></h3>
        <p>Choose a harbor to plan a crossing.</p>${rows.join("")}`)
}

function rescueAction(v) {
    if (!v.front?.distress || v.port !== v.front.port) return ""
    const item = goods[v.front.item]
    return command("a", `Help crew · ${badge(item, "1 " + item)} + ${badge("food", "1 food")}`, "Help the crew", "primary relief")
}
