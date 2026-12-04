const form = document.querySelector("#youtube-form");
const input = document.querySelector("#youtube-url");
const searchButton = document.querySelector("#convert-button");
const pasteButton = document.querySelector("#paste-button");
const resultCard = document.querySelector("#result-card");
const errorBox = document.querySelector("#convert-error");
const loadingBox = document.querySelector("#search-loading");
const loadingMessage = document.querySelector("#loading-message");
const titleNode = document.querySelector("#video-title");
const authorNode = document.querySelector("#video-author .channel-label");
const thumbnail = document.querySelector("#video-thumbnail");
const selectedDuration = document.querySelector("#selected-video-duration");
const downloadButton = document.querySelector("#download-button");
const downloadOptions = document.querySelector("#download-options");
const downloadToggle = document.querySelector("#download-toggle");
const keyBpmButton = document.querySelector("#key-bpm-button");
const keyBpmMessage = document.querySelector("#key-bpm-message");
const videoPlayer = document.querySelector("#video-player-wrap");
const resultsSection = document.querySelector("#search-results");
const resultsGrid = document.querySelector("#results-grid");
const pageIndicator = document.querySelector("#page-indicator");
const previousPage = document.querySelector("#previous-page");
const nextPage = document.querySelector("#next-page");
const resultsCount = document.querySelector("#results-count");
const downloadScreen = document.querySelector("#download-screen");
const downloadScreenTitle = document.querySelector("#download-title");
const downloadScreenFormat = document.querySelector("#download-format");
const downloadStatus = document.querySelector("#download-status");
const downloadProgress = document.querySelector("#download-progress");
const downloadProgressFill = document.querySelector("#download-progress-fill");
const downloadProgressLabel = document.querySelector("#download-progress-label");
const downloadProgressValue = document.querySelector("#download-progress-value");
const downloadBack = document.querySelector("#download-back");
let downloadDemoTimer = null;

let selectedVideoId = null;
let searchItems = [];
let currentPage = 1;
let selectedFormat = "mp3";
const PAGE_SIZE = 6;

function getYouTubeId(value) {
  const raw = value.trim();
  if (!raw) return null;
  let url;
  try { url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); } catch { return null; }
  const host = url.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "").replace(/^music\./, "");
  if (host === "youtu.be") return url.pathname.split("/").filter(Boolean)[0] || null;
  if (!["youtube.com", "youtube-nocookie.com"].includes(host)) return null;
  if (url.pathname === "/watch" || url.pathname === "/watch/") return url.searchParams.get("v");
  const parts = url.pathname.split("/").filter(Boolean);
  if (["shorts", "embed", "live", "v"].includes(parts[0])) return parts[1] || null;
  return null;
}

function setLoading(message) {
  loadingMessage.textContent = message;
  loadingBox.hidden = false;
}
function hideLoading() { loadingBox.hidden = true; }

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.add("is-visible");
}
function clearError() { errorBox.textContent = ""; errorBox.classList.remove("is-visible"); }

