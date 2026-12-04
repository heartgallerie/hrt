const form = document.querySelector("#youtube-form");
const input = document.querySelector("#youtube-url");
const searchButton = document.querySelector("#convert-button");
const pasteButton = document.querySelector("#paste-button");
const resultCard = document.querySelector("#result-card");
const errorBox = document.querySelector("#convert-error");
const titleNode = document.querySelector("#video-title");
const authorNode = document.querySelector("#video-author");
const thumbnail = document.querySelector("#video-thumbnail");
const downloadButton = document.querySelector("#download-button");
const downloadOptions = document.querySelector("#download-options");
const videoPlayer = document.querySelector("#video-player-wrap");
const resultsSection = document.querySelector("#search-results");
const resultsGrid = document.querySelector("#results-grid");
const pageIndicator = document.querySelector("#page-indicator");
const previousPage = document.querySelector("#previous-page");
const nextPage = document.querySelector("#next-page");
const resultsCount = document.querySelector("#results-count");

let selectedVideoId = null;
let searchItems = [];
let currentPage = 1;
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
  return { id, title: data.title || "YouTube video", author: data.author_name || "YouTube", thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
}

function selectVideo(video) {
  selectedVideoId = video.id;
  titleNode.textContent = video.title;
  authorNode.textContent = video.author;
  thumbnail.src = video.thumbnail;
  thumbnail.alt = `Thumbnail for ${video.title}`;
  videoPlayer.hidden = true;
  videoPlayer.replaceChildren();
  resultCard.classList.add("is-visible");
  downloadButton.firstChild.textContent = "Download MP3 ";
  downloadOptions.hidden = true;
  downloadButton.setAttribute("aria-expanded", "false");
  resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearError();
  resultCard.classList.remove("is-visible");
  resultsSection.hidden = true;
  videoPlayer.hidden = true;
  const value = input.value.trim();
  if (!value) { showError("Paste a YouTube link or type something to search."); return; }
  const id = getYouTubeId(value);
  if (id) {
    searchButton.disabled = true;
    searchButton.textContent = "Loading…";
    try { selectVideo(await fetchVideo(id)); }
    catch (error) { showError(error.message || "Couldn't load that YouTube video."); }
    finally { searchButton.disabled = false; searchButton.textContent = "Search"; }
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

// Search uses a public Invidious-compatible API endpoint. Availability/CORS can vary by instance.
async function searchYouTube(query) {
  searchButton.disabled = true;
  searchButton.textContent = "Searching…";
  try {
    const endpoints = ["https://inv.nadeko.net/api/v1/search", "https://invidious.nerdvpn.de/api/v1/search", "https://invidious.privacyredirect.com/api/v1/search"];
    let data = null;
    for (const endpoint of endpoints) {
      try {
        const response = await fetch(`${endpoint}?q=${encodeURIComponent(query)}&type=video`);
        if (!response.ok) continue;
        data = await response.json();
        break;
      } catch { /* try the next public instance */ }
    }
    if (!Array.isArray(data)) throw new Error("YouTube search is temporarily unavailable. You can still paste a direct video link.");
    searchItems = data.filter(item => item.type === "video" && item.videoId).map(item => ({
      id: item.videoId,
      title: item.title || "YouTube video",
      author: item.author || "YouTube",
      thumbnail: (item.videoThumbnails || []).find(image => image.quality === "medium")?.url || item.videoThumbnails?.[0]?.url || `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`
    }));
    if (!searchItems.length) throw new Error("No videos found for that search.");
    currentPage = 1;
    resultCard.classList.remove("is-visible");
    resultsSection.hidden = false;
    renderPage();
  } catch (error) { showError(error.message || "Search failed. Try again in a moment."); }
  finally { searchButton.disabled = false; searchButton.textContent = "Search"; }
}

function renderPage() {
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = searchItems.slice(start, start + PAGE_SIZE);
  resultsGrid.replaceChildren();
  pageItems.forEach(video => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "search-result";
    card.innerHTML = '<span class="search-result-image"><img alt=""><span class="play-overlay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 10 6-10 6z"/></svg></span></span><span class="search-result-title"></span><span class="search-result-author"></span>';
    card.querySelector("img").src = video.thumbnail;
    card.querySelector("img").alt = `Thumbnail for ${video.title}`;
    card.querySelector(".search-result-title").textContent = video.title;
    card.querySelector(".search-result-author").textContent = video.author;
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

document.querySelector("#play-video").addEventListener("click", () => {
  if (!selectedVideoId) return;
  const frame = document.createElement("iframe");
  frame.src = `https://www.youtube-nocookie.com/embed/${selectedVideoId}?autoplay=1&rel=0`;
  frame.title = "YouTube video player";
  frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  frame.allowFullscreen = true;
  videoPlayer.replaceChildren(frame);
  videoPlayer.hidden = false;
});

downloadButton.addEventListener("click", () => {
  const open = downloadOptions.hidden;
  downloadOptions.hidden = !open;
  downloadButton.setAttribute("aria-expanded", String(open));
});
downloadOptions.addEventListener("click", event => {
  const option = event.target.closest("[data-format]");
  if (!option) return;
  const format = option.dataset.format.toUpperCase();
  downloadButton.firstChild.textContent = `Download ${format} `;
  downloadOptions.hidden = true;
  downloadButton.setAttribute("aria-expanded", "false");
  showError(`The ${format} download service isn't connected yet. Your selected format is saved in the interface.`);
});
document.addEventListener("click", event => {
  if (!event.target.closest("#download-menu")) {
    downloadOptions.hidden = true;
    downloadButton.setAttribute("aria-expanded", "false");
  }
});
