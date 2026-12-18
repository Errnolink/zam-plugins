# Game events, version 2

Every multiplayer game widget stores its games as room events of its own type
(`moe.crafty.<game>`). Version 1 named a game with a random id in
`content.game`, and a device had to read the room's whole history of that type
to rebuild a game. Version 2 names a game by the event id of the event that
created it (its **genesis event**) and links every game event to the events
before it, so a game can be fetched on its own, newest first or all at once.

## Fields

Genesis event (the event that creates the game, today's `kind: "new"` or
similar):

```json
{
    "kind": "new",
    "moe.crafty.game": { "v": 2, "bundle": "com.zam.four-in-a-row" },
    "...": "the widget's own fields, unchanged"
}
```

- It has no `game` field. The game id is its `event_id`.

Every later event of the game:

```json
{
    "kind": "move",
    "game": "$genesisEventId",
    "prev_events": ["$latestEventIdTheSenderKnew"],
    "m.relates_to": { "rel_type": "moe.crafty.game", "event_id": "$genesisEventId" },
    "moe.crafty.game": { "v": 2, "bundle": "com.zam.four-in-a-row" },
    "...": "the widget's own fields, unchanged"
}
```

- `game` is kept (equal to the genesis id) so code that groups events by
  `content.game` keeps working.
- `prev_events` lists the game's **heads** when the event was sent: the game
  events (genesis included) that no other known game event names in its
  `prev_events`. Usually one id; two or more when two players sent at the same
  time. This makes the game a DAG, like Matrix's own room DAG.
- `m.relates_to` lets the homeserver index the game: `/relations` on the
  genesis event returns every event of the game, even in encrypted rooms
  (relations stay in the clear).
- The event that ends the game, when its sender knows it does, adds
  `"over": true` and, when there is one, a `"result"` inside `moe.crafty.game`:

```json
"moe.crafty.game": {
    "v": 2,
    "bundle": "com.zam.four-in-a-row",
    "over": true,
    "result": { "winners": ["@a:example.org"], "scores": { "@a:example.org": 1, "@b:example.org": 0 } }
}
```

  `winners` is empty for a draw. `scores` (integers only: unencrypted rooms
  reject floats) is optional. Zam reads `over` to stop listing a game as live.

## Loading

1. Quick read: `read_events` of the widget's type with a small limit (100).
   Every event names its game: `m.relates_to.event_id` (v2), its own
   `event_id` for a v2 genesis, or `content.game` (v1).
2. For each v2 game whose events are not all in hand, read the game itself:
   `org.matrix.msc3869.read_relations` on the genesis id with
   `rel_type: "moe.crafty.game"` (no `event_type`: encrypted events carry
   `m.room.encrypted` on the server), following `next_batch`; and the genesis
   event with Zam's `moe.crafty.read_event` action (`{event_id}` →
   `{event}`), or from the quick read when it is there.
3. Order a game's events topologically by `prev_events`, ties broken by
   `origin_server_ts` then `event_id`. A `prev_events` id that is missing is a
   gap: fetch it with `moe.crafty.read_event` (walk back until the chain
   meets known events), or reread the relations.
4. The full read of older history (`read_events` with a large limit) still
   runs, after the lobby is shown, for v1 games and old finished games. The
   lobby says it is loading while it runs.

Clients without `moe.crafty.read_event` (other clients, older Zam) answer it
with an error: fall back to the relations read and the full history read.

## v1 games

Games started before version 2 keep working: their events have a string
`content.game` and no `moe.crafty.game`. They are read and played as before.
New games are always version 2.

## Shared code

The `ZAM GAMES` block in each game widget (identical in every game widget, like
the `ZAM WIDGET API CLIENT` block) implements the fields, the DAG and the
loading above, the live-games list and the leaderboard.

The source is `src/widget-shared/zam-games.js`. Edit that file, then run
`pnpm sync:widgets` from the repo root: it copies the block into every widget
that carries the markers and writes the ES module copy for `src/wyrm-hunt`.
Never edit a copy. A new game widget gets the block once: paste a placeholder
right after the `END ZAM WIDGET API CLIENT` line, made of the `/* ====` banner
line, a ` * ZAM GAMES - identical in every game widget` line and the
`END ZAM GAMES` line (everything between the banner and the END line is
replaced), then run `pnpm sync:widgets`. The unit tests are
`pnpm test src/widget-shared`.