async function fetchVideo(id) {
  const canonical = `https://www.youtube.com/watch?v=${id}`;
  const response = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(canonical)}&format=json`);
  if (!response.ok) throw new Error("YouTube couldn't return details for this video. It may be unavailable or private.");
  const data = await response.json();

  // oEmbed doesn't include duration, so ask a public Invidious instance for it.
  let duration = "";
  const instances = [
    "https://inv.nadeko.net",
    "https://invidious.nerdvpn.de",
    "https://yt.chocolatemoo53.com",
    "https://invidious.tiekoetter.com"
  ];
  for (const instance of instances) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    try {
      const details = await fetch(`${instance}/api/v1/videos/${encodeURIComponent(id)}`, {
        signal: controller.signal,
        headers: { Accept: "application/json" }
      });
      if (!details.ok) continue;
      const video = await details.json();
      duration = formatDuration(video.lengthSeconds);
      if (duration) break;
    } catch {
      // Try the next public instance; the oEmbed details are still usable.
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    id,
    title: data.title || "YouTube video",
    author: data.author_name || "YouTube",
    thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    duration
  };
}

function selectVideo(video) {
  clearInterval(downloadDemoTimer);
  downloadScreen.hidden = true;
  selectedVideoId = video.id;
  keyBpmMessage.hidden = true;
  titleNode.textContent = video.title;
  authorNode.textContent = video.author;
  thumbnail.src = video.thumbnail;
  thumbnail.alt = `Thumbnail for ${video.title}`;
  selectedDuration.textContent = video.duration || "";
  selectedDuration.hidden = !video.duration;
  videoPlayer.hidden = true;
  videoPlayer.replaceChildren();
  resultCard.classList.add("is-visible");
  selectedFormat = "mp3";
  downloadButton.textContent = "Download MP3";
  downloadOptions.hidden = true;
  downloadToggle.setAttribute("aria-expanded", "false");
  keyBpmButton.addEventListener("click", () => {
  if (!selectedVideoId) return;
  keyBpmMessage.hidden = false;
});

const playButton = document.querySelector("#play-video");
  playButton.setAttribute("aria-label", "Play video preview");
  playButton.dataset.playing = "false";
  playButton.querySelector(".play-overlay").innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 10 6-10 6z"/></svg>';
  resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearError();
  hideLoading();
  clearInterval(downloadDemoTimer);
  downloadScreen.hidden = true;
  resultCard.classList.remove("is-visible");
  resultsSection.hidden = true;
  videoPlayer.hidden = true;
  const value = input.value.trim();
  if (!value) { showError("Paste a YouTube link or type something to search."); return; }
  const id = getYouTubeId(value);
  setLoading(id ? "Loading video details…" : "Searching YouTube…");
  if (id) {
    searchButton.disabled = true;
    searchButton.textContent = "Loading…";
    try { selectVideo(await fetchVideo(id)); }
    catch (error) { showError(error.message || "Couldn't load that YouTube video."); }
    finally { hideLoading(); searchButton.disabled = false; searchButton.textContent = "Search"; }
    return;
  }
  await searchYouTube(value);
});

pasteButton.addEventListener("click", async () => {
  clearError();
  try {
    if (!navigator.clipboard?.readText) throw new Error("Clipboard access isn't available here. Use Ctrl+V to paste.");
    const text = await navigator.clipboard.readText();
    if (!text) throw new Error("Your clipboard is empty.");
    input.value = text;
    input.focus();
  } catch (error) { showError(error.message || "Couldn't read the clipboard. Use Ctrl+V to paste."); }
});

// Search the currently maintained public Invidious instances. Results are normalized
// defensively because some instances omit the optional "type" field.
async function searchYouTube(query) {
  setLoading("Searching YouTube…");
  searchButton.disabled = true;
  searchButton.textContent = "Searching…";
  const instances = [
    "https://inv.nadeko.net",
    "https://invidious.nerdvpn.de",
    "https://yt.chocolatemoo53.com",
    "https://invidious.tiekoetter.com"
  ];
  try {
    let data = null;
    const failures = [];
    for (const instance of instances) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      try {
        const url = new URL("/api/v1/search", instance);
        url.searchParams.set("q", query);
        url.searchParams.set("type", "video");
        url.searchParams.set("page", "1");
        const response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        const list = Array.isArray(payload) ? payload : payload?.results;
        if (!Array.isArray(list)) throw new Error("Unexpected search response");
        data = list;
        break;
      } catch (error) {
        failures.push(error.message || "Request failed");
      } finally {
        clearTimeout(timeout);
      }
    }
    if (!Array.isArray(data)) {
      throw new Error("YouTube search services aren't responding right now. Try again, or paste a direct YouTube video link.");
    }
    searchItems = data.filter(item => item && item.videoId && (item.type === "video" || !item.type)).map(item => ({
      id: item.videoId,
      title: item.title || "YouTube video",
      author: item.author || item.authorName || "YouTube",
      thumbnail: (item.videoThumbnails || []).find(image => image.quality === "medium")?.url ||
        item.videoThumbnails?.[0]?.url || `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`,
      duration: formatDuration(item.lengthSeconds)
    }));
    if (!searchItems.length) throw new Error("No videos found for that search.");
    currentPage = 1;
    resultCard.classList.remove("is-visible");
    resultsSection.hidden = false;
    renderPage();
    resultsSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (error) {
    showError(error.message || "Search failed. Please try again.");
  } finally {
    hideLoading();
    searchButton.disabled = false;
    searchButton.textContent = "Search";
  }
}

function formatDuration(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return "";
  const total = Math.floor(value);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}` : `${minutes}:${String(secs).padStart(2, "0")}`;
}

