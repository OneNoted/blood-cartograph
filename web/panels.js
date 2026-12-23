const el = id => document.getElementById(id)
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`
const titleCase = text => text[0].toUpperCase() + text.slice(1)
const pair = port => ports[port].needs.join(" + ")
const watchText = n => `${n} watch${n === 1 ? "" : "es"}`
const amount = (n, label) => n + " " + label + (n === 1 ? "" : "s")
const badge = (symbol, text) => `<span class="badge">${icon(symbol)}${text}</span>`
const isBeacon = port => ports[port].needs.length > 0
const needsRescue = v => v.charter.storms && !v.leg.tally.handoffs.length

function gauges(v) {
    return [["watch", "Watch", v.watch, v.last_bell], ["tide", "Tide", ["Low", "Shallow", "Deep", "High"][v.tide]],
        ["coin", "Crowns", v.crowns], ["food", "Food", v.food, v.locker]].map(([symbol, name, n, cap]) =>
        `<div>${icon(symbol)}<span>${name}<b>${n}${cap ? `<small>/${cap}</small>` : ""}</b></span></div>`
    ).join("")
}

function harborLabels(v, focus) {
    return harbors.map(({ name, key }) => {
        const { x, y } = v.harbors[name].anchor
        const docked = name === v.port && v.outcome !== "Adrift"
        const done = v.marked.includes(name)
        const distress = v.front?.wants && v.front.port === name
        return `<button data-port="${name}" class="port ${distress ? "distress" : ""} ${docked ? "docked" : ""} ${done ? "burning" : ""}"
            style="left:${100 * x / canvas.width}%;top:${100 * y / canvas.height}%"
            aria-label="${key} ${name}${docked ? ", docked" : ""}" aria-pressed="${name === focus}" ${v.over ? "disabled" : ""}>
            <span>${docked ? icon("anchor") : `<kbd>${key}</kbd>`}${name}${done ? " ✓" : ""}</span></button>`
    }).join("") + weatherButton(v) + yearButton(v)
}

function commission(v) {
    const left = v.lit.length < beacons.length
    const title = needsRescue(v) ? "Help a crew" : left ? "Light all three beacons" : v.outcome === "Safe" ? "The fleet is home" : "Return to Hearth"
    const main = v.charter.surveys ? objective(v) : `<div class="objective"><strong>${title}</strong><span>${left ? "Lights on and home" : "Three lights burning"} by watch ${v.last_bell}</span></div>`
    return `${main}<div class="towers">${beacons.map(({ name }) => {
        const lit = v.lit.includes(name)
        return `<button data-port="${name}" class="lamp ${lit ? "on" : ""}" ${v.over ? "disabled" : ""}>
            ${icon("tower")}<span>${name}<small>${lit ? "Lit ✓" : pair(name)}</small></span></button>`
    }).join("")}</div>`
}

function command(key, text, label, style = "") {
    const { blocked } = peek(state, key)
    const detail = blocked ? " • " + blocked : ""
    return `<button class="order ${style}" data-key="${key}" title="${label} (${key})${detail}"
        aria-label="${label}${detail}" ${blocked ? "disabled" : ""}>${text}</button>`
}

function goodsRow(v, good, i) {
    const key = good[0]
    const sell = v.prices.bid[i], buy = v.prices.ask[i]
    return `<div class="trade">
        <span class="goods">${icon(good)}${titleCase(good)}</span><b>×${v.cargo[i]}</b>
        ${command(key.toUpperCase(), "Sell " + sell + icon("coin"), `Sell ${good} for ${sell} crowns`, "sell")}
        ${command(key, "Buy " + buy + icon("coin"), `Buy ${good} for ${buy} crowns`, "buy")}
    </div>`
}

function harborHeader(v, port, note) {
    return `<div class="place">
        <div class="minor">${port === v.port ? badge("anchor", "Docked") : `<button class="back" data-port="${v.port}">‹ ${v.port}</button>`}
        <span>${ports[port].landmark}</span></div>
        <h2>${port}</h2>
        <p>${note}</p>
    </div>`
}

function dockNote(v, find) {
    if (find) return reefNews(find)
    if (!isBeacon(v.port)) return ports[v.port].news
    if (v.lit.includes(v.port)) return "The lamp is burning. Its beam points the fleet home."
    return `Needs <b>${pair(v.port)}</b>. Earn 8 crowns ${v.lighting_time ? "in one watch" : "instantly"}.`
}

function atQuay(v) {
    const unlit = isBeacon(v.port) && !v.lit.includes(v.port)
    const find = visit(v, v.port)
    const supply = peek(v, "+"), fish = peek(v, "f")
    const introduction = v.charter.storms ? v.hint : v.hint.replace("Load ", "Buy ") + " Select the island to plot a route."
    const first = !v.log ? ' <button class="learn" data-do="learn">Take the first voyage ›</button>' : ""
    return harborHeader(v, v.port, (v.log.length !== v.start || v.lesson ? dockNote(v, find) : introduction) + first) +
        parcelAction(v) + rescueAction(v) +
        (find ? fieldAction(find) : "") +
        (unlit ? command("l", icon("tower") + "Light beacon", "Light beacon", "primary") : "") +
        `<div class="market"><h3>Harbor market <span>${icon("crate")} ${v.cargo.reduce((a, b) => a + b)}/${v.hold}${v.year?.parcel === "Aboard" ? " + case" : " aboard"}</span></h3>
        ${goods.map((good, i) => goodsRow(v, good, i)).join("")}</div>
        <div class="supplies">
            <h3>Crew supplies</h3>
            ${command("+", `<span>Buy food ${supply.blocked ? "" : "+" + (supply.food - v.food)}</span>${badge("coin", "4")}`, "Buy food for 4 crowns")}
            ${command("f", `<span>Fish ${fish.blocked ? "" : "+" + (fish.food - v.food) + " food"}</span>${badge("watch", watchText(v.fishing_time))}`, "Fish")}
            ${command(".", `<span>Wait for tide</span>${badge("watch", "1 watch")}`, "Wait")}
        </div>`
}

function stops(orders) {
    return orders.match(/\.+|[0-6]/g).map(s => s[0] === "." ? "Wait " + s.length : harbors[s].name).join(" › ")
}

function routeNote(v, port, route) {
    const front = route && v.fronts.find(({ start, end }) => start <= v.watch + route.elapsed && v.watch + route.elapsed < end)
    if (front?.port === port && front.wants) return `Distress on arrival. Bring ${front.wants} and one food.`
    const find = visit(v, port)
    if (find) return reefNews(find)
    if (!isBeacon(port) || v.lit.includes(port)) return ports[port].news
    const aboard = ports[port].needs.every(good => v.cargo[goods.indexOf(good)])
    return `Needs <b>${pair(port)}</b>. ${aboard ? "Both aboard." : "Check your hold before sailing."}`
}

const windowSymbols = { Closed: "·", NoLane: "–", PastTheBell: "×" }

function routeCard(v, port) {
    const { fastest, frugal, departures, venture, prices } = v.harbors[port]
    const route = economic ? frugal : fastest
    const windows = departures.map(d => `<b>${d.Sails?.watches || windowSymbols[d]}</b>`).join("")
    let html = harborHeader(v, port, routeNote(v, port, route)) + `<div class="route"><h3>Direct departures</h3>
        <div class="windows">${windows}</div><small>${departures[0] === "NoLane" ? "No direct lane from this harbor." : "Sailing times from now. A dot means closed."}</small></div>`
    const key = ports[port].key
    const direct = peek(v, key)
    if (!route) {
        return html + `<p>No safe route with your current food and time.</p>
            <button data-port="${v.port}" class="order primary">Back to ${v.port}</button>` +
            (direct.blocked ? "" : command(key, "Risk the crossing", "Risk the crossing"))
    }
    const choice = fastest.log === frugal.log ? "" : `<button data-do="switch">${economic ? "Show fastest" : "Save food"}</button>`
    html += `<div class="route">
        <h3>${economic ? "Least food" : "Fastest route"}${choice}</h3>
        <p class="stops">${v.port} › ${stops(route.log)}</p>
        <div class="costs">${badge("watch", watchText(route.elapsed))}${badge("food", route.food + " food")}</div>
    </div>`
    if (!(port === "Hearth" && v.ready)) {
        html += `<div class="route prices"><h3>At watch ${v.watch + route.elapsed}<span>Buy / sell</span></h3>
            <div>${goods.map((good, i) => badge(good, prices.ask[i] + " / " + prices.bid[i])).join("")}</div></div>`
    }
    if (!direct.blocked && !direct.over && route.log !== key) {
        html += command(key, "Sail direct now · " + (v.food - direct.food) + " food", "Sail directly")
    }
    if (!economic && venture) html += `<p class="trade-tip">Take ${venture.crates} ${venture.good} from here for ${venture.profit} crowns of trade profit.</p>`
    return html + `<button type="button" class="order primary" data-do="sail">${icon("sloop")} Sail to ${port}</button>`
}

const endings = {
    Safe: ["Home safe", "The three beams sweep the sound. One by one the mail boats answer your bell."],
    Fogbound: ["Fogbound", "The last bell fades in thick fog. The mail fleet has turned back."],
    Adrift: ["Adrift", "The food locker is empty. Your crew has dropped sail to wait for rescue."],
}

function finished(v) {
    if (v.year) return seasonEnd(v)
    const [title, story] = endings[v.outcome]
    const safe = v.outcome === "Safe"
    return `<div class="end"><div>${icon(safe ? "tower" : "sloop")}</div><h2>${title}</h2><p>${story}</p>
        <p>Watch ${v.watch} · ${v.crowns} crowns · ${v.log.length} orders</p>
        ${safe ? honor(v) : ""}
        <button class="order primary" data-do="book">${v.leg.tally.handoffs.length ? "Read crew messages" : "Open logbook"}</button>
        <button class="order" data-do="review">Replay voyage</button>
        <button class="order" data-do="again">Try chart ${v.chart} again</button>
        <button class="order" data-do="undo">Undo last order</button></div>`
}
