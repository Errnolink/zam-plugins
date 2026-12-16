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
    // A PNG rather than an SVG; rev 2 replaced the first, hand-drawn hat; rev 3 moved it to the top left; rev 5 made it bigger on a 180% canvas; rev 6 raised it on a 200% one.
    rev: 6,
    // Drawn at 200% of the avatar, not the usual 130%, so the hat has room.
    scalePct: 200,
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
  "image/webp",
  "image/avif",
  "image/jxl"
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
  avatarDecoration: "Overlays your avatar in member lists, timelines, and profiles. Square transparent PNG, GIF, WebP, AVIF, or JPEG XL.",
  profileEffect: "Animated overlay across your profile card. Transparent PNG, GIF, WebP, AVIF, or JPEG XL.",
  frameTop: "Art above your profile card.",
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
  const images = "image/png,image/jpeg,image/gif,image/webp,image/avif,image/jxl,.avif,.jxl";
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
    return slot === "nameplate" ? "Use a PNG, JPEG, GIF, WebP, AVIF, JPEG XL, or WebM file." : "Use a PNG, JPEG, GIF, WebP, AVIF, or JPEG XL file.";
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
  const out = { mxc: value.mxc, mime, name };
  // Optional per-decoration size, as a whole percent of the avatar (Matrix
  // events reject floats). Older versions ignore it and draw at 130%.
  if (Number.isInteger(value.scalePct) && value.scalePct >= 100 && value.scalePct <= 250) {
    out.scalePct = value.scalePct;
  }
  return out;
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
/** Local cache of the own set, per account: plugin storage is shared by
 *  every account on the device. */
function ownStorageKey(zam) {
  const self = selfUserId(zam);
  return self ? `${STORAGE_KEY}:${self}` : null;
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
    const key = ownStorageKey(this.zam);
    if (Object.keys(next).length === 0 && key) {
      try {
        next = sanitizeDecorations(
          this.zam.storage.get(key, {})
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
      const key = ownStorageKey(this.zam);
      if (key) this.zam.storage.set(key, next);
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
      "Flair for your avatar, profile card, and member rows. Uploads go to your homeserver's media store; people running this plugin see them on servers with extended profiles, and your own decorations sync to your devices."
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
async function uploadFile(zam, store, slot, file, refs, onPreviewUrl, extra = {}) {
  const mime = fileMime(file);
  const problem = fileProblem(slot, mime, file.size);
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
  paintLocalPreview(refs.preview, mime, localUrl);
  try {
    const { mxcUrl } = await zam.matrix.uploadMedia(file, {
      name: file.name || `${slot}${guessExtension(mime)}`,
      type: mime
    });
    await store.saveSlot(slot, {
      mxc: mxcUrl,
      mime,
      name: (file.name || slot).slice(0, 128),
      ...extra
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

function stockStorageKey(zam, item) {
  return `stock-mxc:${selfUserId(zam) ?? ""}:${item.id}:v${item.rev ?? 1}`;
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

function stockExtra(item) {
  return item.scalePct ? { scalePct: item.scalePct } : {};
}

async function applyStock(zam, store, item, refs, onPreviewUrl) {
  const key = stockStorageKey(zam, item);
  try {
    const cached = zam.storage.get(key, null);
    if (typeof cached === "string" && isMxcUrl(cached)) {
      setStatus(refs.status, "busy", "Applying\u2026");
      await store.saveSlot("avatarDecoration", {
        mxc: cached,
        mime: "image/png",
        name: item.name,
        ...stockExtra(item)
      });
      setStatus(refs.status, "ok", "Saved \u2014 showing everywhere for people with this plugin.");
      return;
    }
    setStatus(refs.status, "busy", "Preparing\u2026");
    const blob = item.png ? stockPngBlob(item.png) : await rasterizeStock(item.svg);
    const file = new File([blob], `${item.id}.png`, { type: "image/png" });
    const mxcUrl = await uploadFile(zam, store, "avatarDecoration", file, refs, onPreviewUrl, stockExtra(item));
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
/** A file's MIME type. Browsers that can't decode JPEG XL (or, older ones,
 *  AVIF) report an empty type, so fall back to the extension. */
function fileMime(file) {
  const type = (file.type || "").toLowerCase();
  if (type) return type;
  const name = (file.name || "").toLowerCase();
  if (name.endsWith(".jxl")) return "image/jxl";
  if (name.endsWith(".avif")) return "image/avif";
  return "";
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
    case "image/avif":
      return ".avif";
    case "image/jxl":
      return ".jxl";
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
function decorationScale(value) {
  return value?.scalePct ? value.scalePct / 100 : AVATAR_DECOR_SCALE;
}
function placeAvatarOverlay(overlay, box, anchor, scale = AVATAR_DECOR_SCALE) {
  const boxRect = box.getBoundingClientRect();
  const anchorRect = anchor.getBoundingClientRect();
  const anchorStyle = window.getComputedStyle(anchor);
  const borderLeft = Number.parseFloat(anchorStyle.borderLeftWidth) || 0;
  const borderTop = Number.parseFloat(anchorStyle.borderTopWidth) || 0;
  const x = boxRect.left - anchorRect.left - borderLeft;
  const y = boxRect.top - anchorRect.top - borderTop;
  const width = boxRect.width * scale;
  const height = boxRect.height * scale;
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
      // Directly after the avatar box: positioned, it paints over the box,
      // and later siblings (presence dot, buttons) still paint over it.
      box.after(overlay);
    }
    if (overlay.getAttribute("src") !== url) overlay.src = url;
    try {
      overlay.dataset.pdSrc = url;
    } catch {
    }
    try {
      placeAvatarOverlay(overlay, box, anchor, decorationScale(decorations.avatarDecoration));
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
      store.syncAccount();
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
  return has ? "Equipped flair, rendered by this plugin." : "Nothing equipped. Upload flair in Settings \u2192 Account \u2192 Profile decorations.";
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
      box.after(overlay);
      try {
        placeAvatarOverlay(overlay, box, anchor, decorationScale(decorations.avatarDecoration));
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
   design-grid compositing (see the FRAME_OVERFLOW_* constants) whenever
   the card width is known. */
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
