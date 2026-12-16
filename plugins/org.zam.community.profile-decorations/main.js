// src/profile-decorations/decorations.ts
var ACCOUNT_DATA_KEY = "org.zam.community.profile-decorations";
var PROFILE_FIELD_KEY = "org.zam.community.decorations";
var STORAGE_KEY = "decorations";
var MAX_FILE_BYTES = 8 * 1024 * 1024;
var STOCK_SVG_HEAD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" width="512" height="512">';
var STOCK_DECORATIONS = [
  {
    id: "santa-hat",
    name: "Santa hat",
    svg: STOCK_SVG_HEAD + `
<path d="M66 64 C66 30 104 6 154 10 C192 14 218 38 224 70 L210 72 C204 52 192 40 178 38 C186 48 192 58 194 64 Z" fill="#e53935" stroke="#7f1414" stroke-width="5" stroke-linejoin="round"/>
<path d="M88 40 C100 24 122 16 146 16" fill="none" stroke="#ff8a80" stroke-width="6" stroke-linecap="round"/>
<path d="M178 38 C190 30 206 42 212 58" fill="none" stroke="#b71c1c" stroke-width="4" stroke-linecap="round" opacity="0.6"/>
<path d="M58 60 Q130 48 202 60 Q208 70 202 80 Q130 68 58 80 Q52 70 58 60 Z" fill="#ffffff" stroke="#b0bec5" stroke-width="4" stroke-linejoin="round"/>
<path d="M72 72 Q100 64 130 64" fill="none" stroke="#eceff1" stroke-width="5" stroke-linecap="round"/>
<circle cx="218" cy="76" r="14" fill="#ffffff" stroke="#b0bec5" stroke-width="4"/>
<circle cx="214" cy="72" r="4" fill="#eceff1"/>
</svg>`
  },
  {
    id: "birthday-hat",
    name: "Birthday hat",
    // A PNG rather than an SVG; rev 2 replaced the first, hand-drawn hat; rev 3 made it bigger, on the top left.
    rev: 3,
    png: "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"
  },
  {
    id: "fedora",
    name: "Fedora",
    svg: STOCK_SVG_HEAD + `
<ellipse cx="130" cy="66" rx="90" ry="5" fill="#5d4037" stroke="#2e1d17" stroke-width="5"/>
<path d="M90 66 C86 42 90 22 104 16 Q117 24 130 19 Q143 24 156 16 C170 22 174 42 170 66 Z" fill="#6d4c41" stroke="#2e1d17" stroke-width="5" stroke-linejoin="round"/>
<path d="M89 50 Q130 58 171 50 L170 64 Q130 72 90 64 Z" fill="#161616" stroke="#000000" stroke-width="3" stroke-linejoin="round"/>
<path d="M104 26 Q98 38 102 48" fill="none" stroke="#bcaaa4" stroke-width="4" stroke-linecap="round" opacity="0.7"/>
</svg>`
  },
  {
    id: "crown",
    name: "Crown",
    svg: STOCK_SVG_HEAD + `
<path d="M82 64 L76 24 L104 44 L130 10 L156 44 L184 24 L178 64 Z" fill="#ffc107" stroke="#b8860b" stroke-width="5" stroke-linejoin="round"/>
<rect x="82" y="54" width="96" height="14" rx="4" fill="#ffb300" stroke="#b8860b" stroke-width="4"/>
<circle cx="76" cy="22" r="6" fill="#ffffff" stroke="#b8860b" stroke-width="3"/>
<circle cx="130" cy="8" r="6" fill="#ffffff" stroke="#b8860b" stroke-width="3"/>
<circle cx="184" cy="22" r="6" fill="#ffffff" stroke="#b8860b" stroke-width="3"/>
<circle cx="100" cy="61" r="5" fill="#42a5f5" stroke="#1565c0" stroke-width="2"/>
<circle cx="130" cy="61" r="5" fill="#e53935" stroke="#7f0000" stroke-width="2"/>
<circle cx="160" cy="61" r="5" fill="#43a047" stroke="#1b5e20" stroke-width="2"/>
<path d="M96 36 L110 33" stroke="#fff8e1" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
</svg>`
  },
  {
    id: "cat-ears",
    name: "Cat ears",
    svg: STOCK_SVG_HEAD + `
<path d="M50 84 L30 14 L104 40 Q72 52 50 84 Z" fill="#8d6e63" stroke="#3e2723" stroke-width="5" stroke-linejoin="round"/>
<path d="M210 84 L230 14 L156 40 Q188 52 210 84 Z" fill="#8d6e63" stroke="#3e2723" stroke-width="5" stroke-linejoin="round"/>
<path d="M56 66 L44 30 L86 44 Q66 52 56 66 Z" fill="#f48fb1" stroke="#ad1457" stroke-width="3" stroke-linejoin="round"/>
<path d="M204 66 L216 30 L174 44 Q194 52 204 66 Z" fill="#f48fb1" stroke="#ad1457" stroke-width="3" stroke-linejoin="round"/>
</svg>`
  }
];
var SLOTS = [
  "avatarDecoration",
  "profileEffect",
  "frameTop",
  "frameBottom",
  "nameplate"
];
var IMAGE_MIMES = /* @__PURE__ */ new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp"
  // Browsers report animated PNG/WebP under the still-image MIME types, so
  // no extra entries are needed for the APNG test assets.
]);
var VIDEO_MIMES = /* @__PURE__ */ new Set(["video/webm"]);
var SLOT_LABELS = {
  avatarDecoration: "Avatar decoration",
  profileEffect: "Profile effect",
  frameTop: "Profile frame (top)",
  frameBottom: "Profile frame (bottom)",
  nameplate: "Nameplate"
};
var SLOT_HINTS = {
  avatarDecoration: "Overlays your avatar in member lists, timelines, and profiles. Square transparent PNG, GIF, or WebP.",
  profileEffect: "Animated overlay across your profile card. Transparent PNG, GIF, or WebP.",
  frameTop: "Art above your profile card, like Discord's frog pond frames.",
  frameBottom: "Art below your profile card.",
  nameplate: "Background for your rows in member lists and DMs. Image or looping WebM."
};
function slotLabel(slot) {
  return SLOT_LABELS[slot];
}
function slotHint(slot) {
  return SLOT_HINTS[slot];
}
function slotAccept(slot) {
  const images = "image/png,image/jpeg,image/gif,image/webp";
  return slot === "nameplate" ? `${images},video/webm` : images;
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isMxcUrl(value) {
  return typeof value === "string" && parseMxc(value) !== null;
}
function parseMxc(value) {
  if (!value.startsWith("mxc://")) return null;
  const rest = value.slice("mxc://".length);
  if (!rest || rest.includes("?") || rest.includes("#")) return null;
  const slash = rest.indexOf("/");
  if (slash <= 0 || slash === rest.length - 1) return null;
  const serverName = rest.slice(0, slash);
  const mediaId = rest.slice(slash + 1);
  if (!serverName || !mediaId) return null;
  if (mediaId.includes("/") || mediaId === "." || mediaId === ".." || serverName.includes("/")) {
    return null;
  }
  return { serverName, mediaId };
}
function mxcToHttpUrl(baseUrl, mxc, width = 0, height, method = "crop") {
  let base;
  try {
    base = new URL(baseUrl);
  } catch {
    return null;
  }
  if (base.protocol !== "http:" && base.protocol !== "https:") return null;
  const parsed = parseMxc(mxc);
  if (!parsed) return null;
  const server = encodeURIComponent(parsed.serverName);
  const media = encodeURIComponent(parsed.mediaId);
  const origin = `${base.protocol}//${base.host}`;
  if (width > 0) {
    const h3 = height ?? width;
    return `${origin}/_matrix/client/v1/media/thumbnail/${server}/${media}?width=${width}&height=${h3}&method=${method}&animated=true`;
  }
  return `${origin}/_matrix/client/v1/media/download/${server}/${media}`;
}
function fileProblem(slot, mime, size) {
  const allowed = slot === "nameplate" ? /* @__PURE__ */ new Set([...IMAGE_MIMES, ...VIDEO_MIMES]) : IMAGE_MIMES;
  if (!allowed.has(mime.toLowerCase())) {
    return slot === "nameplate" ? "Use a PNG, JPEG, GIF, WebP, or WebM file." : "Use a PNG, JPEG, GIF, or WebP file.";
  }
  if (!Number.isFinite(size) || size <= 0) return "That file looks empty.";
  if (size > MAX_FILE_BYTES)
    return `Files must be under ${MAX_FILE_BYTES / 1024 / 1024} MB.`;
  return null;
}
function sanitizeMime(mime) {
  if (typeof mime !== "string") return null;
  const lower = mime.toLowerCase();
  if (IMAGE_MIMES.has(lower) || VIDEO_MIMES.has(lower)) return lower;
  return null;
}
function sanitizeDecorationValue(value) {
  if (!isRecord(value)) return null;
  if (!isMxcUrl(value.mxc)) return null;
  const mime = sanitizeMime(value.mime);
  if (!mime) return null;
  const name = typeof value.name === "string" && value.name.trim() ? value.name.trim().slice(0, 128) : "decoration";
  return { mxc: value.mxc, mime, name };
}
function sanitizeDecorations(value) {
  const out = {};
  if (!isRecord(value)) return out;
  for (const slot of SLOTS) {
    const clean = sanitizeDecorationValue(value[slot]);
    if (!clean) continue;
    if (slot !== "nameplate" && VIDEO_MIMES.has(clean.mime)) continue;
    out[slot] = clean;
  }
  return out;
}
function sameDecorations(a, b) {
  return SLOTS.every(
    (slot) => (a[slot]?.mxc ?? null) === (b[slot]?.mxc ?? null)
  );
}
function buildProfileField(decorations) {
  const out = {};
  for (const slot of SLOTS) {
    const value = decorations[slot];
    if (value) out[slot] = { ...value };
  }
  return out;
}
function parseProfileField(value) {
  return sanitizeDecorations(value);
}
function isVideoValue(value) {
  return value.mime.startsWith("video/");
}

// src/profile-decorations/store.ts
var OTHERS_TTL_MS = 10 * 60 * 1e3;
function unsafeClientOf(zam) {
  try {
    const client = zam.unsafe.getClient();
    if (!client || typeof client !== "object") return null;
    return client;
  } catch {
    return null;
  }
}
function homeserverBaseUrl(zam) {
  const client = unsafeClientOf(zam);
  if (!client) return null;
  try {
    if (typeof client.getHomeserverUrl === "function") {
      const url = client.getHomeserverUrl();
      if (typeof url === "string" && url) return url;
    }
    if (typeof client.baseUrl === "string" && client.baseUrl) {
      return client.baseUrl;
    }
  } catch {
  }
  return null;
}
function selfUserId(zam) {
  try {
    return zam.matrix.getCurrentUserId();
  } catch {
    return null;
  }
}
var DecorationStore = class {
  constructor(zam) {
    this.zam = zam;
  }
  own = {};
  others = /* @__PURE__ */ new Map();
  inflight = /* @__PURE__ */ new Map();
  extendedProfilesSupported = null;
  baseUrl = null;
  listeners = /* @__PURE__ */ new Set();
  /** The account `own` and the caches below were loaded for. */
  loadedSelf = void 0;
  /**
   * Notice an account switch (or logout) and reload: otherwise the
   * previous profile's decorations keep showing on the new profile.
   * Cheap — one id read — so paint paths call it every repaint.
   */
  syncAccount() {
    let self = null;
    try {
      self = this.zam.matrix.getCurrentUserId();
    } catch {
      self = null;
    }
    if (this.loadedSelf === void 0) {
      this.loadedSelf = self;
      return;
    }
    if (this.loadedSelf === self) return;
    this.loadedSelf = self;
    this.reset();
    this.loadOwn();
    this.republishOwn();
  }
  /** Reload the account's own decorations; notifies when they changed. */
  loadOwn() {
    let next = {};
    try {
      next = sanitizeDecorations(
        this.zam.matrix.getAccountData(ACCOUNT_DATA_KEY)
      );
    } catch {
      next = {};
    }
    if (Object.keys(next).length === 0) {
      try {
        next = sanitizeDecorations(
          this.zam.storage.get(STORAGE_KEY, {})
        );
      } catch {
        next = {};
      }
    }
    if (!sameDecorations(this.own, next)) {
      this.own = next;
      this.emit();
    }
    return this.own;
  }
  getOwn() {
    return { ...this.own };
  }
  /**
   * Persist one slot (or clear it with null) to local storage and account
   * data, then publish the whole set to the extended profile best-effort so
   * other plugin users can see it. Resolves with the new own set.
   */
  async saveSlot(slot, value) {
    const next = { ...this.own };
    if (value) next[slot] = value;
    else delete next[slot];
    this.own = next;
    try {
      this.zam.storage.set(STORAGE_KEY, next);
    } catch {
    }
    try {
      await this.zam.matrix.setAccountData(ACCOUNT_DATA_KEY, { ...next });
    } catch (error) {
      console.warn(
        "[profile-decorations] could not sync account data",
        error
      );
    }
    await this.publishOwn();
    this.emit();
    return this.getOwn();
  }
  async publishOwn() {
    const client = unsafeClientOf(this.zam);
    if (!client) return;
    try {
      if (typeof client.doesServerSupportExtendedProfiles === "function") {
        const supported = await client.doesServerSupportExtendedProfiles();
        this.extendedProfilesSupported = supported;
        if (!supported) return;
      }
      if (typeof client.setExtendedProfileProperty !== "function") return;
      if (Object.keys(this.own).length === 0) {
        if (typeof client.deleteExtendedProfileProperty === "function") {
          await client.deleteExtendedProfileProperty(
            PROFILE_FIELD_KEY
          );
        }
        return;
      }
      await client.setExtendedProfileProperty(
        PROFILE_FIELD_KEY,
        buildProfileField(this.own)
      );
    } catch (error) {
      console.warn(
        "[profile-decorations] could not publish profile decorations",
        error
      );
    }
  }
  /** Republish after login; harmless when logged out. */
  republishOwn() {
    void this.publishOwn();
  }
  /** Synchronously cached decorations for a user (own data needs no fetch). */
  getCached(userId) {
    const self = selfUserId(this.zam);
    if (self && userId === self) {
      return Object.keys(this.own).length > 0 ? this.getOwn() : null;
    }
    const hit = this.others.get(userId);
    return hit ? { ...hit.decorations } : null;
  }
  /**
   * Fetch (and cache) another user's decorations from their extended
   * profile. Resolves with null when unsupported, unknown, or failing;
   * concurrent callers share one request. Notifies on arrival.
   */
  fetchUser(userId) {
    const self = selfUserId(this.zam);
    if (!userId || self && userId === self) {
      return Promise.resolve(
        Object.keys(this.own).length > 0 ? this.getOwn() : null
      );
    }
    const hit = this.others.get(userId);
    if (hit && Date.now() - hit.at < OTHERS_TTL_MS) {
      return Promise.resolve({ ...hit.decorations });
    }
    const running = this.inflight.get(userId);
    if (running)
      return running.then(
        (d) => Object.keys(d).length > 0 ? { ...d } : null
      );
    const request = this.readProfileField(userId).then((decorations) => {
      this.inflight.delete(userId);
      this.others.set(userId, { at: Date.now(), decorations });
      if (Object.keys(decorations).length > 0) this.emit();
      return decorations;
    });
    this.inflight.set(userId, request);
    return request.then(
      (d) => Object.keys(d).length > 0 ? { ...d } : null
    );
  }
  async readProfileField(userId) {
    const client = unsafeClientOf(this.zam);
    if (!client || typeof client.getExtendedProfile !== "function")
      return {};
    try {
      if (this.extendedProfilesSupported === null && typeof client.doesServerSupportExtendedProfiles === "function") {
        this.extendedProfilesSupported = await client.doesServerSupportExtendedProfiles();
      }
      if (this.extendedProfilesSupported === false) return {};
      const profile = await client.getExtendedProfile(userId);
      if (!profile || typeof profile !== "object") return {};
      const raw = profile[PROFILE_FIELD_KEY];
      if (raw === void 0) return {};
      return parseProfileField(raw);
    } catch {
      return {};
    }
  }
  /** Forget cached strangers (account switch); own data reloads on demand. */
  reset() {
    this.others.clear();
    this.inflight.clear();
    this.extendedProfilesSupported = null;
    this.baseUrl = null;
  }
  /**
   * HTTP URL for an mxc, for `<img>`/`<video src>`. Avatar decorations and
   * profile effects are animated and callers pass no width: their
   * `animated=true` crop thumbnails render as black silhouettes on some
   * homeservers.
   */
  httpUrl(mxc, width = 0) {
    if (!this.baseUrl) this.baseUrl = homeserverBaseUrl(this.zam);
    if (!this.baseUrl) return null;
    return mxcToHttpUrl(this.baseUrl, mxc, width);
  }
  /** Convenience for renderers: resolved URL for a slot, or null. */
  slotUrl(decorations, slot, width = 0) {
    const value = decorations[slot];
    if (!value || slot !== "nameplate" && isVideoValue(value))
      return null;
    return this.httpUrl(value.mxc, width);
  }
  onChange(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  emit() {
    for (const listener of [...this.listeners]) {
      try {
        listener();
      } catch (error) {
        console.error("[profile-decorations] listener threw", error);
      }
    }
  }
};

// src/profile-decorations/accountSection.ts
var MOUNT_ATTR = "data-pd-account-mounted";
function h(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== void 0) el.textContent = text;
  return el;
}
function isProfileSection(el) {
  try {
    return el.querySelector('input[type="file"]') !== null && el.querySelector('input[maxlength="255"]') !== null;
  } catch {
    return false;
  }
}
function installAccountSection(zam, store) {
  let disposed = false;
  const disposables = [];
  let form = null;
  function mount(root) {
    if (disposed) return;
    try {
      store.syncAccount();
    } catch {
    }
    if (form && !form.isAlive()) {
      try {
        form.dispose();
      } catch {
      }
      form = null;
    }
    if (form) return;
    const profile = [...root.querySelectorAll("section")].find(
      isProfileSection
    );
    const parent = profile?.parentElement;
    if (!profile || !parent) return;
    if (parent.hasAttribute(MOUNT_ATTR)) return;
    parent.setAttribute(MOUNT_ATTR, "yes");
    form = mountForm(zam, store, (section) => profile.after(section), parent);
  }
  disposables.push(
    zam.dom.observe("section", {
      added(el) {
        mount(el.ownerDocument ?? document);
      }
    })
  );
  mount(document);
  return () => {
    disposed = true;
    try {
      form?.dispose();
    } catch {
    }
    form = null;
    document.querySelectorAll(`[${MOUNT_ATTR}]`).forEach((el) => {
      try {
        el.removeAttribute(MOUNT_ATTR);
      } catch {
      }
    });
    for (const disposable of disposables) {
      try {
        disposable.dispose();
      } catch {
      }
    }
    disposables.length = 0;
  };
}
/**
 * Builds the decorations form and hands the section to `place`, which decides
 * where it goes. `parent`, when given, is the element carrying MOUNT_ATTR
 * (the Settings → Account DOM sniff); its marker is cleared on dispose.
 */
function mountForm(zam, store, place, parent) {
  const section = h("section", "zam-pd-section");
  section.append(
    h("h3", "zam-pd-title", "Profile decorations"),
    h(
      "p",
      "zam-pd-note",
      "Discord-style flair for your avatar, profile card, and member rows. Uploads go to your homeserver's media store; people running this plugin see them on servers with extended profiles, and your own decorations sync to your devices."
    )
  );
  const objectUrls = [];
  let alive = true;
  const rows = /* @__PURE__ */ new Map();
  const hooks = {
    onPreviewUrl: (url) => objectUrls.push(url),
    register: (slotKey, refs) => rows.set(slotKey, refs)
  };
  for (const slot of SLOTS) {
    section.appendChild(buildRow(zam, store, slot, hooks));
    if (slot === "avatarDecoration") {
      section.appendChild(
        buildStockPicker(zam, store, rows.get(slot), hooks.onPreviewUrl)
      );
    }
  }
  const refresh = () => {
    if (!alive) return;
    for (const [slot, refs] of rows) {
      const value = store.getOwn()[slot];
      paintPreview(refs.preview, value ?? null, store, slot);
      refs.fileName.textContent = value ? value.name : "";
      if (!refs.status.dataset.keep) refs.status.textContent = "";
    }
  };
  const stopListening = store.onChange(refresh);
  refresh();
  place(section);
  return {
    isAlive() {
      try {
        return section.isConnected;
      } catch {
        return false;
      }
    },
    dispose() {
      alive = false;
      try {
        stopListening();
      } catch {
      }
      for (const url of objectUrls) {
        try {
          URL.revokeObjectURL(url);
        } catch {
        }
      }
      try {
        section.remove();
      } catch {
      }
      try {
        parent?.removeAttribute(MOUNT_ATTR);
      } catch {
      }
    }
  };
}
function buildRow(zam, store, slot, hooks) {
  const row = h("div", "zam-pd-row");
  const preview = h("div", "zam-pd-preview zam-pd-preview--empty", "\u2726");
  const meta = h("div", "zam-pd-meta");
  const fileName = h("span", "zam-pd-file");
  const status = h("p", "zam-pd-status");
  meta.append(
    h("div", "zam-pd-name", slotLabel(slot)),
    h("p", "zam-pd-hint", slotHint(slot)),
    fileName,
    status
  );
  const actions = h("div", "zam-pd-actions");
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = slotAccept(slot);
  fileInput.style.display = "none";
  const change = h(
    "button",
    "zam-pd-btn zam-pd-btn--primary",
    "Upload"
  );
  change.type = "button";
  const remove = h("button", "zam-pd-btn", "Remove");
  remove.type = "button";
  actions.append(change, remove, fileInput);
  row.append(preview, meta, actions);
  hooks.register(slot, { preview, status, fileName });
  change.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    void uploadFile(
      zam,
      store,
      slot,
      file,
      { preview, status, fileName },
      hooks.onPreviewUrl
    );
  });
  remove.addEventListener("click", () => {
    setStatus(status, "busy", "Removing\u2026");
    void store.saveSlot(slot, null).then(() => setStatus(status, "ok", "Removed.")).catch((error) => setStatus(status, "error", messageOf(error)));
  });
  return row;
}
function previewHttpUrl(store, value, slot) {
  const width = slot === "frameTop" || slot === "frameBottom" ? 96 : 0;
  return store.httpUrl(value.mxc, width);
}
function paintPreview(preview, value, store, slot) {
  preview.textContent = "";
  if (!value) {
    preview.classList.add("zam-pd-preview--empty");
    preview.textContent = "\u2726";
    return;
  }
  preview.classList.remove("zam-pd-preview--empty");
  const url = previewHttpUrl(store, value, slot);
  if (!url) {
    preview.textContent = "\u2026";
    return;
  }
  if (isVideoValue(value)) {
    const video = document.createElement("video");
    video.src = url;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    void video.play().catch(() => {
    });
    preview.appendChild(video);
    return;
  }
  const img = document.createElement("img");
  img.src = url;
  img.alt = "";
  img.draggable = false;
  preview.appendChild(img);
}
function setStatus(el, kind, text) {
  el.className = `zam-pd-status zam-pd-status--${kind}`;
  el.textContent = text;
  if (kind === "busy") el.dataset.keep = "yes";
  else delete el.dataset.keep;
}
/** Uploads a file into a slot. Resolves with the mxc on success, else null. */
async function uploadFile(zam, store, slot, file, refs, onPreviewUrl) {
  const problem = fileProblem(slot, file.type, file.size);
  if (problem) {
    setStatus(refs.status, "error", problem);
    return null;
  }
  if (!selfUserId(zam)) {
    setStatus(refs.status, "error", "Log in before uploading decorations.");
    return null;
  }
  const kb = Math.max(1, Math.round(file.size / 1024));
  setStatus(refs.status, "busy", `Uploading\u2026 (${kb} KB)`);
  refs.fileName.textContent = file.name || "";
  const localUrl = URL.createObjectURL(file);
  onPreviewUrl(localUrl);
  paintLocalPreview(refs.preview, file.type, localUrl);
  try {
    const { mxcUrl } = await zam.matrix.uploadMedia(file, {
      name: file.name || `${slot}${guessExtension(file.type)}`,
      type: file.type
    });
    await store.saveSlot(slot, {
      mxc: mxcUrl,
      mime: file.type.toLowerCase(),
      name: (file.name || slot).slice(0, 128)
    });
    setStatus(
      refs.status,
      "ok",
      "Saved \u2014 showing everywhere for people with this plugin."
    );
    return mxcUrl;
  } catch (error) {
    setStatus(refs.status, "error", messageOf(error, "Upload failed."));
    return null;
  }
}

