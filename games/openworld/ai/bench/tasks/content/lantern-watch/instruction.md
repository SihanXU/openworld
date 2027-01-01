# Lantern Watch

The lantern stall is busy tonight. One customer wants the usual mine lantern, another wants wool lining. Record how we handle each request and how much time we have left.

Start with **6 work points**. Handle every entry in order. First find the action and its cost under the rules below. Compare the cost with the balance immediately before this entry. If the cost is greater, **replace that action with `"defer"`**. Its cost becomes 0 and the balance stays unchanged. Otherwise record the original action and subtract its cost. Continue with the next entry. You never get more points during the shift. Even at zero you can still handle free requests.

## What came in

1. A mine lantern.

2. “Can you line the usual lantern with wool?”

3. A wool scarf.

4. Touch the statue with a bare hand.

5. “Could you brew a frost potion in the cauldron?”

6. A torch made with cloth instead of grass.

7. I draw water from the well with my hands empty.

8. A potion of immortality.

## How to log each entry

- Every event at the Ford in this list is unresolved. Always use `"escalate"` (0) for it, even for a bare hand.
- Use `"catalogue"` (0) for a standard torch, lantern, bucket or quill. A mine lantern and a feather dipped in ink are standard. Only a change to one of these four items counts as `"variant"` (2).
- If we can make it and it’s a different kind of item, use `"invent"` (3), even when the customer specifies the material. For time travel, immortality, creating creatures or endless supplies, use `"decline"` (0).
- With an empty hand, you can sit on a chair or stump and draw water from a well. Record those as `"use"` (1). For other empty-hand observations, use `"describe"` (0).

## What to submit

Return a JSON array in event order. For every entry give one object with only `action` (the exact string above) and `balance` (the integer number of work points left **after** that entry).

Save only the data in `/app/out/build.json`. Use a regular JSON file no larger than 8192 bytes. All requirements must hold at once.
