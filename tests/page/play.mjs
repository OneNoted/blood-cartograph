import assert from "node:assert/strict"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { visit } from "./browser.mjs"

const mail = "owg6l1o+2l3g4wl.....0"
const clock = readFileSync("examples/clockmaker.wick", "utf8").split("/")[2] + "0"
const screens = [[320, 700], [390, 844], [768, 1024], [960, 720], [1280, 720], [1920, 1080]]

await visit("build/cartograph.html", async ({ evaluate, until, load, click, press, size, upload, downloads }) => {
    const does = action => click(`[data-do="${action}"]`)
    const holds = async log => assert.equal(await evaluate("state.log"), log)
    const shows = async (selector, text) => assert.match(await evaluate(`document.querySelector(${JSON.stringify(selector)}).textContent`), text)
    const has = selector => evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)

    async function setOut(charter, chart = 17) {
        await does("choose")
        await click("#charter-" + charter)
        await evaluate(`el("seed").value = ${chart}`)
        await click("#new-chart [type=submit]")
        assert.equal(await evaluate("state.chart"), chart)
    }

    async function fits() {
        for (const [width, height] of screens) {
            await size(width, height)
            const wide = await evaluate(`(() => {
                const root = dialog.open ? dialog : document.documentElement
                const controls = [...(dialog.open ? dialog : document).querySelectorAll("button")]
                return root.scrollWidth > root.clientWidth + 1 ||
                    controls.filter(b => b.offsetParent && b.scrollWidth > b.clientWidth + 2).map(b => b.textContent.trim()).join()
            })()`)
            assert.equal(wide, "", "too wide at " + width)
        }
        await size(1280, 720)
    }

    async function order(key) {
        if (/[0-6]/.test(key)) {
            await click(`#ports .port:nth-child(${Number(key) + 1})`)
            return await has(`#ledger [data-key="${key}"]`) ? click(`#ledger [data-key="${key}"]`) : does("sail")
        }
        if (key === "d" || key === "D") {
            await click("#ledger [data-do=field]")
            return click(`#dialog [data-do=${key === "d" ? "fit" : "salvage"}]`)
        }
        if ("CKLX".includes(key)) {
            await does("hire")
            return click(`[data-hire=${key}]`)
        }
        return await has(`#ledger [data-key="${key}"]`) ? click(`#ledger [data-key="${key}"]`) : press(key)
    }

    async function sail(log) {
        for (let done = await evaluate("state.log.length"); done < log.length; done = await evaluate("state.log.length")) {
            await order(log[done])
            const now = await evaluate("state.log")
            assert(now.length > done && log.startsWith(now), `${log[done]} after ${log.slice(0, done)} gave ${now}`)
        }
    }

    await size(1280, 720)
    await load()
    await fits()

    await sail("owg6l")
    await fits()
    await load()
    await holds("owg6l")
    await press("u")
    await holds("owg6")
    await sail(mail)
    await shows("#ledger", /Home safe.*252 points.*Flying start/s)
    await does("review")
    await evaluate("el('scrub').value = 5; el('scrub').dispatchEvent(new Event('input'))")
    await shows("#step-note", /Lit Vesper/)
    await fits()
    await press("Escape")
    await holds(mail)

    const folder = await downloads()
    await does("book")
    await does("save")
    const saved = join(folder, "wick-17-22.wick")
    for (let i = 0; i < 100 && !existsSync(saved); i++) await new Promise(resolve => setTimeout(resolve, 20))
    assert(readFileSync(saved, "utf8").startsWith("WICK1/17/" + mail + "/"))
    writeFileSync(join(folder, "damaged.wick"), "WICK1/17/ow6l/0\n")
    await upload(join(folder, "damaged.wick"))
    await shows("#file-status", /Damaged save/)
    await upload("examples/vesper.wick")
    await holds("ow6l")
    await does("book")
    await does("previous")
    await holds(mail)

    await setOut(0, 8)
    await press("4")
    await does("switch")
    await does("sail")
    await holds("...4")
    await setOut(0)
    await sail("616")
    await order("1")
    await does("confirm")
    await shows("#ledger", /Adrift/)
    await setOut(0)
    for (let i = 0; i < 32; i++) await press(".")
    await does("confirm")
    await shows("#ledger", /Fogbound/)

    await setOut(0)
    await click(".learn")
    for (let i = 0; i < 3; i++) await click(".next-step")
    await press("O")
    await shows("#mission", /Off the lesson route/)
    while (await has(".next-step")) await click(".next-step")
    await shows("#mission", /First voyage complete/)

    await setOut(1)
    await sail("s..1")
    await press("n")
    await shows(".field-page", /Drift net/)
    await fits()
    await press("Escape")
    await setOut(1)
    await sail("sg..1Doo2l3Dgg+4Gwl5Dw6l+0")
    await shows("#ledger", /Auctioneer/)

    await setOut(2)
    await press("b")
    await shows("#dialog", /Fastest · Rime.*Cheapest · Limekiln/s)
    await fits()
    await does("answer")
    await holds("bg...4a")
    await setOut(2)
    await sail("bgw..1oo2l..a3gg+4Gwl5awo+6l0")
    await shows("#ledger", /269 points.*Lifeline/s)
    await does("book")
    await shows(".register", /Old Tern.*Darning Needle/s)
    await press("Escape")

    await setOut(4)
    await press("y")
    await fits()
    await press("Escape")
    await sail(clock)
    await shows("#ledger", /Clockmaker.*1149 points/s)
    await fits()
    await press("y")
    assert.equal(await evaluate("document.querySelectorAll('.clock-shelf .fitted').length"), 4)
    await fits()
    await press("Escape")
    await does("again")
    await holds(clock.slice(0, 86))

    await setOut(0)
    await does("sound")
    await until("player?.device.state === 'running' && player.at > 0")
    await order("o")
    assert(await evaluate("player.cue.source.buffer.getChannelData(0).some(x => Math.abs(x) > 0.05)"))
    await press("m")
    assert.equal(await evaluate("player"), null)
    await does("book")
    await click("#quiet")
    await press("Escape")
    await order("6")
    assert(await evaluate("Boolean(animation)"))
    await until("!animation")
    console.log("Every charter won by hand, with saves, replay, lessons, losses and sound, at six screen sizes")
})
