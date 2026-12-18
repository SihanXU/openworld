# Offer the letter delivery favor at a reasonable rate

I never get asked to carry a letter. Once the job can appear, it turns up far too often. Fix both ends of that problem.

## What is wrong

The favour quest with id `parcel` (titled 捎封信, "A Letter to Carry") is defined in the openworld content's favours. Its `sender` alias is chosen from people in the meadow (Firstlight), excluding anyone tagged `merchant` or `watchman`.

Everyone in Firstlight trades, so every candidate carries the `merchant` tag. The filter therefore excludes all of them, and the quest can never be offered. It is dead content.

Fixing the filter alone makes the favour live for the first time. Its start chance on the morning news is 0.6, which was never exercised before and is too high for a favour that is now actually reachable.

## Expected behaviour

- When the `morning` news fires, the `parcel` favour can be offered by a person in Firstlight who carries the `merchant` tag. Merchants are valid senders.
- A watchman is never chosen as the sender, in the same way the commissions already exclude watchmen.
- The recipient is also someone in the meadow, and is never the same person as the sender.
- Repeated mornings, with each offer withdrawn before the next, keep producing offers. In a bounded run of morning news (a couple of hundred), at least five distinct offers arise, and every one of them satisfies the rules above.
- The chance that the favour is offered on a given morning is 0.2, down from 0.6. The other start parameters (offered by the sender, at most one at a time, on the morning news) are unchanged.

## Requirements

- The `parcel` sender filter excludes only the `watchman` tag. It no longer excludes `merchant`.
- The recipient filter is unchanged, and the offered quest never has the same person as both sender and recipient.
- The morning start chance for `parcel` is 0.2.
- No other favour or quest definition changes behaviour.
- Sender and recipient are both in the `meadow` map for every offer produced.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
