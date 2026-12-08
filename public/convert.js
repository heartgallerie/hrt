const form = document.querySelector("#youtube-form");
const input = document.querySelector("#youtube-url");
const convertButton = document.querySelector("#convert-button");
const pasteButton = document.querySelector("#paste-button");
const fileInput = document.querySelector("#audio-file-input");
const dropOverlay = document.querySelector("#file-drop-overlay");
const resultCard = document.querySelector("#result-card");
const errorBox = document.querySelector("#convert-error");
const loadingBox = document.querySelector("#convert-loading");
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
let selectedAudioFile = null;
let selectedAudioUrl = null;
let selectedSource = "youtube";
let selectedFormat = "mp3";
let dragDepth = 0;
const MAX_AUDIO_SIZE = 250 * 1024 * 1024;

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
  if (selectedAudioUrl) URL.revokeObjectURL(selectedAudioUrl);
  selectedAudioUrl = null;
  selectedAudioFile = null;
  selectedSource = "youtube";
  document.querySelector("#video-source").textContent = "YOUTUBE";
  thumbnail.hidden = false;
  document.querySelector("#play-video").hidden = false;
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


function isAudioFile(file) {
  if (!file) return false;
  const extension = file.name.split(".").pop()?.toLowerCase();
  const knownExtensions = ["mp3", "wav", "m4a", "aac", "ogg", "opus", "flac", "aiff", "aif", "wma"];
  return file.type.startsWith("audio/") || knownExtensions.includes(extension);
}

function loadAudioFile(file) {
  clearError();
  hideLoading();
  if (!isAudioFile(file)) {
    showError("That file doesn't look like a supported audio file.");
    return;
  }
  if (file.size > MAX_AUDIO_SIZE) {
    showError("That file is larger than 250 MB. Choose a smaller audio file.");
    return;
  }
  clearInterval(downloadDemoTimer);
  downloadScreen.hidden = true;
  if (selectedAudioUrl) URL.revokeObjectURL(selectedAudioUrl);
  selectedAudioFile = file;
  selectedAudioUrl = URL.createObjectURL(file);
  selectedSource = "file";
  selectedVideoId = null;
  document.querySelector("#video-source").textContent = "YOUR FILE";
  titleNode.textContent = file.name;
  authorNode.textContent = "Local audio file";
  thumbnail.hidden = true;
  thumbnail.removeAttribute("src");
  selectedDuration.textContent = "";
  selectedDuration.hidden = true;
  videoPlayer.replaceChildren();
  videoPlayer.hidden = true;
  resultCard.classList.add("is-visible");
  selectedFormat = "mp3";
  downloadButton.textContent = "Download MP3";
  downloadOptions.hidden = true;
  downloadToggle.setAttribute("aria-expanded", "false");
  const play = document.querySelector("#play-video");
  play.hidden = false;
  play.setAttribute("aria-label", "Preview audio file");
  play.dataset.playing = "false";
  play.querySelector(".play-overlay").innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14l11-7z"/></svg>';
  const metadataAudio = new Audio();
  metadataAudio.preload = "metadata";
  metadataAudio.src = selectedAudioUrl;
  metadataAudio.addEventListener("loadedmetadata", () => {
    if (selectedSource !== "file" || selectedAudioFile !== file) return;
    const duration = formatDuration(metadataAudio.duration);
    selectedDuration.textContent = duration;
    selectedDuration.hidden = !duration;
    metadataAudio.src = "";
  }, { once: true });
  metadataAudio.addEventListener("error", () => {
    metadataAudio.src = "";
  }, { once: true });
  resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0];
  if (file) loadAudioFile(file);
  fileInput.value = "";
});

function hasDraggedFiles(event) {
  return Array.from(event.dataTransfer?.types || []).includes("Files");
}
window.addEventListener("dragenter", event => {
  if (!hasDraggedFiles(event)) return;
  event.preventDefault();
  dragDepth += 1;
  dropOverlay.classList.add("is-visible");
});
window.addEventListener("dragover", event => {
  if (!hasDraggedFiles(event)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  dropOverlay.classList.add("is-visible");
});
window.addEventListener("dragleave", event => {
  if (!hasDraggedFiles(event)) return;
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) dropOverlay.classList.remove("is-visible");
});
window.addEventListener("drop", event => {
  if (!hasDraggedFiles(event)) return;
  event.preventDefault();
  dragDepth = 0;
  dropOverlay.classList.remove("is-visible");
  const file = Array.from(event.dataTransfer.files || []).find(isAudioFile);
  if (!file) {
    showError("Drop an audio file to load it into the converter.");
    return;
  }
  loadAudioFile(file);
});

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
    convertButton.disabled = true;
    convertButton.textContent = "Converting…";
    try { selectVideo(await fetchVideo(id)); }
    catch (error) { showError(error.message || "Couldn't load that YouTube video."); }
    finally { hideLoading(); convertButton.disabled = false; convertButton.textContent = "Convert"; }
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
  if (selectedSource === "file" && selectedAudioUrl) {
    const isPlayingFile = playButton.dataset.playing === "true";
    if (isPlayingFile) {
      videoPlayer.replaceChildren();
      videoPlayer.hidden = true;
      playButton.dataset.playing = "false";
      playButton.setAttribute("aria-label", "Preview audio file");
      playButton.querySelector(".play-overlay").innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14l11-7z"/></svg>';
      return;
    }
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.autoplay = true;
    audio.src = selectedAudioUrl;
    audio.className = "local-audio-preview";
    videoPlayer.replaceChildren(audio);
    videoPlayer.hidden = false;
    playButton.dataset.playing = "true";
    playButton.setAttribute("aria-label", "Close audio preview");
    playButton.querySelector(".play-overlay").innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    return;
  }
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
  if (!selectedVideoId && !selectedAudioFile) return;
  clearInterval(downloadDemoTimer);
  clearError();
  downloadOptions.hidden = true;
  downloadToggle.setAttribute("aria-expanded", "false");
  resultCard.classList.remove("is-visible");
  downloadScreenTitle.textContent = titleNode.textContent || "Untitled video";
  downloadScreenFormat.textContent = "Preparing " + selectedFormat.toUpperCase() + " file";
  downloadStatus.textContent = selectedSource === "file" ? "CONVERTING · DEMO" : "DOWNLOADING · DEMO";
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
    downloadProgressLabel.textContent = progress < 100 ? (selectedSource === "file" ? "Converting…" : "Downloading…") : "Complete";
    downloadProgressValue.textContent = progress + "%";
    if (progress >= 100) {
      clearInterval(downloadDemoTimer);
      downloadStatus.textContent = selectedSource === "file" ? "CONVERSION COMPLETE · DEMO" : "DOWNLOAD COMPLETE · DEMO";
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
