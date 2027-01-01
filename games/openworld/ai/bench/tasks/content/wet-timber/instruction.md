# Wet Timber

The bridge crew has to cut its own timber on arrival. The boards give way sooner in the marsh and our usual patches peel off in the rain. Leave us one packing list we can use at any of the three crossings.

## What to submit

Save your design to `/app/out/build.json`. Use the same submission throughout. Each trial starts fresh. Save a single JSON object with only the fields below. All numbers are integers. Use a regular file of at most 8192 bytes.
Keep the tool, patch and carry count unchanged across all three trips. Wet wood changes the stats of each material.

## Dry

## Packing list
tool and patch are arrays of four ingredient counts in the order below. Each recipe uses at least two materials and 0–3 units of each. A tool takes 4–6 units total, a patch 2–3. Make one tool at the bench and carry identical patches from the loom. Set carry to their count, 1–3.
Material / durability / repair / weight per unit
~~~
log  8  3  4
plank  5  7  2
stick  2  6  5
iron_ingot  3  2  1
~~~
Pack everything before leaving. All ingredients count against stock and weight. Tool durability starts at its full recipe total. Each job costs the listed wear. Only when short, automatically use one patch before the job, adding its repair total up to full durability. If still short, the trip fails. Finishing a job at zero is fine.
Trip 1 · stock [6, 4, 3, 3] · weight limit 28 · wear [13, 9, 14, 12, 10]
Trip 2 · stock [3, 5, 4, 5] · weight limit 32 · wear [11, 13, 8, 12, 12]

## Wet
Material / durability / repair / weight per unit
~~~
log  6  3  2
plank  7  2  1
stick  8  7  5
iron_ingot  2  5  3
~~~
Pack everything before leaving. All ingredients count against stock and weight. Tool durability starts at its full recipe total. Each job costs the listed wear. Only when short, automatically use one patch before the job, adding its repair total up to full durability. If still short, the trip fails. Finishing a job at zero is fine.
Trip 1 · stock [4, 4, 7, 7] · weight limit 31 · wear [9, 12, 11, 6, 8]
