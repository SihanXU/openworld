# Let villagers shop for remedies

Hungry villagers can buy food. I'd like them to buy what they need for other problems too, if a trader nearby has it.

## What is wanted

The society module's `need` goal (in `packages/modules/src/society/conduct.ts`) is hunger-only today. It runs only for someone with the `hungry` status, looks for things tagged `edible`, and buys or takes those.

The engine's wellbeing reading (`Engine.wellbeing`) already works out what weighs on a person and which things the rules say would cure it. The kernel's own `need` goal uses that reading to make people use what they carry (food for `hungry`). The society's `need` should come after the kernel's and cover whatever the person minds that the kernel found no cure for at hand. It should act through the rules' own idea of a cure and not through food. A hurt person with coin should be able to buy a healing draught from a merchant and drink it.

## Expected behaviour

- **Trigger.** A person (an NPC on a tile, not asleep, not player-driven) whose own troubles include at least one that is not about a place and not a danger gets the goal. Having the `hungry` status is no longer required. With no such trouble, the goal does nothing.
- **Cure, as the rules say.** Whether a thing cures is decided by the wellbeing reading's `wouldCure`, read for the one who would use it. The goal must not look for an `edible` tag or any other named kind of thing.
- **Carrying a cure.** If the person carries (held or in contents, excluding their work cargo and frozen things) something that cures one of their troubles, they use it.
- **Buying.** With none carried, they go to the nearest merchant whose stock holds a thing that cures the trouble and that they can pay for, pay, and then use it. Example: a villager with `hp: 6` and coins, a merchant holding `item/potion/healing`. The villager walks to the merchant, buys the draught, and drinks it, so the draught leaves the world and the villager's `hp` rises above 6.
- **Taking.** With no means to buy, a person who is poor or loose of conscience (honesty under 0.5) takes the cure from where it lies or is kept. This also applies to anyone whose trouble harms them now, meaning a trouble with weight at or above `HARM`, and to the starving as before. An honest person who is not in such a state gives up.
- **Giving up.** Giving up still pauses the goal for the usual wait before looking again. The quests' `hungry` news (a person with no coin and no food) is sent only if the person actually has the `hungry` status. A non-hunger giving-up no longer reports it.

## Requirements

- `need` works for any trouble the wellbeing reading reports on the person themself that is not a place trouble and not a danger, and does not depend on hunger.
- Cure checks go through the wellbeing reading's `wouldCure`, with the person as the user. No tag or kind is named in the goal.
- The hungry person's old route (use what one carries, buy a meal, take one) still works, since food cures `hungry` by the rules.
- The `hungry` quest news is sent only when the person is `hungry` and has no coin.
- A person whose trouble weighs at least `HARM` counts as starving for taking.
- Skip people whose own troubles are empty, who are asleep, who are player-driven, or who are not on a tile.
- Comments and doc text for the goal should describe the general behaviour and not food only.

## Interface

None. The change adds no names. It uses `HARM` (already exported by `@openworld/engine`), `Engine.wellbeing.troublesFor`, and `wouldCure`, which already exist. The scenario in the check uses `SOCIAL_COIN` from the content package's `src/index.ts`. That export is expected to be available already, and the change needs to confirm it.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
