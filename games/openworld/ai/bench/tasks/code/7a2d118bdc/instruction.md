# Monsters should show a "!" when they take a foe up

## What is wrong (for a fix) or What is wanted (for a feature)

A monster that turns on the player gives no sign. One at the edge of the screen can already be chasing or fleeing before the player knows. We want a monster to give a brief "notice" signal at the moment it takes a foe up, to fight or to run, so the player sees it. The signal should use the emote that startled people already give, not a new kind of effect.

A monster that opens with a skill rather than a plain chase is also in a fight. Today such a monster shows no sign until it closes in, because its state is never set to a fighting state. That needs fixing so it signals too.

On the page, this emote on a creature should be drawn as a short "!" pop over its head, not as an ordinary speech bubble.

## Expected behaviour

- When a monster's `ai.state` becomes `chase` or `flee`, the engine emits one `{ t: 'emote', who: <monster id>, mood: 'surprised' }` effect.
- After that, it does not emit it again while the monster keeps a foe. Turning back at its leash, or a foe flickering at the edge of its sight, must not make it flicker.
- It emits again only once the monster has been without a foe for more than five seconds (50 ticks) and then takes one up again.
  - Example: a wolf with aggressive temper, sight 5, next to the player. Over 80 ticks it emits the signal exactly once. If its sight is set to 0 for 80 ticks, it emits none, and its state is not `chase`. When its sight is restored, it emits exactly one more within the next 40 ticks.
- A monster that begins its first act with a kit skill (for example a wolf three cells from the player whose first act is a lunge) sets its state to `chase` when it takes the skill up. By the time it winds up (the `say` effect naming its skill), the surprised emote has already been emitted.
- People (`npc`), companions and bosses never emit this signal.
- The memory of who has a foe is kept for the active map only. Changing the active map resets it.
- On the page, a surprised emote on a creature (not a person and not something with a `look`) is shown as a short "!" pop of about 0.9 s (up, overshoot, settle, fade) instead of a speech bubble.
  - It sits apart from any words the creature says in the same tick, so a skill's name stays visible next to it.
  - Other surprised emotes on creatures (from a rule, a scene, or stepping into fire) are drawn the same way.
  - Emotes on people keep the speech-bubble drawing.

## Requirements

- Monsters that start chasing or fleeing emit exactly one `surprised` emote effect for that foe engagement, and re-emit only after more than 50 ticks without chase/flee.
- Taking up a kit skill sets `ai.state = 'chase'`, as the threat goal does, before the skill is begun.
- NPCs, companions (`props.companion` set) and bosses are excluded.
- The engagement memory resets when the active map changes, and is not persisted.
- No new effect kind is added.
- The existing blow, swing and skill behaviour is unchanged.
- The HUD draws the surprised emote on creatures as the pop and does not remove the creature's other speech.
- Docs describing creature behaviour are updated.

## Interface

None. The change adds no names the tests use; it relies on the existing `emote` effect with `mood: 'surprised'`, `ai.state`, and the existing `say` effect.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
