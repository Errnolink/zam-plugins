// src/member-presence/presenceText.ts
var MAX_SUBTITLE = 128;
var MINUTE = 6e4;
var HOUR = 60 * MINUTE;
var DAY = 24 * HOUR;
function presenceLabel(presence) {
  switch (presence) {
    case "online":
      return "Online";
    case "unavailable":
      return "Away";
    case "offline":
      return "Offline";
  }
}
function isFiniteTimestamp(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}
function cleanStatusMessage(value) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, MAX_SUBTITLE);
}
function formatRelative(ms, now) {
  const diff = now - ms;
  if (diff < MINUTE) return "Just now";
  if (diff < HOUR) {
    const count = Math.floor(diff / MINUTE);
    return `${count} minute${count === 1 ? "" : "s"} ago`;
  }
  if (diff < DAY) {
    const count = Math.floor(diff / HOUR);
    return `${count} hour${count === 1 ? "" : "s"} ago`;
  }
  if (diff < 7 * DAY) {
    const count = Math.floor(diff / DAY);
    return `${count} day${count === 1 ? "" : "s"} ago`;
  }
  return new Date(ms).toLocaleDateString();
}
function describeActivity(presence, now = Date.now()) {
  if (!presence) return null;
  if (presence.currentlyActive) return "Active now";
  if (isFiniteTimestamp(presence.lastActiveAt)) {
    if (presence.lastActiveAt > now) return "Active now";
    return `Last active ${formatRelative(presence.lastActiveAt, now)}`;
  }
  return null;
}
function isExpired(entry, now) {
  if (entry.kind === "activity" && typeof entry.until === "number") {
    return Number.isFinite(entry.until) && entry.until <= now;
  }
  if (entry.kind === "music" && entry.progress && Number.isFinite(entry.progress.until)) {
    return entry.progress.until <= now;
  }
  return false;
}
function pickPrimaryPresence(entries, now = Date.now()) {
  const current = entries.filter((entry) => !isExpired(entry, now));
  if (current.length === 0) return null;
  return current.find((entry) => entry.kind === "music") ?? current[0] ?? null;
}
function subtitleForRich(entry) {
  if (entry.kind === "music") {
    const track = entry.track.trim().slice(0, MAX_SUBTITLE);
    if (!track) return null;
    const artist = typeof entry.artist === "string" ? entry.artist.trim() : "";
    const line2 = artist ? `${track} \u2014 ${artist}` : track;
    return line2.slice(0, MAX_SUBTITLE) || null;
  }
  const name = entry.name.trim().slice(0, MAX_SUBTITLE);
  if (!name) return null;
  const extra = typeof entry.details === "string" && entry.details.trim() ? entry.details.trim() : typeof entry.state === "string" && entry.state.trim() ? entry.state.trim() : "";
  const line = extra ? `${name} \u2014 ${extra}` : name;
  return line.slice(0, MAX_SUBTITLE) || null;
}
function badgeForRich(entry) {
  if (entry.kind === "music") return "Listening";
  if (entry.kind === "activity") return "Playing";
  return null;
}
function formatClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1e3));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
function musicProgressLine(progress, now) {
  if (!progress) return null;
  const { since, until } = progress;
  if (!isFiniteTimestamp(since) || !Number.isFinite(until) || until <= since) {
    return null;
  }
  if (now >= until) return null;
  if (now >= since) {
    return `${formatClock(now - since)} of ${formatClock(until - since)}`;
  }
  return "Starting soon";
}
function activityTimeLine(entry, now) {
  if (typeof entry.since === "number" && isFiniteTimestamp(entry.since)) {
    if (entry.since <= now) {
      const diff = now - entry.since;
      if (diff < MINUTE) return "Started just now";
      if (diff < HOUR) {
        const count = Math.floor(diff / MINUTE);
        return `For ${count} minute${count === 1 ? "" : "s"}`;
      }
      if (diff < DAY) {
        const count = Math.floor(diff / HOUR);
        return `For ${count} hour${count === 1 ? "" : "s"}`;
      }
    }
  }
  if (typeof entry.until === "number" && Number.isFinite(entry.until)) {
    if (entry.until > now) {
      const diff = entry.until - now;
      if (diff < HOUR) {
        const count = Math.max(1, Math.ceil(diff / MINUTE));
        return `${count} minute${count === 1 ? "" : "s"} left`;
      }
    }
  }
  return null;
}
function detailLinesForRich(entry, now = Date.now()) {
  if (entry.kind === "music") {
    const lines2 = [];
    const artist = typeof entry.artist === "string" ? entry.artist.trim() : "";
    const head = artist ? `Listening to ${entry.track} by ${artist}` : `Listening to ${entry.track}`;
    lines2.push(head);
    if (typeof entry.album === "string" && entry.album.trim()) {
      lines2.push(`On ${entry.album.trim()}`);
    }
    if (typeof entry.playerName === "string" && entry.playerName.trim()) {
      lines2.push(`Via ${entry.playerName.trim()}`);
    }
    const progress = musicProgressLine(entry.progress, now);
    if (progress) lines2.push(progress);
    return lines2;
  }
  const lines = [`Playing ${entry.name}`];
  if (typeof entry.details === "string" && entry.details.trim()) {
    lines.push(entry.details.trim());
  }
  if (typeof entry.state === "string" && entry.state.trim() && entry.state.trim() !== entry.details?.trim()) {
    lines.push(entry.state.trim());
  }
  const time = activityTimeLine(entry, now);
  if (time) lines.push(time);
  return lines;
}
function decorationFor(presence, rich, now = Date.now()) {
  const primary = pickPrimaryPresence(rich, now);
  const activity = presence ? describeActivity(presence, now) : null;
  const label = presence ? presenceLabel(presence.presence) : "Offline";
  if (primary) {
    const subtitle = subtitleForRich(primary);
    if (subtitle) {
      const tooltip = [
        detailLinesForRich(primary, now).join("\n"),
        presence?.statusMsg ? `Status: ${cleanStatusMessage(presence.statusMsg)}` : null,
        `${label}${activity && activity !== "Active now" ? ` \u2014 ${activity}` : ""}`
      ].filter((line) => !!line).join("\n");
      return {
        badge: badgeForRich(primary) ?? void 0,
        subtitle,
        tooltip: tooltip || void 0
      };
    }
  }
  const status = presence ? cleanStatusMessage(presence.statusMsg) : "";
  if (status) {
    const tooltip = [
      status,
      `${label}${activity ? ` \u2014 ${activity}` : ""}`
    ].join("\n");
    return { subtitle: status, tooltip };
  }
  if (presence) {
    const tooltip = activity ? `${label} \u2014 ${activity}` : label;
    return { tooltip };
  }
  return null;
}

