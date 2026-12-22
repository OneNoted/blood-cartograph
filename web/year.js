function seasonData(v, charter) {
    if (v.log.startsWith(directory.training.orders)) return firstVoyage(v)
    if (!v.log.startsWith(directory.campaign.orders)) {
        return { journey: charter, start: charter.orders.length }
    }
    if (engine.yearbook(v.seed, input, v.log.length, buffer, 60)) throw Error("No campaign record")
    const [season, crew, banked, total, parts, parcel, pickup, drop, ashore, restored, lighting, ribbons] = words
    const legs = Array.from({ length: season }, (_, i) => {
        const [start, end, key, initial, closing, watch, crossings, helped, gear, status, score, awards] =
            words.subarray(12 * i + 12, 12 * i + 24)
        return { start, end, key, initial, closing, watch, crossings, helped, gear, status, score, awards }
    })
    const letter = directory.letters[season - 1]
    const year = { season, crew, banked, total, parts, parcel, pickup, drop, ashore, restored, lighting, ribbons, legs, letter }
    return { year, journey: directory.campaign, start: legs.at(-1).start }
}

function yearArt(id, label = "") {
    const clock = id === "clock"
    return `<canvas width="${clock ? 224 : 80}" height="${clock ? 160 : 80}" data-year-art="${id}"
        ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}></canvas>`
}

function illustrate(scope, v) {
    const illustrations = scope.querySelectorAll("[data-year-art]")
    if (!illustrations.length) return
    if (engine.annual_plate(v.seed, input, fill(v.log), chart, size)) throw Error("No yearbook illustrations")
    for (const canvas of illustrations) {
        const id = canvas.dataset.yearArt
        const x = id === "clock" ? 400 : (id % 4) * 96
        const y = Number(id) >= 4 ? 80 : 0
        canvas.getContext("2d").putImageData(image, -x, -y, x, y, canvas.width, canvas.height)
    }
}

function seasonTitle(v) {
    if (!v.year) return v.journey.name
    if (v.charter.name.startsWith(v.year.letter.title)) return v.charter.name + " · " + v.year.season + "/4"
    return v.year.letter.title + " · " + v.charter.name
}

function yearButton(v) {
    if (!v.year) return ""
    return `<button class="year-open" data-do="year" title="Open yearbook (Y)" aria-label="Open yearbook">${icon("book")}<span>Yearbook</span></button>`
}

function parcelAction(v) {
    const y = v.year
    if (!y || y.parcel === 2 || v.port !== (y.parcel ? y.drop : y.pickup)) return ""
    const detail = y.parcel ? "Deliver case · +6 crowns" : "Take case for " + crew(y.drop)
    return command("p", icon("crate") + detail, detail, "dispatch")
}

function clockShelf(year) {
    return `<div class="clock-shelf">${directory.letters.map((letter, i) => {
        const delivered = year.parts & (1 << i)
        return `<div class="${delivered ? "fitted" : ""}">${yearArt(i + 4)}
            <small>${delivered ? "✓ " : ""}${titleCase(letter.case_name)}</small></div>`
    }).join("")}</div>`
}

function pageFor(year, leg, i) {
    const note = directory.letters[i]
    const status = ["Underway", leg.score + " points", "Fogbound", "Adrift"][leg.status]
    const current = i + 1 === year.season
    return `<details class="year-entry" ${current ? "open" : ""}>
        <summary>${note.title} · ${directory.charters[i].name} <span>${status}</span></summary>
        <div class="letter">${yearArt(3, "Mara the clockmaker")}
            <p>${note.body}<b>Mara, clockmaker</b></p></div>
        <p>${leg.initial} crowns at departure, ${leg.closing} ${leg.status ? "at close" : "now"}.
            ${amount(leg.crossings, "crossing")} · ${amount(leg.helped, "rescue")}.</p>
        ${leg.end > leg.start ? `<button class="order" data-jump="${leg.start}">Replay from ${note.title.toLowerCase()}</button>` : ""}
    </details>`
}

