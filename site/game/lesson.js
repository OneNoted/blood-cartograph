function instruction({ lesson: { step, detour, complete } }) {
    const count = guide.lessons.length
    const page = guide.lessons[step]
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
    const { key, detour, waits, step } = v.lesson
    const query = detour ? "#mission [data-do=rejoin]" : /\d/.test(key) ? nextSail(v, harbors[key].name, ".".repeat(waits) + key) :
        target === v.port ? `#ledger [data-key="${key}"]` : "#ledger .back"
    const button = document.querySelector(query)
    button.classList.add("next-step")
    button.setAttribute("aria-current", "step")
    if (!detour) button.title = "First voyage · " + guide.lessons[step].title
}

function nextSail(v, port, orders) {
    if (target !== port) return `#ports [data-port="${port}"]`
    return economic && v.harbors[port].frugal.log !== orders ? "#ledger [data-do=switch]" : "#ledger [data-do=sail]"
}

function learnButton() {
    return '<button class="order primary" type="button" data-do="learn">First voyage · learn on chart 17</button>'
}