// src/member-presence/memberPresence.ts
var REFRESH_MS = 6e4;
function decorationOf(zam, userId) {
  let presence = null;
  try {
    presence = zam.matrix.getPresence(userId);
  } catch (error) {
    console.warn("[member-presence] could not read presence", error);
    presence = null;
  }
  let rich = [];
  try {
    rich = zam.presence.get(userId) ?? [];
  } catch (error) {
    console.warn("[member-presence] could not read rich presence", error);
    rich = [];
  }
  try {
    return decorationFor(presence, rich, Date.now());
  } catch (error) {
    console.warn("[member-presence] could not shape presence", error);
    return null;
  }
}
function installMemberPresence(zam) {
  let disposed = false;
  let timer = null;
  const disposables = [];
  disposables.push(
    zam.members.decorate((ctx) => decorationOf(zam, ctx.userId))
  );
  let pending = null;
  const doRefresh = () => {
    pending = null;
    if (disposed) return;
    try {
      zam.members.refresh();
    } catch (error) {
      console.warn("[member-presence] could not refresh", error);
    }
  };
  // Sync fires often; coalesce bursts into one re-render.
  const refresh = () => {
    if (disposed || pending !== null) return;
    pending = window.setTimeout(doRefresh, 500);
  };
  disposables.push(
    zam.events.on("sync", refresh),
    zam.events.on("room-enter", refresh),
    zam.events.on("room-update", refresh)
  );
  timer = window.setInterval(doRefresh, REFRESH_MS);
  doRefresh();
  return () => {
    disposed = true;
    if (pending !== null) {
      window.clearTimeout(pending);
      pending = null;
    }
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
    for (const disposable of disposables) disposable.dispose();
    disposables.length = 0;
  };
}

// src/member-presence/main.ts
var stopPresence = null;
function onload(zam) {
  stopPresence = installMemberPresence(zam);
}
function onunload() {
  stopPresence?.();
  stopPresence = null;
}
var plugin = { onload, onunload };
var main_default = plugin;
export {
  main_default as default,
  onload,
  onunload
};
