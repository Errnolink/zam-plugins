# Member Presence

A Zam plugin that shows Discord-style presence information in the room
member list: what someone is doing, beside their name.

- A **Playing** badge and second line from MSC4544 rich presence
  (for example `Chess — Ranked match`).
- A **Listening** badge and `track — artist` line for music presence,
  with album, player, and progress in the tooltip.
- The Matrix custom status message when there is no rich presence.
- A hover tooltip with presence (`Online` / `Away` / `Offline`), last-active
  time, status, and activity details.

Presence dots stay Zam's own; this plugin only fills in the text Zam already
reserves for member badges, second lines, and tooltips.

## How it works

The plugin registers a `zam.members.decorate` function. For each visible
member it reads Zam's curated plugin state — `zam.matrix.getPresence` for
the Matrix presence and `zam.presence.get` for MSC4544 rich presence — and
returns a badge, subtitle, and tooltip. Decorators re-run whenever the list
or `zam.members.refresh()` fires, so the plugin refreshes on sync,
room changes, and once a minute (keeping "last active" labels and expiring
activities accurate).

Nothing is published: the plugin never calls `presence.set`, never sends a
receipt, message, or room state, and never downloads attachments. It only
reads presence Zam already has from your existing Matrix session.

## Privacy

Nothing is uploaded and nothing is stored. Presence shown is whatever your
homeserver already shares with you: Matrix presence can be disabled
server-side (then everyone looks offline), and rich presence only appears
when the other user publishes it. Like Discord, this is presence, not
read-receipt surveillance — it never claims to show what someone has read.

## Requirements

Zam 1.56.0 or newer (the first release with `zam.members.decorate` and
`zam.presence.get`).
