# Profession weapons in the campaign

Each row links five existing drawings to ordinary equipment sources. Columns
describe how to find a piece. They impose no order on the player. The [Trial
Grounds](trial.md#3-weapon-samples) keep the comparison numbers and working
labels in the temporary world.

| Profession | First training | Forged at the Hardened Anvil | Other sources | Stigmatic drops among the drawings |
| --- | --- | --- | --- | --- |
| Swordsman | Katana | Watercutter | Bram's inlaid Katana | Black Lacquer Katana, Lacquer-Sheathed Hengdao |
| Ranger | Bow | Windrunner Bow | Bronze Hand Cannon from Garrick, Three-Eyed Hand Cannon from Ottilie | Galestring |
| Assassin | Dagger | Shadowfang | Briar Dirk from Garrick | Nightfang, Mirrorshard |
| Mage | Staff | Starweave Staff | Abbot's Crozier from Benedek | Emberheart, Rimecrown |
| Cleric | Cross | Matins Cross | Steel Cross at an ordinary anvil | Starburst Cross, Winged Cross |

The five starter kits, six recipes, three merchant pieces, two hand-offs and
nine drops account for all 25 drawings. Starfall remains the second ranger
drop outside the selection. Only the two hand cannons and the four Stigmatic
arms for the swordsman and cleric need new item types.

## Finding and using a piece

- Training at level 5 still issues a main hand and an off hand once per
  profession. Retraining refunds the same points and returns unusable gear
  to the bag. [Skills](skill-tree.md#current-profession-weapons) and the
  [advancements](advancement.md) at levels 10 and 16 use the existing tags.
- The five named recipes still grant 3% critical chance. Neither hand counts
  toward an armour or jewellery set. The Steel Cross and Matins Cross each
  cost two steel ingots and one plank. The ordinary recipe uses a hammer at
  an anvil. Matins requires the settlement's Hardened Anvil.
- Bram retains his sword and dagger, sells an inlaid version of his usual
  katana and carries a plain cross. Garrick uses his former dagger slot for
  the regional Briar Dirk. Benedek restocks a single silver or mithril
  Abbot's Crozier in the morning after `ch5.abbot`. The scallop and robe
  reward are independent.
- A ranger can ask Garrick after `mq.dragon` and Ottilie after `ch3.end`.
  Either way of opening the granary counts once the town has eaten.
  Earlier chapter completions still count after a change of profession.
  The two choices check a free slot again at hand-off and write separate
  world records upon delivery. They leave quest dialogue, costs, XP,
  regard, Dragonsbane and the lance in place.
- The bronze and iron pieces use the gear curve at levels 8 and 11 for 10
  and 16 power. Each has base reach 6. The quiver and Archery each add
  one. A three-barrel report uses a single projectile, hit and mark.
- A fallen sin leaves the next unseen Stigmatic arm for the profession
  of the killer. The story records `legend.<suffix>` when the piece
  falls. The dragon and trial fights give no campaign profession drop.
  The four new drops follow the existing level-10 curve for 26 power.
  Their differences use existing critical chance, haste and health per hit.

## Keeping existing worlds

`content/src/migrateArms.ts` checks the old training and seal records once.
For a swordsman or cleric trained before the update, the first two defeated
seals allow that many positions in their respective lists at Bram. Changing
profession or defeating another boss later cannot add credit. Each hand-off
uses the natural drop record, so a prior drop consumes that position. The
player must visit as the matching profession.

Existing records survive selling, storage or a missed pickup. A surviving
piece can restore a missing record even on an unloaded map. The first load
reports a loose original's location when known. No copy is issued for a
missing old drop. Plain pieces retain their old drawing if the source is
unknown. A named recipe can be recovered from its exact type and English
name. New pieces carry their drawing in the type or the instance's
`itemSprite`. The same source drives inventory, ground, pickup and held art.

The roster file supplies defaults for sparse saves. The upgrade restores
the old smiths' defaults even on a piece already purchased. An unsold
ordinary dagger blocks the new stock line until it leaves Garrick's shop.
The next normal restock supplies the new goods.

## Verification

- `games/openworld/tools/test/campaign-arms.test.ts` exercises the five
  kits, purchases, crafting, combat, transfers, claims, old stock and saves.
- The granary cases in `games/openworld/tools/test/demo.test.ts` open the
  doors with the key and by force, play supper and check XP, regard and the
  optional hand-off.
- `item-icons.test.ts` and `trial.test.ts` check image lookup and trial
  isolation. At the gameplay camera, compare the two dialogue choices,
  equipped art and diagonal shots. Watch the player's tile through recoil.
