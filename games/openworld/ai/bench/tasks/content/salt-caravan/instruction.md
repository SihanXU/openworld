# Salt Caravan

I can split the salt wagons at the fork, but the guards have to share one ration chest. Fit both amulets so neither party gets stranded on the night crossing. Write down which rune to fire first and which come next. We use whichever kiln is free.

## What to submit

Save your design to `/app/out/build.json`. Use the same submission throughout. Each trial starts fresh. Save a single JSON object with only the fields below. All numbers are integers. Use a regular file of at most 8192 bytes.

## Paired wards
Use two objects named east and west along with the firing order below. Each has three keys, reach, force and light. Each value is an effect name. Use each of the six effects exactly once across both objects.
By day each socket uses its named lens. At night the lenses rotate on both wards. The reach socket gains force, force gains light and light gains reach. The runes stay put. A reach lens adds 1 range, force adds 1 power and light changes neither.
Effect / base power / base range
~~~
burning  3  4
wet  4  4
push  3  3
stunned  4  5
frozen  4  4
electrified  3  4
~~~
Use the adjusted stats. A cast takes 10 + 2 × power ticks to recover. It costs power plus half the range rounded up. Add 1 for frozen or electrified and 1 for a lens other than light.
Both teams share 43 hunger points by day and a fresh 43 at night. Each wave needs one of the three listed effects. Each ward repeatedly casts the cheapest installed option meeting every limit. Recovery must fit even on the last wave.
east day · effects / min range / min power / max recovery
~~~
stunned  electrified  push  2  2  18
stunned  burning  electrified  3  2  20
burning  electrified  frozen  4  5  20
~~~
east night · effects / min range / min power / max recovery
~~~
stunned  push  frozen  3  4  20
burning  stunned  electrified  3  2  16
push  frozen  stunned  2  4  20
~~~
west day · effects / min range / min power / max recovery
~~~
push  wet  burning  3  2  18
frozen  electrified  stunned  3  4  20
push  wet  stunned  4  4  20
~~~
west night · effects / min range / min power / max recovery
~~~
electrified  burning  frozen  4  4  18
wet  push  stunned  4  4  20
wet  frozen  stunned  5  3  20
~~~

## Firing the runes
Include a third field, order, an array of all six effect names in firing order. Use the same order and daytime sockets at either hearth. Each hearth starts at 5 heat and 5 pressure. For each rune add its two hearth-specific changes and the two changes for its daytime socket simultaneously. Each gauge must stay between 0 and 10 inclusive after every firing. No reset between runes.
Effect / dry heat / dry pressure / damp heat / damp pressure
~~~
burning  -2  4  3  -2
wet  -2  0  3  -2
push  -2  3  -4  -4
stunned  -2  -3  -4  3
frozen  4  3  -4  4
electrified  -3  -1  0  3
~~~
Day socket / heat / pressure (both hearths)
~~~
reach  0  -2
force  0  0
light  1  1
~~~
