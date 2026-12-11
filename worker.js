const RESERVED = new Set(["api", "g", "go", "tools", "convert", "assets", "admin", "about", "contact", "index", "favicon", "login", "settings", "media", "stream", "minesweeper"]);
const TYPES = new Set(["track", "album", "playlist", "artist", "episode", "show", "audiobook"]);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PROFILE_USERNAME = "heartgallerie";
const FRONTEND_ORIGIN = "https://hrt.us.mw";

const USERNAME_RE = /^[a-z0-9_]{1,24}$/;
const SESSION_DAYS = 30;
const PROFILE_DEFAULTS = {
  display_name: "heartgallerie", bio: "a little corner of the internet ♡",
  note: "", note_color: "#000000", note_style: "classic", note_media: "",
  banner_fade: false, avatar: "", banner: "", avatar_frame: "",
  pronouns: "", location: "", occupation: "", layout: "classic", meta_style: "classic",
  avatar_shape: "circle", show_owner_badge: true, show_verified_badge: true,
  show_hellokitty_badge: true, socials: "", pills: "", updated_at: ""
};
function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromB64url(value) {
  const normal = value.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(normal.padEnd(Math.ceil(normal.length / 4) * 4, "=")), c => c.charCodeAt(0));
}
async function digest(value) {
  return b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}
