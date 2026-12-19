# Potters Lane

The tongs have to last until the last pot comes out. We move between kilns with a full load already. Can both workshops make the same pair and carry their own repairs?

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Packing list
tool and patch are arrays of four ingredient counts in the order below. Each recipe uses at least two materials and 0–3 units of each. A tool takes 4–6 units total, a patch 2–3. Make one tool at the bench and carry identical patches from the loom. Set carry to their count, 1–3.
Material / durability / repair / weight per unit
~~~
log  4  8  4
plank  5  7  5
stick  7  2  2
iron_ingot  6  3  1
~~~
Pack everything before leaving. All ingredients count against stock and weight. Tool durability starts at its full recipe total. Each job costs the listed wear. Only when short, automatically use one patch before the job, adding its repair total up to full durability. If still short, the trip fails. Finishing a job at zero is fine.
Trip 1 · stock [8, 5, 4, 8] · weight limit 32 · wear [10, 12, 11, 13, 15]
Trip 2 · stock [6, 6, 8, 6] · weight limit 22 · wear [10, 11, 12, 15, 12]
