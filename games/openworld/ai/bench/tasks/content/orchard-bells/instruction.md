# Bells in the Orchard

We share a basket of charms between two hillsides. By the time the evening bell rings, the fruit bats have already switched sides. Can you set both wards before we head uphill? Give me an order for firing them that works even if the kiln is still damp.

## What to submit

Save your design to `/app/out/build.json`. Use the same submission throughout. Each trial starts fresh. Save a single JSON object with only the fields below. All numbers are integers. Use a regular file of at most 8192 bytes.

## Paired wards
Use two objects named east and west along with the firing order below. Each has three keys, reach, force and light. Each value is an effect name. Use each of the six effects exactly once across both objects.
By day each socket uses its named lens. At night the lenses rotate on both wards. The reach socket gains force, force gains light and light gains reach. The runes stay put. A reach lens adds 1 range, force adds 1 power and light changes neither.
Effect / base power / base range
~~~
burning  3  5
wet  4  3
push  3  4
stunned  3  3
frozen  2  3
electrified  2  4
~~~
Use the adjusted stats. A cast takes 10 + 2 × power ticks to recover. It costs power plus half the range rounded up. Add 1 for frozen or electrified and 1 for a lens other than light.
Both teams share 38 hunger points by day and a fresh 38 at night. Each wave needs one of the three listed effects. Each ward repeatedly casts the cheapest installed option meeting every limit. Recovery must fit even on the last wave.
east day · effects / min range / min power / max recovery
~~~
stunned  push  burning  3  4  20
burning  electrified  push  5  2  20
electrified  wet  frozen  2  3  18
~~~
east night · effects / min range / min power / max recovery
~~~
wet  electrified  push  2  4  20
burning  frozen  stunned  5  2  16
electrified  stunned  wet  3  3  18
~~~
west day · effects / min range / min power / max recovery
~~~
push  frozen  stunned  2  3  16
burning  electrified  frozen  3  3  20
wet  stunned  burning  3  3  18
~~~
west night · effects / min range / min power / max recovery
~~~
stunned  electrified  push  3  3  20
frozen  burning  stunned  2  3  18
frozen  push  wet  2  2  14
~~~

## Firing the runes
Include a third field, order, an array of all six effect names in firing order. Use the same order and daytime sockets at either hearth. Each hearth starts at 5 heat and 5 pressure. For each rune add its two hearth-specific changes and the two changes for its daytime socket simultaneously. Each gauge must stay between 0 and 10 inclusive after every firing. No reset between runes.
Effect / dry heat / dry pressure / damp heat / damp pressure
~~~
burning  -4  4  2  -3
wet  -2  3  -1  2
push  3  2  -4  -3
stunned  -3  -2  -4  4
frozen  2  -3  -1  0
electrified  4  -2  1  -2
~~~
Day socket / heat / pressure (both hearths)
~~~
reach  2  -1
force  -2  1
light  2  1
~~~
