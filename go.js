const form = document.querySelector("#go-form");
const input = document.querySelector("#spotify-url");
const pasteButton = document.querySelector("#go-paste");
const errorMessage = document.querySelector("#go-error");
const result = document.querySelector("#go-result");
const resultTitle = document.querySelector("#go-result-title");
const resultCopy = document.querySelector("#go-result-copy");
const destination = document.querySelector("#go-destination");
const shareInput = document.querySelector("#go-share-link");
const copyButton = document.querySelector("#go-copy");
const retryButton = document.querySelector("#go-retry");
const webFallback = document.querySelector("#go-web-fallback");
const anotherButton = document.querySelector("#go-another");
const tip = document.querySelector("#go-tip");

let currentLink = null;
let fallbackTimer = null;
let handoffDetected = false;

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
  if (parts[0]?.startsWith("intl-")) parts.shift();

  const allowedTypes = new Set(["track", "album", "playlist", "artist", "episode", "show", "audiobook"]);
  if (parts.length < 2 || !allowedTypes.has(parts[0]) || !/^[A-Za-z0-9]+$/.test(parts[1])) {
    throw new Error("That link doesn't look like a Spotify track, album, playlist, show or episode.");
  }

  const type = parts[0];
  const id = parts[1];
  const webUrl = `https://open.spotify.com/${type}/${id}`;
  return {
    type,
    id,
    webUrl,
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

function makeShareUrl(link) {
  const shareUrl = new URL("/go/", window.location.origin);
  shareUrl.searchParams.set("spotify", `${link.type}:${link.id}`);
  return shareUrl.href;
}

function showGeneratedLink(link) {
  currentLink = link;
  destination.textContent = `${link.label} · ${link.id}`;
  shareInput.value = makeShareUrl(link);
  webFallback.href = link.webUrl;
  resultTitle.textContent = "Your link is ready";
  resultCopy.textContent = "Copy this hrt link and share it anywhere. Opening it will try the Spotify app first.";
  retryButton.textContent = "open Spotify now ↗";
  result.hidden = false;
  result.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function parseShareParameter() {
  const value = new URLSearchParams(window.location.search).get("spotify");
  if (!value) return null;
  const match = value.match(/^(track|album|playlist|artist|episode|show|audiobook):([A-Za-z0-9]+)$/);
  if (!match) return null;
  const [, type, id] = match;
  return {
    type,
    id,
    label: type.charAt(0).toUpperCase() + type.slice(1),
    webUrl: `https://open.spotify.com/${type}/${id}`,
    appUrl: `spotify:${type}:${id}`
  };
}

function launchSpotify() {
  if (!currentLink) return;
  stopFallback();
  handoffDetected = false;
  resultTitle.textContent = "Opening Spotify…";
  resultCopy.textContent = "If the app isn't installed or can't be opened, we'll take you to Spotify on the web.";
  tip.textContent = "Trying the Spotify app. If it doesn't open, this page will redirect to the Spotify website.";

  const markHandoff = () => {
    handoffDetected = true;
    stopFallback();
  };
  const onVisibility = () => {
    if (document.hidden) markHandoff();
  };
  window.addEventListener("pagehide", markHandoff, { once: true });
  document.addEventListener("visibilitychange", onVisibility, { once: true });

  const isAndroid = /android/i.test(navigator.userAgent);
  if (isAndroid) {
    const intentUrl = `intent://open.spotify.com/${currentLink.type}/${currentLink.id}#Intent;scheme=https;package=com.spotify.music;S.browser_fallback_url=${encodeURIComponent(currentLink.webUrl)};end`;
    window.location.href = intentUrl;
  } else {
    window.location.href = currentLink.appUrl;
  }

  fallbackTimer = window.setTimeout(() => {
    if (handoffDetected) return;
    window.location.replace(currentLink.webUrl);
  }, 1800);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearError();
  try {
    const parsed = parseSpotifyLink(input.value);
    showGeneratedLink(parsed);
  } catch (error) {
    showError(error.message);
  }
});

pasteButton.addEventListener("click", async () => {
  clearError();
  try {
    const clipboardText = await navigator.clipboard.readText();
    if (!clipboardText) throw new Error("Your clipboard is empty.");
    input.value = clipboardText.trim();
    input.focus();
  } catch {
    showError("Couldn't read your clipboard. Paste the Spotify link into the field instead.");
  }
});

copyButton.addEventListener("click", async () => {
  if (!shareInput.value) return;
  try {
    await navigator.clipboard.writeText(shareInput.value);
    copyButton.textContent = "copied ✓";
  } catch {
    shareInput.focus();
    shareInput.select();
    copyButton.textContent = "select & copy";
    tip.textContent = "Your browser blocked automatic copying. The link is selected so you can copy it manually.";
  }
});

retryButton.addEventListener("click", launchSpotify);

anotherButton.addEventListener("click", () => {
  stopFallback();
  currentLink = null;
  form.hidden = false;
  result.hidden = true;
  clearError();
  input.value = "";
  shareInput.value = "";
  copyButton.textContent = "copy link";
  input.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

input.addEventListener("input", clearError);

// A shared /go/?spotify=type:id link automatically attempts the app handoff.
const sharedLink = parseShareParameter();
if (sharedLink) {
  form.hidden = true;
  showGeneratedLink(sharedLink);
  resultTitle.textContent = "Opening Spotify…";
  resultCopy.textContent = "Trying the Spotify app. If it isn't available, we'll open Spotify on the web.";
  launchSpotify();
}
