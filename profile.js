(() => {
  const $ = (id) => document.getElementById(id);
  const api = async (path, options = {}) => {
    const response = await fetch(path, { credentials: "same-origin", ...options, headers: { ...(options.body instanceof FormData ? {} : { "content-type": "application/json" }), ...(options.headers || {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
    return data;
  };
  const parseLines = (value) => String(value || "").split("\n").map(line => line.trim()).filter(Boolean).map(line => {
    const split = line.indexOf("|");
    return split < 0 ? null : [line.slice(0, split).trim(), line.slice(split + 1).trim()];
  }).filter(item => item && item[0] && item[1]);
  const safeUrl = (value) => {
    try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : ""; } catch { return ""; }
  };

  async function initProfile() {
    const loading = $("profile-loading");
    try {
      const [{ profile }, session] = await Promise.all([api("/api/profile/heartgallerie"), api("/api/session")]);
      const p = profile;
      $("public-profile").classList.add("layout-" + (["classic","wide","minimal"].includes(p.layout) ? p.layout : "classic"));
      $("public-name").textContent = p.display_name || "heartgallerie";
      $("public-bio").textContent = p.bio || "";
      $("public-pronouns").textContent = p.pronouns || "";
      $("public-avatar").textContent = (p.display_name || "h").trim().slice(0, 1).toUpperCase();
      if (p.avatar) { $("public-avatar").style.backgroundImage = "url('" + p.avatar.replace(/'/g, "%27") + "')"; $("public-avatar").classList.add("has-image"); }
      if (p.banner) $("public-banner").style.backgroundImage = "url('" + p.banner.replace(/'/g, "%27") + "')";
      $("public-note").hidden = !p.note;
      $("public-note").textContent = p.note || "";
      $("public-note").style.backgroundColor = p.note_color || "#fff";
      const status = $("public-presence");
      status.className = "public-presence " + (p.status || "offline");
      status.title = (p.status || "offline").charAt(0).toUpperCase() + (p.status || "offline").slice(1);
      if (p.avatar_frame) { $("public-avatar-frame").src = p.avatar_frame; $("public-avatar-frame").hidden = false; }
      const meta = [p.occupation, p.location].filter(Boolean);
      $("public-meta").textContent = meta.join(" · ");
      if (p.note_media) {
        $("public-note-media").src = p.note_media;
        $("public-note-media-wrap").hidden = false;
      }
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
      const socials = parseLines(p.socials);
      const validSocials = socials.map(([label, value]) => [label, safeUrl(value)]).filter(([, href]) => href);
      if (validSocials.length) {
        $("public-socials-section").hidden = false;
        $("public-socials").replaceChildren(...validSocials.map(([label, href]) => {
          const link = document.createElement("a"); link.className = "public-social-link"; link.href = href; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = label + " ↗"; return link;
        }));
      }
      if (session.authenticated) {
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

  async function initLogin() {
    const form = $("login-form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = form.querySelector("button[type=submit]");
      const message = $("login-message");
      button.disabled = true; message.textContent = "signing in…"; message.className = "form-message";
      try {
        await api("/api/login", { method: "POST", body: JSON.stringify({ username: $("login-username").value, password: $("login-password").value }) });
        const next = new URLSearchParams(location.search).get("next");
        location.href = next && next.startsWith("/") && !next.startsWith("//") ? next : "/settings/profile";
      } catch (error) {
        message.textContent = error.message; message.classList.add("is-error"); button.disabled = false;
      }
    });
  }

  async function initSettings() {
    const loading = $("settings-loading");
    const form = $("profile-form");
    try {
      const session = await api("/api/session");
      if (!session.authenticated) { location.replace("/login?next=/settings/profile"); return; }
      const { profile } = await api("/api/profile/heartgallerie");
      for (const field of ["display_name","bio","note","note_color","note_media","status","avatar","banner","avatar_frame","pronouns","location","occupation","layout","socials","pills"]) {
        if (form.elements[field]) form.elements[field].value = profile[field] || (field === "note_color" ? "#ffffff" : "");
      }
      setPreview("avatar-preview", profile.avatar);
      setPreview("banner-preview", profile.banner);
      loading.hidden = true; form.hidden = false;
    } catch (error) {
      loading.textContent = error.message;
    }

    const uploadInputs = [
      ["avatar-file", "avatar", "avatar-preview", "avatar"],
      ["banner-file", "banner", "banner-preview", "banner"],
      ["frame-file", "avatar_frame", null, "avatar_frame"],
      ["note-media-file", "note_media", null, "note_media"]
    ];
    function setPreview(id, src) {
      if (!id) return;
      const img = $(id);
      if (src) { img.src = src; img.hidden = false; } else { img.removeAttribute("src"); img.hidden = true; }
    }
    uploadInputs.forEach(([inputId, field, previewId]) => {
      const input = $(inputId);
      input.addEventListener("change", () => {
        const file = input.files && input.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { $("save-message").textContent = "That image is larger than 5 MB."; $("save-message").classList.add("is-error"); input.value = ""; return; }
        if (previewId) setPreview(previewId, URL.createObjectURL(file));
      });
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = form.querySelector("button[type=submit]");
      const message = $("save-message");
      button.disabled = true; message.textContent = "saving your profile…"; message.className = "form-message";
      try {
        for (const [inputId, field] of uploadInputs) {
          const input = $(inputId);
          const file = input.files && input.files[0];
          if (!file) continue;
          message.textContent = "uploading " + field.replace("_", " ") + "…";
          const response = await fetch("/api/profile-media?kind=" + encodeURIComponent(field), {
            method: "POST", credentials: "same-origin", headers: { "content-type": file.type }, body: file
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || "Image upload failed.");
          form.elements[field].value = result.url;
          if (field === "avatar") setPreview("avatar-preview", result.url);
          if (field === "banner") setPreview("banner-preview", result.url);
        }
        const payload = {};
        for (const field of ["display_name","bio","note","note_color","note_media","status","avatar","banner","avatar_frame","pronouns","location","occupation","layout","socials","pills"]) payload[field] = form.elements[field].value.trim();
        await api("/api/profile/heartgallerie", { method: "PATCH", body: JSON.stringify(payload) });
        message.textContent = "saved! your profile is up to date."; message.classList.add("is-success");
        uploadInputs.forEach(([inputId]) => { $(inputId).value = ""; });
      } catch (error) {
        message.textContent = error.message; message.classList.add("is-error");
      } finally { button.disabled = false; }
    });

    $("logout-button").addEventListener("click", async () => {
      try { await api("/api/logout", { method: "POST", body: "{}" }); } finally { location.href = "/@heartgallerie"; }
    });
  }

  const page = document.body.dataset.page;
  if (page === "profile") initProfile();
  if (page === "login") initLogin();
  if (page === "settings") initSettings();
})();