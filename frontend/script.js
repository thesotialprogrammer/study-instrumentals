const API_URL = "http://localhost:8000";

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const resultsEl = document.getElementById("results");
const queueEl = document.getElementById("queue");
const queueCountEl = document.getElementById("queueCount");
const clearQueueBtn = document.getElementById("clearQueueBtn");
const audioPlayer = document.getElementById("audioPlayer");
const nowPlayingTitle = document.getElementById("nowPlayingTitle");
const nowPlayingArtist = document.getElementById("nowPlayingArtist");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const loadingOverlay = document.getElementById("loadingOverlay");

let queue = [];
let currentIndex = -1;
let lastResults = [];

function showLoading(show, text = "loading...") {
    loadingOverlay.textContent = text;
    loadingOverlay.classList.toggle("hidden", !show);
}

function escapeHtml(s) {
    const div = document.createElement("div");
    div.textContent = s ?? "";
    return div.innerHTML;
}

async function search() {
    const query = searchInput.value.trim();
    if (!query) return;

    showLoading(true, "searching...");
    try {
        const res = await fetch(`${API_URL}/api/search`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query }),
        });
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        lastResults = data.results;
        renderResults(data.results);
    } catch (err) {
        resultsEl.innerHTML = `<p class="empty-state">error: ${escapeHtml(err.message)}</p>`;
    } finally {
        showLoading(false);
    }
}

function renderResults(results) {
    if (!results.length) {
        resultsEl.innerHTML = `<p class="empty-state">no results found</p>`;
        return;
    }
    resultsEl.innerHTML = results
        .map(
            (song, i) => `
        <div class="song-item">
            <img src="${escapeHtml(song.thumbnail || "")}" alt="" onerror="this.style.visibility='hidden'">
            <div class="song-info">
                <div class="song-title">${escapeHtml(song.title)}</div>
                <div class="song-artist">${escapeHtml(song.artist)} · ${escapeHtml(song.duration)}</div>
            </div>
            <button class="song-action" data-index="${i}">add</button>
        </div>
    `
        )
        .join("");

    resultsEl.querySelectorAll(".song-action").forEach((btn) => {
        btn.addEventListener("click", () => {
            const i = parseInt(btn.dataset.index);
            addToQueue(lastResults[i]);
        });
    });
}

function addToQueue(song) {
    queue.push(song);
    renderQueue();
    updatePlayerControls();
    if (currentIndex === -1) {
        playIndex(0);
    }
}

function renderQueue() {
    queueCountEl.textContent = queue.length;
    if (!queue.length) {
        queueEl.innerHTML = `<p class="empty-state">add songs to build your study playlist</p>`;
        return;
    }
    queueEl.innerHTML = queue
        .map(
            (song, i) => `
        <div class="song-item ${i === currentIndex ? "playing" : ""}">
            <img src="${escapeHtml(song.thumbnail || "")}" alt="" onerror="this.style.visibility='hidden'">
            <div class="song-info">
                <div class="song-title">${i === currentIndex ? "▶ " : ""}${escapeHtml(song.title)}</div>
                <div class="song-artist">${escapeHtml(song.artist)}</div>
            </div>
            <button class="song-action" data-action="play" data-index="${i}">play</button>
            <button class="song-action danger" data-action="remove" data-index="${i}">×</button>
        </div>
    `
        )
        .join("");

    queueEl.querySelectorAll("[data-action]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const i = parseInt(btn.dataset.index);
            if (btn.dataset.action === "play") playIndex(i);
            else if (btn.dataset.action === "remove") removeFromQueue(i);
        });
    });
}

function removeFromQueue(i) {
    queue.splice(i, 1);
    if (i === currentIndex) {
        audioPlayer.pause();
        audioPlayer.src = "";
        currentIndex = -1;
        nowPlayingTitle.textContent = "nothing playing";
        nowPlayingArtist.textContent = "";
    } else if (i < currentIndex) {
        currentIndex--;
    }
    renderQueue();
    updatePlayerControls();
}

async function playIndex(i) {
    if (i < 0 || i >= queue.length) return;
    const song = queue[i];
    currentIndex = i;
    nowPlayingTitle.textContent = song.title;
    nowPlayingArtist.textContent = song.artist;
    renderQueue();
    updatePlayerControls();

    showLoading(true, "loading audio...");
    try {
        const res = await fetch(`${API_URL}/api/stream-url/${song.videoId}`);
        if (!res.ok) throw new Error("Could not load stream");
        const data = await res.json();
        audioPlayer.src = data.stream_url;
        await audioPlayer.play().catch(() => {});
    } catch (err) {
        nowPlayingTitle.textContent = `error: ${err.message}`;
    } finally {
        showLoading(false);
    }
}

function updatePlayerControls() {
    prevBtn.disabled = currentIndex <= 0;
    nextBtn.disabled = currentIndex < 0 || currentIndex >= queue.length - 1;
}

searchBtn.addEventListener("click", search);
searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") search();
});
clearQueueBtn.addEventListener("click", () => {
    queue = [];
    currentIndex = -1;
    audioPlayer.pause();
    audioPlayer.src = "";
    nowPlayingTitle.textContent = "nothing playing";
    nowPlayingArtist.textContent = "";
    renderQueue();
    updatePlayerControls();
});
prevBtn.addEventListener("click", () => playIndex(currentIndex - 1));
nextBtn.addEventListener("click", () => playIndex(currentIndex + 1));
audioPlayer.addEventListener("ended", () => {
    if (currentIndex < queue.length - 1) playIndex(currentIndex + 1);
});

renderQueue();
updatePlayerControls();
