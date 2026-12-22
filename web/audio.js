let player = null
let accompaniment = true
let volume = 0.45

function soundBuffer(device, v, bar = null) {
    const length = fill(v.log)
    if (bar === null && engine.event_info(v.seed, input, length, buffer, 4)) return null
    const frames = bar === null ? words[2] : engine.bar_frames()
    const offset = bar === null ? 0 : bar * frames
    const render = bar === null ? engine.event_wave : engine.music_wave
    if (frames * 2 > pcmBytes || render(v.seed, input, length, offset, audioBuffer, frames * 2)) return null
    const clip = device.createBuffer(1, frames, engine.music_rate())
    const channel = clip.getChannelData(0)
    const data = new Int16Array(engine.memory.buffer, audioBuffer, frames)
    for (let i = 0; i < frames; i++) channel[i] = data[i] / 32768
    return clip
}

function playSample(bus, clip, at) {
    const source = bus.context.createBufferSource()
    source.buffer = clip
    source.connect(bus)
    source.onended = () => source.disconnect()
    source.start(at)
    return source
}

function playOrder(v) {
    if (!player || player.device.state !== "running" || document.hidden) return
    const { device, master } = player
    const clip = soundBuffer(device, v)
    if (!clip) return
    const now = device.currentTime
    if (player.cue) {
        player.cue.level.gain.setTargetAtTime(0, now, 0.01)
        player.cue.source.stop(now + 0.05)
    }
    const level = device.createGain()
    level.connect(master)
    const source = playSample(level, clip, now)
    player.cue = { level, source }
    source.addEventListener("ended", () => {
        level.disconnect()
        if (player?.cue?.source === source) player.cue = null
    })
}

function nextBar() {
    if (!player || !accompaniment || document.hidden || player.device.state !== "running") return
    const { device, score } = player
    if (player.at > device.currentTime + 0.26) return
    const clip = soundBuffer(device, playback?.step || state, player.bar)
    if (!clip) return
    const at = Math.max(player.at, device.currentTime + 0.045)
    playSample(score, clip, at)
    player.at = at + clip.duration
    player.bar = (player.bar + 1) % (engine.music_frames() / engine.bar_frames())
}

function audioStatus() {
    const button = el("sound")
    button.setAttribute("aria-pressed", String(Boolean(player)))
    button.title = player ? "Mute sound (M)" : "Turn sound on (M)"
    button.innerHTML = icon(player ? "speaking" : "muted")
    const toggle = el("listen")
    if (toggle) toggle.textContent = player ? "Mute sound" : "Turn sound on"
}

function silence() {
    const old = player
    player = null
    if (old) {
        old.master.gain.setTargetAtTime(0, old.device.currentTime, 0.008)
        setTimeout(() => old.device.close().catch(() => {}), 50)
    }
    audioStatus()
}

async function toggleSound() {
    if (player) {
        silence()
        return
    }
    try {
        const device = new AudioContext()
        const master = device.createGain(), score = device.createGain()
        master.gain.value = volume
        score.gain.value = accompaniment ? 0.68 : 0
        score.connect(master)
        master.connect(device.destination)
        player = { device, master, score, bar: 0, at: 0, cue: null }
        await device.resume()
        if (device !== player?.device) return
        audioStatus()
        playOrder(playback?.step || state)
        nextBar()
    } catch {
        silence()
        announce("Audio is unavailable in this browser.")
    }
}

function audioControls() {
    return `<h3>Sound</h3>
        <button id="listen" data-do="sound" class="order">${player ? "Mute sound" : "Turn sound on"}</button>
        <label class="volume">Volume <input type="range" min="0" max="100" step="1" value="${Math.round(100 * volume)}" id="volume"></label>
        <label class="motion"><input type="checkbox" id="music" ${accompaniment ? "checked" : ""}> Play harbor music with effects</label>`
}

document.addEventListener("input", e => {
    if (e.target.id === "volume") {
        volume = e.target.valueAsNumber / 100
        if (player) player.master.gain.setTargetAtTime(volume, player.device.currentTime, 0.02)
    }
    if (e.target.id === "music") {
        accompaniment = e.target.checked
        if (player) player.score.gain.setTargetAtTime(accompaniment ? 0.68 : 0, player.device.currentTime, 0.025)
    }
})

document.addEventListener("visibilitychange", () => {
    if (!player) return
    const device = player.device
    const change = document.hidden ? device.suspend() : device.resume()
    change.catch(() => { if (player?.device === device) silence() })
})