function clockJob(v) {
    const y = v.year
    const here = y.parcel ? y.drop : y.pickup
    const part = titleCase(y.letter.case_name)
    if (y.parcel === 2) return `<p>${part} delivered to ${crew(y.drop)}. Six crowns earned.</p>`
    if (v.result) return `<p>${part} left undelivered.</p>`
    const action = y.parcel ? "Delivery" : "Collection"
    return `<p><b>${part} · ${crew(y.pickup)} to ${crew(y.drop)}</b></p>
        <p>${y.parcel ? "Your case uses one cargo slot." : "This optional case needs one free cargo slot."}
        Earn six crowns at delivery and 25 points on safe return.</p>
        <button class="order primary" data-port="${here}">${action} · ${v.port === here ? "Back to " : "Route to "}${crew(here)} ›</button>`
}

function yearbook() {
    const y = state.year
    if (!y) return
    const staff = directory.specialists.filter(s => y.crew & s.role)
    const awards = directory.awards.filter((_, i) => y.ribbons & (1 << i)).map(r => r.name)
    const headline = y.restored ? "The tide clock runs again" : "Hearth tide clock"
    modal("Yearbook", `<section class="annual">
        <h3>${headline}<span>${y.total} points</span></h3>
        ${clockShelf(y)}${clockJob(state)}
        ${y.ashore ? '<button data-do="hire" class="order primary">Choose next crew</button>' : ""}
        ${y.legs.map((l, i) => pageFor(y, l, i)).reverse().join("")}
        ${awards.length ? `<h3>Ribbons earned</h3><p>${awards.join(" · ")}</p>` : ""}
        ${staff.length ? "<h3>Aboard this year</h3>" : ""}
        ${staff.map(s => `<div class="member">${yearArt(directory.specialists.indexOf(s))}
            <p><b>${s.name} · ${s.trade}</b><br>${s.effect}</p></div>`).join("")}
        <button class="order" data-do="close">Back to the chart</button>
    </section>`)
    illustrate(dialog, state)
}

function nextCrew() {
    const y = state.year
    if (!y?.ashore) return
    const next = directory.letters[y.season]
    const keep = peek(state, "X")
    modal("Shore leave", `<div class="offers">
        <h3>${next.title} · ${directory.charters[y.season].name}<span>${state.crowns} crowns</span></h3>
        <p>Hire one specialist for the rest of the year. Keep half your remaining crowns, up to eight, on top of next season’s allowance.</p>
        ${directory.specialists.map((s, i) => {
            if (s.role & y.crew) return ""
            const quote = peek(state, s.key)
            const label = quote.blocked || "Set out with " + quote.crowns + " crowns"
            return `<button class="member offer" data-hire="${s.key}" ${quote.blocked ? "disabled" : ""}>
                ${yearArt(i)}
                <span><b>${s.name} · ${s.trade}</b><strong>${s.fee} ${icon("coin")}</strong>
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
    const complete = v.result === 1
    const heading = !complete ? (v.result === 2 ? "Fogbound" : "Adrift")
        : y.ashore ? y.letter.title + " safe" : y.restored ? "Clockmaker" : "Four seasons home"
    const message = !complete ? "Your earlier scores and crew are safe. Retry this season or undo the last order."
        : y.ashore ? "The fleet is home. Choose your crew before sailing again."
        : y.restored ? "The clock strikes four. Every harbor answers on the same beat." : "The last mail boat is in port."
    return `<div class="end year-end">
        ${yearArt("clock", "Hearth’s tide clock")}
        <h2>${heading}</h2><p>${message}</p>
        <div class="points"><b>${y.total} points this year</b>
            <span>${y.letter.title} · ${y.legs.at(-1).score} points · Watch ${v.watch}</span>
        </div>
        ${y.ashore ? `<button class="order primary" data-do="hire">Choose crew for ${directory.letters[y.season].title.toLowerCase()}</button>` : ""}
        <button class="order ${complete && !y.ashore ? "primary" : ""}" data-do="year">Open yearbook</button>
        <button class="order ${complete ? "" : "primary"}" data-do="again">Retry ${y.letter.title.toLowerCase()}</button>
        <button class="order" data-do="undo">Undo last order</button>
    </div>`
}
