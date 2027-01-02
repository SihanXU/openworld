# Cloudtop and Woundstone Foot: art review draft

This draft freezes the current visual direction for maintainer feedback before further map work. It is not a request to merge before CI and gameplay review.

## Review focus

- Cloudtop: native round/triangular tree silhouettes, courtyard supplies, rope fences, shelter furniture and cloak hooks; imported snowy waymarks, arch and bridge; night lantern lighting.
- Woundstone Foot: connected worn courtyard paving, broad five-wound stone with a black first wound, preserved readable chalk clue, broken walls/columns and east tower.
- Hunter's yard and interior: timber storage, hunting rack, chopping area, readable glove pickup on its stone, locally drawn worn table and smaller chair.
- Cloudtop uses the original terrain renderer for snow. The earlier Cloudtop image predates this change.
- Supporting runtime/editor changes provide per-entity looks, pixel density for imported prefabs, furniture pose alignment and mounted-light layering. Cloak handling includes old-save compatibility.

## Screenshots

Captured in local playtest at noon, sunny weather. Overview zoom is 2; close views use zoom 5. These are actual game screenshots.

![Cloudtop](cloudtop.png)
![Woundstone Foot](woundstone.png)
![Hunter yard](hunter-yard.png)
![Hunter interior](hunter-interior.png)

Rendered offline from the map files (no lighting or animation), as the wiki draws maps:

- Vesper Ford, the whole map: the north cliff and falls, the ferrykeeper's camp, the crossing (winch, piers, boat, far post), the broken footbridge, the dead tree and the pond. Rendered 2026-11-24, before the ferry went back to one way; the map looks the same.
- The churches: the ten chapel and church maps redone from the user's sheets, at one scale (32 px a cell), on one poster.

![Vesper Ford](ford.png)
![The churches](churches.jpg)

## Reproduce

Run npm install, npm run gen:world, then npm run dev. Open the client with ?lang=zh&modder=off&playtest=1&at=summit,10,7 or ?lang=zh&modder=off&playtest=1&at=foot,20,8. The hunter interior is foot.hut,6,13.

## Verification and limits

- npm run typecheck passed on Windows.
- npm run gen:world passed.
- The images here document the earlier art pass. Check the integrated game at the coordinates above before visual approval.
- Full Linux/Windows/macOS creator checks, merge-gate, broad gameplay and older-save visual review remain for CI/maintainer review. No model calls are needed to play these maps.
- See [artwork provenance and CC0 dedication](../../games/openworld/tools/src/art/ASSET_LICENSE.md) and its linked inventory for the contributed PNG files.

## Feedback requested

Confirm the two maps' visual direction, imported/native asset consistency, prop scale and density, and whether the supporting presentation changes are acceptable. Keep this PR as a draft until these decisions and required checks are complete.
