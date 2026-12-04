const form = document.querySelector("#youtube-form");
const input = document.querySelector("#youtube-url");
const convertButton = document.querySelector("#convert-button");
const resultCard = document.querySelector("#result-card");
const errorBox = document.querySelector("#convert-error");
const titleNode = document.querySelector("#video-title");
const authorNode = document.querySelector("#video-author");
const thumbnail = document.querySelector("#video-thumbnail");
const formatSelect = document.querySelector("#output-format");
const downloadButton = document.querySelector("#download-button");

function getYouTubeId(value) {
  let url;
  try { url = new URL(value.trim()); } catch { return null; }
  const host = url.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  if (host === "youtu.be") return url.pathname.split("/").filter(Boolean)[0] || null;
  if (!["youtube.com", "music.youtube.com", "youtube-nocookie.com"].includes(host)) return null;
  if (url.pathname === "/watch") return url.searchParams.get("v");
  const parts = url.pathname.split("/").filter(Boolean);
  if (["shorts", "embed", "live"].includes(parts[0])) return parts[1] || null;
  return null;
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.add("is-visible");
  resultCard.classList.remove("is-visible");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = getYouTubeId(input.value);
  errorBox.classList.remove("is-visible");
  if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) {
    showError("That doesn't look like a valid YouTube video URL. Try a youtube.com/watch or youtu.be link.");
    return;
  }

  convertButton.disabled = true;
  convertButton.innerHTML = '<span class="button-heart">♡</span> Finding video…';
  resultCard.classList.remove("is-visible");
  const canonicalUrl = `https://www.youtube.com/watch?v=${id}`;

  try {
    const response = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`);
    if (!response.ok) throw new Error("YouTube couldn't return details for this video.");
    const data = await response.json();
    titleNode.textContent = data.title || "YouTube video";
    authorNode.textContent = data.author_name || "YouTube";
    thumbnail.src = data.thumbnail_url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    thumbnail.alt = `Thumbnail for ${data.title || "YouTube video"}`;
    resultCard.classList.add("is-visible");
    formatSelect.value = "mp3";
    updateDownloadLabel();
  } catch (error) {
    showError(error.message || "Couldn't retrieve this video's details. Check the link and try again.");
  } finally {
    convertButton.disabled = false;
    convertButton.innerHTML = '<span class="button-heart">♡</span> Convert <span>↗</span>';
  }
});

function updateDownloadLabel() {
  downloadButton.textContent = `Download ${formatSelect.value.toUpperCase()}`;
}
formatSelect.addEventListener("change", updateDownloadLabel);
downloadButton.addEventListener("click", () => {
  errorBox.textContent = "The download service isn't connected yet. The video preview and format selector are ready for the backend step.";
  errorBox.classList.add("is-visible");
});
