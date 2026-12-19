# Reed Basket

Every extra bundle of spare parts takes up room in the boat. Fit me out with a reed knife I can keep sharp all day on either stretch of river.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Packing list
tool and patch are arrays of four ingredient counts in the order below. Each recipe uses at least two materials and 0–3 units of each. A tool takes 4–6 units total, a patch 2–3. Make one tool at the bench and carry identical patches from the loom. Set carry to their count, 1–3.
Material / durability / repair / weight per unit
~~~
log  7  5  5
plank  2  8  3
stick  8  7  4
iron_ingot  5  6  1
~~~
Pack everything before leaving. All ingredients count against stock and weight. Tool durability starts at its full recipe total. Each job costs the listed wear. Only when short, automatically use one patch before the job, adding its repair total up to full durability. If still short, the trip fails. Finishing a job at zero is fine.
Trip 1 · stock [3, 5, 3, 8] · weight limit 31 · wear [12, 11, 8, 12, 13]
Trip 2 · stock [8, 7, 5, 3] · weight limit 23 · wear [8, 11, 10, 9, 9]
