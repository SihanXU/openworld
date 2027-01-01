# Pixel UI components

The game's shared interface: its DOM components, their theme and layout rules, the component workshop and the
browser checks (built in PR #177). New panels are built from these components.

Run the game locally and open `http://127.0.0.1:5173/ui-lab.html` for the interactive component
workshop (`?lang=en` for English). The workshop runs without a world or model service, and is not
included in the production build. It includes inventory, journal, settings and trading examples,
all control states, nested confirmations, keyboard navigation, and screen-edge context menus.

The reusable DOM components live in `packages/runtime/src/ui/components/index.ts`. They receive
content and callbacks; game state and worker messages stay with their callers:

```ts
import { button, createWindow, element } from '@openworld/runtime/src/ui/components/index.ts'

const panel = createWindow({ title: '旅途日志', size: 'md' }, [
  element('p', '', ['渡口的守船人正在等你。']),
])
panel.footer.append(button({ label: '继续旅程', tone: 'primary', onClick: () => panel.hide() }))
panel.show()
// Keep the handle for reuse; call panel.destroy() when its owner is disposed.
```

`mountWindow(surface, { onClose, view, size })` adapts an existing panel without replacing its
business nodes, event handlers or data attributes. It builds fixed header/footer areas around a
scrollable body, remembers focus and scrolling across renders of the same `view`, and integrates
with the shared keyboard manager. Existing `PanelFactory`/`PanelContext` extensions remain valid;
an optional `GamePanel.hide()` releases transient work when a panel closes through any path.
Use `choiceTile({ label, artwork, selected, onClick })` for named item choices. Its separate
art and label rows keep long names aligned; `pixelArtwork()` trims transparent preview padding
and preserves sprite proportions in a 64×48 inset, without modifying the source used in the world.
The building palette in `ui/building.css` arranges these choices into three, two or one column
according to its available width and keeps its header outside the scrolling catalogue.
Use `confirmDialog()` for nested choices and `trackFloating()` for anchored popups; dispose the
tracking callback when its popup closes. `itemSlotHtml()` is the trusted-template adapter for
frame-rendered item grids; pass names and attributes separately, never interpolate player input
into its HTML content.

The theme has one ownership chain, held by CSS layers (`theme.css`: `legacy, theme, components, layout`):
`tokens.css` (the palette, the type scale and the dimensions), `components.css` (shared chrome), then the `layout`
layer: `layout.css` (game compositions and responsive behaviour), `details.css` (the panels' smaller parts and the
HUD's words over the world: a speech slip, a place's name, the zone plate, the experience line, a shop's purse) and
a file per large panel (`inventory.css`, `crafting.css`, `questlog.css`, `skilltree.css`, `worldmap.css`,
`building.css`, `cover.css`, `creator.css`, `fishing.css`). A game's own panels (`games/openworld/client/src/ui/*.css`,
loaded when first opened) are written in `@layer layout` and read the same tokens. A layer beats specificity: the
older content-specific sheets (`game.css`, `polish.css`) are in `legacy` and show only where no later layer speaks,
so a leftover there is fixed by saying the property in `layout`, never by a stronger selector. `research.css` and
the tail of `game.css` are unlayered and beat every layer; that is for the few rules that must.

The look (2026-12-13) is one, everywhere — the title, the HUD, every window, a game's own panels, the workshop
and the boss studio: **night and gilt**. Deep indigo surfaces, gilt hairlines and frames, ivory words; nothing is
rounded but what is a picture (the clock's dial, a skill's medallion, a portrait).

It is **flat** (2026-12-14): every surface of a control is one colour — a window's paper, its head and foot, a
button, a tab, a slot, a tray, a bar's fill. Depth is a hard line, never a blend: a lit line along a raised
thing's top, a dark lip under it, a hairline between two parts. Nothing glows; what is chosen or focused wears a
gilt line. Gilt is an accent — a title, a section's name, a key, the one action, what is held — and never a
surface but the primary button's. Sections of a window are parted by hairlines and space, not by boxes inside
boxes. A colour gradient is left only to a picture (the companion's sky, the fishing water, the skill tree's star
map and medallions, the creator's stage, the cover's title).

- Surfaces, from the deepest: `--ui-void` (outlines, hard shadows), `--ui-night` (a sunk well), `--ui-dusk` (a
  window's paper), `--ui-slate` (a raised card, a button), `--ui-line` / `--ui-line-light` (a hairline, a lit edge).
  What each part is made of, a flat colour each: `--ui-paper-bg`, `--ui-head-bg` (a window's head), `--ui-tray-bg`
  (the HUD's trays), `--ui-button-bg` / `--ui-button-hover`, `--ui-card-bg`, `--ui-well-bg`, `--ui-slot-bg` with
  its line `--ui-slot-line` (an item's slot: a plate a little above the paper, so a dark picture is read on it).
- Words: `--ui-ink` (ivory), `--ui-muted`, `--ui-faint` (what is read last; on a lit, selected surface use
  `--ui-muted`), `--ui-ink-dark` (words on gilt). Text keeps a contrast of 3.2 or more against what it lies on.
- One meaning a colour: gilt (`--ui-gold`, `-light`, `-dark`, `-deep`; `--ui-primary-bg`) is the one action of a
  window and what is of value; lit violet with a gilt rule under it (`--ui-selected-bg`) is what is chosen;
  ember (`--ui-danger` words, `--ui-red` fill) is harm and what cannot be undone; green (`--ui-good`, `--ui-green`)
  is done and enough; `--ui-info` is where and how; lavender (`--ui-spirit`) is the companion and what the world
  is learning. The only light surfaces are gilt ones and the slip of ivory paper a spoken line is written on.
- The type is Fusion Pixel on its 12px grid: `--ui-label` 12 (a count, a key, a note), `--ui-body` and
  `--ui-control` 18 (what is read, a button; the control 12 on a narrow screen), `--ui-title` 24 (a window's title,
  a heading, a spoken line), `--ui-display` 36, `--ui-cover` 48. No other size is used.

The window frame is an original nine-slice SVG (`ui/assets/window-frame.svg`, 36×36 sliced at 12 and drawn 1:1 in
the 12px border, so every pixel lands on one): an outline, a flat gilt band, the night band, a gilt
hairline and the panel's edge, with a flat gilt stud at each corner; `window-frame-small.svg` is the same at 8px (the
building palette). Both are written by `ui/assets/frame.mjs` from the palette's colours
(`node packages/runtime/src/ui/assets/frame.mjs`). Shared icons use a 12×12 pixel grid instead of
platform-dependent symbols.

A window's head is a lighter strip with a gilt diamond before the title and a square close button; its foot a darker
band. Buttons are raised (a light top edge, a dark lip, pressed down when held): slate by default, gilt for the
primary one (`.primary`), ember for danger. Tabs inside a window are words on a line, the open one lit with the
gilt rule under it, and stay as they are under the pointer. Slots are flat plates with a hairline round them,
lighter under the pointer, a gold ring round the one held; a piece of gear's slot is framed in its quality's colour
(`components.css` `.slot.gear.q-*`, the same table as `tooltip.ts` `QUALITY_COLOR`; a common piece has no frame of
its own). A picture in a slot is drawn at a whole multiple of its pixels (2×, 3× on a wide and tall screen) and
never stretched (`object-fit: contain`). Tooltips are dark with a gilt edge and take
their lines' colours from the palette (`tooltip.ts` `TIP`); an item's has no headings (2026-12-15): under the name
the kind and where it is worn on one line, then its numbers, then what it rolled in blue, each group parted from
the next by a gap and told apart by its colour. The HUD's toolbar and skill bar, the panel tabs and the
clock sit on dark trays; the dialogue box wears the window's frame, the speaker's name in gilt over a hairline.
A window that opens takes the focus itself (no ring appears on its close button until Tab is pressed); a
confirmation focuses its safe answer — Cancel when the action is dangerous. The focus ring is gold. An
on/off setting is a `button.ui-switch` with `aria-pressed` (a lever beside its word). The number keys drive the
toolbar or the skill bar (F, `ui/skillbar.ts`; with no active skill yet it says how to get one): the bar they drive is lit and shows its keys, the other
dims. `creator.css` and
`cover.css` compose these controls into the portrait dresser and the two-page new-game flow.
Features, clothing and colours have separate tabs; moving between the traveller and journey
pages keeps the chosen appearance, difficulty and save slot. Only starting an occupied slot
asks for overwrite confirmation.
New panels should use the shared components and the tokens rather than adding another global override or a
colour of their own.

**Few words** (2026-12-15, the bag first; the other panels follow). A panel says nothing twice and nothing a
picture or a place already says: no title where its tab names it, no heading over a part that is plainly what it
is (a grid of slots, a table of numbers), no name beside a picture that shows it (a coin, a heart), no words on a
button whose picture says what it does (its name is its hover text and its `aria-label`), no line that only says
there is nothing ("no profession", a number that is nought). What must be learnt once — which click does what —
waits behind a small hint mark and is shown when it is pointed at. What is left is what is read: names, numbers,
keys. The pictures for this are the runtime's own 12 × 12 drawings (`components/icons.ts`: `sort`, `drop`, `help`,
`heart`, `food` …), one colour, drawn twice over.

OpenWorld's inventory and ground drops use `lsw/Items/Inventory.png`, a transparent atlas of 16×16 sprites.
Each row in [itemIconRows.json](../games/openworld/client/src/itemIconRows.json) corresponds to one row
of the atlas. Each came from a six-column, four-row sheet made with the built-in image generator.
Read each sheet from left to right, starting at the top. The first sheet established the palette,
ink contours and upper-left lighting for the other nineteen. At native size a sprite has at most ten
opaque colours and a transparent background. Keep nearest-neighbour sampling when scaling it.

The bag, toolbar and ground share `itemPicture`. It uses the forged recipe key when available, then
the item type, then the sprite key. A packed fixture uses its contents' sprite until placed. Regional
goods share their base form's picture. The codex and wiki show the form. The sprites in
`Catalog.items` still supply hand animations and workshop prototypes. Games without
`Catalog.itemIcons` use those sprites in the interface too. To check new art, run
`npx vitest run games/openworld/tools/test/item-icons.test.ts` and inspect `/preview.html?s=1#items`.

The bag (`inventory.css`, `menu.ts` `inventoryHead` and `inventoryHtml`; 2026-12-14, its words cut back and its
parts laid out again 2026-12-15) has no box inside a box, and where there is room (980px and wider) it is two panels
side by side on the dimmed world, their heads level, each in the window's frame. Left, the character: a bar that
says who one is (`Lv` and the number in gilt, the profession once there is one), then the figure standing in a
niche (four gilt ticks at its corners; plain, or the game's picture of where the story is: below) between the body's slots — six a side, a hand at the foot of each column, so
the niche is as tall as six slots —, a bar each for health and food with its picture before it and its number
after (side by side where two fit), and under a hairline the numbers, small (12px on an 18–20px line), a table read
across, three to a row: attack and defence always, every other only once it says something (a number that is nought
or none is left out; critical damage waits for a critical chance; good and evil and faith for a deed). An empty body
slot is sunk and shows a quiet ghost of what goes there (the catalogue's `ui.equipSlots`). Right, what is carried:
a bar and not a title (the panel's name is its tab's, kept on the window only as its label) with the purse — the
coin's picture and the sum —, the pack's two buttons as pictures (organize, drop what is held), the hint mark that
lists the bag's keys and the close button; under it the pack, ten slots a row, the toolbar's row first with its keys
in gilt and a gilt line along each slot's foot, the rest scrolling by itself when it runs long. The pack's panel is
only as tall as the pack; the world shows under it, and a click there closes the bag as a click beside a window
does. No part has a heading and nothing has a foot.
Behind the figure (2026-12-16) the niche shows a picture where the game has one: the catalogue's `sheetBackgrounds`,
a list in the story's order, each picture with the fact that brings it. The bag shows the last whose fact the world
holds (`ui/sheetBackground.ts`), so the figure stands in the country of the chapter the story has come to; a game
with no list keeps the plain niche. A picture is upright, three wide to five high, and in flat colours only, as the
interface is; what it has to show is to one side, because the figure stands in the middle, and the figure's ground
is at its foot. It covers the niche and is held at the foot, so a niche of another shape cuts its top or its sides.
The menu fetches the picture as the story comes to it, before the bag is opened, so it is never seen arriving, and
though the bag is drawn again at every change it does not blink (every frame the browser showed over sixteen
redrawings had it). OpenWorld's six — the Frostfang Coast, Cinder Peak and the Scarred March, the Vale of Scales, the
Pale Fens, the White Altar Heights, the Holy City — are drawn by code, `tools/src/art/sheet-backgrounds.ts` →
`public/assets/lsw/Ui/Sheet/` (filled polygons, drawn three times the size and averaged down), and held by
`tools/test/sheet-backgrounds.test.ts`: one for each chapter, in order, each a file of that size.
How it is built: `#menuSheet` stays the one window (its head is the pack's bar, so the close button and the label
are where every window has them), but at this width it draws no frame of its own and lays its parts on a grid — the
body's wrappers are `display: contents` — with the character's panel framed on the left and one frame (the sheet's
`::before`) drawn round the bar and the pack on the right; the sheet lets the pointer through, its panels do not. A
panel taller than the screen scrolls inside itself. The bag is drawn again at every change, so it does nothing dear
as it is: the figure it had stands there again at once and the new one is painted a frame after the slots (composing
a figure is some 20 ms: docs/looks.md §3), and the purse's coin is its own picture, never looked up among every
recipe. Sizes go by the screen (the panels are as wide as what they
hold, so no container query can size them): pictures 2× with 48px body slots and 52px pack slots (44px under 1060px
wide; body slots 40px under 720px high); 3× from 1260×740 with 58px body slots and 64px pack slots (64px body slots
from 820px high; 72px and 68px from 1500×900). Below 980px it is one ordinary window, the pack's bar its head, the
character over the pack, and the page scrolls; there the pack's slots follow the width of their column (five to a
row on a phone) and the numbers go two to a row.

The journal (`questlog.css`, `questlog.ts`) is a list beside a page, a hairline between them. A row is a line: the
quest's kind as a small coloured word (the main line gilt, a side quest, a guide, a favour), its name, a gilt mark
when it is tracked; the open row is a shade lighter with a gilt line at its left. The page has no card: the kind
and the name, who gave it, the tracking button (quiet, outlined), the prose (18px on a 26px line, 12px metadata),
then sections under a small gilt title with a rule — the objectives with their tally (done / all), each a 14px box
(green and filled when done, a red cross when failed), a flat meter where it counts, its place in `--ui-info` —
and the log. The board's offers are rows parted by hairlines, the taking button the primary one. The HUD's tracker
is the same in small: a flat tray with a gilt line at its left, a box before each objective.
All sizes use the bundled Fusion Pixel font declared in `styles.css`, without a font CDN.
The workshop renders the actual `QuestLog`, including long bilingual titles and objectives,
progress counts, locations, and completed/failed states.

Windows use 480/800/1120px maximum sizes (the bag its own, above), constrained by available space, with 24px
outer margins or 8px on narrow/short screens. The bag reflows below 980px; list/detail and
forms reflow below 720px. Keep item indices stable when columns change. Titles and window-level
actions remain visible while content scrolls. Tab height is measured; maps and skill trees measure
their own toolbars and preserve the point at the viewport centre during resize. Floating UI
uses the visible viewport, including its offset when the on-screen keyboard appears.

```bash
npx playwright install chromium            # once, unless using an existing Chromium
npm run test:ui                            # generates the world, then runs browser checks
```

For an existing browser, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable. The tests cover
Chinese and English at 1920×1080, 1366×768, 1024×768, 800×600, 844×390, 390×844 and 360×640,
continuous resize, font failure, nested dismissal/focus, and real game windows. The reduced
683×384 viewport also checks the layout space available at 200% zoom on a 1366×768 desktop;
it does not emulate a real browser zoom setting. Full phone gameplay controls are outside this UI change.

Visual references: [previous UI audit](figures/ui-audit/bag.jpg),
[character creation](figures/ui-system/creator-desktop.jpg),
[colour palettes](figures/ui-system/creator-palette.jpg),
[narrow character creation](figures/ui-system/creator-narrow.jpg),
[journey and saves](figures/ui-system/journey-desktop.jpg),
[current inventory](figures/ui-system/inventory-desktop.jpg),
[narrow inventory](figures/ui-system/inventory-narrow.jpg),
[narrow skill tree](figures/ui-system/skills-narrow.jpg),
[building choices](figures/ui-system/building-palette-en.png),
[the in-game journal](figures/ui-system/quest-typography-live-en.png),
and [narrow journal objectives](figures/ui-system/quest-typography-mobile-zh.png).
