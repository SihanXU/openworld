# The trial grounds

Asked 2026-11-18: an entry where any profession can be taken up to try its skills, and any monster and boss looked at.
Built as a run of its own from the title, as the tutorial is: the **Trial Grounds** 体验场.

## 1. What it is

- **The entry.** The title's menu has a line under *New game*: *Trial Grounds* (`ClientGame.cover.trial`; the runtime's
  `CoverDef.trial`), and a link opens it directly: `?trial=1`. It begins a new game at the world's start `trial`
  (`WorldIndex.starts`), with no slot: nothing of it is saved, and no save is touched ("The trial keeps no save.").
  *Save & back to title* or the panel's own button leave it.
- **The place.** The map `trial` (tools `src/demo/trial.ts`, content `TRIAL`): 48×38, a paved field in a kerb of
  cobbles inside a ring of pines, braziers round it, a camp at its south end (a fire, logs, a sign, three dummies). It
  lies on no cell of the overworld and has no portal; it is peaceful, so the night sends nothing. One stands at the
  camp at 10:00, level 20, 200 health, no hunger, Lumi beside as ever. The player carries the prop `trial` (1): the
  fairy's guides that a level or a point would begin (*A Road of Your Own*, *The First Skill Point*) are not begun.
- **The panel.** The game's panel `trial` (client `src/ui/trial.ts`), opened as the run begins and by a button beside
  the clock (`#trialButton`, runtime `main.ts`); time stops while it is open. Four pages:
  - **Professions**: any of the five, then the first advancement only or one of its three paths, and that path's third;
    *learn every skill* (on by default). Applying gives back every point, takes the old kit away, takes the profession
    up as a trainer would (its weapon in hand, its off-hand piece worn), sets the advancement and path, and learns the
    profession's own skills open there (`trialSkills`: its first tree, the path's, the third's) in the tree's order;
    unticked, the points to learn them are given instead. Thirty more points always, for the general branches. The
    skill bar takes the newest actives first (third, second, first); its slots can be laid out on the page (a slot,
    then a skill).
  - **Monsters**: every creature kind of the world but the bosses' bodies (`trialCreatures`), by family, each with its
    level, role (`CREATURE_ROLES`) and numbers, drawn from its sheet. Three ways to set one down: it comes at one
    (aggressive), it answers a blow (wary), or a dummy (no `ai`: it stands where it is set, takes blows and never
    answers one, for a blow makes only a mind a foe; 9999 health). One, three or five at a time, on the field a little
    ahead of where one stands; casters (`caster`) shoot.
  - **Bosses**: every boss of `BOSSES`, with its size, numbers, phases and moves. Calling one clears the one before
    and what the last fight left lying (its hazards, what was dropped; what was called beside it stays), sets it down
    in the field's north half (`TRIAL.boss`) and the traveller six cells south of it, facing it, within its
    encounter's sight: its fight begins as the panel closes. *Moves ↗* opens it in the boss studio
    (`boss-gallery.html?boss=<id>`), where each of its skills can be cast alone.
  - **Tools**: made whole (health, statuses, every skill ready), invulnerable on and off, the field cleared, the hour
    (dawn, noon, dusk, midnight; forward only, as the dev console's), back to the title.

## 2. How it is made

- The panel's acts go to the worker as `{ t: 'trial', op }` (runtime `protocol.ts`, `MenuSend.trial`) and are the
  game's own there (`ClientGame.trial`, client `src/trial.ts` `applyTrial`): the author's hand in a world of the trial's
  alone, as the boss challenge's (`boss-challenge.ts`) and the dev console's are, and nothing outside the trial grounds
  (an act anywhere else, or by one not marked `trial`, does nothing).
- Called creatures and bosses carry the tag `trial:called` (the field is cleared of them).
- The proof: `tools/test/trial.test.ts` (the start, every profession on every path to its third, the points instead,
  every creature kind in every way, every boss's fight begun, nothing outside the grounds). The wiki: 地点/体验场.
