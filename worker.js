const RESERVED = new Set(["api", "g", "go", "tools", "convert", "assets", "admin", "about", "contact", "index", "favicon", "login", "settings", "media"]);
const TYPES = new Set(["track", "album", "playlist", "artist", "episode", "show", "audiobook"]);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PROFILE_USERNAME = "heartgallerie";
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const PROFILE_FIELDS = ["display_name","bio","note","note_color","note_media","status","avatar","banner","avatar_frame","pronouns","location","occupation","layout","socials","pills"];

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}
function cookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  const entry = raw.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="));
  return entry ? entry.slice(name.length + 1) : "";
}
function cookieHeader(value, maxAge = SESSION_SECONDS) {
  return `hrt_session=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function randomToken() { return base64url(crypto.getRandomValues(new Uint8Array(32))); }
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}
function sameOrigin(request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}
async function isAuthenticated(request, env) {
  const token = cookie(request, "hrt_session");
  if (!token) return false;
  const tokenHash = await sha256(token);
  const session = await env.DB.prepare("SELECT token_hash FROM profile_sessions WHERE token_hash = ? AND expires_at > ?")
    .bind(tokenHash, new Date().toISOString()).first();
  return Boolean(session);
}
async function requireAuth(request, env) {
  if (!await isAuthenticated(request, env)) return json({ error: "Please log in first." }, 401);
  return null;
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
  return env.ASSETS.fetch(new Request(url, { headers: request.headers }));
}
async function publicProfile(env) {
  return env.DB.prepare("SELECT username, display_name, bio, note, note_color, note_media, status, avatar, banner, avatar_frame, pronouns, location, occupation, layout, socials, pills, updated_at FROM profiles WHERE username = ?")
    .bind(PROFILE_USERNAME).first();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path.startsWith("/api/") && request.method !== "GET" && !sameOrigin(request)) {
      return json({ error: "Cross-origin requests are not allowed." }, 403);
    }

    if (path === "/api/login" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({ error: "Send a valid JSON body." }, 400); }
      const expectedUser = env.ADMIN_USERNAME || PROFILE_USERNAME;
      const expectedPassword = env.ADMIN_PASSWORD;
      if (!expectedPassword) return json({ error: "Login is not configured on the server yet." }, 503);
      const ipHash = await sha256(request.headers.get("cf-connecting-ip") || "unknown");
      const windowStart = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const attempts = await env.DB.prepare("SELECT COUNT(*) AS total FROM profile_login_attempts WHERE ip_hash = ? AND attempted_at > ?")
        .bind(ipHash, windowStart).first();
      if ((attempts?.total || 0) >= 6) return json({ error: "Too many attempts. Please wait 15 minutes before trying again." }, 429);
      const username = String(body.username || "").trim().replace(/^@/, "");
      const password = String(body.password || "");
      if (username !== expectedUser || password !== expectedPassword) {
        await env.DB.prepare("INSERT INTO profile_login_attempts (ip_hash, attempted_at) VALUES (?, ?)")
          .bind(ipHash, new Date().toISOString()).run();
        return json({ error: "Incorrect username or password." }, 401);
      }
      await env.DB.prepare("DELETE FROM profile_login_attempts WHERE ip_hash = ?").bind(ipHash).run();
      const token = randomToken();
      const tokenHash = await sha256(token);
      const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000).toISOString();
      await env.DB.prepare("INSERT INTO profile_sessions (token_hash, username, expires_at, created_at) VALUES (?, ?, ?, ?)")
        .bind(tokenHash, PROFILE_USERNAME, expiresAt, new Date().toISOString()).run();
      return json({ ok: true, username: PROFILE_USERNAME }, 200, { "set-cookie": cookieHeader(token) });
    }

    if (path === "/api/logout" && request.method === "POST") {
      const token = cookie(request, "hrt_session");
      if (token) await env.DB.prepare("DELETE FROM profile_sessions WHERE token_hash = ?").bind(await sha256(token)).run();
      return json({ ok: true }, 200, { "set-cookie": cookieHeader("", 0) });
    }

    if (path === "/api/session" && request.method === "GET") {
      return json({ authenticated: await isAuthenticated(request, env), username: PROFILE_USERNAME });
    }

    if (path === "/api/profile/" + PROFILE_USERNAME && request.method === "GET") {
      const profile = await publicProfile(env);
      if (!profile) return json({ error: "Profile not found." }, 404);
      return json({ profile });
    }

    if (path === "/api/profile/" + PROFILE_USERNAME && request.method === "PATCH") {
      const denied = await requireAuth(request, env);
      if (denied) return denied;
      let body;
      try { body = await request.json(); } catch { return json({ error: "Send a valid JSON body." }, 400); }
      const current = await publicProfile(env);
      if (!current) return json({ error: "Profile not found." }, 404);
      const next = {};
      for (const field of PROFILE_FIELDS) {
        if (body[field] === undefined) { next[field] = current[field]; continue; }
        if (typeof body[field] !== "string" || body[field].length > (field === "bio" ? 1200 : field === "socials" || field === "pills" ? 4000 : 500)) {
          return json({ error: "One of the profile fields is invalid or too long." }, 400);
        }
        next[field] = body[field];
      }
      if (!["online","idle","offline"].includes(next.status)) return json({ error: "Choose a valid status." }, 400);
      if (!["classic","wide","minimal"].includes(next.layout)) return json({ error: "Choose a valid profile layout." }, 400);
      await env.DB.prepare(`UPDATE profiles SET display_name=?, bio=?, note=?, note_color=?, note_media=?, status=?, avatar=?, banner=?, avatar_frame=?, pronouns=?, location=?, occupation=?, layout=?, socials=?, pills=?, updated_at=? WHERE username=?`)
        .bind(next.display_name,next.bio,next.note,next.note_color,next.note_media,next.status,next.avatar,next.banner,next.avatar_frame,next.pronouns,next.location,next.occupation,next.layout,next.socials,next.pills,new Date().toISOString(),PROFILE_USERNAME).run();
      return json({ ok: true, profile: await publicProfile(env) });
    }

    if (path === "/api/profile-media" && request.method === "POST") {
      const denied = await requireAuth(request, env);
      if (denied) return denied;
      if (!env.MEDIA) return json({ error: "Profile image storage is not configured yet." }, 503);
      const kind = url.searchParams.get("kind");
      if (!["avatar","banner","note_media","avatar_frame"].includes(kind)) return json({ error: "Invalid image type." }, 400);
      const type = request.headers.get("content-type") || "";
      if (!["image/jpeg","image/png","image/webp","image/gif"].includes(type)) return json({ error: "Use a JPG, PNG, WebP or GIF image." }, 400);
      const data = await request.arrayBuffer();
      if (!data.byteLength || data.byteLength > 5 * 1024 * 1024) return json({ error: "Images must be smaller than 5 MB." }, 413);
      const key = `profiles/${PROFILE_USERNAME}/${kind}-${crypto.randomUUID()}`;
      await env.MEDIA.put(key, data, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
      return json({ ok: true, url: "/media/" + key });
    }

    if (path.startsWith("/media/") && request.method === "GET") {
      if (!env.MEDIA) return new Response("Media storage unavailable.", { status: 503 });
      const key = path.slice("/media/".length);
      if (!key.startsWith("profiles/" + PROFILE_USERNAME + "/") || key.includes("..")) return new Response("Not found.", { status: 404 });
      const object = await env.MEDIA.get(key);
      if (!object) return new Response("Not found.", { status: 404 });
      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set("etag", object.httpEtag);
      headers.set("cache-control", "public, max-age=31536000, immutable");
      return new Response(object.body, { headers });
    }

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
        } catch {
          return json({ error: "That slug has just been taken. Try another one." }, 409);
        }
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
      const slug = decodeURIComponent(path.slice("/api/links/".length)).toLowerCase();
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

    if (path.startsWith("/g/") && path.split("/").filter(Boolean).length === 2) return asset(request, env, "/g/index.html");
    if (url.hostname.startsWith("stream.") && path.split("/").filter(Boolean).length === 1 && path !== "/") return asset(request, env, "/g/index.html");

    if (path === "/@heartgallerie" || path === "/@heartgallerie/") return asset(request, env, "/profile/index.html");
    if (path === "/login" || path === "/login/") return asset(request, env, "/login/index.html");
    if (path === "/settings/profile" || path === "/settings/profile/") return asset(request, env, "/settings/profile/index.html");

    return env.ASSETS.fetch(request);
  }
};