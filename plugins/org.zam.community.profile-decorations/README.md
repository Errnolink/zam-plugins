# Profile Decorations

Profile flair for Zam: upload an **avatar decoration**, an
animated **profile effect**, top/bottom **profile frames**, and a **nameplate**
from new upload fields in **Settings → Account → Profile decorations**, and
the plugin renders them on your avatar, profile card, and rows.

| Flair                | Where it shows                                                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Avatar decoration    | Over your avatar in member lists, timelines, profile cards, and the bottom-left account panel                                |
| Profile effect       | Animated overlay across your profile card                                                                                    |
| Profile frame top    | Art extending above your profile card (desktop popout only)                                                                  |
| Profile frame bottom | Art extending below your profile card (desktop popout only)                                                                  |
| Nameplate            | Background behind your rows in the member list and DM list, and behind the bottom-left account panel (image or looping WebM) |

Every profile card also gets a **Profile decorations** dropdown (like the
sessions field) previewing that user's equipped flair.

Outside the profile card, animated avatar decorations and video nameplates
rest on their first frame and play only while you hover that row or message.
On the profile card they always play. To have them play everywhere, all the
time, turn on **Always animate** in the plugin's settings.

## Uploading

Open **Settings → Account** and find **Profile decorations** next to your
avatar and display name. Each row takes one file (PNG, JPEG, GIF, WebP,
AVIF, JPEG XL, or SVG; nameplates also take WebM, up to 8 MB):

1. **Upload** picks and uploads the file to your homeserver's media store.
2. The preview updates immediately; **Remove** clears that slot.

The `src/profile-decorations/example_images/example_assets/` folder in this repo has one of each type
to try: `avatar_decoration.png` (animated), `profile_effects.png` (animated),
`profile_frame_top.png`, `profile_frame_bottom.png`, and `nameplate.webm`.

## SVG

SVG decorations are shown only through Zam's own sanitizer
(`zam.matrix.getImageUrl`, which runs DOMPurify's SVG profile: no scripts,
event handlers, `javascript:` links, `<foreignObject>` or external
references). They are never shown from a raw media URL, not even as the
local preview before the upload finishes, so on Zam versions without that
API an SVG decoration simply doesn't show.

## Stock decorations

Some rows have an **Or pick one:** strip with built-in decorations:

- Avatar decoration: Santa hat, Birthday hat, Fedora, Crown, and Cat ears,
  drawn at twice the avatar's size so the headwear has room.
- Profile effect: Snowfall and Santa's sleigh (animated).
- Profile frame (top) and (bottom): Christmas lights (twinkling).

Clicking one uploads it like any other decoration. Each stock item is
uploaded once per account and reused after that. The animated ones ship as
plugin asset files under `assets/stock/`.

## What other people see

- Your decorations sync to your other devices through account data.
- On servers with extended profiles (MSC4133), they also publish to a
  `org.zam.community.decorations` profile property, so other users running
  this plugin render your flair. Servers without extended profiles fall back
  to account data plus local storage, which are self-only: you see your own
  decorations, and everyone else sees theirs.
- Nothing else is uploaded. The plugin never sends messages, receipts, tags,
  or room state, and it never moves or removes Zam's DOM nodes — it only
  decorates rows with reversible inline styles plus its own overlay nodes,
  which are removed when the plugin unloads.

## Limits

- Nameplates dress member-list rows, DM rows, and the bottom-left account
  panel; assistive tech may still follow Zam's underlying DOM order rather
  than the visual one.
- Video nameplates loop muted.
- Profile frames are desktop-popout art: in the mobile bottom-sheet layout
  they stay off, since there are no card edges for them to wrap.
- Avatars inside message link embeds and read-receipt clusters are left
  alone: they show other users, but carry no user marker, so attributing a
  decoration there would paint the wrong person's flair.
- Profile frames extend beyond the card, so the card's clipping is lifted
  while frames are equipped.
