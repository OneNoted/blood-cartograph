function firstVoyage(v) {
    if (engine.lesson_status(v.seed, input, v.log.length, buffer, 6)) throw Error("No lesson on this chart")
    const [step, code, waits, checkpoint, detour, complete] = words
    const key = String.fromCharCode(code)
    const page = directory.lessons[step]
    const lesson = { step, key, waits, checkpoint, detour, complete, page }
    return { journey: directory.training, start: directory.training.orders.length, lesson }
}

function instruction(v) {
    const { step, page, detour, complete } = v.lesson
    const count = directory.lessons.length
    const title = complete ? "First voyage complete" : detour ? "Off the lesson route" : page.title
    const note = complete ? "Three lights and a safe return. Try the mail run on a chart of your own." :
        detour ? "Rejoin to undo the detour, or leave the lesson to keep this voyage." : page.detail
    const controls = complete ? '<button data-do="choose">New voyage ›</button>' :
        (detour ? '<button data-do="rejoin">Rejoin</button>' : "") + '<button data-do="leave">Leave lesson</button>'
    return `<div class="lesson">
        <b>${Math.min(count, step + 1)}<small>of ${count}</small></b>
        <div><strong>${title}</strong><p>${note}</p></div>
        <div class="lesson-actions">${controls}</div></div>`
}

function nextControl(v) {
    if (!v.lesson || v.lesson.complete) return
    const { key, detour, waits, page } = v.lesson
    let query
    if (detour) query = "#mission [data-do=rejoin]"
    else if (/\d/.test(key)) {
        if (target !== +key) query = `#ports [data-port="${key}"]`
        else query = economic && pilot(v, target, true).moves !== ".".repeat(waits) + key ?
            "#ledger [data-do=switch]" : "#ledger [data-do=sail]"
    } else {
        query = target === v.port ? `#ledger [data-key="${key}"]` : "#ledger .back"
    }
    const button = document.querySelector(query)
    button.classList.add("next-step")
    button.setAttribute("aria-current", "step")
    if (!detour) button.title = "First voyage · " + page.title
}

function learnButton() {
    return '<button class="order primary" type="button" data-do="learn">First voyage · learn on chart 17</button>'
}
