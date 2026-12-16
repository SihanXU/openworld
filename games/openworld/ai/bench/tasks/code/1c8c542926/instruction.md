# Draw a new thing's picture while its rules are written

## What is wanted

When the modder creates a new thing (a type that doesn't exist yet), its 16×16 picture is currently drawn only after the patch has validated, which is after the "create" design call has returned. The two model calls run one after the other, so the art call (12–25 s) waits on the create call (5–16 s).

The picture should instead be started as soon as the thing is named, and run in parallel with the design call that writes its type and rules. The patch then waits for the picture at the end, before it is finalised.

"Named" happens in two ways:
- the router's `create` answer lists the things to create, or
- a draft patch refers to an unknown type (the "missing" things that the pipeline then asks to be created).

## Expected behaviour

- When the router answers `create` with one or more things, a picture request for each is issued immediately, without waiting for the create design call to return. The art call starts before the create call ends, and when both take about the same time the whole step takes roughly the time of one call, not the sum.
- When a draft makes an unknown type and the pipeline goes on to create it, its picture is likewise begun at that point.
- When the design call returns, the patch waits for the pictures already in flight rather than drawing them again. A type that gets its picture this way ends up with the art and the `art:<id>` sprite as before (an agent type, an `actor/` id, keeps its kind's animated sheet and gets no `art:` sprite, as before).
- If the design renames a thing (the type in the patch has an id that differs from the one that was named), the picture for the new id was not begun, so it is drawn at that point.
- If several new things are in one patch, their pictures are drawn at once, not one after another (this includes ones that weren't begun early).
- A picture that fails or can't be drawn leaves the thing with its parent's picture, as before; it must not fail the patch.
- Tier settings are kept: at the `low` creation setting (and `off`) nothing is drawn, and a new kind shows its parent's picture. At `high`, pictures are drawn with more thought (and an extra try) as before.
- A new type that already carries its own art is not drawn.
- The progress shown for the request at the moment drawing begins is now the `create` stage, with the names of the things being created (`{ stage: 'create', creating: [...] }`), rather than `art`. Progress is cleared when the request completes, as before.
- A creation that then fails validation has already spent its art call; this is accepted.

## Requirements

- The picture of a thing is begun when it is named, from both the router's `create` answer and the missing-type path, and not again if one is already begun for that id.
- The create design call and the art call overlap in time; the art call starts before the create call returns.
- The final patch uses the early pictures, redraws for renamed ids, and draws any remaining art-less new types concurrently.
- A failure in drawing is swallowed (the thing keeps the parent's picture).
- The `low`/`off` and `high` tier behaviour is unchanged.
- The outcome of an ordinary creation is unchanged: the accepted reply, the route `['local', 'find', 'create']`, the created ids, the type's art and `art:<id>` sprite.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