function stockStorageKey(item) {
  return `stock-mxc:${item.id}:v${item.rev ?? 1}`;
}

/** A stock PNG (base64) as a Blob. */
function stockPngBlob(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: "image/png" });
}

/** Rasterises a stock SVG to a 512x512 PNG blob in the browser. */
async function rasterizeStock(svg) {
  const svgBlob = new Blob([svg], { type: "image/svg+xml" });
  const url = URL.createObjectURL(svgBlob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not render the decoration.");
    ctx.drawImage(img, 0, 0, 512, 512);
    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => blob ? resolve(blob) : reject(new Error("Could not render the decoration.")),
        "image/png"
      );
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Stock decoration picker under the avatar row. A stock item that was
 * uploaded before reuses its remembered mxc; otherwise it is rasterised and
 * uploaded through the same path as a file upload.
 */
function buildStockPicker(zam, store, refs, onPreviewUrl) {
  const wrap = h("div", "zam-pd-stock");
  wrap.appendChild(h("span", "zam-pd-stock-label", "Or pick one:"));
  const buttons = [];
  let busy = false;
  const setBusy = (next) => {
    busy = next;
    for (const button of buttons) button.disabled = next;
  };
  for (const item of STOCK_DECORATIONS) {
    const button = h("button", "zam-pd-stock-btn");
    button.type = "button";
    button.title = item.name;
    const img = document.createElement("img");
    img.src = item.png ? `data:image/png;base64,${item.png}` : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(item.svg)}`;
    img.alt = item.name;
    img.draggable = false;
    img.width = 40;
    img.height = 40;
    button.appendChild(img);
    buttons.push(button);
    button.addEventListener("click", () => {
      if (busy) return;
      setBusy(true);
      void applyStock(zam, store, item, refs, onPreviewUrl).finally(() => setBusy(false));
    });
    wrap.appendChild(button);
  }
  return wrap;
}

async function applyStock(zam, store, item, refs, onPreviewUrl) {
  const key = stockStorageKey(item);
  try {
    const cached = zam.storage.get(key, null);
    if (typeof cached === "string" && isMxcUrl(cached)) {
      setStatus(refs.status, "busy", "Applying\u2026");
      await store.saveSlot("avatarDecoration", {
        mxc: cached,
        mime: "image/png",
        name: item.name
      });
      setStatus(refs.status, "ok", "Saved \u2014 showing everywhere for people with this plugin.");
      return;
    }
    setStatus(refs.status, "busy", "Preparing\u2026");
    const blob = item.png ? stockPngBlob(item.png) : await rasterizeStock(item.svg);
    const file = new File([blob], `${item.id}.png`, { type: "image/png" });
    const mxcUrl = await uploadFile(zam, store, "avatarDecoration", file, refs, onPreviewUrl);
    if (mxcUrl) zam.storage.set(key, mxcUrl);
  } catch (error) {
    setStatus(refs.status, "error", messageOf(error, "Could not apply that decoration."));
  }
}
function paintLocalPreview(preview, mime, url) {
  preview.textContent = "";
  preview.classList.remove("zam-pd-preview--empty");
  if (mime.toLowerCase().startsWith("video/")) {
    const video = document.createElement("video");
    video.src = url;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    void video.play().catch(() => {
    });
    preview.appendChild(video);
    return;
  }
  const img = document.createElement("img");
  img.src = url;
  img.alt = "";
  img.draggable = false;
  preview.appendChild(img);
}
function guessExtension(mime) {
  switch (mime.toLowerCase()) {
    case "image/png":
      return ".png";
    case "image/jpeg":
      return ".jpg";
    case "image/gif":
      return ".gif";
    case "image/webp":
      return ".webp";
    case "video/webm":
      return ".webm";
    default:
      return "";
  }
}
function messageOf(error, fallback = "Something went wrong.") {
  if (error instanceof Error && error.message) {
    return error.message.length > 160 ? `${error.message.slice(0, 160)}\u2026` : error.message;
  }
  return fallback;
}

// src/profile-decorations/overlays.ts
var AVATAR_SELECTOR = '[data-zam-region="timeline"] [data-sender] img, [data-user-id] img, [data-zam-region="app"] img';
var MEMBER_ROW_SELECTOR = '[data-zam-region="member-list"] [data-user-id]';
var DM_ROW_SELECTOR = '[data-zam-region="room-list"] [data-room-id]';
var AVATAR_DECOR_SCALE = 1.3;
var AVATAR_BOX_MIN_PX = 12;
var AVATAR_BOX_MAX_PX = 160;
function rowUserId(el) {
  try {
    const userRow = el.closest("[data-user-id]");
    const id = userRow?.getAttribute("data-user-id");
    if (id) return id;
    const senderRow = el.closest("[data-sender]");
    return senderRow?.getAttribute("data-sender") ?? null;
  } catch {
    return null;
  }
}
function isOwnOverlay(el) {
  try {
    return el.closest("[data-pd-avatar],[data-pd-effect],[data-pd-frame]") !== null;
  } catch {
    return false;
  }
}
function avatarBoxOf(img) {
  try {
    if (!img.classList.contains("object-cover")) return null;
    const box = img.parentElement;
    if (!box) return null;
    const tag = box.tagName.toLowerCase();
    if (tag !== "div" && tag !== "span") return null;
    if (!box.classList.contains("overflow-hidden")) return null;
    const width = Number.parseFloat(box.style.width);
    const height = Number.parseFloat(box.style.height);
    if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
    if (Math.abs(width - height) > 1) return null;
    if (width < AVATAR_BOX_MIN_PX || width > AVATAR_BOX_MAX_PX) return null;
    return box;
  } catch {
    return null;
  }
}
function isTimelineAvatar(img) {
  try {
    return img.closest('[data-zam-region="timeline"]') !== null;
  } catch {
    return false;
  }
}
function isRowAuthorAvatar(img, box) {
  try {
    if (img.closest("[data-receipt-key]")) return false;
    const anchor = box.parentElement;
    if (!anchor || anchor.tagName.toLowerCase() !== "button") return false;
    // Ignore the plugin's own overlay, or repaints would count it as a
    // second child and drop the decoration.
    if ([...anchor.children].filter((c) => !c.hasAttribute("data-pd-avatar")).length !== 1) return false;
    const size = Number.parseFloat(box.style.width);
    if (!Number.isFinite(size) || size < 32) return false;
    return true;
  } catch {
    return false;
  }
}
function isFooterAvatar(img, box) {
  try {
    if (isTimelineAvatar(img)) return false;
    if (img.closest("[data-user-id],[data-room-id]")) return false;
    const anchor = box.parentElement;
    if (!anchor || anchor.tagName.toLowerCase() !== "button") return false;
    return window.getComputedStyle(anchor).position !== "static";
  } catch {
    return false;
  }
}
function footerPanelOf(box) {
  try {
    const panel = box.parentElement?.parentElement?.parentElement ?? null;
    if (!panel || panel.tagName.toLowerCase() !== "div") return null;
    return panel;
  } catch {
    return null;
  }
}
function placeAvatarOverlay(overlay, box, anchor) {
  const boxRect = box.getBoundingClientRect();
  const anchorRect = anchor.getBoundingClientRect();
  const anchorStyle = window.getComputedStyle(anchor);
  const borderLeft = Number.parseFloat(anchorStyle.borderLeftWidth) || 0;
  const borderTop = Number.parseFloat(anchorStyle.borderTopWidth) || 0;
  const x = boxRect.left - anchorRect.left - borderLeft;
  const y = boxRect.top - anchorRect.top - borderTop;
  const width = boxRect.width * AVATAR_DECOR_SCALE;
  const height = boxRect.height * AVATAR_DECOR_SCALE;
  overlay.style.left = `${x - (width - boxRect.width) / 2}px`;
  overlay.style.top = `${y - (height - boxRect.height) / 2}px`;
  overlay.style.width = `${width}px`;
  overlay.style.height = `${height}px`;
}
function installOverlays(zam, store) {
  let disposed = false;
  let frame = null;
  const disposables = [];
  const avatars = /* @__PURE__ */ new Map();
  const memberRows = /* @__PURE__ */ new Map();
  const dmRows = /* @__PURE__ */ new Map();
  const footerAvatars = /* @__PURE__ */ new Map();
  const armedDims = /* @__PURE__ */ new Map();
  const inlineStyles = /* @__PURE__ */ new Map();
  const trackStyle = (el, props) => {
    let list = inlineStyles.get(el);
    if (!list) {
      list = [];
      inlineStyles.set(el, list);
    }
    try {
      list.push(zam.dom.style(el, props));
    } catch {
    }
  };
  const clearStyles = (el) => {
    const list = inlineStyles.get(el);
    if (!list) return;
    inlineStyles.delete(el);
    for (const style of list) {
      try {
        style.dispose();
      } catch {
      }
    }
  };
  const schedule = () => {
    if (disposed || frame !== null) return;
    frame = window.requestAnimationFrame(() => {
      frame = null;
      try {
        repaintAll();
      } catch (error) {
        console.warn("[profile-decorations] could not repaint", error);
      }
    });
  };
  function paintAvatar(img, trackedUserId) {
    const box = avatarBoxOf(img);
    if (box && isTimelineAvatar(img) && !isRowAuthorAvatar(img, box)) {
      box.parentElement?.querySelector(":scope > [data-pd-avatar]")?.remove();
      return;
    }
    const anchor = box?.parentElement ?? null;
    const existing = anchor?.querySelector(":scope > [data-pd-avatar]");
    const userId = rowUserId(img) ?? trackedUserId;
    const decorations = box && anchor ? store.getCached(userId) : null;
    const url = decorations?.avatarDecoration ? store.httpUrl(decorations.avatarDecoration.mxc) : null;
    if (!box || !anchor || !url) {
      if (existing) existing.remove();
      return;
    }
    try {
      if (window.getComputedStyle(anchor).position === "static") {
        trackStyle(anchor, { position: "relative" });
      }
    } catch {
    }
    let overlay;
    if (existing instanceof HTMLImageElement) {
      overlay = existing;
    } else {
      if (existing) existing.remove();
      overlay = document.createElement("img");
      overlay.setAttribute("data-pd-avatar", "yes");
      overlay.className = "zam-pd-avatar";
      overlay.alt = "";
      overlay.draggable = false;
      // Appended after the avatar box so it paints over it (see z-index in
      // the stylesheet); inserting it first let the box cover the art.
      anchor.appendChild(overlay);
    }
    if (overlay.getAttribute("src") !== url) overlay.src = url;
    try {
      overlay.dataset.pdSrc = url;
    } catch {
    }
    try {
      placeAvatarOverlay(overlay, box, anchor);
    } catch {
    }
  }
  function nameplateUrl(decorations) {
    const plate = decorations?.nameplate;
    if (!plate || isVideoValue(plate)) return null;
    return store.httpUrl(plate.mxc);
  }
  function paintMemberRow(row, userId, options) {
    const decorations = store.getCached(userId);
    const image = nameplateUrl(decorations);
    const video = decorations?.nameplate;
    const existing = row.querySelector(
      ":scope > [data-pd-nameplate-video]"
    );
    if (!image && !(video && isVideoValue(video))) {
      clearStyles(row);
      if (existing) existing.remove();
      return;
    }
    const position = window.getComputedStyle(row).position;
    if (position === "static") trackStyle(row, { position: "relative" });
    if (image) {
      if (existing) existing.remove();
      trackStyle(row, {
        "background-image": `url("${image.replace(/"/g, "%22")}")`,
        "background-size": "cover",
        "background-position": "center",
        // Member and DM rows are floating pills; the account panel
        // is a flush bar and keeps its square corners.
        ...options?.rounded === false ? {} : { "border-radius": "8px" }
      });
      return;
    }
    if (video && isVideoValue(video)) {
      const url = store.httpUrl(video.mxc);
      if (!url) {
        if (existing) existing.remove();
        return;
      }
      if (existing instanceof HTMLVideoElement) {
        if (existing.getAttribute("src") !== url) existing.src = url;
        return;
      }
      if (existing) existing.remove();
      const node = document.createElement("video");
      node.setAttribute("data-pd-nameplate-video", "yes");
      node.className = "zam-pd-nameplate-video";
      node.src = url;
      node.muted = true;
      node.loop = true;
      node.playsInline = true;
      void node.play().catch(() => {
      });
      row.prepend(node);
    }
  }
  function dmPeerOf(roomId) {
    let direct = null;
    let members = [];
    let self = null;
    try {
      direct = zam.matrix.getAccountData("m.direct");
    } catch {
      direct = null;
    }
    try {
      members = zam.matrix.getMembers(roomId);
    } catch {
      members = [];
    }
    try {
      self = selfUserId(zam);
    } catch {
      self = null;
    }
    const strangers = members.map((m) => m.userId).filter((id) => id && id !== self);
    if (strangers.length !== 1) return null;
    const peer = strangers[0];
    if (direct && typeof direct === "object") {
      const rooms = Object.values(direct).flatMap(
        (rooms2) => Array.isArray(rooms2) ? rooms2 : []
      );
      if (!rooms.includes(roomId)) return null;
    }
    return peer;
  }
  function paintDmRow(row, roomId) {
    const peer = dmPeerOf(roomId);
    if (!peer) {
      clearStyles(row);
      row.querySelector(":scope > [data-pd-nameplate-video]")?.remove();
      return;
    }
    paintMemberRow(row, peer);
  }
  function clearFooter(img) {
    try {
      const anchor = img.parentElement?.parentElement;
      anchor?.querySelector(":scope > [data-pd-avatar]")?.remove();
      if (anchor) clearStyles(anchor);
    } catch {
    }
    const panel = footerAvatars.get(img);
    if (panel) {
      clearStyles(panel);
      try {
        panel.querySelector(":scope > [data-pd-nameplate-video]")?.remove();
      } catch {
      }
    }
  }
  function paintFooter(img) {
    const panel = footerAvatars.get(img);
    const self = selfUserId(zam);
    if (!self || !panel || !panel.isConnected) {
      clearFooter(img);
      return;
    }
    paintAvatar(img, self);
    paintMemberRow(panel, self, { rounded: false });
    armPanelDims(panel);
  }
  function armPanelDims(panel) {
    let buttons = [];
    try {
      buttons = [...panel.querySelectorAll("button")];
    } catch {
      return;
    }
    for (const button of buttons) {
      if (armedDims.has(button)) continue;
      let isIconOnly = false;
      try {
        isIconOnly = button.querySelector("svg") !== null && button.querySelector("img") === null && button.textContent !== null && button.textContent.trim() === "";
      } catch {
        continue;
      }
      if (!isIconOnly) continue;
      armedDims.set(button, armButtonDim(button));
    }
    for (const [button, disarm] of armedDims) {
      if (button.isConnected) continue;
      armedDims.delete(button);
      try {
        disarm();
      } catch {
      }
    }
  }
  function armButtonDim(button) {
    let active = null;
    const onEnter = () => {
      if (active) return;
      try {
        active = zam.dom.style(button, {
          "background-color": "rgba(0, 0, 0, 0.45)"
        });
      } catch {
        active = null;
      }
    };
    const onLeave = () => {
      if (!active) return;
      try {
        active.dispose();
      } catch {
      }
      active = null;
    };
    button.addEventListener("mouseenter", onEnter);
    button.addEventListener("mouseleave", onLeave);
    return () => {
      button.removeEventListener("mouseenter", onEnter);
      button.removeEventListener("mouseleave", onLeave);
      onLeave();
    };
  }
  function repaintAll() {
    if (disposed) return;
    try {
      store.syncAccount();
    } catch {
    }
    for (const [img, userId] of avatars) {
      if (!img.isConnected) continue;
      try {
        paintAvatar(img, userId);
      } catch {
      }
    }
    for (const [row, userId] of memberRows) {
      if (!row.isConnected) continue;
      try {
        paintMemberRow(row, userId);
      } catch {
      }
    }
    for (const [row, roomId] of dmRows) {
      if (!row.isConnected) continue;
      try {
        paintDmRow(row, roomId);
      } catch {
      }
    }
    for (const img of footerAvatars.keys()) {
      if (!img.isConnected) {
        footerAvatars.delete(img);
        continue;
      }
      try {
        paintFooter(img);
      } catch {
      }
    }
  }
  disposables.push(
    zam.dom.observe(AVATAR_SELECTOR, {
      added(el) {
        if (!(el instanceof HTMLImageElement) || isOwnOverlay(el))
          return;
        const box = avatarBoxOf(el);
        if (!box) return;
        try {
          if (el.closest('[data-zam-region="space-sidebar"]')) return;
        } catch {
        }
        if (isTimelineAvatar(el) && !isRowAuthorAvatar(el, box)) return;
        if (isFooterAvatar(el, box)) {
          const panel = footerPanelOf(box);
          if (!panel) return;
          footerAvatars.set(el, panel);
          paintFooter(el);
          return () => {
            footerAvatars.delete(el);
            clearFooter(el);
          };
        }
        const userId = rowUserId(el);
        if (!userId) return;
        avatars.set(el, userId);
        paintAvatar(el, userId);
        if (!store.getCached(userId)) {
          void store.fetchUser(userId).then((found) => {
            if (found) schedule();
          });
        }
        return () => {
          avatars.delete(el);
          try {
            const anchor = el.parentElement?.parentElement;
            anchor?.querySelector(":scope > [data-pd-avatar]")?.remove();
            if (anchor) clearStyles(anchor);
          } catch {
          }
        };
      }
    }),
    zam.dom.observe(MEMBER_ROW_SELECTOR, {
      added(el) {
        const userId = el.getAttribute("data-user-id");
        if (!userId) return;
        memberRows.set(el, userId);
        paintMemberRow(el, userId);
        if (!store.getCached(userId)) {
          void store.fetchUser(userId).then((found) => {
            if (found) schedule();
          });
        }
        return () => {
          memberRows.delete(el);
          clearStyles(el);
          try {
            el.querySelector(
              ":scope > [data-pd-nameplate-video]"
            )?.remove();
          } catch {
          }
        };
      }
    }),
    zam.dom.observe(DM_ROW_SELECTOR, {
      added(el) {
        const roomId = el.getAttribute("data-room-id");
        if (!roomId) return;
        dmRows.set(el, roomId);
        paintDmRow(el, roomId);
        return () => {
          dmRows.delete(el);
          clearStyles(el);
          try {
            el.querySelector(
              ":scope > [data-pd-nameplate-video]"
            )?.remove();
          } catch {
          }
        };
      }
    })
  );
  const stopStore = store.onChange(schedule);
  disposables.push({
    dispose() {
      try {
        stopStore();
      } catch {
      }
    }
  });
  disposables.push(
    zam.events.on("sync", () => {
      store.loadOwn();
      schedule();
    }),
    zam.events.on("room-enter", schedule)
  );
  try {
    const onResize = () => schedule();
    window.addEventListener("resize", onResize);
    disposables.push({
      dispose() {
        window.removeEventListener("resize", onResize);
      }
    });
  } catch {
  }
  schedule();
  return () => {
    disposed = true;
    if (frame !== null) {
      window.cancelAnimationFrame(frame);
      frame = null;
    }
    for (const disposable of disposables) {
      try {
        disposable.dispose();
      } catch {
      }
    }
    disposables.length = 0;
    document.querySelectorAll("[data-pd-avatar],[data-pd-nameplate-video]").forEach((node) => {
      try {
        node.remove();
      } catch {
      }
    });
    for (const el of inlineStyles.keys()) clearStyles(el);
    for (const disarm of armedDims.values()) {
      try {
        disarm();
      } catch {
      }
    }
    armedDims.clear();
    avatars.clear();
    memberRows.clear();
    dmRows.clear();
    footerAvatars.clear();
  };
}

