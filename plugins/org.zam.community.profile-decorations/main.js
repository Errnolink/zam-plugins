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
    // A PNG rather than an SVG; rev 2 replaced the first, hand-drawn hat; rev 3 moved it to the top left; rev 4 made it bigger and upright.
    rev: 4,
    png: "iVBORw0KGgoAAAANSUhEUgAAAgAAAAIACAMAAADDpiTIAAADAFBMVEVMaXH/VP8Kcv//WP/+WP//Vv//Wf//Mv8GZfD+WP8Na/3/Wf8Ka/cQbPn/V///WP8Lcv//WP//WP8KbP3/WP8Jcf8HaPYNc/8Kcf8AStX/Vv8Kafb/WP//WP//Wf/7WP8Kcf//Vv8Jcv//WP8Jb/8ASdb/WP8Pcf8QSdj/WP8IZPEJcP//WP8Kcv8Kcf8Xcv/8Wf/3VP//WP/8WP//WP//Wf8KcP//Wf//V/8ATdkAS9f+V///WP//WP8IcP+oYf9Uav+7YP+qYf/mWv6UZP93XfXhW/85bP8edv93Z/8Va//PV/j7WP8xbv/zWv8Eafa7X/8Mcv//Wf/YMtgATNj/W///V/8MdP//Wv8AStfXMNcNcv8Mc/8Kcv8Bc///Wf8ASdX/Xf8AdP8Gc///Vv/VL9X/YP8Lcf8Adv8ATdj/v/8Nff8KcP8AT9wGbv/aM9kDa/8IaPUNdv8GX+wKbPkCUd/4UfgDWOX/U//fON/yS/H3Wv/0TvUEXOiM2f//Y/8DVeLuSO/bNdzqQ+occf8lb/9gaf/TLdTmP+b/xv+R3P8KbvzoMNgubv8Ucf8FY/H/Tv9Xav/eMNeW4P+6Yf/iMdgAZ/8ihf/vW/8TeP9MbP/ZXf+eY/+mYv84bv/oWv8Nef+PZP/RXf/iXf8Zff9Ebf+WZP+vYf//av9juP//uv+I1/9Gof+D0f/8VfzGX/+6Ndj/hv82lf9Rq//uRu1oaf9yaf/+w///zP8tR9kAef8dStr/fv8sjf//sf/kPOP/pv//dP89m/9zxf+c5P+lOdp8Z///nv+JaP+VONf/lf9UQtiLUOx6z/8DXPT4RvI+RNjLNNlbsv9pwP+FPNnyLthmP9hwUusHef8HaP0AUOZ3Pdj/kf/UZ///UPi71f9NX/Q9YvimqP+DZf+/UvMgWOmB3f9Gp/8nd//ka/+q1v+iU/E0W+2mbv+zQuSEjv/uy//psP/ArP/Yzf+1hP/SSu1Lhv8lZvZZjv9Vdf+2c//KZf/yaf/Ykv97mf/6b/8WzUhxAAAArXRSTlMACLGmch/uAQH8K2cQH4xK05g/M1zIQQTocBUJ4PQEJfQsm+bdh7lj/tdUpbL6cn81DceEwVG+RMez1tDKxIXXvcF66zZenty64ZHHx8LH+5z//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////lZbJ70AAAAJcEhZcwAAA+gAAAPoAbV7UmsAACAASURBVHja7Z13cFPXurdNzTG9hxA4AULogSQk5CYkOf227947o23vLRlpa6wtIbnKsmxjg7BlwDbgIvfehCtgYwMGGzC9914DJ4T0ds7J6e3eO3etLRnkLnP++FR+z2QGB2ZgZu1nvau/r48PAAAAAMA/yA98fEbPmfy8+ANlifHmzsPLRz35f+D5TJw6eTT99cUXX/T5wQdEgD2TR6BVvIYXlyx/debghbTzD160aNE44/ZTO1v+dd7zaBkvYdRya5g0dNHo5yeOC7VarXppy86Em4WLIIDXCPDOlcQo6dTJyyfPNEqlUl5Rc/hwYSgE8CIBPgxMTCN93yqVSyQSuURvMOiNsyGAFwngn6gzKhQKiQ2dTie1QgDvWAESnicChEdFSsTvH6Y36PV6Q5h1tg8Wgt6yCnjnw/CAgHiJ1Nb7w8h/YVJRAODp/X/UC68Q3o2JiooXI4BOX9hyg9JYM+ffJyIEeDwL51+JiYnxT4w2Sm0DgGHPztSGhoTUmzXqmqWYBXj67O+Vd/1jwsPp+G8XQBdWs+fEnj17ThzW7TnZuGgEYoBHM/rdK4kxMeGJkcaO+b9EHmawc+Lyl/qloxAEPFyA6LTo6OiwJ9+fxgAbuprCYsPMwTgS8HABItOkRqPD9yfTQL1eR35VGApqDhdOnYhW8mwBwuN1UokjYUSAMPqDwdCy88QcCODRk8AX3gm4ohDnfwr7JFBf2NjSWGPQ68IKG3emQgBPZ8q7VzpFALoMPNVwgu4Fnmg4hQjg4+kbQS8ufOfKlXiyCxAZm2nfCGpsbLxxo9BAfric+iXmAB6vwMJ3A/wzJdLIYPtWcJi+IGz75cMGHZ0D4GKQF8SAKe+Ex8RG6yKjJfZZgCGs8HBNGDGh8PDSiS+ikTzbAKLAKzFEAKPxyVSA3gcII2fDintpU7AT6AW88mFkmkTRaS9Ap1OQq0Gh/EK0jhcMAq/E3Lc6rgTotzfq7t+/P2c2poBeEQFi7nfaC6TR3xid+OGHr+AgwAsY8cK7mWFPBSAbw5FRmffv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"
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
