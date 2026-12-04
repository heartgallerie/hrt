const form = document.querySelector("#go-form");
const input = document.querySelector("#spotify-url");
const pasteButton = document.querySelector("#go-paste");
const errorMessage = document.querySelector("#go-error");
const result = document.querySelector("#go-result");
const resultTitle = document.querySelector("#go-result-title");
const resultCopy = document.querySelector("#go-result-copy");
const destination = document.querySelector("#go-destination");
const retryButton = document.querySelector("#go-retry");
const anotherButton = document.querySelector("#go-another");
const tip = document.querySelector("#go-tip");

let currentLink = "";
let fallbackTimer = null;
let appOpened = false;

function parseSpotifyLink(value) {
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Paste a valid Spotify link to continue.");
  }

  if (!["open.spotify.com", "www.open.spotify.com"].includes(url.hostname.toLowerCase())) {
    throw new Error("Use a Spotify link from open.spotify.com.");
  }

  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] === "intl-en" || parts[0]?.startsWith("intl-")) parts.shift();

  const allowedTypes = new Set(["track", "album", "playlist", "artist", "episode", "show", "audiobook"]);
  if (parts.length < 2 || !allowedTypes.has(parts[0]) || !/^[A-Za-z0-9]+$/.test(parts[1])) {
    throw new Error("That link doesn't look like a Spotify track, album, playlist, artist, show or episode.");
  }

  const type = parts[0];
  const id = parts[1];
  const cleanUrl = new URL(`https://open.spotify.com/${type}/${id}`);
  return {
    type,
    id,
    webUrl: cleanUrl.href,
    appUrl: `spotify:${type}:${id}`,
    label: type.charAt(0).toUpperCase() + type.slice(1)
  };
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function clearError() {
  errorMessage.textContent = "";
  errorMessage.hidden = true;
}

function stopFallback() {
  if (fallbackTimer) window.clearTimeout(fallbackTimer);
  fallbackTimer = null;
}

function launchSpotify() {
  if (!currentLink) return;
  stopFallback();
  appOpened = false;
  resultTitle.textContent = "Trying to open Spotify";
  resultCopy.textContent = "Your device is being asked to open this link in the Spotify app.";
  tip.textContent = "If the app doesn't open, try again or open this page in your device's default browser.";

  const isAndroid = /android/i.test(navigator.userAgent);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  const onPageHide = () => {
    appOpened = true;
    stopFallback();
  };
  const onVisibility = () => {
    if (document.hidden) {
      appOpened = true;
      stopFallback();
    }
  };
  window.addEventListener("pagehide", onPageHide, { once: true });
  document.addEventListener("visibilitychange", onVisibility, { once: true });

  if (isAndroid) {
    const intentUrl = `intent://open.spotify.com/${currentLink.type}/${currentLink.id}#Intent;scheme=https;package=com.spotify.music;S.browser_fallback_url=${encodeURIComponent(currentLink.webUrl)};end`;
    window.location.href = intentUrl;
  } else {
    window.location.href = currentLink.appUrl;
  }

  fallbackTimer = window.setTimeout(() => {
    if (appOpened) return;
    resultTitle.textContent = "Didn't open?";
    resultCopy.textContent = "Your browser may have blocked the app link. You can open the Spotify web link instead.";
    tip.textContent = "On iPhone, some in-app browsers block app links. Use the share/menu button and choose Open in browser, then try again.";
  }, 1700);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearError();
  let parsed;
  try {
    parsed = parseSpotifyLink(input.value);
  } catch (error) {
    showError(error.message);
    return;
  }

  currentLink = parsed;
  destination.textContent = `${parsed.label} · ${parsed.id}`;
  result.hidden = false;
  result.scrollIntoView({ behavior: "smooth", block: "nearest" });
  launchSpotify();
});

pasteButton.addEventListener("click", async () => {
  clearError();
  try {
    const text = await navigator.clipboard.readText();
    if (!text) throw new Error("Your clipboard is empty.");
    input.value = text.trim();
    input.focus();
  } catch {
    showError("Couldn't read your clipboard. Paste the Spotify link into the field instead.");
  }
});

retryButton.addEventListener("click", launchSpotify);

anotherButton.addEventListener("click", () => {
  stopFallback();
  currentLink = "";
  result.hidden = true;
  clearError();
  input.value = "";
  input.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

input.addEventListener("input", clearError);