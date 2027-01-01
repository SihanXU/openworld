# The Monsoon Crown

The crown goes to whoever gets the supply raft past the river beasts. The judges pick the route after we cast off. Can you set my amulet so I still have enough strength for the last beast?

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Amulet sockets
runes is an object mapping three different effects to lenses. Use each lens once. reach adds 1 range, force adds 1 power, light leaves both unchanged.
Effect / power / range
~~~
burning  3  5
wet  3  4
push  3  5
stunned  3  4
frozen  2  3
electrified  4  3
~~~
Use the values after fitting lenses. Recovery takes 10 + 2 × power ticks. A cast costs power plus half the range rounded up, plus 1 for frozen or electrified and 1 for any lens except light.
Each route starts with 29 hunger points. Each wave needs one of the two listed effects. The amulet automatically fires the cheapest equipped rune that meets all three limits. It can reuse a rune. Even the last wave has a recovery deadline.
Route 1 · effects (either) / min range / min power / max recovery
~~~
wet  burning  4  3  20
burning  push  2  4  18
electrified  burning  4  3  16
stunned  burning  5  2  20
~~~
Route 2 · effects (either) / min range / min power / max recovery
~~~
burning  frozen  4  3  20
electrified  push  4  3  18
wet  stunned  5  3  16
push  burning  4  4  18
~~~
