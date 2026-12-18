# Zam decorations

The official store for the [Profile Decorations](../plugins/org.zam.community.profile-decorations)
plugin. The plugin reads [`index.json`](index.json) from this folder on
GitHub, so adding an item here makes it available without a plugin update.

## Making your own store

Anyone can publish a store: put an `index.json` and its files in a public
folder served over https (a GitHub repo works:
`https://raw.githubusercontent.com/<you>/<repo>/main/index.json`). People
add it under **Decoration stores** in the plugin's settings. Only publish
art you have the rights to share.

### `index.json`

```json
{
  "format": 1,
  "name": "My decorations",
  "items": [
    {
      "id": "snowfall",
      "name": "Snowfall",
      "slot": "profileEffect",
      "rev": 1,
      "file": "effects/snowfall.svg",
      "thumb": "thumbs/snowfall.png",
      "mime": "image/svg+xml",
      "sha256": "…",
      "size": 31886,
      "thumbSha256": "…"
    }
  ]
}
```

| Field | |
| --- | --- |
| `format` | Always `1`. |
| `name` | The store's name, shown above its items in the picker. |
| `id` | Lowercase letters, digits and dashes; unique in the store. |
| `name` (item) | Tooltip in the picker. |
| `slot` | `avatarDecoration`, `profileEffect`, `frameTop`, `frameBottom` or `nameplate`. |
| `rev` | Bump it when you change the file, so people who pick it again get the new one instead of their earlier upload. |
| `file` | The decoration, relative to `index.json` (or an absolute `https://` URL). PNG, JPEG, GIF, WebP, AVIF, JPEG XL or SVG; WebM for nameplates only. At most 8 MB. |
| `thumb` | Optional picker thumbnail: PNG, JPEG, GIF or WebP, about 80×80, at most 256 KB. |
| `mime`, `sha256`, `size`, `thumbSha256` | Must match the files; the plugin refuses a file that doesn't. |
| `scalePct` | Optional, avatar decorations: size as a whole percent of the avatar, 100 to 250 (default 130). |

You don't have to fill in `mime`, `sha256`, `size` and `thumbSha256` by
hand: from a checkout of this repo, run

```sh
node scripts/decorations-index.mjs path/to/your/index.json
```

It fills them in from the files next to the index and reports any item
the plugin would reject.

### Art guidelines

- Profile effects cover the whole profile card (`object-fit: cover`):
  450×675 is a good canvas. Keep them transparent.
- Frames are drawn above and below the card on a grid 1200 units wide (the
  card's inner width): the image is 1312 units wide, overhanging 56 on each
  side. A top frame's top edge sits 280 units above the card; a bottom
  frame's bottom edge sits 139 units below it. See the Christmas lights.
- For animation, an SVG with SMIL (`<animateTransform>`, `<animate>`) is
  smooth at any frame rate and far smaller than an animated PNG. Zam's
  sanitizer keeps those, `<use href="#…">`, gradients and filters, and
  strips scripts, event handlers and external references.