// src/profile-decorations/profileSection.ts
function h2(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== void 0) el.textContent = text;
  return el;
}
function findCardRoot(section) {
  let node = section.parentElement;
  for (let depth = 0; depth < 8 && node; depth += 1) {
    try {
      const position = window.getComputedStyle(node).position;
      if (position === "fixed" || position === "absolute") return node;
    } catch {
      return null;
    }
    if (node === document.body) return null;
    node = node.parentElement;
  }
  return null;
}
function needsPositioning(root) {
  try {
    return window.getComputedStyle(root).position === "static";
  } catch {
    return false;
  }
}
function installProfileSection(zam, store) {
  const section = zam.members.addProfileSection({
    id: "profile-decorations",
    render(el, ctx) {
      const cleanups = [];
      const onDispose = [];
      let alive = true;
      let open = false;
      const wrap = h2("div", "zam-pd-dropdown");
      const header = document.createElement("button");
      header.type = "button";
      header.className = "zam-pd-dropbtn";
      header.setAttribute("aria-expanded", "false");
      const chevron = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg"
      );
      chevron.setAttribute("viewBox", "0 0 20 20");
      chevron.setAttribute("fill", "currentColor");
      chevron.setAttribute("aria-hidden", "true");
      chevron.setAttribute("class", "zam-pd-chev");
      const chevronPath = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path"
      );
      chevronPath.setAttribute(
        "d",
        "M7.21 14.77a.75.75 0 0 1 .02-1.06L11.17 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z"
      );
      chevron.appendChild(chevronPath);
      const label = h2("span", "zam-pd-droplabel", "Profile decorations");
      const count = h2("span", "zam-pd-dropcount", "");
      header.append(chevron, label, count);
      const body = h2("div", "zam-pd-dropbody");
      body.hidden = true;
      const note = h2("p", "zam-pd-note", "");
      const thumbs = h2("div", "zam-pd-thumbs");
      body.append(note, thumbs);
      wrap.append(header, body);
      el.appendChild(wrap);
      onDispose.push(() => {
        try {
          wrap.remove();
        } catch {
        }
      });
      header.addEventListener("click", () => {
        open = !open;
        body.hidden = !open;
        header.setAttribute("aria-expanded", String(open));
      });
      const paint = () => {
        if (!alive) return;
        try {
          store.syncAccount();
        } catch {
        }
        let decorations = store.getCached(ctx.userId);
        paintPreview2(
          thumbs,
          note,
          count,
          ctx.userId,
          decorations,
          store
        );
        dressCard(zam, store, wrap, ctx.userId, decorations, cleanups);
        if (!decorations) {
          void store.fetchUser(ctx.userId).then((found) => {
            if (found && alive) {
              const next = store.getCached(ctx.userId);
              paintPreview2(
                thumbs,
                note,
                count,
                ctx.userId,
                next,
                store
              );
              dressCard(
                zam,
                store,
                wrap,
                ctx.userId,
                next,
                cleanups
              );
            }
          });
        }
      };
      const stopListening = store.onChange(paint);
      onDispose.push(() => {
        try {
          stopListening();
        } catch {
        }
      });
      let resizeFrame = null;
      const onResize = () => {
        if (!alive || resizeFrame !== null) return;
        resizeFrame = window.requestAnimationFrame(() => {
          resizeFrame = null;
          if (alive) paint();
        });
      };
      window.addEventListener("resize", onResize);
      onDispose.push(() => {
        window.removeEventListener("resize", onResize);
        if (resizeFrame !== null) {
          window.cancelAnimationFrame(resizeFrame);
          resizeFrame = null;
        }
      });
      const healthTimer = window.setInterval(() => {
        if (!alive) return;
        let decorations = null;
        let root = null;
        try {
          decorations = store.getCached(ctx.userId);
          root = findCardRoot(wrap);
        } catch {
          return;
        }
        if (!root) return;
        let rootWidth = 0;
        try {
          rootWidth = root.getBoundingClientRect().width || root.offsetWidth;
        } catch {
          rootWidth = 0;
        }
        const sheet = isSheetLayout();
        const checks = [];
        if (decorations?.avatarDecoration) {
          checks.push({
            selector: "[data-pd-avatar]",
            geometry: false
          });
        }
        if (decorations?.profileEffect && !isVideoValue(decorations.profileEffect)) {
          checks.push({
            selector: "[data-pd-effect]",
            geometry: false
          });
        }
        if (!sheet && decorations?.frameTop) {
          checks.push({
            selector: '[data-pd-frame="top"]',
            geometry: true
          });
        }
        if (!sheet && decorations?.frameBottom) {
          checks.push({
            selector: '[data-pd-frame="bottom"]',
            geometry: true
          });
        }
        let missing = false;
        const reloadable = [];
        for (const check of checks) {
          let node = null;
          try {
            node = root.querySelector(check.selector);
          } catch {
            continue;
          }
          if (!(node instanceof HTMLImageElement)) {
            missing = true;
            continue;
          }
          reloadable.push(node);
          if (!check.geometry || rootWidth <= 0) continue;
          const edge = node.getAttribute("data-pd-frame") === "top" ? node.style.top : node.style.bottom;
          if (!edge) missing = true;
        }
        for (const img of reloadable) {
          let broken = false;
          try {
            broken = img.complete && img.naturalWidth === 0;
          } catch {
            broken = false;
          }
          if (!broken) continue;
          let attempts = 0;
          let base;
          try {
            attempts = Number.parseInt(
              img.dataset.pdRetries ?? "0",
              10
            );
            if (!Number.isFinite(attempts)) attempts = 0;
            base = img.dataset.pdSrc ?? void 0;
          } catch {
            attempts = 0;
            base = void 0;
          }
          if (!base || attempts >= 2) continue;
          try {
            img.dataset.pdRetries = String(attempts + 1);
            img.src = `${base}${base.includes("?") ? "&" : "?"}pdretry=${attempts + 1}`;
          } catch {
          }
        }
        if (missing) paint();
      }, 2e3);
      onDispose.push(() => {
        window.clearInterval(healthTimer);
      });
      paint();
      return () => {
        alive = false;
        for (const stop of onDispose.splice(0)) {
          try {
            stop();
          } catch {
          }
        }
        for (const cleanup of cleanups.splice(0)) {
          try {
            cleanup();
          } catch {
          }
        }
      };
    }
  });
  return () => {
    try {
      section.dispose();
    } catch {
    }
  };
}
function paintPreview2(thumbs, note, count, userId, decorations, store) {
  thumbs.textContent = "";
  const slots = Object.entries(decorations ?? {}).filter((entry) => entry[1]);
  count.textContent = slots.length > 0 ? `(${slots.length})` : "";
  if (slots.length === 0) {
    note.textContent = ctxNote(userId, false);
    const empty = document.createElement("span");
    empty.className = "zam-pd-hint";
    empty.textContent = "No decorations yet.";
    thumbs.appendChild(empty);
    return;
  }
  note.textContent = ctxNote(userId, true);
  for (const [slot, value] of slots) {
    const cell = document.createElement("div");
    cell.className = "zam-pd-preview";
    cell.title = slot;
    const width = slot === "avatarDecoration" || slot === "profileEffect" ? 0 : 96;
    const url = store.httpUrl(value.mxc, width);
    if (!url) continue;
    if (isVideoValue(value)) {
      const video = document.createElement("video");
      video.src = url;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      void video.play().catch(() => {
      });
      cell.appendChild(video);
    } else {
      const img = document.createElement("img");
      img.src = url;
      img.alt = "";
      img.draggable = false;
      cell.appendChild(img);
    }
    thumbs.appendChild(cell);
  }
}
function ctxNote(userId, has) {
  void userId;
  return has ? "Equipped Discord-style flair, rendered by this plugin." : "Nothing equipped. Upload flair in Settings \u2192 Account \u2192 Profile decorations.";
}
function clearDressing(cleanups) {
  for (const cleanup of cleanups.splice(0)) {
    try {
      cleanup();
    } catch {
    }
  }
}
function findCardAvatar(root) {
  let found = null;
  try {
    for (const img of root.querySelectorAll("img")) {
      if (!(img instanceof HTMLImageElement)) continue;
      if (img.closest("[data-pd-avatar],[data-pd-effect],[data-pd-frame]")) {
        continue;
      }
      if (avatarBoxOf(img)) {
        found = img;
        break;
      }
    }
  } catch {
    return null;
  }
  return found;
}
function isSheetLayout() {
  try {
    return window.matchMedia("(hover: none)").matches || window.matchMedia("(pointer: coarse)").matches;
  } catch {
    return false;
  }
}
var FRAME_DESIGN_INNER_WIDTH = 1200;
var FRAME_OVERFLOW_TOP = 280;
var FRAME_OVERFLOW_BOTTOM = 202;
var FRAME_OVERFLOW_X = 56;
function dressCard(zam, store, section, userId, decorations, cleanups) {
  clearDressing(cleanups);
  if (!decorations) return;
  const sheet = isSheetLayout();
  const frameTop = !sheet ? decorations.frameTop : void 0;
  const frameBottom = !sheet ? decorations.frameBottom : void 0;
  const hasDressing = decorations.avatarDecoration ?? decorations.profileEffect ?? frameTop ?? frameBottom;
  if (!hasDressing) return;
  const root = findCardRoot(section);
  if (!root) return;
  const disposables = [];
  const remove = (node) => {
    try {
      node.remove();
    } catch {
    }
  };
  if (needsPositioning(root)) {
    try {
      disposables.push(zam.dom.style(root, { position: "relative" }));
    } catch {
    }
  }
  const overflow = (() => {
    try {
      return window.getComputedStyle(root).overflow;
    } catch {
      return "";
    }
  })();
  if (frameTop || frameBottom) {
    if (overflow !== "visible") {
      try {
        disposables.push(zam.dom.style(root, { overflow: "visible" }));
      } catch {
      }
    }
  }
  if (decorations.avatarDecoration) {
    const img = findCardAvatar(root);
    const box = img && avatarBoxOf(img);
    const anchor = box?.parentElement ?? null;
    const url = store.httpUrl(decorations.avatarDecoration.mxc);
    if (img && box && anchor && url) {
      try {
        if (window.getComputedStyle(anchor).position === "static") {
          disposables.push(
            zam.dom.style(anchor, { position: "relative" })
          );
        }
      } catch {
      }
      const overlay = document.createElement("img");
      overlay.setAttribute("data-pd-avatar", "yes");
      overlay.className = "zam-pd-avatar";
      overlay.src = url;
      try {
        overlay.dataset.pdSrc = url;
      } catch {
      }
      overlay.alt = "";
      overlay.draggable = false;
      anchor.appendChild(overlay);
      try {
        placeAvatarOverlay(overlay, box, anchor);
      } catch {
      }
      cleanups.push(() => remove(overlay));
    }
  }
  if (decorations.profileEffect && !isVideoValue(decorations.profileEffect)) {
    const url = store.httpUrl(decorations.profileEffect.mxc);
    if (url) {
      const effect = document.createElement("img");
      effect.setAttribute("data-pd-effect", "yes");
      effect.className = "zam-pd-effect";
      effect.src = url;
      try {
        effect.dataset.pdSrc = url;
      } catch {
      }
      effect.alt = "";
      effect.draggable = false;
      root.appendChild(effect);
      cleanups.push(() => remove(effect));
    }
  }
  const frame = (kind, value) => {
    if (isVideoValue(value)) return;
    const url = store.httpUrl(value.mxc);
    if (!url) return;
    const img = document.createElement("img");
    img.setAttribute("data-pd-frame", kind);
    img.className = `zam-pd-frame zam-pd-frame--${kind}`;
    img.alt = "";
    img.draggable = false;
    img.src = url;
    try {
      img.dataset.pdSrc = url;
    } catch {
    }
    try {
      const cardWidth = root.getBoundingClientRect().width || root.offsetWidth || 0;
      if (cardWidth > 0) {
        const scale = cardWidth / FRAME_DESIGN_INNER_WIDTH;
        const width = cardWidth + 2 * FRAME_OVERFLOW_X * scale;
        img.style.width = `${width}px`;
        if (kind === "top") {
          img.style.top = `${-FRAME_OVERFLOW_TOP * scale}px`;
          img.style.bottom = "auto";
        } else {
          img.style.bottom = `${-FRAME_OVERFLOW_BOTTOM * scale}px`;
          img.style.top = "auto";
        }
      }
    } catch {
    }
    root.appendChild(img);
    cleanups.push(() => remove(img));
  };
  if (frameTop) frame("top", frameTop);
  if (frameBottom) frame("bottom", frameBottom);
  cleanups.push(() => {
    for (const disposable of disposables.splice(0)) {
      try {
        disposable.dispose();
      } catch {
      }
    }
  });
}

