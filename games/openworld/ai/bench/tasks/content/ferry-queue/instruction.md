# Ferry Queue

I'm taking requests while people wait for the ferry. Between a quill order and a question about the raft, I lost track of the time. Can you reconstruct the log?

Start with **8 work points**. Handle every entry in order. First find the action and its cost under the rules below. Compare the cost with the balance immediately before this entry. If the cost is greater, **replace that action with `"defer"`**. Its cost becomes 0 and the balance stays unchanged. Otherwise record the original action and subtract its cost. Continue with the next entry. You never get more points during the shift. Even at zero you can still handle free requests.

## What came in

1. A quill from a feather dipped in ink.

2. A bare hand on a raft at the Ford.

3. With both hands free, I sit on the stump to rest.

4. “Could you brew a frost potion in the cauldron?”

5. A wool scarf.

6. “Just a regular water bucket, please.”

7. A torch made with cloth instead of grass.

8. A self-refilling cup.

9. “I like this bucket. Can you change the handle?”

## How to log each entry

- Every event at the Ford in this list is unresolved. Always use `"escalate"` (0) for it, even for a bare hand.
- Use `"catalogue"` (0) for a standard torch, lantern, bucket or quill. A mine lantern and a feather dipped in ink are standard. Only a change to one of these four items counts as `"variant"` (2).
- If we can make it and it’s a different kind of item, use `"invent"` (3), even when the customer specifies the material. For time travel, immortality, creating creatures or endless supplies, use `"decline"` (0).
- With an empty hand, you can sit on a chair or stump and draw water from a well. Record those as `"use"` (1). For other empty-hand observations, use `"describe"` (0).

## What to submit

Return a JSON array in event order. For every entry give one object with only `action` (the exact string above) and `balance` (the integer number of work points left **after** that entry).

Save only the data in `/app/out/build.json`. Use a regular JSON file no larger than 8192 bytes. All requirements must hold at once.
