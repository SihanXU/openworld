# Lantern Fair

The lantern frames have to be crimped on site. I'll be carrying the press through the whole fair. I'd like to finish either stall's orders without going back to the wagon.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Packing list
tool and patch are arrays of four ingredient counts in the order below. Each recipe uses at least two materials and 0–3 units of each. A tool takes 4–6 units total, a patch 2–3. Make one tool at the bench and carry identical patches from the loom. Set carry to their count, 1–3.
Material / durability / repair / weight per unit
~~~
log  5  5  3
plank  8  8  2
stick  6  2  4
iron_ingot  7  4  5
~~~
Pack everything before leaving. All ingredients count against stock and weight. Tool durability starts at its full recipe total. Each job costs the listed wear. Only when short, automatically use one patch before the job, adding its repair total up to full durability. If still short, the trip fails. Finishing a job at zero is fine.
Trip 1 · stock [4, 6, 3, 5] · weight limit 32 · wear [9, 11, 12, 8, 10]
Trip 2 · stock [4, 3, 5, 4] · weight limit 28 · wear [7, 9, 15, 14, 13]