// src/profile-decorations/styles.ts
var PROFILE_DECORATIONS_CSS = `
.zam-pd-section {
    margin: 0;
    padding: 12px;
    border: 1px solid var(--zam-divider, #3f4147);
    border-radius: 8px;
    background: var(--zam-bg-secondary, #2b2d31);
    color: var(--zam-text-primary, #f2f3f5);
    font-size: 12px;
    line-height: 1.4;
}
.zam-pd-title {
    margin: 0 0 2px;
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--zam-text-muted, #949ba4);
}
.zam-pd-note {
    margin: 0 0 10px;
    color: var(--zam-text-muted, #949ba4);
    font-size: 11px;
}
/* Profile-card dropdown, mirroring the sessions field: a header button
   with a chevron and a count, with the previews hidden until expanded so
   the section can never overflow the card. */
.zam-pd-dropdown {
    margin: 0;
}
.zam-pd-dropbtn {
    display: flex;
    align-items: center;
    gap: 4px;
    width: 100%;
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    color: var(--zam-text-muted, #949ba4);
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    text-align: start;
    cursor: pointer;
}
.zam-pd-dropbtn:hover {
    color: var(--zam-text-primary, #f2f3f5);
}
.zam-pd-chev {
    flex: 0 0 auto;
    width: 12px;
    height: 12px;
    transition: transform 0.15s ease;
}
.zam-pd-dropbtn[aria-expanded="true"] .zam-pd-chev {
    transform: rotate(90deg);
}
.zam-pd-droplabel {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.zam-pd-dropcount {
    flex: 0 0 auto;
    font-weight: 600;
}
.zam-pd-dropbody {
    margin-top: 8px;
    min-width: 0;
}
.zam-pd-dropbody[hidden] {
    display: none;
}
.zam-pd-thumbs {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
}
.zam-pd-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 0;
    border-top: 1px solid var(--zam-divider, #3f4147);
}
.zam-pd-row:first-of-type {
    border-top: 0;
}
.zam-pd-preview {
    position: relative;
    flex: 0 0 auto;
    width: 48px;
    height: 48px;
    overflow: hidden;
    border-radius: 8px;
    background: var(--zam-bg-tertiary, #1e1f22);
}
.zam-pd-preview img,
.zam-pd-preview video {
    width: 100%;
    height: 100%;
    object-fit: contain;
}
.zam-pd-preview--empty {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--zam-text-muted, #949ba4);
    font-size: 16px;
}
.zam-pd-meta {
    flex: 1 1 auto;
    min-width: 0;
}
.zam-pd-name {
    color: var(--zam-text-primary, #f2f3f5);
    font-size: 13px;
    font-weight: 600;
}
.zam-pd-hint {
    margin: 2px 0 0;
    color: var(--zam-text-muted, #949ba4);
    font-size: 11px;
}
.zam-pd-file {
    display: block;
    margin-top: 4px;
    max-width: 100%;
    color: var(--zam-text-muted, #949ba4);
    font-size: 11px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.zam-pd-status {
    margin: 4px 0 0;
    font-size: 11px;
}
.zam-pd-status--busy {
    color: var(--zam-text-muted, #949ba4);
}
.zam-pd-status--error {
    color: rgb(var(--zam-danger-rgb, 240, 71, 71));
}
.zam-pd-status--ok {
    color: #23a55a;
}
.zam-pd-actions {
    display: flex;
    flex: 0 0 auto;
    gap: 6px;
}
.zam-pd-btn {
    padding: 6px 10px;
    border: 0;
    border-radius: 6px;
    background: var(--zam-bg-tertiary, #1e1f22);
    color: var(--zam-text-primary, #f2f3f5);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
}
.zam-pd-btn:hover:not(:disabled) {
    background: var(--zam-bg-hover, #35373c);
}
.zam-pd-btn:disabled {
    opacity: 0.5;
    cursor: default;
}
.zam-pd-btn--primary {
    background: var(--zam-accent, #5865f2);
    color: #fff;
}
.zam-pd-btn--primary:hover:not(:disabled) {
    background: var(--zam-accent-hover, #4752c4);
}
.zam-pd-stock {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
}
.zam-pd-stock-label {
    width: 100%;
    color: var(--zam-text-muted, #949ba4);
    font-size: 11px;
}
.zam-pd-stock-btn {
    width: 40px;
    height: 40px;
    padding: 2px;
    border: 1px solid var(--zam-divider, #3f4147);
    border-radius: 8px;
    background: var(--zam-bg-tertiary, #1e1f22);
    cursor: pointer;
}
.zam-pd-stock-btn:hover:not(:disabled) {
    border-color: var(--zam-accent, #5865f2);
}
.zam-pd-stock-btn:disabled {
    opacity: 0.5;
    cursor: default;
}
.zam-pd-stock-btn img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
}
/* Own nodes layered over Zam's avatars and rows. Geometry for the avatar
   decoration is measured inline (see placeAvatarOverlay): it sits on the
   avatar box's parent, outside the box's overflow-hidden squircle, so the
   art overhangs the avatar instead of being cropped to it. max-width/height
   are unset because Tailwind's preflight clamps images to 100% of their
   container, which would shrink the overhang back to the avatar footprint
   while the measured left/top still assume the full size (a left shift). */
.zam-pd-avatar {
    position: absolute;
    z-index: 1;
    max-width: none;
    max-height: none;
    object-fit: contain;
    pointer-events: none;
}
.zam-pd-frame {
    position: absolute;
    left: 50%;
    width: 100%;
    max-width: none;
    pointer-events: none;
}
/* Frames hug the card edge by default; dressCard replaces that with
   Discord's design-grid compositing (see the FRAME_OVERFLOW_* constants)
   whenever the card width is known, so the art lands exactly like the
   reference. */
.zam-pd-frame--top {
    bottom: 100%;
    transform: translateX(-50%);
}
.zam-pd-frame--bottom {
    top: 100%;
    transform: translateX(-50%);
}
.zam-pd-effect {
    position: absolute;
    z-index: 1;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
}
.zam-pd-nameplate-video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
}
`;

