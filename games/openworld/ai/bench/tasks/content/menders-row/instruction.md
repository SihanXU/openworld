# Menders Row

Two tailors share my scissors design. One cuts sailcloth and the other works in leather. Make me a pair they can both keep going with the supplies on their own shelves.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Packing list
tool and patch are arrays of four ingredient counts in the order below. Each recipe uses at least two materials and 0–3 units of each. A tool takes 4–6 units total, a patch 2–3. Make one tool at the bench and carry identical patches from the loom. Set carry to their count, 1–3.
Material / durability / repair / weight per unit
~~~
log  3  6  4
plank  5  4  3
stick  8  2  1
iron_ingot  4  5  5
~~~
Pack everything before leaving. All ingredients count against stock and weight. Tool durability starts at its full recipe total. Each job costs the listed wear. Only when short, automatically use one patch before the job, adding its repair total up to full durability. If still short, the trip fails. Finishing a job at zero is fine.
Trip 1 · stock [4, 5, 6, 4] · weight limit 32 · wear [14, 13, 10, 9, 14]
Trip 2 · stock [3, 6, 5, 3] · weight limit 34 · wear [12, 10, 10, 10, 13]
