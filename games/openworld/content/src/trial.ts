// The trial grounds (docs/trial.md): a field off the world's layout, offered on the title as a run of its own, where
// any profession may be taken up on any path, its skills learned at once, and any creature or boss set down to be seen
// and fought. Nothing of it is saved and nothing leads out of it; its panel is the client's (client src/ui/trial.ts),
// its acts the author's hand (client src/trial.ts), as the boss challenge's are.

/** The trial grounds' map and the start a new trial game begins at (the world index's `starts.trial`). */
export const TRIAL = {
  map: 'trial',
  start: 'trial',
  /** The game's panel the trial's controls are in (ClientGame.panels). */
  panel: 'trial',
  size: [48, 38] as [number, number],
  /** Where one stands at the start: the camp at the field's south end. */
  spawn: [24, 32] as [number, number],
  /** The paved field's cells [x, y, w, h], where what is called is set down. */
  field: [6, 4, 36, 24] as [number, number, number, number],
  /** Where a boss is set down: the field's north half, its body clear of the camp. */
  boss: [24, 11] as [number, number],
  /** How far south of it one is set to face it as it is called: within its sight, outside its first blow. */
  facing: 6,
  /** The level one is in the trial: past every advancement (docs/advancement.md, the third at 16). */
  level: 20,
  /** The prop the trial's traveller carries (1): the fairy's guides are not begun for one (quests/guides.ts). */
  mark: 'trial',
}