// src/profile-decorations/main.ts
var stopAll = null;
function onload(zam) {
  const store = new DecorationStore(zam);
  try {
    store.loadOwn();
  } catch (error) {
    console.warn("[profile-decorations] could not load decorations", error);
  }
  const styles = zam.ui.addStyles(PROFILE_DECORATIONS_CSS);
  const settingsPage = zam.ui.addSettingsPage({
    id: "profile-decorations",
    label: "Profile decorations",
    render(el) {
      const pageForm = mountForm(zam, store, (section) => el.appendChild(section));
      return () => {
        try {
          pageForm.dispose();
        } catch {
        }
      };
    }
  });
  const stopAccount = installAccountSection(zam, store);
  const stopOverlays = installOverlays(zam, store);
  const stopProfile = installProfileSection(zam, store);
  try {
    store.republishOwn();
  } catch (error) {
    console.warn(
      "[profile-decorations] could not publish decorations",
      error
    );
  }
  stopAll?.();
  stopAll = () => {
    for (const stop of [stopProfile, stopOverlays, stopAccount]) {
      try {
        stop();
      } catch {
      }
    }
    try {
      settingsPage.dispose();
    } catch {
    }
    try {
      styles.dispose();
    } catch {
    }
    stopAll = null;
  };
}
function onunload() {
  try {
    stopAll?.();
  } catch {
  }
  stopAll = null;
}
var plugin = { onload, onunload };
var main_default = plugin;
export {
  main_default as default,
  onload,
  onunload
};
