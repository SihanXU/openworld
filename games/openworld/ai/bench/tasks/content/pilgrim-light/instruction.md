# Pilgrim Light

My lantern hook snapped halfway up the hill. I can mend it on the road if I have the right scraps with me. Plan the hook and what I should pack before I leave.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Packing list
tool and patch are arrays of four ingredient counts in the order below. Each recipe uses at least two materials and 0–3 units of each. A tool takes 4–6 units total, a patch 2–3. Make one tool at the bench and carry identical patches from the loom. Set carry to their count, 1–3.
Material / durability / repair / weight per unit
~~~
log  7  7  2
plank  2  5  3
stick  3  6  1
iron_ingot  8  8  5
~~~
Pack everything before leaving. All ingredients count against stock and weight. Tool durability starts at its full recipe total. Each job costs the listed wear. Only when short, automatically use one patch before the job, adding its repair total up to full durability. If still short, the trip fails. Finishing a job at zero is fine.
Trip 1 · stock [3, 3, 3, 7] · weight limit 32 · wear [11, 9, 9, 8, 8]
Trip 2 · stock [4, 8, 8, 5] · weight limit 24 · wear [9, 10, 13, 14, 12]