function renderPage() {
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = searchItems.slice(start, start + PAGE_SIZE);
  resultsGrid.replaceChildren();
  pageItems.forEach(video => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "search-result";
    card.innerHTML = '<span class="search-result-image"><img alt=""><span class="play-overlay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 10 6-10 6z"/></svg></span><span class="video-duration" hidden></span></span><span class="search-result-title"></span><span class="search-result-author"><svg class="youtube-channel-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8Z"/><path class="youtube-play" d="m9.6 15.5 6.2-3.5-6.2-3.5z"/></svg><span class="channel-label"></span></span>';
    card.querySelector("img").src = video.thumbnail;
    card.querySelector("img").alt = `Thumbnail for ${video.title}`;
    const durationBadge = card.querySelector(".video-duration");
    durationBadge.textContent = video.duration || "";
    durationBadge.hidden = !video.duration;
    card.querySelector(".search-result-title").textContent = video.title;
    card.querySelector(".channel-label").textContent = video.author;
    card.addEventListener("click", () => selectVideo(video));
    resultsGrid.append(card);
  });
  const totalPages = Math.ceil(searchItems.length / PAGE_SIZE);
  pageIndicator.textContent = `Page ${currentPage} of ${totalPages}`;
  resultsCount.textContent = `${searchItems.length} VIDEOS`;
  previousPage.disabled = currentPage === 1;
  nextPage.disabled = currentPage >= totalPages;
}
previousPage.addEventListener("click", () => { if (currentPage > 1) { currentPage--; renderPage(); } });
nextPage.addEventListener("click", () => { if (currentPage * PAGE_SIZE < searchItems.length) { currentPage++; renderPage(); } });

const playButton = document.querySelector("#play-video");
playButton.addEventListener("click", () => {
  if (!selectedVideoId) return;
  const isPlaying = playButton.dataset.playing === "true";
  if (isPlaying) {
    videoPlayer.replaceChildren();
    videoPlayer.hidden = true;
    playButton.dataset.playing = "false";
    playButton.setAttribute("aria-label", "Play video preview");
    playButton.querySelector(".play-overlay").innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 10 6-10 6z"/></svg>';
    return;
  }
  const frame = document.createElement("iframe");
  frame.src = `https://www.youtube-nocookie.com/embed/${selectedVideoId}?autoplay=1&rel=0`;
  frame.title = "YouTube video player";
  frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  frame.allowFullscreen = true;
  videoPlayer.replaceChildren(frame);
  videoPlayer.hidden = false;
  playButton.dataset.playing = "true";
  playButton.setAttribute("aria-label", "Close video preview");
  playButton.querySelector(".play-overlay").innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
});

function startDownloadDemo() {
  if (!selectedVideoId) return;
  clearInterval(downloadDemoTimer);
  clearError();
  downloadOptions.hidden = true;
  downloadToggle.setAttribute("aria-expanded", "false");
  resultCard.classList.remove("is-visible");
  resultsSection.hidden = true;
  downloadScreenTitle.textContent = titleNode.textContent || "Untitled video";
  downloadScreenFormat.textContent = "Preparing " + selectedFormat.toUpperCase() + " file";
  downloadStatus.textContent = "DOWNLOADING · DEMO";
  downloadProgressFill.style.width = "0%";
  downloadProgress.setAttribute("aria-valuenow", "0");
  downloadProgressLabel.textContent = "Starting…";
  downloadProgressValue.textContent = "0%";
  downloadScreen.hidden = false;
  downloadScreen.scrollIntoView({ behavior: "smooth", block: "center" });
  let progress = 0;
  downloadDemoTimer = setInterval(() => {
    progress = Math.min(100, progress + Math.floor(Math.random() * 8) + 3);
    downloadProgressFill.style.width = progress + "%";
    downloadProgress.setAttribute("aria-valuenow", String(progress));
    downloadProgressLabel.textContent = progress < 100 ? "Downloading…" : "Complete";
    downloadProgressValue.textContent = progress + "%";
    if (progress >= 100) {
      clearInterval(downloadDemoTimer);
      downloadStatus.textContent = "DOWNLOAD COMPLETE · DEMO";
      downloadScreenFormat.textContent = selectedFormat.toUpperCase() + " simulation finished";
    }
  }, 260);
}
downloadButton.addEventListener("click", startDownloadDemo);
downloadBack.addEventListener("click", () => {
  clearInterval(downloadDemoTimer);
  downloadScreen.hidden = true;
  resultCard.classList.add("is-visible");
});
downloadToggle.addEventListener("click", () => {
  const open = downloadOptions.hidden;
  downloadOptions.hidden = !open;
  downloadToggle.setAttribute("aria-expanded", String(open));
});
downloadOptions.addEventListener("click", event => {
  const option = event.target.closest("[data-format]");
  if (!option) return;
  selectedFormat = option.dataset.format;
  downloadButton.textContent = `Download ${selectedFormat.toUpperCase()}`;
  downloadOptions.hidden = true;
  downloadToggle.setAttribute("aria-expanded", "false");
  clearError();
});
document.addEventListener("click", event => {
  if (!event.target.closest("#download-menu")) {
    downloadOptions.hidden = true;
    downloadToggle.setAttribute("aria-expanded", "false");
  }
});
document.addEventListener("click", event => {
  if (!event.target.closest("#download-menu")) {
    downloadOptions.hidden = true;
    downloadButton.setAttribute("aria-expanded", "false");
  }
});
