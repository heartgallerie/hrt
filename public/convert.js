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
const videoPlayer = document.querySelector("#video-player-wrap");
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
  videoPlayer.hidden = true;
  const value = input.value.trim();
  if (!value) { showError("Paste a YouTube link first."); return; }
  const id = getYouTubeId(value);
  if (!id) { showError("That is not a valid YouTube link. Paste a YouTube URL and try again."); return; }
  setLoading("Loading video details…");
  if (id) {
    searchButton.disabled = true;
    searchButton.textContent = "Converting…";
    try { selectVideo(await fetchVideo(id)); }
    catch (error) { showError(error.message || "Couldn't load that YouTube video."); }
    finally { hideLoading(); searchButton.disabled = false; searchButton.textContent = "Convert"; }
    return;
  }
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

function formatDuration(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return "";
  const total = Math.floor(value);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}` : `${minutes}:${String(secs).padStart(2, "0")}`;
}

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
