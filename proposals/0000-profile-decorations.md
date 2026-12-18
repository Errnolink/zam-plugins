# MSC0000: Profile decorations

Many chat platforms let people dress up their identity with cosmetic flair: a
hat or ring drawn around their avatar, an animated effect over their profile
card, a background behind their name in member lists. Matrix has no shared
way to express this, so any client that offers it can only show a user their
own decorations.

[MSC4133](https://github.com/matrix-org/matrix-spec-proposals/pull/4133)
(extended profiles) gives us arbitrary per-user profile fields. This proposal
defines one such field, `org.zam.community.decorations`, that holds a user's decorations as
media references plus a small amount of rendering metadata, so that any
client can draw them consistently.

It is already deployed by the `org.zam.community.profile-decorations` plugin
for the Zam client.

## Proposal

### The profile field

A user's decorations are published as the extended profile field
`org.zam.community.decorations`. Its value is a JSON object keyed by *slot*. Each slot holds
at most one decoration. Slots that are not in use are omitted.

```json
{
  "avatarDecoration": {
    "mxc": "mxc://example.org/AbCdEfGhIjKl",
    "mime": "image/png",
    "name": "Party hat",
    "scalePct": 200
  },
  "profileEffect": {
    "mxc": "mxc://example.org/MnOpQrStUvWx",
    "mime": "image/svg+xml",
    "name": "Snowfall"
  },
  "nameplate": {
    "mxc": "mxc://example.org/YzAbCdEfGhIj",
    "mime": "video/webm",
    "name": "Aurora"
  }
}
```

It is read and written with the MSC4133 endpoints:

* `GET /_matrix/client/v3/profile/{userId}/org.zam.community.decorations`,
  or as part of `GET /_matrix/client/v3/profile/{userId}`
* `PUT /_matrix/client/v3/profile/{userId}/org.zam.community.decorations`
  with body `{"org.zam.community.decorations": { ... }}`
* `DELETE /_matrix/client/v3/profile/{userId}/org.zam.community.decorations`

Setting or removing one slot replaces the whole object. When the last slot is
removed, clients SHOULD `DELETE` the field rather than write `{}`.

### Decoration values

Each slot's value is an object with these keys:

| Key        | Type    | Required | Description |
|------------|---------|----------|-------------|
| `mxc`      | string  | yes      | An `mxc://` URI of the decoration media. |
| `mime`     | string  | yes      | The media's MIME type, lowercase. See the per-slot list below. |
| `name`     | string  | no       | A human-readable name, at most 128 characters. Shown in tooltips and pickers. Clients SHOULD NOT fill it from the uploaded file's name. |
| `scalePct` | integer | no       | `avatarDecoration` only: the decoration's size as a whole percent of the avatar's size. 100 to 250. Default 130. |

`scalePct` is an integer because the value may be carried into events (for
example by servers that copy profile fields into membership events), and
canonical JSON forbids floats.

Receivers MUST ignore a slot whose value is not an object, whose `mxc` is not
a valid `mxc://` URI, or whose `mime` is not allowed for that slot. They MUST
ignore a `scalePct` that is not an integer in range and use the default
instead. They MUST ignore slot names and value keys they do not understand.

Senders MUST NOT publish values receivers would reject; for example, a
client that offers larger or smaller avatar decorations clamps `scalePct`
into range before publishing.

### Slots

| Slot               | Allowed MIME types | Where it is drawn |
|--------------------|--------------------|-------------------|
| `avatarDecoration` | images             | Over the user's avatar, wherever it appears. |
| `profileEffect`    | images             | Over the user's whole profile card. |
| `frameTop`         | images             | Hanging off the top edge of the profile card. |
| `frameBottom`      | images             | Hanging off the bottom edge of the profile card. |
| `nameplate`        | images, `video/webm` | Behind the user's row in member lists and DM lists. |

"Images" means `image/png`, `image/jpeg`, `image/gif`, `image/webp`,
`image/avif`, `image/jxl` and `image/svg+xml`. Animated PNG and WebP use the
still-image MIME types.

Clients are free to support only some slots and to draw them in only some
places. Rendering guidance follows; it is not normative except where it says
MUST, but following it means a decoration authored for one client looks right
in another.

#### `avatarDecoration`

Drawn centered over the avatar, sized to `scalePct`% of the avatar's width
and height, with `object-fit: contain`. It is not clipped to the avatar's
shape. Indicators such as presence dots draw above it. Users without an
avatar picture (who are shown with an initial) are decorated the same way.

Artists should author avatar decorations as a square with the avatar
occupying the central `100 / scalePct` of each side.

#### `profileEffect`

Drawn over the full profile card (`object-fit: cover`), above its background
and below nothing that needs pointer input; it MUST NOT intercept clicks.

#### `frameTop` and `frameBottom`

Frames are drawn against a 1200-unit-wide design grid that matches the inside
width of the profile card. The frame image is 1312 units wide (56 units
overhang on each side). `frameTop` extends 280 units above the card's top
edge; `frameBottom` extends 139 units below its bottom edge. All units scale
by `cardWidth / 1200`.

Frames suit floating, popout-style cards. Clients MAY skip them in layouts
with no card edges, such as full-width bottom sheets.

#### `nameplate`

Drawn as the background of the user's row (`cover`, centered), under the
row's content. A `video/webm` nameplate loops muted and has no audio.

### Animation

Animated decorations can be distracting in lists. Clients SHOULD show a still
frame of animated avatar decorations and nameplates in lists, and play them
when the row is hovered or focused, unless the user opts in to always
animating. When the platform asks for reduced motion, clients SHOULD keep
list decorations still, even on hover. On a profile card that the user has
opened, decorations MAY always animate.

### Media

Decoration media is ordinary content-repository media, fetched with
authenticated media
([MSC3916](https://github.com/matrix-org/matrix-spec-proposals/pull/3916))
through the viewer's own homeserver. Decorations are never referenced by
`https` URL, so viewing a decoration does not reveal the viewer's IP address
to a third party.

Clients SHOULD reject uploads larger than 8 MiB. Clients SHOULD fetch the
full media (`download`) for avatar decorations rather than a server
thumbnail, since some servers flatten animated images when thumbnailing.

### Decoration catalogues (informative)

Clients may offer ready-made decorations from catalogues. A catalogue entry is
never referenced from the profile: the client downloads the file, verifies
it, uploads it to the user's homeserver and publishes the resulting `mxc://`
URI. This keeps the profile field self-contained, so a catalogue going away
does not break anyone's decorations, and viewers never contact the catalogue.
The catalogue format is out of scope for this proposal.

## Potential issues

* **One decoration per slot.** Users cannot stack two avatar decorations. This
  keeps rendering predictable; a future MSC could make a slot an array.
* **No version field.** Evolution relies on optional, additive keys that old
  receivers ignore. A breaking change would need a new field name.
* **Client-declared MIME.** `mime` is what the uploader said, not what the
  bytes are. Receivers should handle media that fails to decode by not
  drawing it.
* **Remote media availability.** A viewer on another homeserver only sees a
  decoration if their server can fetch the uploader's media.
* **Field size.** MSC4133 caps a user's whole profile at 64 KiB. A full set of
  decorations is well under 1 KiB.
* **Freshness and fetch volume.** There is no push notification when someone
  changes their decorations, and rendering a member list may require a
  profile lookup per member. Clients SHOULD cache results (including "no
  decorations") for several minutes, deduplicate in-flight requests, refetch
  stale entries in the background, and refetch when the user opens someone's
  profile card.

## Alternatives

* **Account data.** Private to the user, so nobody else can see it. Clients
  can still mirror their own set there to sync across devices.
* **Room state or member event content.** Per-room decorations would let
  users dress differently per room, but means re-sending state in every room
  and does not cover DMs, profile cards outside rooms or user directory
  results. Per-room overrides could be layered on later.
* **One profile field per slot** (`org.zam.community.decorations.avatar`,
  ...). Would allow
  slot-level updates without rewriting the set, at the cost of many more
  fields to fetch and no atomic changes. The set is small enough that
  rewriting it is cheap.
* **Catalogue IDs instead of media.** Referencing `{store, id}` would save
  uploads, but makes every viewer contact a third-party server and breaks
  when the catalogue changes.

## Security considerations

* **SVG.** SVG can contain scripts and external references. Clients MUST
  render SVG decorations in a way that cannot run script or load external
  resources (for example, as an `<img>` source from a sanitized blob), and
  MUST NOT inline it into their document.
* **Spoofing UI.** A decoration could imitate interface elements, badges
  ("verified", "admin") or other users. Clients should keep trust indicators
  outside decoration layers and draw them above decorations.
* **Overlays.** Effects and frames must not intercept input, and clients
  should bound frames to the stated overhang so a decoration cannot cover
  unrelated parts of the screen.
* **Abuse.** Decorations are as visible as avatars and carry the same
  moderation concerns. Clients MAY let users hide other people's
  decorations. Servers can apply their existing media
  moderation to decoration uploads.
* **Resource use.** Large or long animations can cost CPU and memory. Clients
  may cap decoded size, downscale still frames, and decline to animate.

## Field name

This proposal uses `org.zam.community.decorations` as its only field name,
with no `m.` form: decorations are a cosmetic client feature, and MSC4133
already lets any client define namespaced fields. The name is already in
use, so keeping it means existing decorations keep working.

Clients may also mirror the user's own set in account data under
`org.zam.community.profile-decorations` for cross-device sync; that is an
implementation detail, not part of this proposal.

## Dependencies

This proposal depends on
[MSC4133](https://github.com/matrix-org/matrix-spec-proposals/pull/4133)
(extended profiles). It uses authenticated media from
[MSC3916](https://github.com/matrix-org/matrix-spec-proposals/pull/3916),
which is already in the spec.
