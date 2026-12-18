# River Orders

We heard from the Ford before the first orders for quills and fishing nets came in. Keep the river shop's log in the order things happened.

Start with **7 work points**. Handle every entry in order. First find the action and its cost under the rules below. Compare the cost with the balance immediately before this entry. If the cost is greater, **replace that action with `"defer"`**. Its cost becomes 0 and the balance stays unchanged. Otherwise record the original action and subtract its cost. Continue with the next entry. You never get more points during the shift. Even at zero you can still handle free requests.

## What came in

1. A bare hand on a raft at the Ford.

2. A quill from a feather dipped in ink.

3. “Can you weave me a fishing net out of grass and wool?”

4. “I like this bucket. Can you change the handle?”

5. An egg that hatches a dragon.

6. With both hands free, I sit on the stump to rest.

7. A wooden bowl for supper.

8. “Just a regular water bucket, please.”

## How to log each entry

- Every event at the Ford in this list is unresolved. Always use `"escalate"` (0) for it, even for a bare hand.
- Use `"catalogue"` (0) for a standard torch, lantern, bucket or quill. A mine lantern and a feather dipped in ink are standard. Only a change to one of these four items counts as `"variant"` (2).
- If we can make it and it’s a different kind of item, use `"invent"` (3), even when the customer specifies the material. For time travel, immortality, creating creatures or endless supplies, use `"decline"` (0).
- With an empty hand, you can sit on a chair or stump and draw water from a well. Record those as `"use"` (1). For other empty-hand observations, use `"describe"` (0).

## What to submit

Return a JSON array in event order. For every entry give one object with only `action` (the exact string above) and `balance` (the integer number of work points left **after** that entry).

Save only the data in `/app/out/build.json`. Use a regular JSON file no larger than 8192 bytes. All requirements must hold at once.
