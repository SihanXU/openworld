# Keymap: the clicks are the mouse's alone; E, G and R are the only acting keys, with one default map

## What is wrong

The runtime keymap (`packages/runtime/src/keymap.ts`) still models the old controls. Several keys do overlapping jobs, and the clicks have keyboard stand-ins:

- There are separate actions for **take** (F), **use** (R) and **action** (a stand-in for the right click, unbound by default). Together with E (hands) and G (put) that is five acting keys, so most things can be done two ways and none has a one-sentence meaning.
- A second **preset** ("B", both hands on the keys) exists next to the default. It adds its own bindings (J, K, L) and drops the panel keys. The keys page, and the code that reads or resets the map, have to know about two presets.
- R is bound to "use the held thing on it". In the new input standard R only **turns** what is being built, and with a floor in hand switches to the ceiling.
- Texts (the lesson glyphs, `{key:...}` words) still name actions such as `take` that are going away.

The new standard is four inputs, each with one meaning:

- **Left click:** the held thing's own use.
- **Right click:** the held thing used on what is aimed at.
- **E:** the hand. It picks up what lies loose and handles what stands.
- **G:** put down, in, on, or hand over.

The keymap must stop offering keyboard actions for the clicks, and F and the use key must go. R must become the turn.

## Expected behaviour

- The default map binds:
  - E to `hands`
  - G to `put`
  - R to `rotate`
  - Space to `attack`
  - Tab and I to `bag`
  - Shift+Tab to `row`
  - the arrow keys and WASD to the steps
  - Everything else is bound as before.
- F is bound to nothing in the default map.
- The action list contains none of `take`, `use`, `action`, `primary` or `secondary`. No key stands in for a click.
- There is exactly one default map and no presets. Everything that used to compare against, reset to, parse against or load as "preset A" uses this default. The wiki generator also fills its `{key:...}` texts from it.
- A stored map from before this change is read back as follows. Actions it names that no longer exist (`take`, `use`) are dropped. Actions it names well are kept. Everything else gets the default. No key ends up on two actions. A stored map that only names the old actions yields exactly the default map.
- Rebinding a key that another action holds still trades the two. Setting an action back to default still takes its keys back from whoever holds them now. "Changed" is judged against the default map.
- `{key:hands}` fills with the key that is the hand now. A lesson key written as the default has it (`E`) shows as whichever key is the hand now, including inside "hold E".
- A key in parentheses naming an unbound action goes with its parentheses. A bare unbound `{key:...}` reads as "no key set" ("（未设按键）" in Chinese). The old tests got these from preset B; they now come from a map with the actions unbound.
- Action names and the keys page groups say what the keys now do:
  - `hands`: the hand (pick up what lies loose; talk, open, read)
  - `put`: put down, put in, hand over
  - `rotate`: turn what you build; with a floor in hand, the ceiling
  - The "Acting" group lists exactly `hands`, `put` and `rotate`.

## Requirements

- Remove the actions `take`, `use` and `action`; add `rotate` (default key R).
- Remove the preset concept: the `Preset` type, `PRESETS`, `presetOf`, and preset B's key set.
- Provide a single default-map function (see Interface) that returns a fresh map on every call. Use it everywhere the old preset A was used.
- Everything built on the action list works for the new set: names, groups, binding, unbinding, resetting, parsing, serializing, filling texts, lesson keys.
- The other runtime code that used the removed actions follows the new inputs:
  - Only E and G produce key inputs from the keyboard.
  - In build mode `rotate` turns the thing being built.
  - With a floor in hand, `rotate` switches the right click to and from the ceiling.
  - Texts that named `{key:use}` for turning now name `{key:rotate}`.
  - Anything that read `take` (confirming a question, dismissing a line) now reads `hands` or `put` as appropriate.
- The mouse is handled as follows:
  - **Left button:** acts on press and swings on while held. It never sets up a built thing.
  - **Right button:** uses the held thing on the aim. With a built thing it sets it up and, dragged, builds a row.
  - **Alt with a click:** opens the chooser. A long press of the left button no longer opens it.
  - The worker message protocol carries a `secondary` input. It is ignored during the fishing minigame like `primary`.
- Update the user-facing texts to say the new inputs, as the commit message lists: the key table, the bag help, the rod tip, the editor's verb names and the wiki generator's lines. Do not name F, or R as "use", in any of them.

## Interface

- `defaultKeys(): Keymap` in `packages/runtime/src/keymap.ts`. It returns a fresh default key map each call. It replaces `PRESETS.a()`.
- The `Action` type gains `'rotate'` and loses `'take'`, `'use'` and `'action'`. `ACTIONS` is updated to match.
- The `Key` type from `@openworld/engine` includes `'secondary'` (used by the runtime protocol's `{ t: 'key', key: 'secondary', ... }` message).
- Removed names: `PRESETS`, `presetOf` and the `Preset` type from `packages/runtime/src/keymap.ts`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
