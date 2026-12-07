(() => {
  const $ = (id) => document.getElementById(id);
  const PROFILE_KEY = "hrt_profile_heartgallerie";
  const SESSION_KEY = "hrt_profile_session";
  const DB_NAME = "hrt-profile-local";
  const STORE = "images";
  const LOGIN_USERNAME = "heartgallerie";
  const LOGIN_PASSWORD = "admin123"; // Testing only: this is visible to anyone who views the site source.
  const FIELDS = ["display_name","bio","note","note_color","note_media","status","avatar","banner","avatar_frame","pronouns","location","occupation","layout","socials","pills"];
  const defaults = {
    display_name: "heartgallerie", bio: "a little corner of the internet ♡", note: "",
    note_color: "#ffffff", note_media: "", status: "online", avatar: "", banner: "",
    avatar_frame: "", pronouns: "", location: "", occupation: "", layout: "classic",
    socials: "", pills: "", updated_at: ""
  };
  const parseLines = (value) => String(value || "").split("\n").map(line => line.trim()).filter(Boolean).map(line => {
    const split = line.indexOf("|");
    return split < 0 ? null : [line.slice(0, split).trim(), line.slice(split + 1).trim()];
  }).filter(item => item && item[0] && item[1]);
  const safeUrl = (value) => {
    try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : ""; } catch { return ""; }
  };
  const loadProfile = () => {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}") }; }
    catch { return { ...defaults }; }
  };
  const saveProfile = (profile) => localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  const openImageDb = () => new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const imageRequest = async (mode, key, value) => {
    const db = await openImageDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const request = mode === "readonly" ? store.get(key) : value === null ? store.delete(key) : store.put(value, key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      tx.oncomplete = () => db.close();
      tx.onerror = () => reject(tx.error);
    });
  };
  const imageUrl = async (key) => {
    if (!key) return "";
    const blob = await imageRequest("readonly", key);
    return blob ? URL.createObjectURL(blob) : "";
  };
  const isLoggedIn = () => localStorage.getItem(SESSION_KEY) === "true";

  async function initProfile() {
    const loading = $("profile-loading");
    try {
      const p = loadProfile();
      $("public-profile").classList.add("layout-" + (["classic","wide","minimal"].includes(p.layout) ? p.layout : "classic"));
      $("public-name").textContent = p.display_name || "heartgallerie";
      $("public-bio").textContent = p.bio || "";
      $("public-pronouns").textContent = p.pronouns || "";
      $("public-avatar").textContent = (p.display_name || "h").trim().slice(0, 1).toUpperCase();
      const avatar = await imageUrl(p.avatar);
      const banner = await imageUrl(p.banner);
      const frame = await imageUrl(p.avatar_frame);
      const noteMedia = await imageUrl(p.note_media);
      if (avatar) { $("public-avatar").style.backgroundImage = "url('" + avatar + "')"; $("public-avatar").classList.add("has-image"); }
      if (banner) $("public-banner").style.backgroundImage = "url('" + banner + "')";
      $("public-note").hidden = !p.note;
      $("public-note").textContent = p.note || "";
      $("public-note").style.backgroundColor = p.note_color || "#fff";
      const status = $("public-presence");
      status.className = "public-presence " + (p.status || "offline");
      status.title = (p.status || "offline").charAt(0).toUpperCase() + (p.status || "offline").slice(1);
      if (frame) { $("public-avatar-frame").src = frame; $("public-avatar-frame").hidden = false; }
      $("public-meta").textContent = [p.occupation, p.location].filter(Boolean).join(" · ");
      if (noteMedia) { $("public-note-media").src = noteMedia; $("public-note-media-wrap").hidden = false; }
      const pills = parseLines(p.pills);
      if (pills.length) {
        $("public-pills-section").hidden = false;
        $("public-pills").replaceChildren(...pills.map(([label, value]) => {
          const item = document.createElement("div"); item.className = "public-pill";
          const strong = document.createElement("strong"); strong.textContent = label;
          const span = document.createElement("span"); span.textContent = value;
          item.append(strong, span); return item;
        }));
      }
      const socials = parseLines(p.socials).map(([label, value]) => [label, safeUrl(value)]).filter(([, href]) => href);
      if (socials.length) {
        $("public-socials-section").hidden = false;
        $("public-socials").replaceChildren(...socials.map(([label, href]) => {
          const link = document.createElement("a"); link.className = "public-social-link"; link.href = href; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = label + " ↗"; return link;
        }));
      }
      if (isLoggedIn()) {
        $("profile-edit-link").hidden = false;
        $("login-link").textContent = "account";
        $("login-link").href = "/settings/profile";
      }
      if (p.updated_at) $("profile-updated").textContent = "last updated " + new Date(p.updated_at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
      loading.hidden = true; $("public-profile").hidden = false;
    } catch (error) {
      loading.hidden = true; $("profile-error").hidden = false;
      $("profile-error").textContent = error.message || "Couldn't load this profile.";
    }
  }

  function initLogin() {
    const form = $("login-form");
    const passwordInput = $("login-password");
    const passwordToggle = $("toggle-password");
    passwordToggle.addEventListener("click", () => {
      const reveal = passwordInput.type === "password";
      passwordInput.type = reveal ? "text" : "password";
      passwordToggle.textContent = reveal ? "hide" : "show";
      passwordToggle.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
      passwordToggle.setAttribute("aria-pressed", String(reveal));
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const button = form.querySelector("button[type=submit]");
      const message = $("login-message");
      button.disabled = true; message.textContent = "checking…"; message.className = "form-message";
      const username = $("login-username").value.trim().replace(/^@/, "");
      const password = $("login-password").value;
      if (username === LOGIN_USERNAME && password === LOGIN_PASSWORD) {
        localStorage.setItem(SESSION_KEY, "true");
        const next = new URLSearchParams(location.search).get("next");
        location.href = next && next.startsWith("/") && !next.startsWith("//") ? next : "/settings/profile";
      } else {
        message.textContent = "Incorrect username or password."; message.classList.add("is-error"); button.disabled = false;
      }
    });
  }

  async function initSettings() {
    const loading = $("settings-loading");
    const form = $("profile-form");
    if (!isLoggedIn()) { location.replace("/login?next=/settings/profile"); return; }
    const profile = loadProfile();
    for (const field of FIELDS) {
      if (form.elements[field]) form.elements[field].value = profile[field] || (field === "note_color" ? "#ffffff" : "");
    }
    const setPreview = async (id, key) => {
      const img = $(id);
      const src = await imageUrl(key);
      if (src) { img.src = src; img.hidden = false; } else { img.removeAttribute("src"); img.hidden = true; }
    };
    await setPreview("avatar-preview", profile.avatar);
    await setPreview("banner-preview", profile.banner);
    loading.hidden = true; form.hidden = false;

    const uploadInputs = [
      ["avatar-file", "avatar", "avatar-preview"],
      ["banner-file", "banner", "banner-preview"],
      ["frame-file", "avatar_frame", null],
      ["note-media-file", "note_media", null]
    ];
    uploadInputs.forEach(([inputId, field, previewId]) => {
      $(inputId).addEventListener("change", async () => {
        const file = $(inputId).files && $(inputId).files[0];
        if (!file) return;
        const message = $("save-message");
        if (!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)) {
          message.textContent = "Use a JPG, PNG, WebP or GIF image."; message.className = "form-message is-error"; $(inputId).value = ""; return;
        }
        if (file.size > 5 * 1024 * 1024) {
          message.textContent = "That image is larger than 5 MB."; message.className = "form-message is-error"; $(inputId).value = ""; return;
        }
        if (previewId) { const preview = $(previewId); preview.src = URL.createObjectURL(file); preview.hidden = false; }
      });
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = form.querySelector("button[type=submit]");
      const message = $("save-message");
      button.disabled = true; message.textContent = "saving your profile…"; message.className = "form-message";
      try {
        const next = loadProfile();
        for (const field of FIELDS) {
          if (["avatar","banner","avatar_frame","note_media"].includes(field)) continue;
          next[field] = form.elements[field].value.trim();
        }
        for (const [inputId, field] of uploadInputs) {
          const file = $(inputId).files && $(inputId).files[0];
          if (file) {
            message.textContent = "saving " + field.replace("_", " ") + "…";
            await imageRequest("readwrite", field, file);
            next[field] = field;
          }
        }
        next.updated_at = new Date().toISOString();
        saveProfile(next);
        message.textContent = "saved! your profile is up to date in this browser."; message.classList.add("is-success");
        uploadInputs.forEach(([inputId]) => { $(inputId).value = ""; });
      } catch (error) {
        message.textContent = error.message || "Couldn't save to browser storage."; message.classList.add("is-error");
      } finally { button.disabled = false; }
    });

    $("logout-button").addEventListener("click", () => {
      localStorage.removeItem(SESSION_KEY);
      location.href = "/@heartgallerie";
    });
  }

  const page = document.body.dataset.page;
  if (page === "profile") initProfile();
  if (page === "login") initLogin();
  if (page === "settings") initSettings();
})();