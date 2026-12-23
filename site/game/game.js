const saveName = "cartograph.wick1"
const backupName = saveName + ".previous"
const dialog = el("dialog")
const motionMedia = matchMedia("(prefers-reduced-motion: reduce)")
let state = readVoyage(17, guide.lesson.log), target = "Hearth", economic = false
let animation = null, tick = 0, last = 0
let quiet = motionMedia.matches, pending = "", backup = "", canStore = true
let warning = "", afloat = true

function remember() {
    try {
        localStorage.setItem(saveName, state.save)
        if (backup) localStorage.setItem(backupName, backup)
    } catch { canStore = false }
}

function announce(text = "") {
    if (state.lesson && !playback) {
        const { complete, detour, step } = state.lesson
        const title = complete ? "First voyage complete." : detour ? "Off course. Rejoin to undo this detour." : "Next step · " + guide.lessons[step].title
        el("news").textContent = text ? text + " " + title : title
        return
    }
    const intro = state.year ? "Mara sent a letter. Open the yearbook (Y) to see this season’s delivery." :
        "Trade in crowns. Each watch at sea costs one food."
    el("news").textContent = text || (state.log.length === state.start ? intro : state.hint) ||
        "Voyage complete. Open the logbook to keep a copy."
}

function draw(now) {
    let v = playback?.step || state, travel = 256
    if (animation) {
        const part = (now - animation.start) / 700
        if (part >= animation.legs.length || quiet) animation = null
        else {
            v = animation.legs[Math.floor(part)]
            travel = Math.round((part % 1) * 256)
        }
    }
    paint(v, animation ? v.port : target, economic, quiet ? 0 : tick, travel)
    last = now
}

function animate(now) {
    requestAnimationFrame(animate)
    nextBar()
    if (!afloat) return
    if (playback?.play && now - playback.now >= 900) seek(playback.step.log.length + 1, true)
    if (!quiet && !dialog.open && now - last >= (animation ? 25 : state.outcome === "Fogbound" ? 300 : 55)) {
        tick = Math.floor(now / 55)
        draw(now)
    }
}

function display(message) {
    const active = document.activeElement
    const focus = active.dataset.port ? "[data-port='" + active.dataset.port + "']" :
        active.dataset.key ? "[data-key='" + active.dataset.key + "']" : ""
    el("gauges").innerHTML = gauges(state)
    el("ports").innerHTML = harborLabels(state, target)
    el("mission").innerHTML = state.lesson ? instruction(state) : commission(state)
    el("ledger").innerHTML = state.over ? finished(state) : target === state.port ? atQuay(state) : routeCard(state, target)
    document.querySelector("nav [data-do=undo]").disabled = state.log === state.journey.log
    el("charter").textContent = seasonTitle(state) + " ▾"
    illustrate(el("ledger"), state)
    nextControl(state)
    document.querySelector(".chart-id").textContent = "Chart " + state.chart + "  ›"
    announce(message)
    draw(performance.now())
    if (focus && !document.contains(active)) document.querySelector(focus)?.focus({ preventScroll: true })
}

function select(port) {
    if (state.over) return
    target = port
    economic = false
    animation = null
    display()
}

function update(next, message, legs = []) {
    state = next
    target = state.port
    economic = false
    animation = !quiet && legs.length ? { start: performance.now(), legs } : null
    remember()
    display(message)
}

function begin(next) {
    if (state.log !== state.journey.log && (state.chart !== next.chart || state.log !== next.log)) backup = state.save
    dialog.close()
    update(next)
}

function act(moves, confirmed = false) {
    let next
    try { next = readVoyage(state.chart, state.log + moves) }
    catch (error) { announce(error.message); return }
    if (!confirmed && next.over && next.outcome !== "Safe") {
        pending = moves
        const loss = next.outcome === "Fogbound" ? "The last bell will sound before you can finish." : "You will run out of food at sea."
        modal("End this voyage?", `<p>${loss}</p><button class="order primary" data-do="close">Stay in port</button>
            <button class="order" data-do="confirm">Continue anyway</button>`)
        return
    }
    const legs = []
    if (!quiet) {
        for (let i = 0; i < moves.length; i++) {
            if (/[0-6]/.test(moves[i])) legs.push(readVoyage(state.chart, state.log + moves.slice(0, i + 1)))
        }
    }
    const old = state
    let note = ""
    if (moves.endsWith("d") || moves === "D") note = reefNews(visit(next, next.port)) + " "
    if (moves === "p") note = next.year.parcel === "Aboard" ? "Case stowed. Deliver to " + next.year.errand.drop + ". " :
        "Case delivered. Earned 6 crowns. "
    if (moves.endsWith("a")) note = ports[next.port].boat + " is safe. Earned 8 crowns. "
    if (moves === "l") note = state.port + " is lit. "
    if (moves.length === 1 && /[ogwOGW]/.test(moves)) {
        const changed = old.cargo.findIndex((n, i) => n !== next.cargo[i])
        note = (old.crowns > next.crowns ? "Bought " : "Sold ") + goods[changed] +
            " for " + Math.abs(old.crowns - next.crowns) + " crowns. "
    }
    if (!note && legs.length && !next.over) note = "Docked at " + next.port + ". "
    update(next, note ? note + (next.lesson ? "" : next.hint || "") : "", legs)
    playOrder(next)
    if (!quiet) {
        const stats = ["watch", "tide", "crowns", "food"]
        stats.forEach((field, i) => {
            if (old[field] !== next[field]) el("gauges").children[i].classList.add("changed")
        })
    }
}

