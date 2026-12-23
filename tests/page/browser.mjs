import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { extname, join, resolve } from "node:path"

const flags = ["--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--disable-extensions",
    "--disable-sync", "--disable-background-networking", "--disable-component-update", "--mute-audio",
    "--autoplay-policy=no-user-gesture-required", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1", "--remote-debugging-pipe"]

const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".wasm": "application/wasm",
    ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png" }

export async function serve(folder, visitor) {
    const server = createServer(({ url }, answer) => {
        const path = new URL(url, "http://site").pathname
        const file = join(folder, path.replace(/^\/cartograph\//, "").replace(/(^|\/)$/, "$1index.html"))
        const found = path.startsWith("/cartograph/") && existsSync(file)
        answer.writeHead(found ? 200 : 404, { "content-type": types[extname(file)] || "application/octet-stream" })
        answer.end(found ? readFileSync(file) : "")
    })
    await once(server.listen(0, "127.0.0.1"), "listening")
    try { await visitor(`http://127.0.0.1:${server.address().port}/cartograph/`) } finally { server.close() }
}

export async function visit(address, check) {
    const folder = mkdtempSync(join(tmpdir(), "page-"))
    const chrome = spawn(process.env.CHROMIUM || "chromium", [...flags, "--user-data-dir=" + folder, "about:blank"],
        { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"], env: { ...process.env, XDG_CONFIG_HOME: folder } })
    const deadline = setTimeout(() => chrome.kill("SIGKILL"), 120000)
    const waiting = new Map(), failures = []
    const home = url => address.startsWith("http") && new URL(url).host === new URL(address).host
    let count = 0, packet = ""
    const giveUp = error => waiting.forEach(call => call.reject(error))
    chrome.once("error", giveUp)
    chrome.once("exit", () => giveUp(Error("Chromium has gone")))
    chrome.stdio[4].setEncoding("utf8").on("data", part => {
        const messages = (packet + part).split("\0")
        packet = messages.pop()
        for (const { id, error, result, method, params } of messages.map(text => JSON.parse(text))) {
            if (method === "Runtime.exceptionThrown") failures.push(params.exceptionDetails.exception?.description)
            if (method === "Network.requestWillBeSent" && /^https?:/.test(params.request.url) && !home(params.request.url)) failures.push(params.request.url)
            if (method === "Network.responseReceived" && params.response.status >= 400) failures.push(params.response.url)
            if (error) waiting.get(id)?.reject(Error(error.message))
            else waiting.get(id)?.resolve(result)
            waiting.delete(id)
        }
    })
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
        waiting.set(++count, { resolve, reject })
        chrome.stdio[3].write(JSON.stringify({ id: count, method, params, sessionId }) + "\0")
    })
    try {
        const { targetId } = await send("Target.createTarget", { url: "about:blank" })
        const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true })
        const command = (method, params) => send(method, params, sessionId)
        await command("Runtime.enable")
        await command("Network.enable")
        await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] })
        await check(pageTools(command, address, folder))
        assert.deepEqual(failures, [])
    } finally {
        clearTimeout(deadline)
        if (chrome.exitCode === null && chrome.signalCode === null) {
            chrome.kill("SIGKILL")
            await once(chrome, "exit")
        }
        rmSync(folder, { recursive: true, force: true, maxRetries: 5 })
    }
}

function pageTools(command, address, folder) {
    async function evaluate(expression) {
        const { result, exceptionDetails } = await command("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })
        if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text)
        return result.value
    }
    async function until(condition) {
        for (let i = 0; i < 200; i++) {
            if (await evaluate(condition)) return
            await new Promise(resolve => setTimeout(resolve, 25))
        }
        throw Error("Never happened: " + condition)
    }
    async function load(place = "") {
        await command("Page.navigate", { url: "about:blank" })
        await command("Page.navigate", { url: address + place })
        await until("document.readyState === 'complete' && !!document.querySelector('#ports .port')")
    }
    async function click(selector) {
        const spot = await evaluate(`(() => {
            const node = document.querySelector(${JSON.stringify(selector)})
            if (!node || node.disabled) return null
            node.scrollIntoView({ block: "nearest" })
            const [{ x, y, width, height }] = node.getClientRects()
            return { x: x + width / 2, y: y + height / 2 }
        })()`)
        assert(spot, "Cannot click " + selector)
        for (const type of ["mousePressed", "mouseReleased"]) {
            await command("Input.dispatchMouseEvent", { type, ...spot, button: "left", clickCount: 1 })
        }
    }
    async function press(key) {
        const code = { Enter: 13, Escape: 27 }[key] || key.toUpperCase().charCodeAt(0)
        for (const type of ["keyDown", "keyUp"]) await command("Input.dispatchKeyEvent", { type, key, windowsVirtualKeyCode: code })
    }
    async function size(width, height) {
        await command("Emulation.setDeviceMetricsOverride", { width, height, mobile: false, deviceScaleFactor: 1 })
    }
    async function upload(path) {
        await evaluate("document.querySelector('#file-status').textContent = ''")
        const { root } = await command("DOM.getDocument")
        const { nodeId } = await command("DOM.querySelector", { nodeId: root.nodeId, selector: "#import-file" })
        await command("DOM.setFileInputFiles", { nodeId, files: [resolve(path)] })
        await until("!document.querySelector('dialog').open || !!document.querySelector('#file-status').textContent")
    }
    async function downloads() {
        await command("Page.setDownloadBehavior", { behavior: "allow", downloadPath: folder })
        return folder
    }
    return { evaluate, until, load, click, press, size, upload, downloads }
}
