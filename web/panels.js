const el = id => document.getElementById(id)
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`
const titleCase = text => text[0].toUpperCase() + text.slice(1)
const crew = id => ports[id].name
const pair = port => port.needs.map(i => goods[i]).join(" + ")
const quantity = v => v.cargo.reduce((a, b) => a + b, 0)
const watchText = n => `${n} watch${n === 1 ? "" : "es"}`
const short = (label, key) => `${label} (${key})`
const badge = (symbol, text) => `<span class="badge">${icon(symbol)}${text}</span>`

function hint(v) {
    if (!v.advice) return ""
    const [kind, dest, item] = v.advice
    return hints[kind].replace("{port}", crew(dest)).replace("{item}", goods[item])
        .replace("{source}", ports.find(p => p.product === item).name).replace("{pair}", pair(ports[dest]))
}

function gauges(v) {
    return [["watch", "Watch", v.watch, v.limit], ["tide", "Tide", ["Low", "Shallow", "Deep", "High"][v.tide]],
        ["coin", "Crowns", v.crowns], ["food", "Food", v.food, v.stores]].map(([symbol, name, n, cap]) =>
        `<div>${icon(symbol)}<span>${name}<b>${n}${cap ? `<small>/${cap}</small>` : ""}</b></span></div>`
    ).join("")
}

function harborLabels(v, focus) {
    return ports.map((port, i) => {
        const [x, y] = v.centers[i]
        const docked = i === v.port && v.result !== 3
        const lit = port.lamp & v.lights || visit(v, i)?.done
        return `<button data-port="${i}" class="port ${v.front?.distress && v.front.port === i ? "distress" : ""} ${docked ? "docked" : ""} ${lit ? "burning" : ""}"
            style="left:${100 * x / canvas.width}%;top:${100 * y / canvas.height}%"
            aria-label="${i} ${port.name}${docked ? ", docked" : ""}" aria-pressed="${i === focus}" ${v.result ? "disabled" : ""}>
            <span>${docked ? icon("anchor") : `<kbd>${i}</kbd>`}${port.name}${lit ? " ✓" : ""}</span></button>`
    }).join("") + weatherButton(v) + yearButton(v)
}

function commission(v) {
    const count = beacons.filter(p => p.lamp & v.lights).length
    const title = v.rescues === 0 ? "Help a crew" : count < beacons.length ? "Light all three beacons" : v.result === 1 ? "The fleet is home" : "Return to Hearth"
    const main = v.charter.survey ? objective(v) : `<div class="objective"><strong>${title}</strong><span>${count < beacons.length ? "Lights on and home" : "Three lights burning"} by watch ${v.limit}</span></div>`
    return `${main}<div class="towers">${beacons.map(p => {
            const lit = v.lights & p.lamp
            return `<button data-port="${ports.indexOf(p)}" class="lamp ${lit ? "on" : ""}" ${v.result ? "disabled" : ""}>
                ${icon("tower")}<span>${p.name}<small>${lit ? "Lit ✓" : pair(p)}</small></span></button>`
        }).join("")}</div>`
}

function command(key, text, label, style = "") {
    const next = peek(state, key)
    const detail = next.blocked ? " • " + next.blocked : ""
    return `<button class="order ${style}" data-key="${key}" title="${short(label, key)}${detail}"
        aria-label="${label}${detail}" ${next.blocked ? "disabled" : ""}>${text}</button>`
}

function goodsRow(v, item) {
    const name = goods[item]
    const key = name[0]
    const price = v.markets[v.port]
    const sell = price[11 + item], buy = price[8 + item]
    return `<div class="trade">
        <span class="goods">${icon(name)}${titleCase(name)}</span><b>×${v.cargo[item]}</b>
        ${command(key.toUpperCase(), "Sell " + sell + icon("coin"), `Sell ${name} for ${sell} crowns`, "sell")}
        ${command(key, "Buy " + buy + icon("coin"), `Buy ${name} for ${buy} crowns`, "buy")}
    </div>`
}

function harborHeader(v, id, note) {
    const p = ports[id]
    return `<div class="place">
        <div class="minor">${id === v.port ? badge("anchor", "Docked") : `<button class="back" data-port="${v.port}">‹ ${crew(v.port)}</button>`}
        <span>${p.trade}</span></div>
        <h2>${p.name}</h2>
        <p>${note}</p>
    </div>`
}

function atQuay(v) {
    const p = ports[v.port]
    const unlit = p.lamp && !(v.lights & p.lamp)
    const find = visit(v, v.port)
    const timing = v.year?.lighting === 0 ? "instantly" : "in one watch"
    const top = find ? reefNews(find) : unlit ? `Needs <b>${pair(p)}</b>. Earn 8 crowns ${timing}.` :
        p.lamp ? "The lamp is burning. Its beam points the fleet home." : p.story
    const supply = peek(v, "+"), fish = peek(v, "f")
    const introduction = v.charter.storm ? hint(v) : hint(v).replace("Load ", "Buy ") + " Select the island to plot a route."
    const first = !v.log ? ' <button class="learn" data-do="learn">Take the first voyage ›</button>' : ""
    return harborHeader(v, v.port, (v.log.length !== v.start || v.lesson ? top : introduction) + first) +
        parcelAction(v) + rescueAction(v) +
        (find ? fieldAction(find) : "") +
        (unlit ? command("l", icon("tower") + "Light beacon", "Light beacon", "primary") : "") +
        `<div class="market"><h3>Harbor market <span>${icon("crate")} ${quantity(v)}/${v.hold}${v.year?.parcel === 1 ? " + case" : " aboard"}</span></h3>
        ${goods.map((_, i) => goodsRow(v, i)).join("")}</div>
        <div class="supplies">
            <h3>Crew supplies</h3>
            ${command("+", `<span>Buy food ${supply.blocked ? "" : "+" + (supply.food - v.food)}</span>${badge("coin", "4")}`, "Buy food for 4 crowns")}
            ${command("f", `<span>Fish ${fish.blocked ? "" : "+" + (fish.food - v.food) + " food"}</span>${badge("watch", watchText(v.fishTime))}`, "Fish")}
            ${command(".", `<span>Wait for tide</span>${badge("watch", "1 watch")}`, "Wait")}
        </div>`
}

function stops(path) {
    return path.match(/\.+|[0-6]/g).map(s => s[0] === "." ? "Wait " + s.length : crew(+s)).join(" › ")
}

function routeCard(v, dest) {
    const port = ports[dest]
    const fast = pilot(v, dest, false), lean = pilot(v, dest, true)
    const route = economic ? lean : fast
    const info = v.outlook[dest]
    const find = visit(v, dest)
    const storm = route && v.calendar?.[v.watch + route.time]
    const warning = storm?.port === dest && storm.distress ? `Distress on arrival. Bring ${goods[storm.item]} and one food.` : ""
    const note = warning || (find ? reefNews(find) : port.lamp && !(v.lights & port.lamp) ? `Needs <b>${pair(port)}</b>. ${port.needs.every(i => v.cargo[i]) ? "Both aboard." : "Check your hold before sailing."}` : port.story)
    const windows = Array.from(info.slice(12)).map(n => `<b>${n === 255 ? "×" : n === 254 ? "–" : n || "·"}</b>`).join("")
    let html = harborHeader(v, dest, note) + `<div class="route"><h3>Direct departures</h3>
        <div class="windows">${windows}</div><small>${info[12] === 254 ? "No direct lane from this harbor." : "Sailing times from now. A dot means closed."}</small></div>`
    if (!route) {
        const direct = peek(v, String(dest))
        return html + `<p>No safe route with your current food and time.</p>
            <button data-port="${v.port}" class="order primary">Back to ${crew(v.port)}</button>` +
            (direct.blocked ? "" : command(String(dest), "Risk the crossing", "Risk the crossing"))
    }
    const alt = fast.moves !== lean.moves
    html += `<div class="route">
        <h3>${economic ? "Least food" : "Fastest route"}${alt ? `<button data-do="switch">${economic ? "Show fastest" : "Save food"}</button>` : ""}</h3>
        <p class="stops">${crew(v.port)} › ${stops(route.moves)}</p>
        <div class="costs">${badge("watch", watchText(route.time))}${badge("food", route.cost + " food")}</div>
    </div>`
    if (route.moves && !(dest === 0 && v.ready)) {
        const prices = arrivalMarket(v, dest, route)
        html += `<div class="route prices"><h3>At watch ${v.watch + route.time}<span>Buy / sell</span></h3>
            <div>${goods.map((name, i) => badge(name, prices[i] + " / " + prices[i + 3])).join("")}</div></div>`
    }
    const direct = peek(v, String(dest))
    if (!direct.blocked && !direct.result && route.moves !== String(dest)) {
        html += command(String(dest), "Sail direct now · " + (v.food - direct.food) + " food", "Sail directly")
    }
    if (!economic && info[10]) html += `<p class="trade-tip">Take ${info[10]} ${goods[info[9]]} from here for ${info[11]} crowns of trade profit.</p>`
    return html + `<button type="button" class="order primary" data-do="sail">${icon("sloop")} Sail to ${port.name}</button>`
}

function finished(v) {
    if (v.year) return seasonEnd(v)
    const title = ["", "Home safe", "Fogbound", "Adrift"][v.result]
    const story = ["", "The three beams sweep the sound. One by one the mail boats answer your bell.",
        "The last bell fades in thick fog. The mail fleet has turned back.",
        "The food locker is empty. Your crew has dropped sail to wait for rescue."][v.result]
    return `<div class="end"><div>${icon(v.result === 1 ? "tower" : "sloop")}</div><h2>${title}</h2><p>${story}</p>
        <p>Watch ${v.watch} · ${v.crowns} crowns · ${v.log.length} orders</p>
        ${v.result === 1 ? honor(v) : ""}
        <button class="order primary" data-do="book">${v.rescues ? "Read crew messages" : "Open logbook"}</button>
        <button class="order" data-do="review">Replay voyage</button>
        <button class="order" data-do="again">Try chart ${v.seed} again</button>
        <button class="order" data-do="undo">Undo last order</button></div>`
}
