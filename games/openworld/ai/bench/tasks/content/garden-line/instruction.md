# Garden Line

The hoe that works in the soft beds always gives out in the stony patch. Can we issue one pattern and the same little repair pack to both garden crews?

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Packing list
tool and patch are arrays of four ingredient counts in the order below. Each recipe uses at least two materials and 0–3 units of each. A tool takes 4–6 units total, a patch 2–3. Make one tool at the bench and carry identical patches from the loom. Set carry to their count, 1–3.
Material / durability / repair / weight per unit
~~~
log  7  8  4
plank  2  6  2
stick  3  3  1
iron_ingot  8  5  5
~~~
Pack everything before leaving. All ingredients count against stock and weight. Tool durability starts at its full recipe total. Each job costs the listed wear. Only when short, automatically use one patch before the job, adding its repair total up to full durability. If still short, the trip fails. Finishing a job at zero is fine.
Trip 1 · stock [7, 5, 8, 7] · weight limit 34 · wear [7, 7, 11, 14, 11]
Trip 2 · stock [6, 3, 8, 8] · weight limit 26 · wear [12, 9, 10, 10, 14]
