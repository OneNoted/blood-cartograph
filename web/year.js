const letterOf = year => guide.letters.find(letter => letter.season === year.season)
const letterAfter = year => guide.letters[guide.letters.indexOf(letterOf(year)) + 1]

function yearArt(id, label = "") {
    const clock = id === "clock"
    return `<canvas width="${clock ? 224 : 80}" height="${clock ? 160 : 80}" data-year-art="${id}"
        ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}></canvas>`
}

function illustrate(scope, v) {
    const illustrations = scope.querySelectorAll("[data-year-art]")
    if (!illustrations.length) return
    const sheet = show("paint_year", v)
    for (const art of illustrations) {
        const id = art.dataset.yearArt
        const x = id === "clock" ? 400 : (id % 4) * 96
        const y = Number(id) >= 4 ? 80 : 0
        art.getContext("2d").putImageData(sheet, -x, -y, x, y, art.width, art.height)
    }
}

function seasonTitle(v) {
    if (!v.year) return v.journey.name
    const { season } = v.year
    if (v.charter.name.startsWith(season)) return v.charter.name + " · " + v.year.legs.length + "/4"
    return season + " · " + v.charter.name
}

function yearButton(v) {
    if (!v.year) return ""
    return `<button class="year-open" data-do="year" title="Open yearbook (Y)" aria-label="Open yearbook">${icon("book")}<span>Yearbook</span></button>`
}

const parcelStop = ({ parcel, errand }) => parcel === "Aboard" ? errand.drop : errand.pickup

function parcelAction({ year, port }) {
    if (!year || year.parcel === "Delivered" || port !== parcelStop(year)) return ""
    const detail = year.parcel === "Aboard" ? "Deliver case · +6 crowns" : "Take case for " + year.errand.drop
    return command("p", icon("crate") + detail, detail, "dispatch")
}

function clockShelf(year) {
    return `<div class="clock-shelf">${guide.letters.map(({ season, part }, i) => {
        const delivered = year.clock.includes(season)
        return `<div class="${delivered ? "fitted" : ""}">${yearArt(i + 4)}
            <small>${delivered ? "✓ " : ""}${titleCase(part)}</small></div>`
    }).join("")}</div>`
}

function pageFor(leg, i, current) {
    const { season, charter, body } = guide.letters[i]
    const status = leg.outcome === "Safe" ? leg.score + " points" : leg.outcome
    return `<details class="year-entry" ${current ? "open" : ""}>
        <summary>${season} · ${charter} <span>${status}</span></summary>
        <div class="letter">${yearArt(3, "Mara the clockmaker")}
            <p>${body}<b>Mara, clockmaker</b></p></div>
        <p>${leg.opening} crowns at departure, ${leg.closing} ${leg.outcome === "Underway" ? "now" : "at close"}.
            ${amount(leg.tally.crossings, "crossing")} · ${amount(leg.tally.handoffs.length, "rescue")}.</p>
        ${leg.end > leg.start ? `<button class="order" data-jump="${leg.start}">Replay from ${season.toLowerCase()}</button>` : ""}
    </details>`
}

function clockJob(v) {
    const { parcel, errand } = v.year
    const { pickup, drop } = errand
    const part = titleCase(letterOf(v.year).part)
    if (parcel === "Delivered") return `<p>${part} delivered to ${drop}. Six crowns earned.</p>`
    if (v.over) return `<p>${part} left undelivered.</p>`
    const here = parcelStop(v.year)
    const aboard = parcel === "Aboard"
    return `<p><b>${part} · ${pickup} to ${drop}</b></p>
        <p>${aboard ? "Your case uses one cargo slot." : "This optional case needs one free cargo slot."}
        Earn six crowns at delivery and 25 points on safe return.</p>
        <button class="order primary" data-port="${here}">${aboard ? "Delivery" : "Collection"} · ${v.port === here ? "Back to " : "Route to "}${here} ›</button>`
}

function yearbook() {
    const y = state.year
    if (!y) return
    const staff = guide.specialists.filter(s => y.crew.includes(s.role))
    modal("Yearbook", `<section class="annual">
        <h3>${y.restored ? "The tide clock runs again" : "Hearth tide clock"}<span>${y.total} points</span></h3>
        ${clockShelf(y)}${clockJob(state)}
        ${y.ashore ? '<button data-do="hire" class="order primary">Choose next crew</button>' : ""}
        ${y.legs.map((leg, i) => pageFor(leg, i, i + 1 === y.legs.length)).reverse().join("")}
        ${y.ribbons.length ? `<h3>Ribbons earned</h3><p>${y.ribbons.join(" · ")}</p>` : ""}
        ${staff.length ? "<h3>Aboard this year</h3>" : ""}
        ${staff.map(s => `<div class="member">${yearArt(guide.specialists.indexOf(s))}
            <p><b>${s.name} · ${s.trade}</b><br>${s.effect}</p></div>`).join("")}
        <button class="order" data-do="close">Back to the chart</button>
    </section>`)
    illustrate(dialog, state)
}

function nextCrew() {
    const y = state.year
    if (!y?.ashore) return
    const next = letterAfter(y)
    const keep = peek(state, "X")
    modal("Shore leave", `<div class="offers">
        <h3>${next.season} · ${next.charter}<span>${state.crowns} crowns</span></h3>
        <p>Hire one specialist for the rest of the year. Keep half your remaining crowns, up to eight, on top of next season’s allowance.</p>
        ${guide.specialists.map((s, i) => {
            if (y.crew.includes(s.role)) return ""
            const quote = peek(state, s.key)
            const label = quote.blocked || "Set out with " + quote.crowns + " crowns"
            return `<button class="member offer" data-hire="${s.key}" ${quote.blocked ? "disabled" : ""}>
                ${yearArt(i)}
                <span><b>${s.name} · ${s.trade}</b><strong>${s.wages} ${icon("coin")}</strong>
                    <span>${s.effect}</span><small>${label}</small>
                </span></button>`
        }).join("")}
        <button class="order" data-hire="X" ${keep.blocked ? "disabled" : ""}>
            ${keep.blocked || "No hire · Start with " + keep.crowns + " crowns"}</button></div>`)
    illustrate(dialog, state)
}

function hire(key) {
    if (!state.year?.ashore || peek(state, key).blocked) return
    dialog.close()
    act(key)
}

function seasonEnd(v) {
    const y = v.year
    const safe = v.outcome === "Safe"
    const season = y.season.toLowerCase()
    const heading = !safe ? v.outcome : y.ashore ? y.season + " safe" : y.restored ? "Clockmaker" : "Four seasons home"
    const message = !safe ? "Your earlier scores and crew are safe. Retry this season or undo the last order."
        : y.ashore ? "The fleet is home. Choose your crew before sailing again."
        : y.restored ? "The clock strikes four. Every harbor answers on the same beat." : "The last mail boat is in port."
    return `<div class="end year-end">
        ${yearArt("clock", "Hearth’s tide clock")}
        <h2>${heading}</h2><p>${message}</p>
        <div class="points"><b>${y.total} points this year</b>
            <span>${y.season} · ${v.leg.score} points · Watch ${v.watch}</span>
        </div>
        ${y.ashore ? `<button class="order primary" data-do="hire">Choose crew for ${letterAfter(y).season.toLowerCase()}</button>` : ""}
        <button class="order ${safe && !y.ashore ? "primary" : ""}" data-do="year">Open yearbook</button>
        <button class="order ${safe ? "" : "primary"}" data-do="again">Retry ${season}</button>
        <button class="order" data-do="undo">Undo last order</button>
    </div>`
}