function modal(title, body) {
    animation = null
    draw(performance.now())
    el("details").innerHTML = `<h2 id="dialog-title">${title}</h2>${body}`
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
}

function logbook() {
    modal("Logbook", `<p>Chart ${state.chart} · ${state.port} · Watch ${state.watch} of ${state.last_bell}</p>
        <div class="history">${state.log || "No orders yet"}</div>
        ${state.year ? '<button data-do="year" class="order">Read yearbook</button>' : ""}
        ${state.log !== state.journey.log ? '<button data-do="review" class="order">Replay voyage</button>' : ""}
        ${register(state)}
        <p>${canStore ? "Progress saves in this browser when storage is available." : "Browser storage is off. Save a file before closing."}</p>
        <div class="pair"><button data-do="save" class="order primary">Save file</button>
        <button data-do="load" class="order">Open file</button></div>
        <button data-do="share" class="order">Copy a link to this voyage</button>
        <p id="file-status" role="status"></p>
        ${voyageForm()}
        ${backup ? '<button class="order" data-do="previous">Return to previous voyage</button>' : ""}
        ${audioControls()}
        <label class="motion"><input type="checkbox" id="quiet" ${quiet ? "checked" : ""}> Reduce motion</label>`)
}

function help() {
    modal("How to play", `${learnButton()}<p>${state.charter.brief} Each light uses two crates and pays eight crowns.</p>
        <p>Buy its supplies in port. Choose an island or a beacon below the map to plot a route, then press <b>Sail</b>. The pilot includes waits and indirect legs. Each watch at sea costs one food. Fish or buy more before you leave.</p>
        <p>The tide repeats every six watches. The ring of islands stays open. Use the tide to cross the shallows around Hearth. Trade at the sources below to keep your purse full.</p>
        ${state.year ? "<p>Open the yearbook with Y. Pick up and deliver optional clock cases with P. Each uses one cargo slot and pays six crowns. After a successful season, hire a specialist or keep more of your money.</p>" : ""}
        ${state.charter.storms ? "<p>Use B for the weather forecast. Bring a matching crate and one food to a distressed harbor and press A to help its crew. One rescue is required.</p>" : ""}
        ${state.charter.surveys ? "<p>Sail to each misty island, then inspect the wreck. Fit the part using a crate of local produce, or sell it. Both choices open a two-way channel. Press N for field notes.</p>" : ""}
        <h3>Ports of call</h3>
        ${harbors.map(({ name, key, landmark }) => `<button class="directory" data-port="${name}"><strong>${key} ${name}</strong>${isBeacon(name) ? pair(name) : landmark}</button>`).join("")}
        <h3>Ribbons for a safe return</h3>
        ${guide.ribbons.map(r => `<p><b>${r.name}</b> • ${r.goal}</p>`).join("")}
        <h3>Keyboard</h3>
        <p>0–6 select a port. Enter sails. Escape returns to your dock. O, G, W buy oil, glass, wick. Hold Shift to sell. L lights a beacon, F fishes, + buys food, period waits. U undoes one order. J opens the logbook.</p>`)
}

function download() {
    const link = document.createElement("a")
    link.href = URL.createObjectURL(new Blob([state.save], { type: "application/octet-stream" }))
    link.download = `wick-${state.chart}-${state.watch}.wick`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}

async function share() {
    const link = `https://onenoted.github.io/blood-cartograph/#${state.chart}/${state.log}`
    let note = `Link copied. It opens this voyage at watch ${state.watch}.`
    try { await navigator.clipboard.writeText(link) } catch { note = link }
    el("file-status").textContent = note
}

