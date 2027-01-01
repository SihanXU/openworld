# The Diving Pair

My brother dives off the bow and I take the stern. Once the tide turns we have to trust whatever we strapped on at the dock. Pack our charms so we can both make the return dive. We only get one turn at the forge. Tell us the order to fire them in, rain or shine.

## What to submit

Save your design to `/app/out/build.json`. Use the same submission throughout. Each trial starts fresh. Save a single JSON object with only the fields below. All numbers are integers. Use a regular file of at most 8192 bytes.

## Paired wards
Use two objects named east and west along with the firing order below. Each has three keys, reach, force and light. Each value is an effect name. Use each of the six effects exactly once across both objects.
By day each socket uses its named lens. At night the lenses rotate on both wards. The reach socket gains force, force gains light and light gains reach. The runes stay put. A reach lens adds 1 range, force adds 1 power and light changes neither.
Effect / base power / base range
~~~
burning  3  5
wet  4  5
push  3  5
stunned  4  4
frozen  4  4
electrified  3  4
~~~
Use the adjusted stats. A cast takes 10 + 2 × power ticks to recover. It costs power plus half the range rounded up. Add 1 for frozen or electrified and 1 for a lens other than light.
Both teams share 44 hunger points by day and a fresh 44 at night. Each wave needs one of the three listed effects. Each ward repeatedly casts the cheapest installed option meeting every limit. Recovery must fit even on the last wave.
east day · effects / min range / min power / max recovery
~~~
stunned  electrified  burning  3  2  16
burning  wet  electrified  4  3  20
stunned  push  wet  5  3  20
~~~
east night · effects / min range / min power / max recovery
~~~
electrified  push  wet  4  4  20
burning  wet  frozen  6  4  18
push  stunned  wet  3  3  20
~~~
west day · effects / min range / min power / max recovery
~~~
burning  wet  electrified  5  2  16
frozen  push  burning  4  5  20
electrified  push  stunned  5  3  20
~~~
west night · effects / min range / min power / max recovery
~~~
burning  wet  push  4  2  16
stunned  electrified  push  2  4  20
frozen  push  electrified  4  4  20
~~~

## Firing the runes
Include a third field, order, an array of all six effect names in firing order. Use the same order and daytime sockets at either hearth. Each hearth starts at 5 heat and 5 pressure. For each rune add its two hearth-specific changes and the two changes for its daytime socket simultaneously. Each gauge must stay between 0 and 10 inclusive after every firing. No reset between runes.
Effect / dry heat / dry pressure / damp heat / damp pressure
~~~
burning  -4  -2  2  1
wet  2  1  1  -3
push  2  4  4  -1
stunned  -3  3  4  4
frozen  3  -4  -2  -1
electrified  3  -4  -2  -4
~~~
Day socket / heat / pressure (both hearths)
~~~
reach  0  -2
force  -1  2
light  0  0
~~~