async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromB64url(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
  return b64url(new Uint8Array(bits));
}
function cookieValue(request, name) {
  const header = request.headers.get("Cookie") || "";
  const match = header.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : "";
}
function sessionCookie(token, maxAge = SESSION_DAYS * 86400) {
  return "hrt_session=" + encodeURIComponent(token) + "; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=" + maxAge;
}
function clearSessionCookie() {
  return "hrt_session=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0";
}
function publicAccount(row) {
  let profile = {};
  try { profile = JSON.parse(row.profile_json || "{}"); } catch {}
  return {
    id: row.id, username: row.username, display_name: row.display_name,
    role: row.role, username_change_allowed: !!row.username_change_allowed,
    status: row.status === "suspended" ? "suspended" : (row.claim_status === "claimed" && row.last_login_at ? "claimed" : "unclaimed"), must_change_password: !!row.must_change_password, profile: { ...PROFILE_DEFAULTS, ...profile },
    created_at: row.created_at, updated_at: row.updated_at
  };
}
async function currentAccount(request, env) {
  const token = cookieValue(request, "hrt_session");
  if (!token) return null;
  const tokenHash = await digest(token);
  const row = await env.DB.prepare(
    "SELECT a.*, s.id AS session_id FROM account_sessions s JOIN accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_at>? AND a.status='active' AND a.claim_status='claimed'"
  ).bind(tokenHash, new Date().toISOString()).first();
  return row || null;
}
const ALLOWED_ORIGINS = new Set([FRONTEND_ORIGIN, "https://www.hrt.us.mw", "http://localhost:5173", "http://127.0.0.1:5173"]);
function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  return !origin || origin === new URL(request.url).origin || ALLOWED_ORIGINS.has(origin);
}
function corsHeaders(origin = FRONTEND_ORIGIN) {
  return {
    "access-control-allow-origin": ALLOWED_ORIGINS.has(origin) ? origin : FRONTEND_ORIGIN,
    "access-control-allow-credentials": "true",
    "access-control-allow-methods": "GET, POST, PATCH, OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
}
async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}
async function createSession(account, env) {
  const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 86400000);
  await env.DB.prepare("INSERT INTO account_sessions (id, account_id, token_hash, created_at, expires_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), account.id, await digest(token), now.toISOString(), expires.toISOString(), now.toISOString()).run();
  await env.DB.prepare("UPDATE accounts SET last_login_at=? WHERE id=?").bind(now.toISOString(), account.id).run();
  return token;
}
async function handleAccountApi(request, env, path) {
  if (path === "/api/site-status" && request.method === "GET") {
    const setting = await env.DB.prepare("SELECT value FROM site_settings WHERE key='maintenance_mode'").first();
    return json({ maintenance: setting?.value === "1" });
  }

  if (path.startsWith("/api/minesweeper/")) {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS minesweeper_scores (account_id TEXT NOT NULL, difficulty TEXT NOT NULL, seconds INTEGER NOT NULL, achieved_at TEXT NOT NULL, PRIMARY KEY (account_id, difficulty))").run();
    const difficulty = new URL(request.url).searchParams.get("difficulty") || "";
    if (path === "/api/minesweeper/leaderboard" && request.method === "GET") {
      if (!["easy", "medium", "hard"].includes(difficulty)) return json({ error: "Choose a valid difficulty." }, 400);
      const result = await env.DB.prepare("SELECT a.username, s.seconds, s.achieved_at FROM minesweeper_scores s JOIN accounts a ON a.id=s.account_id WHERE s.difficulty=? AND a.status='active' AND a.claim_status='claimed' ORDER BY s.seconds ASC, s.achieved_at ASC LIMIT 25").bind(difficulty).all();
      return json({ scores: result.results || [] });
    }
    if (path === "/api/minesweeper/score" && request.method === "POST") {
      const account = await currentAccount(request, env);
      if (!account) return json({ error: "Sign in to save a leaderboard score." }, 401);
      const body = await readJson(request);
      const level = String(body?.difficulty || "");
      const seconds = Number(body?.seconds);
      const minimum = { easy: 8, medium: 18, hard: 30 };
      if (!Object.hasOwn(minimum, level) || !Number.isInteger(seconds) || seconds < minimum[level] || seconds > 7200) {
        return json({ error: "That score doesn't look valid. Please finish a new game and try again." }, 400);
      }
      const previous = await env.DB.prepare("SELECT seconds FROM minesweeper_scores WHERE account_id=? AND difficulty=?").bind(account.id, level).first();
      if (previous && Number(previous.seconds) <= seconds) return json({ updated: false, best_seconds: previous.seconds });
      const achievedAt = new Date().toISOString();
      await env.DB.prepare("INSERT INTO minesweeper_scores (account_id,difficulty,seconds,achieved_at) VALUES (?,?,?,?) ON CONFLICT(account_id,difficulty) DO UPDATE SET seconds=excluded.seconds, achieved_at=excluded.achieved_at")
        .bind(account.id, level, seconds, achievedAt).run();
      return json({ updated: true, best_seconds: seconds });
    }
    return json({ error: "Not found." }, 404);
  }
  if (path === "/api/admin/control" && (request.method === "GET" || request.method === "POST")) {
    const admin = await currentAccount(request, env);
    if (!admin || admin.role !== "owner") return json({ error: "Administrator access required." }, 403);
    if (request.method === "GET") {
      const setting = await env.DB.prepare("SELECT value FROM site_settings WHERE key='maintenance_mode'").first();
      const blocked = await env.DB.prepare("SELECT username, created_at FROM blocked_usernames ORDER BY username COLLATE NOCASE").all();
      return json({ maintenance: setting?.value === "1", blocked_usernames: blocked.results || [] });
    }
    const body = await readJson(request);
    const action = String(body?.action || "");
    if (action === "maintenance") {
      await env.DB.prepare("INSERT INTO site_settings (key,value,updated_at) VALUES ('maintenance_mode',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at")
        .bind(body.enabled ? "1" : "0", new Date().toISOString()).run();
      return json({ maintenance: !!body.enabled });
    }
    if (action === "block-add" || action === "block-remove") {
      const username = String(body?.username || "").trim().replace(/^@/, "").toLowerCase();
      if (!USERNAME_RE.test(username)) return json({ error: "Use 1–24 lowercase letters, numbers or underscores." }, 400);
      if (action === "block-add") {
        try { await env.DB.prepare("INSERT INTO blocked_usernames (username,created_at) VALUES (?,?)").bind(username,new Date().toISOString()).run(); }
        catch { return json({ error: "That username is already on the list." }, 409); }
      } else await env.DB.prepare("DELETE FROM blocked_usernames WHERE username=? COLLATE NOCASE").bind(username).run();
      const blocked = await env.DB.prepare("SELECT username, created_at FROM blocked_usernames ORDER BY username COLLATE NOCASE").all();
      return json({ blocked_usernames: blocked.results || [] });
    }
    return json({ error: "Unknown admin control action." }, 400);
  }

  if (path === "/api/admin/account-note" && request.method === "POST") {
    const admin = await currentAccount(request, env);
    if (!admin || admin.role !== "owner") return json({ error: "Administrator access required." }, 403);
    const body = await readJson(request);
    const accountId = String(body?.account_id || "");
    const note = String(body?.note || "").trim().slice(0, 4000);
    const target = await env.DB.prepare("SELECT id FROM accounts WHERE id=?").bind(accountId).first();
    if (!target) return json({ error: "Account not found." }, 404);
    await env.DB.prepare("INSERT INTO account_admin_notes (account_id,note,updated_at) VALUES (?,?,?) ON CONFLICT(account_id) DO UPDATE SET note=excluded.note,updated_at=excluded.updated_at")
      .bind(accountId,note,new Date().toISOString()).run();
    return json({ note });
  }

  if (path === "/api/admin/accounts" && request.method === "POST") {
    const admin = await currentAccount(request, env);
    if (!admin || admin.role !== "owner") return json({ error: "Administrator access required." }, 403);
    const body = await readJson(request);
    const username = String(body?.username || "").trim().toLowerCase();
    if (!USERNAME_RE.test(username)) return json({ error: "Use 1–24 lowercase letters, numbers or underscores." }, 400);
    if (await env.DB.prepare("SELECT username FROM blocked_usernames WHERE username=? COLLATE NOCASE").bind(username).first()) return json({ error: "That username is not allowed." }, 400);
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
    const bytes = crypto.getRandomValues(new Uint8Array(20));
    const temporaryPassword = Array.from(bytes, byte => alphabet[byte % alphabet.length]).join("");
    const salt = b64url(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await passwordHash(temporaryPassword, salt);
    const profile = {
      ...PROFILE_DEFAULTS,
      display_name: username,
      bio: "",
      show_owner_badge: false,
      show_verified_badge: false,
      show_hellokitty_badge: false
    };
    try {
      await env.DB.prepare("INSERT INTO accounts (id, username, display_name, password_hash, password_salt, role, status, claim_status, must_change_password, profile_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'member', 'active', 'unclaimed', 1, ?, ?, ?)")
        .bind(id, username, username, hash, salt, JSON.stringify(profile), now, now).run();
    } catch {
      return json({ error: "That username is already taken." }, 409);
    }
    const created = await env.DB.prepare("SELECT * FROM accounts WHERE id=?").bind(id).first();
    return json({ account: publicAccount(created), temporary_password: temporaryPassword }, 201);
  }

  if (path === "/api/admin/invitations" && request.method === "POST") {
    const admin = await currentAccount(request, env);
    if (!admin || admin.role !== "owner") return json({ error: "Administrator access required." }, 403);
    const body = await readJson(request);
    const accountId = String(body?.account_id || "");
    const account = await env.DB.prepare("SELECT id, username, status, claim_status FROM accounts WHERE id=?").bind(accountId).first();
    if (!account) return json({ error: "Account not found." }, 404);
    if (account.claim_status !== "unclaimed") return json({ error: "Only unclaimed accounts can receive an invitation." }, 409);
    const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
    const now = new Date();
    const expires = new Date(now.getTime() + 7 * 86400000);
    await env.DB.prepare("DELETE FROM account_invitations WHERE account_id=? AND used_at IS NULL").bind(accountId).run();
    await env.DB.prepare("INSERT INTO account_invitations (id, account_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), accountId, await digest(token), now.toISOString(), expires.toISOString()).run();
    return json({ invitation_url: FRONTEND_ORIGIN + "/invite/" + token, expires_at: expires.toISOString() }, 201);
  }

  if (path === "/api/admin/password-reset" && request.method === "POST") {
    const admin = await currentAccount(request, env);
    if (!admin || admin.role !== "owner") return json({ error: "Administrator access required." }, 403);
    const body = await readJson(request);
    const accountId = String(body?.account_id || "");
    const account = await env.DB.prepare("SELECT id, username, role FROM accounts WHERE id=? AND status='active' AND claim_status='claimed'").bind(accountId).first();
    if (!account) return json({ error: "Active account not found." }, 404);
    if (account.role === "owner") return json({ error: "The owner password cannot be reset from this screen." }, 403);
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
    const bytes = crypto.getRandomValues(new Uint8Array(20));
    const temporaryPassword = Array.from(bytes, byte => alphabet[byte % alphabet.length]).join("");
    const salt = b64url(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await passwordHash(temporaryPassword, salt);
    await env.DB.prepare("UPDATE accounts SET password_hash=?, password_salt=?, must_change_password=1, updated_at=? WHERE id=?")
      .bind(hash, salt, new Date().toISOString(), accountId).run();
    await env.DB.prepare("DELETE FROM account_sessions WHERE account_id=?").bind(accountId).run();
    return json({ username: account.username, temporary_password: temporaryPassword });
  }

  if (path === "/api/invitations/validate" && request.method === "GET") {
    const token = new URL(request.url).searchParams.get("token") || "";
    if (!token || token.length > 100) return json({ error: "This invitation link is invalid." }, 400);
    const row = await env.DB.prepare("SELECT a.username, i.expires_at FROM account_invitations i JOIN accounts a ON a.id=i.account_id WHERE i.token_hash=? AND i.used_at IS NULL AND i.expires_at>? AND a.claim_status='unclaimed'")
      .bind(await digest(token), new Date().toISOString()).first();
    return row ? json({ username: row.username, expires_at: row.expires_at }) : json({ error: "This invitation has expired, already been used, or is invalid." }, 404);
  }

  if (path === "/api/invitations/claim" && request.method === "POST") {
    const body = await readJson(request);
    const token = String(body?.token || "");
    const password = String(body?.password || "");
    if (password.length < 12 || password.length > 128) return json({ error: "Choose a password between 12 and 128 characters." }, 400);
    const tokenHash = await digest(token);
    const invitation = await env.DB.prepare("SELECT account_id FROM account_invitations WHERE token_hash=? AND used_at IS NULL AND expires_at>?")
      .bind(tokenHash, new Date().toISOString()).first();
    if (!invitation) return json({ error: "This invitation has expired, already been used, or is invalid." }, 404);
    const salt = b64url(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await passwordHash(password, salt);
    const now = new Date().toISOString();
    const changed = await env.DB.prepare("UPDATE accounts SET password_hash=?, password_salt=?, status='active', claim_status='claimed', must_change_password=0, updated_at=? WHERE id=? AND status='active' AND claim_status='unclaimed'")
      .bind(hash, salt, now, invitation.account_id).run();
    if (!changed.meta?.changes) return json({ error: "This account has already been claimed." }, 409);
    await env.DB.prepare("UPDATE account_invitations SET used_at=? WHERE token_hash=? AND used_at IS NULL").bind(now, tokenHash).run();
    const account = await env.DB.prepare("SELECT * FROM accounts WHERE id=?").bind(invitation.account_id).first();
    const session = await createSession(account, env);
    return json({ account: publicAccount(account) }, 201, { "set-cookie": sessionCookie(session) });
  }

  if (path === "/api/auth/password/change" && request.method === "POST") {
    const account = await currentAccount(request, env);
    if (!account) return json({ error: "Please log in again." }, 401);
    if (!account.must_change_password) return json({ error: "A temporary password reset is not pending for this account." }, 403);
    const body = await readJson(request);
    const password = String(body?.password || "");
    if (password.length < 12 || password.length > 128) return json({ error: "Choose a password between 12 and 128 characters." }, 400);
    const salt = b64url(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await passwordHash(password, salt);
    await env.DB.prepare("UPDATE accounts SET password_hash=?, password_salt=?, must_change_password=0, updated_at=? WHERE id=?")
      .bind(hash, salt, new Date().toISOString(), account.id).run();
    return json({ ok: true });
  }

  if (path === "/api/auth/password/update" && request.method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Invalid request origin." }, 403);
    const account = await currentAccount(request, env);
    if (!account) return json({ error: "Please log in again." }, 401);
    if (account.must_change_password) return json({ error: "Use the temporary-password flow to set your first password." }, 403);
    const body = await readJson(request);
    const currentPassword = String(body?.current_password || "");
    const newPassword = String(body?.password || "");
    if (!currentPassword || currentPassword.length > 128) return json({ error: "Enter your current password." }, 400);
    if (newPassword.length < 12 || newPassword.length > 128) return json({ error: "Choose a password between 12 and 128 characters." }, 400);
    if (await passwordHash(currentPassword, account.password_salt) !== account.password_hash) return json({ error: "Your current password is incorrect." }, 401);
    const salt = b64url(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await passwordHash(newPassword, salt);
    await env.DB.prepare("UPDATE accounts SET password_hash=?, password_salt=?, updated_at=? WHERE id=?")
      .bind(hash, salt, new Date().toISOString(), account.id).run();
    return json({ ok: true });
  }

  if (path === "/api/admin/user-management" && request.method === "POST") {
    const admin = await currentAccount(request, env);
    if (!admin || admin.role !== "owner") return json({ error: "Administrator access required." }, 403);
    const body = await readJson(request);
    const accountId = String(body?.account_id || "");
    const action = String(body?.action || "");
    const target = await env.DB.prepare("SELECT * FROM accounts WHERE id=?").bind(accountId).first();
    if (!target) return json({ error: "Account not found." }, 404);
    if (target.role === "owner" || target.id === admin.id) return json({ error: "The owner account is protected from user-management actions." }, 403);
    const now = new Date().toISOString();
    if (action === "username") {
      const username = String(body?.username || "").trim().toLowerCase();
      if (!USERNAME_RE.test(username)) return json({ error: "Use 3–24 lowercase letters, numbers or underscores." }, 400);
      if (await env.DB.prepare("SELECT username FROM blocked_usernames WHERE username=? COLLATE NOCASE").bind(username).first()) return json({ error: "That username is not allowed." }, 400);
      try { await env.DB.prepare("UPDATE accounts SET username=?, updated_at=? WHERE id=?").bind(username, now, accountId).run(); }
      catch { return json({ error: "That username is already taken." }, 409); }
    } else if (action === "badges") {
      let profile = {};
      try { profile = JSON.parse(target.profile_json || "{}"); } catch {}
      const incoming = body?.badges && typeof body.badges === "object" ? body.badges : {};
      for (const field of ["show_verified_badge", "show_hellokitty_badge"]) if (Object.hasOwn(incoming, field)) profile[field] = !!incoming[field];
      profile.show_owner_badge = false;
      profile.updated_at = now;
      await env.DB.prepare("UPDATE accounts SET profile_json=?, updated_at=? WHERE id=?").bind(JSON.stringify(profile), now, accountId).run();
    } else if (action === "suspend" || action === "restore") {
      if (target.claim_status !== "claimed") return json({ error: "Only claimed accounts can be banned or unbanned." }, 409);
      await env.DB.prepare("UPDATE accounts SET status=?, updated_at=? WHERE id=?").bind(action === "suspend" ? "suspended" : "active", now, accountId).run();
      if (action === "suspend") await env.DB.prepare("DELETE FROM account_sessions WHERE account_id=?").bind(accountId).run();
    } else if (action === "delete") {
      await env.DB.prepare("DELETE FROM account_sessions WHERE account_id=?").bind(accountId).run();
      await env.DB.prepare("DELETE FROM account_invitations WHERE account_id=?").bind(accountId).run();
      await env.DB.prepare("DELETE FROM accounts WHERE id=?").bind(accountId).run();
      return json({ ok: true, deleted: true });
    } else return json({ error: "Unknown user-management action." }, 400);
    const updated = await env.DB.prepare("SELECT * FROM accounts WHERE id=?").bind(accountId).first();
    return json({ account: publicAccount(updated) });
  }

  if (path === "/api/admin/overview" && request.method === "GET") {
    try {
      const admin = await currentAccount(request, env);
      if (!admin || admin.role !== "owner") return json({ error: "Administrator access required." }, 403);
      const result = await env.DB.prepare("SELECT * FROM accounts ORDER BY created_at DESC").all();
      const accounts = (result.results || []).map(publicAccount);
      const notes = await env.DB.prepare("SELECT account_id,note,updated_at FROM account_admin_notes").all();
      const noteMap = Object.fromEntries((notes.results || []).map(row => [row.account_id, row.note]));
      for (const account of accounts) account.admin_note = noteMap[account.id] || "";
      return json({
        stats: {
          users: accounts.length,
          active: accounts.filter(account => account.status === "claimed").length,
          profiles: accounts.filter(account => account.status === "claimed").length
        },
        accounts
      });
    } catch (error) {
      console.error("Admin overview failed:", error?.stack || error);
      return json({ error: "The admin overview couldn't load. Check the Worker database binding and account table." }, 500);
    }
  }


  if (path === "/api/media" && request.method === "POST") {
    const account = await currentAccount(request, env);
    if (!account) return json({ error: "Please log in again." }, 401);
    const form = await request.formData();
    const file = form.get("file");
    const kind = String(form.get("kind") || "");
    if (!["avatar","banner","note_media","avatar_frame"].includes(kind) || !(file instanceof File)) return json({ error: "Choose a valid profile image." }, 400);
    if (!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type) || file.size < 1 || file.size > 5 * 1024 * 1024) return json({ error: "Use a JPG, PNG, WebP or GIF image up to 5 MB." }, 400);
    if (!env.PROFILE_MEDIA) return json({ error: "Profile image storage is not configured yet." }, 503);
    const extension = ({ "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp", "image/gif":"gif" })[file.type];
    const key = account.id + "/" + kind + "-" + crypto.randomUUID() + "." + extension;
    await env.PROFILE_MEDIA.put(key, file.stream(), { httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" } });
    return json({ url: new URL("/media/" + key, request.url).toString() }, 201);
  }

  if (path.startsWith("/media/") && request.method === "GET") {
    if (!env.PROFILE_MEDIA) return new Response("Media storage unavailable.", { status: 503 });
    const key = path.slice("/media/".length);
    if (!/^[a-f0-9-]{36}\/(avatar|banner|note_media|avatar_frame)-[a-f0-9-]{36}\.(jpg|png|webp|gif)$/i.test(key)) return new Response("Not found.", { status: 404 });
    const object = await env.PROFILE_MEDIA.get(key);
    if (!object) return new Response("Not found.", { status: 404 });
    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
    headers.set("cache-control", "public, max-age=31536000, immutable");
    headers.set("x-content-type-options", "nosniff");
    Object.entries(corsHeaders(request.headers.get("Origin") || FRONTEND_ORIGIN)).forEach(([name, value]) => headers.set(name, value));
    return new Response(object.body, { headers });
  }

  if (path === "/api/auth/bootstrap" && request.method === "POST") {
    if (!env.BOOTSTRAP_SECRET) return json({ error: "Account setup is not configured. Add the BOOTSTRAP_SECRET Worker secret first." }, 503);
    if (request.headers.get("Authorization") !== "Bearer " + env.BOOTSTRAP_SECRET) return json({ error: "Not authorised." }, 403);
    const count = await env.DB.prepare("SELECT COUNT(*) AS count FROM accounts").first();
    if (Number(count?.count || 0) !== 0) return json({ error: "Initial setup has already been completed." }, 409);
    const body = await readJson(request);
    const username = String(body?.username || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const displayName = String(body?.display_name || username).trim().slice(0, 80);
    if (!USERNAME_RE.test(username) || !displayName || password.length < 12 || password.length > 128) {
      return json({ error: "Use a 1–24 character username (letters, numbers, underscores), a display name, and a password of 12–128 characters." }, 400);
    }
    const salt = b64url(crypto.getRandomValues(new Uint8Array(16)));
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO accounts (id, username, display_name, password_hash, password_salt, role, profile_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'owner', ?, ?, ?)")
      .bind(id, username, displayName, await passwordHash(password, salt), salt, JSON.stringify({ ...PROFILE_DEFAULTS, display_name: displayName }), now, now).run();
    const token = await createSession({ id }, env);
    return json({ account: { id, username, display_name: displayName, role: "owner" } }, 201, { "set-cookie": sessionCookie(token) });
  }

  if (path === "/api/auth/login" && request.method === "POST") {
    const body = await readJson(request);
    if (!body) return json({ error: "Send a valid JSON body." }, 400);
    const username = String(body.username || "").trim().replace(/^@/, "").toLowerCase();
    const password = String(body.password || "");
    if (!username || !password || password.length > 128) return json({ error: "Enter your username and password." }, 400);
    const account = await env.DB.prepare("SELECT * FROM accounts WHERE username=? COLLATE NOCASE").bind(username).first();
    if (account?.status === "suspended") {
      return json({ error: "This account has been banned.", code: "ACCOUNT_BANNED" }, 403);
    }
    if (!account || await passwordHash(password, account.password_salt) !== account.password_hash) {
      return json({ error: "Incorrect username or password." }, 401);
    }
    if (account.status !== "active") return json({ error: "Incorrect username or password." }, 401);
    if (account.claim_status !== "claimed") {
      await env.DB.prepare("UPDATE accounts SET claim_status='claimed' WHERE id=? AND claim_status='unclaimed'").bind(account.id).run();
    }
    const token = await createSession(account, env);
    const signedInAccount = await env.DB.prepare("SELECT * FROM accounts WHERE id=?").bind(account.id).first();
    return json({ account: publicAccount(signedInAccount) }, 200, { "set-cookie": sessionCookie(token) });
  }

  if (path === "/api/auth/logout" && request.method === "POST") {
    const token = cookieValue(request, "hrt_session");
    if (token) await env.DB.prepare("DELETE FROM account_sessions WHERE token_hash=?").bind(await digest(token)).run();
    return json({ ok: true }, 200, { "set-cookie": clearSessionCookie() });
  }

  if (path === "/api/auth/me" && request.method === "GET") {
    const account = await currentAccount(request, env);
    return account ? json({ account: publicAccount(account) }) : json({ account: null }, 401);
  }

  if (path === "/api/profile" && request.method === "GET") {
    const username = (new URL(request.url).searchParams.get("username") || "").toLowerCase();
    if (!USERNAME_RE.test(username)) return json({ error: "Invalid username." }, 400);
    const account = await env.DB.prepare("SELECT * FROM accounts WHERE username=? COLLATE NOCASE").bind(username).first();
    if (!account) return json({ error: "Profile not found." }, 404);
    if (account.status === "suspended") return json({ error: "This user has been banned.", code: "ACCOUNT_BANNED", username: account.username }, 403);
    if (account.status !== "active") return json({ error: "Profile not found." }, 404);
    return json({ profile: publicAccount(account) });
  }

  if (path === "/api/profile" && request.method === "PATCH") {
    if (!sameOrigin(request)) return json({ error: "Invalid request origin." }, 403);
    const account = await currentAccount(request, env);
    if (!account) return json({ error: "Please log in again." }, 401);
    const body = await readJson(request);
    if (!body || typeof body.profile !== "object" || Array.isArray(body.profile)) return json({ error: "Invalid profile data." }, 400);
    const incoming = body.profile;
    const allowed = ["display_name","bio","note","note_color","note_style","note_media","banner_fade","avatar","banner","avatar_frame","pronouns","location","occupation","layout","meta_style","avatar_shape","show_owner_badge","show_verified_badge","show_hellokitty_badge","socials","pills"];
    const previous = publicAccount(account).profile;
    const next = { ...previous };
    for (const field of allowed) if (Object.hasOwn(incoming, field)) next[field] = incoming[field];
    if (typeof next.display_name !== "string" || !next.display_name.trim() || next.display_name.length > 80) return json({ error: "Display name must be 1–80 characters." }, 400);
    for (const field of ["bio","note","pronouns","location","occupation","socials","pills"]) {
      if (typeof next[field] !== "string" || next[field].length > (field === "bio" ? 1200 : field === "socials" || field === "pills" ? 4000 : 500)) return json({ error: "One or more profile fields are invalid." }, 400);
    }
    next.updated_at = new Date().toISOString();
    await env.DB.prepare("UPDATE accounts SET display_name=?, profile_json=?, updated_at=? WHERE id=?")
      .bind(next.display_name.trim(), JSON.stringify(next), next.updated_at, account.id).run();
    const refreshed = await env.DB.prepare("SELECT * FROM accounts WHERE id=?").bind(account.id).first();
    return json({ account: publicAccount(refreshed) });
  }

  if (path.startsWith("/api/")) return json({ error: "Not found." }, 404);
  return null;
}


function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...corsHeaders(), ...headers }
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
  const page = "/index.html";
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

      if ((path.startsWith("/api/") || path.startsWith("/media/")) && request.method === "OPTIONS") {
        if (!sameOrigin(request)) return json({ error: "Invalid request origin." }, 403);
        return new Response(null, { status: 204, headers: corsHeaders(request.headers.get("Origin") || FRONTEND_ORIGIN) });
      }

      if (path.startsWith("/api/") && path !== "/api/site-status" && !["/api/auth/login","/api/auth/bootstrap","/api/auth/logout","/api/auth/me","/api/auth/password/change"].includes(path)) {
        const maintenance = await env.DB.prepare("SELECT value FROM site_settings WHERE key='maintenance_mode'").first();
        if (maintenance?.value === "1") {
          const viewer = await currentAccount(request, env);
          if (!viewer || viewer.role !== "owner") return json({ error: "hrt is currently under maintenance.", code: "MAINTENANCE_MODE" }, 503);
        }
      }

      if (path.startsWith("/api/auth/") || path.startsWith("/api/admin/") || path.startsWith("/api/invitations/") || path === "/api/profile" || path === "/api/media" || path === "/api/site-status" || path.startsWith("/api/minesweeper/") || path.startsWith("/media/")) {
        const passwordChangeAllowed = ["/api/auth/login", "/api/auth/bootstrap", "/api/auth/logout", "/api/auth/me", "/api/auth/password/change", "/api/invitations/validate", "/api/invitations/claim"].includes(path);
        // Public profile reads do not need an authenticated-session lookup.
        if (path.startsWith("/api/") && !passwordChangeAllowed && !(path === "/api/profile" && request.method === "GET")) {
          const signedIn = await currentAccount(request, env);
          if (signedIn?.must_change_password) return json({ error: "Change your temporary password before continuing.", code: "password_change_required" }, 403);
        }
        if (request.method !== "GET" && !sameOrigin(request)) return json({ error: "Invalid request origin." }, 403);
        const accountResponse = await handleAccountApi(request, env, path);
        if (accountResponse) {
          const headers = new Headers(accountResponse.headers);
          Object.entries(corsHeaders(request.headers.get("Origin") || FRONTEND_ORIGIN)).forEach(([name, value]) => headers.set(name, value));
          return new Response(accountResponse.body, { status: accountResponse.status, statusText: accountResponse.statusText, headers });
        }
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
        return json({ slug, url: url.origin + "/stream/" + slug, custom: customSlug }, 201);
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

      // Serve the original standalone converter page explicitly. This prevents the
      // React SPA fallback from taking over /convert and /convert/.
      if (request.method === "GET" && (path === "/convert" || path === "/convert/")) {
        const maintenance = await env.DB.prepare("SELECT value FROM site_settings WHERE key='maintenance_mode'").first();
        if (maintenance?.value === "1") {
          const viewer = await currentAccount(request, env);
          if (!viewer || viewer.role !== "owner") return asset(request, env, "/index.html");
        }
        return asset(request, env, "/convert/index.html");
      }

      const response = await env.ASSETS.fetch(request);
      if (response.status !== 404) return response;
      if (request.method === "GET" && request.headers.get("accept")?.includes("text/html")) {
        return asset(request, env, "/index.html");
      }
      return errorPage(request, env, 404);
    } catch (error) {
      console.error("hrt Worker request failed:", error?.stack || error);
      const cors = corsHeaders(request.headers.get("Origin") || FRONTEND_ORIGIN);
      try {
        const response = await errorPage(request, env, 500);
        const headers = new Headers(response.headers);
        Object.entries(cors).forEach(([name, value]) => headers.set(name, value));
        return new Response(response.body, { status: 500, headers });
      } catch {
        return new Response("hrt is having a little trouble right now. Please try again shortly.", {
          status: 500,
          headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", ...cors }
        });
      }
    }
  }
};
