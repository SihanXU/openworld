# Rime Gargoyle

The roof needs a guardian that won't crumble in a storm. The night watch still needs a way to take it down if it turns on us. Both shifts have to manage with the weapons they carry.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Bestiary
Choose one element from the columns below. Set tags to an array of three distinct traits and hp to a multiple of 5 from 60 to 100.
Resistance (%) by trait
~~~
tag  fire  water  ice  lightning  wind  earth
fiery  100  -50  0  0  0  0
icy  -50  0  100  0  0  0
charged  0  0  0  100  0  -50
watery  0  100  0  -50  0  0
stone  0  -50  0  0  0  0
construct  0  0  0  50  0  0
flammable  -50  0  0  0  0  0
bone  0  0  0  0  0  -50
spectral  0  0  0  0  -50  0
furry  0  0  25  0  0  0
dragon  0  0  -50  0  0  0
~~~
The creature has an extra +100 resistance to its own element. For each incoming element, combine only the largest positive and the most negative modifier, using zero for missing values. A hit removes 20 × (1 − resistance / 100) HP. Damage accumulates without status effects or healing.
Habitat · survive every hit with HP above zero in each row
~~~
wind  ice  water  earth  earth
fire  water  wind  earth  wind
earth  wind  lightning  water
~~~
Hunts · survive the first two hits of each row, then reach zero HP or less by the end
~~~
lightning  earth  wind  wind
water  earth  ice  fire  fire
~~~
