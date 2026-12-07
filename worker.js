const RESERVED = new Set(["api", "g", "go", "tools", "convert", "assets", "admin", "about", "contact", "index", "favicon", "login", "settings", "media"]);
const TYPES = new Set(["track", "album", "playlist", "artist", "episode", "show", "audiobook"]);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PROFILE_USERNAME = "heartgallerie";

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}
function normaliseSpotify(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  if (!["open.spotify.com", "www.open.spotify.com"].includes(url.hostname.toLowerCase())) return null;
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0]?.startsWith("intl-")) parts.shift();
  if (parts.length < 2 || !TYPES.has(parts[0]) || !/^[A-Za-z0-9]+$/.test(parts[1])) return null;
  return { type: parts[0], id: parts[1] };
}
function randomCode(length = 5) {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, byte => alphabet[byte % alphabet.length]).join("");
}
async function asset(request, env, path) {
  const url = new URL(request.url);
  url.pathname = path;
  return env.ASSETS.fetch(new Request(url, request));
}
async function errorPage(request, env, status) {
  const page = status === 404 ? "/404.html" : "/500.html";
  const response = await asset(request, env, page);
  return new Response(response.body, {
    status,
    headers: { ...Object.fromEntries(response.headers), "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }
  });
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const path = decodeURIComponent(url.pathname);

      if (path === "/api/availability" && request.method === "GET") {
        const slug = (url.searchParams.get("slug") || "").toLowerCase();
        if (!SLUG_RE.test(slug) || slug.length < 3 || slug.length > 40 || RESERVED.has(slug)) {
          return json({ available: false, reason: "invalid" });
        }
        const found = await env.DB.prepare("SELECT slug FROM links WHERE slug = ?").bind(slug).first();
        return json({ available: !found });
      }

      if (path === "/api/links" && request.method === "POST") {
        let body;
        try { body = await request.json(); } catch { return json({ error: "Send a valid JSON body." }, 400); }
        const spotify = normaliseSpotify(body.spotifyUrl || "");
        if (!spotify) return json({ error: "That Spotify link isn't supported." }, 400);
        const customSlug = typeof body.slug === "string" && body.slug.trim() !== "";
        let slug = customSlug ? body.slug.trim().toLowerCase() : "";
        if (customSlug) {
          if (slug.length < 3 || slug.length > 40 || !SLUG_RE.test(slug) || RESERVED.has(slug)) {
            return json({ error: "Use 3–40 lowercase letters, numbers or hyphen-separated words. That slug may also be reserved." }, 400);
          }
          try {
            await env.DB.prepare("INSERT INTO links (slug, spotify_type, spotify_id, created_at) VALUES (?, ?, ?, ?)")
              .bind(slug, spotify.type, spotify.id, new Date().toISOString()).run();
          } catch { return json({ error: "That slug has just been taken. Try another one." }, 409); }
        } else {
          let saved = false;
          for (let attempt = 0; attempt < 8; attempt++) {
            slug = randomCode();
            try {
              await env.DB.prepare("INSERT INTO links (slug, spotify_type, spotify_id, created_at) VALUES (?, ?, ?, ?)")
                .bind(slug, spotify.type, spotify.id, new Date().toISOString()).run();
              saved = true;
              break;
            } catch {}
          }
          if (!saved) return json({ error: "Couldn't generate a link right now. Please try again." }, 503);
        }
        const rawLinkBase = env.LINK_HOST || "https://stream.hrt.us.mw";
        const linkBase = rawLinkBase.endsWith("/") ? rawLinkBase.slice(0, -1) : rawLinkBase;
        return json({ slug, url: linkBase + "/" + slug, custom: customSlug }, 201);
      }

      if (path.startsWith("/api/links/") && request.method === "GET") {
        const slug = path.slice("/api/links/".length).toLowerCase();
        const link = await env.DB.prepare("SELECT spotify_type, spotify_id FROM links WHERE slug = ?").bind(slug).first();
        if (!link) return json({ error: "This hrt link doesn't exist." }, 404);
        const webUrl = "https://open.spotify.com/" + link.spotify_type + "/" + link.spotify_id;
        let metadata = null;
        try {
          const response = await fetch("https://open.spotify.com/oembed?url=" + encodeURIComponent(webUrl));
          if (response.ok) {
            const data = await response.json();
            metadata = { title: data.title || "", creator: data.author_name || "", cover: data.thumbnail_url || "" };
          }
        } catch {}
        return json({ type: link.spotify_type, id: link.spotify_id, webUrl, appUrl: "spotify:" + link.spotify_type + ":" + link.spotify_id, metadata });
      }

      if (path === "/@heartgallerie" || path === "/@heartgallerie/") return asset(request, env, "/profile/index.html");
      if (path === "/login" || path === "/login/") return asset(request, env, "/login/index.html");
      if (path === "/settings/profile" || path === "/settings/profile/") return asset(request, env, "/settings/profile/index.html");

      if (path.startsWith("/g/") && path.split("/").filter(Boolean).length === 2) return asset(request, env, "/g/index.html");
      if (url.hostname.startsWith("stream.") && path.split("/").filter(Boolean).length === 1 && path !== "/") return asset(request, env, "/g/index.html");

      const response = await env.ASSETS.fetch(request);
      if (response.status === 404) return errorPage(request, env, 404);
      return response;
    } catch (error) {
      try { return await errorPage(request, env, 500); }
      catch { return new Response("hrt is having a little trouble right now. Please try again shortly.", { status: 500, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } }); }
    }
  }
};
