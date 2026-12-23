function register(v) {
    const crews = v.leg.tally.handoffs
    if (!crews.length) return ""
    return `<section class="register"><h3>Crews helped · ${crews.length}</h3>${crews.map(({ port, watch, good }) =>
        `<article class="signal"><h3>${ports[port].boat}<span>Watch ${watch}</span></h3>
            <b>${port} · ${good} + food</b><p>“${ports[port].thanks}”</p></article>`).join("")}</section>`
}

function weatherButton(v) {
    const front = v.front
    if (!front) return ""
    const title = !front.port ? "Clear water" : (front.wants ? "Squall · " : "Safe · ") + front.port
    return `<button class="weather-open ${front.wants ? "stormy" : ""}" data-do="weather" title="Weather forecast (B)">${title} ›</button>`
}

function answerCall(plan) {
    if (!plan) return
    dialog.close()
    act(plan.log)
}

function responseCard(plan, cheap) {
    const { port, wants, purchase } = plan
    const price = purchase?.price || 0
    const source = purchase ? `Buy ${wants} in ${purchase.port} on watch ${purchase.watch}.` : `Use one ${wants} from the hold.`
    const sailing = plan.log.replace(/[ogwa]/g, "")
    return `<section class="response">
        <h3>${cheap ? "Cheapest" : "Fastest"} · ${port}<span>Watch ${state.watch + plan.elapsed}</span></h3>
        <p>For <b>${ports[port].boat}</b> · ${state.port}${sailing ? " › " + stops(sailing) : ""}</p><p>${source}</p>
        <button data-do="${cheap ? "economize" : "answer"}" class="order ${cheap ? "" : "primary"}">
            Send aid · ${plan.food} food · ${amount(price, "crown")}
        </button>
    </section>`
}

function responses({ rescues }) {
    if (!rescues) return "<p>No rescue within current food, funds and time.</p>"
    const { fastest, cheapest } = rescues
    return responseCard(fastest, false) + (cheapest.log !== fastest.log ? responseCard(cheapest, true) : "")
}

function weather() {
    if (!state.front) return
    const rows = state.fronts.map(({ start, end, port, wants }) => {
        const span = start + 1 === end ? start : start + "–" + (end - 1)
        const needs = wants ? badge(wants, wants) + " + 1 food" : port ? "Sheltered" : ""
        return `<button class="gale-row" ${port ? `data-port="${port}"` : "disabled"}>
            <span>${span}</span><b>${port || "Clear water"}</b><span>${needs}</span></button>`
    })
    modal("Weather signals", `<p>${state.charter.brief}</p>
        <p>Squalls close inlets and add one watch on exposed coastal routes. Deliver the requested crate and one food while the storm is overhead. The crew pays eight crowns and keeps the harbor safe in future storms.</p>
        ${responses(state)}
        ${register(state)}
        <h3>Signal windows<span>Watch ${state.watch} of ${state.last_bell}</span></h3>
        <p>Choose a harbor to plan a crossing.</p>${rows.join("")}`)
}

function rescueAction(v) {
    const wants = v.front?.port === v.port && v.front.wants
    if (!wants) return ""
    return command("a", `Help crew · ${badge(wants, "1 " + wants)} + ${badge("food", "1 food")}`, "Help the crew", "primary relief")
}
