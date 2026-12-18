# The modder service trusts caller-supplied identity in /fault and the offline profile in /resolve

## What is wrong

The modder HTTP service (`createModderServer`) believes what a caller says about itself in two places, and this lets a remote caller do things meant only for the machine the service runs on.

1. **`POST /fault`** takes the `client` id from the request body as the identity of the reporting client. A learned rule is set aside once enough distinct clients have reported it. One caller elsewhere can therefore send several requests, each claiming a different `client` id, and be counted as several clients. That is enough to remove a learned rule on its own.

2. **`POST /resolve`** lets any caller choose `profile: "offline"`. That profile is the expensive one (the repo agent, with tools and review), meant for the author's editor. A remote caller can spend the service's account on it. A web page on another site can also do this through the browser of someone who has the service running on their machine, because the browser sends that person's local address as the caller.

## Expected behaviour

**`/fault`: who is counted as one client**

- A caller that is not on this machine is counted as exactly one client, identified by its address. The `client` in its body is ignored. Reporting the same rule from the same remote address with different `client` ids counts once. A report from a different remote address counts as another client.
- Example, with the removal threshold at 2 clients:
  - Address A reports with client `x`: `counted: 1`, not removed.
  - Address A reports again with client `y`: still `counted: 1`, not removed, and the rule stays in the library.
  - Address B reports with client `x`: `counted: 2`, `removed: true`, and the rule is gone.
- A caller on this machine (loopback: `127.0.0.1`, `::1`, `::ffff:127.0.0.1`) may tell its own clients apart by the body `client` id. Two reports from this machine with different `client` ids count as two clients. A local report with no `client`, or an empty or non-string one, is counted as one client by address.

**`/resolve`: who may ask for the offline profile**

- `profile: "offline"` is honoured only when the caller is on this machine **and** the request does not come from a page on another site.
- A request is treated as coming from a page on another site when it carries an `Origin` header that is not a local one. A local origin is `http` or `https` on `localhost`, `127.0.0.1` or `[::1]`, with an optional port. That covers the editor and the game served in development. A request with no `Origin` header is not a page, so it is accepted.
- In every other case where `offline` was asked for, the request is answered with the live profile.
- Cases:
  - remote address, `offline` → live
  - `127.0.0.1`, no Origin, `offline` → offline
  - `::1`, Origin `http://localhost:5173`, `offline` → offline
  - `127.0.0.1`, Origin `https://example.com`, `offline` → live
- `profile: "live"` is passed through as live. Any other value, or none, leaves the profile unspecified as it is today.

## Requirements

- A remote caller of `/fault` is counted once per address, whatever `client` it sends.
- A local caller of `/fault` may distinguish its clients by body `client`. Those ids must not collide with the address-only identity of other callers.
- `/resolve` grants the offline profile only to a loopback caller without a non-local `Origin`. Everyone else who asked for offline gets live.
- Behaviour of `/resolve` for `live` and for an absent or unknown profile is unchanged.
- A body that is missing or not an object must not cause an error that did not exist before when reading the profile.
- The comment at the top of `server.ts` describing the two endpoints is updated to state these rules.
- Existing behaviour of the other endpoints (`/create`, `/adopt`, `/quality/detect` as this-host-only, `/health`, `/patches`, and so on) is unchanged.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
