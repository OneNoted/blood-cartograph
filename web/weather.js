function register(v) {
    if (!v.rescues) return ""
    if (engine.rescue_register(v.seed, input, fill(v.log), buffer, 19)) throw Error("No register")
    const entries = Array.from({ length: cells[0] }, (_, i) => {
        const [port, at, item] = cells.subarray(1 + i * 3, 4 + i * 3)
        const p = ports[port]
        return `<article class="signal"><h3>${p.launch}<span>Watch ${at}</span></h3>
            <b>${p.name} · ${goods[item]} + food</b><p>“${p.signal}”</p></article>`
    })
    return `<section class="register"><h3>Crews helped · ${entries.length}</h3>${entries.join("")}</section>`
}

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

function response(cheap) {
    if (engine.relief_plan(state.seed, input, fill(state.log), cheap, buffer, 41)) return null
    const [count, port, item, elapsed, food, price, market, bought] = cells
    const moves = decoder.decode(cells.slice(8, 8 + count))
    return { port, item, elapsed, food, price, market, bought, moves }
}

function answerCall(cheap) {
    const plan = response(cheap)
    if (!plan) return
    dialog.close()
    act(plan.moves)
}

function responseCard(plan, cheap) {
    const item = goods[plan.item]
    const purchase = plan.price ? `Buy ${item} in ${crew(plan.market)} on watch ${plan.bought}.` : `Use one ${item} from the hold.`
    const sailing = plan.moves.replace(/[ogwa]/g, "")
    const path = sailing ? " › " + stops(sailing) : ""
    return `<section class="response">
        <h3>${cheap ? "Cheapest" : "Fastest"} · ${crew(plan.port)}<span>Watch ${state.watch + plan.elapsed}</span></h3>
        <p>For <b>${ports[plan.port].launch}</b> · ${crew(state.port)}${path}</p><p>${purchase}</p>
        <button data-do="${cheap ? "economize" : "answer"}" class="order ${cheap ? "" : "primary"}">
            Send aid · ${plan.food} food · ${amount(plan.price, "crown")}
        </button>
    </section>`
}

function responses() {
    const fastest = response(false)
    if (!fastest) return "<p>No rescue within current food, funds and time.</p>"
    const cheap = response(true)
    return responseCard(fastest, false) + (cheap.moves !== fastest.moves ? responseCard(cheap, true) : "")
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
        ${responses()}
        ${register(state)}
        <h3>Signal windows<span>Watch ${state.watch} of ${state.limit}</span></h3>
        <p>Choose a harbor to plan a crossing.</p>${rows.join("")}`)
}

function rescueAction(v) {
    if (!v.front?.distress || v.port !== v.front.port) return ""
    const item = goods[v.front.item]
    return command("a", `Help crew · ${badge(item, "1 " + item)} + ${badge("food", "1 food")}`, "Help the crew", "primary relief")
}