function follow(click) {
    const [, chart, log] = location.hash.match(/^#(\d+)\/(.*)$/) || []
    if (log === undefined) return
    history.replaceState(null, "", location.pathname + location.search)
    if (playback) live()
    try {
        if (chart > 65535) throw Error("Charts run from 0 to 65535.")
        begin(readVoyage(Number(chart), decodeURIComponent(log)))
    } catch (error) {
        announce("This link does not hold a voyage. " + error.message)
        return
    }
    if (click) {
        document.querySelector(".deck").scrollIntoView({ behavior: quiet ? "instant" : "smooth" })
        el("ledger").focus({ preventScroll: true })
    }
    if (state.over) {
        review()
        automatic()
    }
}

const actions = {
    sail() {
        const route = state.harbors[target][economic ? "frugal" : "fastest"]
        if (route?.log) act(route.log)
    },
    switch() { economic = !economic; display() },
    close() { dialog.close() },
    book: logbook, help, save: download, review, live, auto: automatic, field, weather,
    learn() { begin(readVoyage(17, guide.lesson.log)) },
    rejoin() { update(readVoyage(state.chart, state.log.slice(0, state.lesson.checkpoint))) },
    leave() { update(readVoyage(state.chart, state.log.slice(state.start))) },
    choose() { modal("Choose a voyage", voyageForm()) },
    year: yearbook, hire: nextCrew, sound: toggleSound,
    answer() { answerCall(state.rescues?.fastest) },
    economize() { answerCall(state.rescues?.cheapest) },
    fit() { recover("fit") },
    salvage() { recover("sell") },
    prev() { seek(playback.step.log.length - 1) },
    next() { seek(playback.step.log.length + 1) },
    load() { el("import-file").click() },
    share,
    previous() { begin(restored(encoder.encode(backup))) },
    again() { begin(readVoyage(state.chart, state.log.slice(0, state.start))) },
    undo() { if (state.log !== state.journey.log) update(readVoyage(state.chart, state.log.slice(0, -1))) },
    confirm() { dialog.close(); act(pending, true) },
    random() { el("seed").value = crypto.getRandomValues(new Uint16Array(1))[0] },
}

document.addEventListener("click", event => {
    const button = event.target.closest("button")
    if (!button || button.disabled) return
    const { port, key, do: action } = button.dataset
    if (button.dataset.hire) hire(button.dataset.hire)
    else if (button.dataset.jump) review(Number(button.dataset.jump))
    else if (port !== undefined) {
        if (dialog.open) dialog.close()
        select(port)
    } else if (key) act(key)
    else if (action) actions[action]()
})

document.addEventListener("submit", event => {
    event.preventDefault()
    if (event.target.id === "new-chart") {
        const form = new FormData(event.target)
        begin(readVoyage(Number(form.get("seed")), form.get("charter")))
    }
})

document.addEventListener("change", event => {
    if (event.target.id === "quiet") {
        quiet = event.target.checked
        draw(performance.now())
    }
})

el("import-file").addEventListener("change", async event => {
    const file = event.target.files[0]
    event.target.value = ""
    if (!file) return
    try {
        if (file.size > longestText) throw Error("Save file too large.")
        const loaded = restored(new Uint8Array(await file.arrayBuffer()))
        if (dialog.open && el("file-status")) begin(loaded)
    } catch (error) {
        if (el("file-status")) el("file-status").textContent = error.message
    }
})

document.addEventListener("keydown", event => {
    if (!afloat || dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
    const k = event.key
    if (k === "m") {
        event.preventDefault()
        toggleSound()
        return
    }
    if (playback) {
        if (k === "Escape") live()
        return
    }
    if (k === "?" || k === "h") help()
    else if (k === "j") logbook()
    else if (k === "y" && state.year) yearbook()
    else if (k === "n" && state.charter.surveys) field()
    else if (k === "b" && state.charter.storms && !state.over) weather()
    else if (k === "u") actions.undo()
    else if (state.year?.ashore && k === "Enter" && event.target === document.body) nextCrew()
    else if (state.over) return
    else if (k === "p" && state.year) act(k)
    else if (k === "a" && state.charter.storms) act(k)
    else if (k === "Escape") select(state.port)
    else if (/^[0-6]$/.test(k)) {
        select(harbors[k].name)
        document.querySelector("[data-do=sail]")?.focus({ preventScroll: true })
    } else if (k === "Enter" && target !== state.port &&
        (event.target === document.body || event.target.dataset.do === "sail" ||
        event.target.dataset.port === target)) actions.sail()
    else if (/^[ogwOGW.fl+]$/.test(k) || (state.charter.surveys && (k === "d" || k === "D"))) act(k)
    else return
    event.preventDefault()
})

try {
    const saved = localStorage.getItem(saveName)
    if (saved) state = restored(encoder.encode(saved))
    const lastSave = localStorage.getItem(backupName)
    if (lastSave) backup = restored(encoder.encode(lastSave)).save
} catch {
    warning = "Could not restore a local save. Use the logbook to open or save a file."
    canStore = false
}
target = state.port
display(warning)
new IntersectionObserver(([entry]) => { afloat = entry.isIntersecting }).observe(canvas)
addEventListener("hashchange", follow)
follow()
requestAnimationFrame(animate)
