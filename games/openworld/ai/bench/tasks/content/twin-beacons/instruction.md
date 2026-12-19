# Twin Beacons

When the fog rolls in, neither lighthouse can see the other. Split our runes between the two keepers before they row out. Last time the west light went dark right after the lenses turned at sunset. We might get the damp kiln again, so leave the firing order on the bench too.

## What to submit

Save your design to `/app/out/build.json`. Use the same submission throughout. Each trial starts fresh. Save a single JSON object with only the fields below. All numbers are integers. Use a regular file of at most 8192 bytes.

## Paired wards
Use two objects named east and west along with the firing order below. Each has three keys, reach, force and light. Each value is an effect name. Use each of the six effects exactly once across both objects.
By day each socket uses its named lens. At night the lenses rotate on both wards. The reach socket gains force, force gains light and light gains reach. The runes stay put. A reach lens adds 1 range, force adds 1 power and light changes neither.
Effect / base power / base range
~~~
burning  2  3
wet  3  4
push  4  5
stunned  4  4
frozen  2  4
electrified  4  5
~~~
Use the adjusted stats. A cast takes 10 + 2 × power ticks to recover. It costs power plus half the range rounded up. Add 1 for frozen or electrified and 1 for a lens other than light.
Both teams share 42 hunger points by day and a fresh 42 at night. Each wave needs one of the three listed effects. Each ward repeatedly casts the cheapest installed option meeting every limit. Recovery must fit even on the last wave.
east day · effects / min range / min power / max recovery
~~~
burning  wet  push  2  2  16
frozen  wet  push  4  2  16
stunned  push  electrified  4  4  18
~~~
east night · effects / min range / min power / max recovery
~~~
electrified  stunned  frozen  4  3  20
stunned  push  burning  2  2  14
electrified  wet  stunned  5  3  20
~~~
west day · effects / min range / min power / max recovery
~~~
electrified  wet  push  4  3  20
burning  stunned  push  3  3  20
electrified  push  frozen  6  3  18
~~~
west night · effects / min range / min power / max recovery
~~~
frozen  stunned  electrified  4  4  20
frozen  electrified  push  4  5  22
frozen  burning  wet  3  3  20
~~~

## Firing the runes
Include a third field, order, an array of all six effect names in firing order. Use the same order and daytime sockets at either hearth. Each hearth starts at 5 heat and 5 pressure. For each rune add its two hearth-specific changes and the two changes for its daytime socket simultaneously. Each gauge must stay between 0 and 10 inclusive after every firing. No reset between runes.
Effect / dry heat / dry pressure / damp heat / damp pressure
~~~
burning  -3  -3  -2  4
wet  0  4  -4  -4
push  3  -1  -1  2
stunned  -3  -2  4  -4
frozen  1  -3  -1  -3
electrified  1  3  4  -1
~~~
Day socket / heat / pressure (both hearths)
~~~
reach  2  1
force  -2  2
light  2  -1
~~~
