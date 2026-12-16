# "This host only" endpoints must refuse pages on other sites and non-JSON bodies

## What is wrong

The modder service restricts `POST /quality/detect`, `POST /create` and `POST /adopt` to "this host only". The restriction checks only the socket's remote address, and the service answers CORS with `Access-Control-Allow-Origin: *` and checks no `Origin`.

Any web page the user opens in a browser on the same machine can therefore send a "simple" cross-site POST (for example `Content-Type: text/plain`, which needs no preflight) to `127.0.0.1`. The request arrives from a loopback address and is accepted. Such a page can start a model-costing detection, ask for a new thing to be drafted on the service's account, or write a patch into the shared library without the AI.

## Expected behaviour

For the three endpoints above, a request is accepted only if all of the following hold:

1. It comes from a loopback address (as today).
2. It has no `Origin` header, or its `Origin` is this machine's: scheme `http` or `https`, host `localhost`, `127.0.0.1` or `[::1]`, with or without a port (case-insensitive).
3. Its `Content-Type` is `application/json`, optionally followed by parameters (e.g. `application/json; charset=utf-8`).

Exception: `POST /quality/detect` may also be sent with no body at all, as the game's own button does. That means no `Content-Type`, no `Transfer-Encoding`, and either no `Content-Length` or `Content-Length: 0`.

Cases:

- Origin `https://example.com` with `text/plain`: **403**, on all three endpoints.
- Origin `https://example.com` with `application/json`: **403**. A correct content type does not make a foreign origin acceptable.
- No Origin, `text/plain`, on `/adopt`: **415**.
- No Origin, `text/plain` with a body (`Content-Length: 2`) on `/quality/detect`: **415**. The bodyless exception does not apply when a body is declared or a content type is given.
- Origin `http://localhost:5173` with JSON, and Origin `http://127.0.0.1:8080` with `application/json; charset=utf-8`, on `/adopt` with a valid empty patch: **200** as before.
- `/quality/detect` with Origin `http://localhost:5173` and no body or content type: accepted (with no model configured it answers 200 with `{ started: false, why: 'no model' }`). With JSON headers and body `{}`: 200.
- A request from a non-loopback address is still refused with 403, as before.
- `/create` and `/adopt` must not accept a bodyless request; only `/quality/detect` may.
- Endpoints that anyone may call (for example `GET /health`) keep `Access-Control-Allow-Origin: *` and stay reachable with a foreign `Origin`.

Refusal responses are JSON with an `error` message that says the action is only allowed from the machine the service runs on and, for a refused origin or content type, why.

## Requirements

- Apply the checks above to `/quality/detect`, `/create` and `/adopt`, and to no other route.
- Status codes: 403 for a non-local address or a non-local `Origin`; 415 for a non-JSON content type (when the origin is acceptable).
- Check address and origin first, then content type.
- A refused request must not start a detection, draft a thing, or adopt a patch.
- Do not change CORS headers or the behaviour of the other endpoints.
- Update the header comment of the server file's endpoint list to state the rule.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
