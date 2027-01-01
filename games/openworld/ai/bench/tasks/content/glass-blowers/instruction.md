# Glassblowers on Shift

The heat turns the lenses in our furnace doors. I need the apprentices on both sides to keep the sparks under control, even after the night shift takes over. Where would you put the six runes? Mark the firing order for the apprentices too. Either hearth can be wet in the morning.

## What to submit

Save your design to `/app/out/build.json`. Use the same submission throughout. Each trial starts fresh. Save a single JSON object with only the fields below. All numbers are integers. Use a regular file of at most 8192 bytes.

## Paired wards
Use two objects named east and west along with the firing order below. Each has three keys, reach, force and light. Each value is an effect name. Use each of the six effects exactly once across both objects.
By day each socket uses its named lens. At night the lenses rotate on both wards. The reach socket gains force, force gains light and light gains reach. The runes stay put. A reach lens adds 1 range, force adds 1 power and light changes neither.
Effect / base power / base range
~~~
burning  2  3
wet  2  4
push  3  3
stunned  4  4
frozen  3  3
electrified  3  5
~~~
Use the adjusted stats. A cast takes 10 + 2 × power ticks to recover. It costs power plus half the range rounded up. Add 1 for frozen or electrified and 1 for a lens other than light.
Both teams share 38 hunger points by day and a fresh 38 at night. Each wave needs one of the three listed effects. Each ward repeatedly casts the cheapest installed option meeting every limit. Recovery must fit even on the last wave.
east day · effects / min range / min power / max recovery
~~~
burning  stunned  push  2  3  20
stunned  burning  push  3  2  18
electrified  burning  stunned  3  3  18
~~~
east night · effects / min range / min power / max recovery
~~~
burning  stunned  wet  3  2  16
push  electrified  stunned  3  3  18
electrified  burning  stunned  5  3  18
~~~
west day · effects / min range / min power / max recovery
~~~
electrified  stunned  frozen  4  2  18
burning  frozen  electrified  2  2  20
wet  burning  frozen  2  3  16
~~~
west night · effects / min range / min power / max recovery
~~~
push  burning  wet  4  2  14
electrified  frozen  burning  2  3  20
electrified  burning  stunned  4  3  18
~~~

## Firing the runes
Include a third field, order, an array of all six effect names in firing order. Use the same order and daytime sockets at either hearth. Each hearth starts at 5 heat and 5 pressure. For each rune add its two hearth-specific changes and the two changes for its daytime socket simultaneously. Each gauge must stay between 0 and 10 inclusive after every firing. No reset between runes.
Effect / dry heat / dry pressure / damp heat / damp pressure
~~~
burning  2  -4  -1  -1
wet  -3  -1  4  -2
push  -1  -3  -2  -4
stunned  3  -4  -2  2
frozen  2  2  4  4
electrified  4  4  -1  4
~~~
Day socket / heat / pressure (both hearths)
~~~
reach  -1  2
force  -2  1
light  2  -2
~~~
