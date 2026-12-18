# Craftsperson research prompt: game data in the system prompt, a line per thing; the user turn holds only the player's words

## What is wanted

The craftsperson's research conversation (`researchConversation` in `packages/ai/src/modder/research.ts`) sends the model a system prompt that is one long paragraph grown by patches, and a user turn that carries the whole request as JSON, including the game's catalogue (prototypes, materials, stations, the "makes" list, guidance). The catalogue is about three quarters of that JSON and is large (about 13 KB).

Change how the prompt is laid out:

1. The system prompt is in clear sections, in this order of purpose: deciding what to do with an idea, a variant, a draft on the table, the reply, the player's words (untrusted data), the answer format.
2. The game's data for this player goes into the system prompt, after the rules and after the craftsperson's notebook (when there is one), as plain text with one line per thing, headed `# The game now`. Ids are the game's own (`item/…` paths); stations are plain words.
3. The user turn holds only the player's words and conversation (message, npc, history, the draft if any), and no catalogue.
4. A refusal must no longer promise to make a thing once the player brings a material the world may not have (mithril, obsidian). The craftsperson cannot know what is found in these lands, so the prompt tells them to say plainly what stands in the way and not to promise to make it once the player brings a material.

The behaviour of the conversation (reply parsing, validation, the retry, what is returned) is unchanged. The goal is a prompt about half the size with the same results.

## Expected behaviour

Given a request whose catalogue has prototypes, materials, stations, makes and guidance:

- The user message, parsed as JSON, equals the request without its `catalogue` (plus the draft in the form it already had, if there is one). The player's text appears there and nowhere in the system prompt.
- The system prompt contains, under `# The game now`:
  - `Stations within reach: hands, anvil` (a comma-separated list; a station whose name is not a plain short word, e.g. one containing a newline or an instruction, is dropped; if there are none the line says `hands`; if the catalogue gives no stations, `hands`).
  - A materials list, one line each: `- <id>: <value>, <available>` when guidance gives that material's value and count, e.g. `- item/material/iron_ingot: 15, 4`; just `- <id>` when it has no guidance; `(none)` when the player carries nothing.
  - A prototypes list, one line each: `- <id>: <least cost>, <station>` with guidance, e.g. `- item/tool/pickaxe: 18, hands`; just `- <id>` without; `(none)` when empty.
  - What the player can make already, one line per thing, with each way to make it separated by ` | `, each way written as counts and short material names joined by ` + ` and the station in brackets, e.g. `- item/tool/pickaxe: 2 iron_ingot + 1 stick (anvil) | 2 stone (hands)`. Short names drop the `item/` and `item/material/` prefix (`iron_ingot`, `stick`, `food/berries`). `(nothing)` when there are none.
- Order in the system prompt: the rules, then the notebook section `# Your notebook` (only when a notebook is given), then `# The game now`.
- The prototypes' icons and the crafted-kinds list from the request never appear in any message (no icon colours, no word "crafted").
- The rules include the sentence "Do not promise to make it once they bring a material".
- The system prompt never contains the player's text (an injection attempt in the message stays only in the user turn).
- The model is still called without tools, and an invalid reply (e.g. one carrying a patch) is still rejected as an invalid research reply.

## Requirements

- The system prompt is in sections: deciding, a variant, a draft on the table, your reply, the player's words, the answer.
- The game's data is part of the system prompt after the rules and the notebook, one line per thing, in the formats above.
- The user message holds only the player's request minus its catalogue (and the draft as before, without its picture); it never holds catalogue data.
- Station names that are not plain short words (letters, digits, space, underscore, hyphen; up to 41 characters, starting with a letter) are left out of the prompt, so catalogue text cannot inject instructions.
- Icons and crafted-kind lists are not sent anywhere.
- A refusal never promises to make the thing once the player brings a material not known to exist; it says what stands in the way.
- The rest of the research behaviour is unchanged: the same model options, bilingual replies, the draft rules, and the same validation of the reply.
- The decision rules keep their content: make what is asked or nothing, a thing they can already make gets no design, a variant of a prototype when one fits, a new kind only when no prototype fits, and so on.

## Interface

New export in `packages/ai/src/modder/research.ts`:

```ts
export function gameOf(c: ResearchCatalogue): string
```

Takes the request's catalogue (`ResearchCatalogue`, from `@openworld/engine`) and returns the `# The game now` section as text, in the line formats above. `researchConversation(model, body, notebook?)` keeps its signature and puts this text at the end of the system prompt.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
