# The Ferry Rope

If the rope knife breaks, the ferry stays tied up. I need a knife and spare patches that either landing can put together before the morning crossing.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Packing list
tool and patch are arrays of four ingredient counts in the order below. Each recipe uses at least two materials and 0–3 units of each. A tool takes 4–6 units total, a patch 2–3. Make one tool at the bench and carry identical patches from the loom. Set carry to their count, 1–3.
Material / durability / repair / weight per unit
~~~
log  2  4  4
plank  5  8  1
stick  3  3  5
iron_ingot  4  7  2
~~~
Pack everything before leaving. All ingredients count against stock and weight. Tool durability starts at its full recipe total. Each job costs the listed wear. Only when short, automatically use one patch before the job, adding its repair total up to full durability. If still short, the trip fails. Finishing a job at zero is fine.
Trip 1 · stock [4, 5, 7, 8] · weight limit 30 · wear [10, 14, 14, 12, 8]
Trip 2 · stock [3, 3, 3, 8] · weight limit 31 · wear [11, 10, 14, 9, 13]
