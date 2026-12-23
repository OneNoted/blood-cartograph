import assert from "node:assert/strict"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { serve, visit } from "./browser.mjs"

const mail = "owg6l1o+2l3g4wl.....0"
const clock = readFileSync("examples/clockmaker.wick", "utf8").split("/")[2] + "0"
const screens = [[320, 700], [390, 844], [768, 1024], [960, 720], [1280, 720], [1920, 1080]]

async function play({ evaluate, until, load, click, press, size, upload, downloads }) {
    const saved = async () => (await evaluate(`localStorage.getItem("cartograph.wick1") || "WICK1/17//"`)).split("/")
    const chart = async () => Number((await saved())[1])
    const log = async () => (await saved())[2]
    const does = action => click(`[data-do="${action}"]`)
    const holds = async orders => assert.equal(await log(), orders)
    const shows = async (selector, text) => assert.match(await evaluate(`document.querySelector(${JSON.stringify(selector)}).textContent`), text)
    const has = selector => evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)

    async function setOut(charter, number = 17) {
        await does("choose")
        await click("#charter-" + charter)
        await evaluate(`document.querySelector("#seed").value = ${number}`)
        await click("#new-chart [type=submit]")
        assert.equal(await chart(), number)
    }

    async function fits() {
        for (const [width, height] of screens) {
            await size(width, height)
            const wide = await evaluate(`(() => {
                const dialog = document.querySelector("dialog")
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

    async function sail(orders) {
        for (let done = (await log()).length; done < orders.length;) {
            await order(orders[done])
            const now = await log()
            assert(now.length > done && orders.startsWith(now), `${orders[done]} after ${orders.slice(0, done)} gave ${now}`)
            done = now.length
        }
    }

    await size(1280, 720)
    await load()
    await shows("#mission", /1of 16.*Buy oil/s)
    await fits()

    await setOut(0)
    await sail("owg6l")
    await fits()
    await load()
    await holds("owg6l")
    await press("u")
    await holds("owg6")
    await sail(mail)
    await shows("#ledger", /Home safe.*252 points.*Flying start/s)
    await does("review")
    await evaluate("scrub.value = 5; scrub.dispatchEvent(new Event('input'))")
    await shows("#step-note", /Lit Vesper/)
    await fits()
    await press("Escape")
    await holds(mail)

    const folder = await downloads()
    await does("book")
    await does("save")
    const file = join(folder, "wick-17-22.wick")
    const written = () => existsSync(file) && readFileSync(file, "utf8")
    for (let i = 0; i < 100 && !written(); i++) await new Promise(resolve => setTimeout(resolve, 20))
    assert(written().startsWith("WICK1/17/" + mail + "/"))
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

    await load("#17/ow6l")
    await holds("ow6l")
    await shows("#ledger", /Vesper/)
    await load("#17/" + mail)
    await shows("#ledger", /Voyage replay.*Pause/s)
    await until(`/Order [2-9]/.test(document.querySelector("#order-index").textContent)`)
    await press("Escape")
    await load("#17/ow62")
    await shows("#news", /This link does not hold a voyage. Order 4 refused/)
    await load("#99999/")
    await shows("#news", /Charts run from 0 to 65535/)
    await holds(mail)

    await size(390, 844)
    await load("#17/owg")
    await press("6")
    assert.equal(await evaluate("scrollY === 0 && document.querySelector('[data-do=sail]').getBoundingClientRect().bottom < innerHeight"), true)
    await size(1280, 720)

    await setOut(0)
    await evaluate(`{
        window.heard = []
        const { start } = AudioBufferSourceNode.prototype
        AudioBufferSourceNode.prototype.start = function (at) {
            heard.push({ length: this.buffer.length, peak: Math.max(...this.buffer.getChannelData(0)) })
            start.call(this, at)
        }
    }`)
    await does("sound")
    await until(`heard.some(clip => clip.length === 24000)`)
    await order("o")
    await until(`heard.some(clip => clip.length !== 24000 && clip.peak > 0.05)`)
    await press("m")
    await until(`document.querySelector("#sound").ariaPressed === "false"`)

    const moves = () => evaluate(`(async () => {
        const canvas = document.querySelector("canvas"), before = canvas.toDataURL()
        await new Promise(resolve => setTimeout(resolve, 400))
        return canvas.toDataURL() !== before
    })()`)
    assert.equal(await moves(), false)
    await does("book")
    await click("#quiet")
    await press("Escape")
    assert.equal(await moves(), true)
}

async function readOn({ evaluate, until, load, press, click, size }) {
    const log = () => evaluate(`(localStorage.getItem("cartograph.wick1") || "//").split("/")[2]`)
    await size(1280, 720)
    await load()
    await evaluate(`document.querySelector("footer").scrollIntoView({ behavior: "instant" })`)
    await until("scrollY > 1000")
    await press("o")
    assert.equal(await log(), "")
    for (const [link, orders] of [["Storm relief", "b"], ["Four seasons", "c"], ["Open this position in the game", "ow6l"]]) {
        const at = await evaluate(`[...document.links].findIndex(link => link.textContent === ${JSON.stringify(link)})`)
        await evaluate(`document.links[${at}].id = "chosen"`)
        await click("#chosen")
        await until("scrollY < 10")
        assert.equal(await log(), orders)
        await evaluate(`document.links[${at}].id = ""`)
    }
}

await visit(pathToFileURL(resolve("build/site/offline/index.html")).href, play)
await serve("build/site", async address => {
    await visit(address, play)
    await visit(address, readOn)
})
console.log("Every charter won by hand on both pages, with links, saves, replay, lessons, losses and sound, at six screen sizes")
