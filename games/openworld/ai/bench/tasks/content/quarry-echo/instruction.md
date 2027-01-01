# Quarry Echo

We hear the stone guards before we see them. Our scout wrote down two ways they approach. I want one amulet the crew can take down either shaft without stopping for a meal.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Amulet sockets
runes is an object mapping three different effects to lenses. Use each lens once. reach adds 1 range, force adds 1 power, light leaves both unchanged.
Effect / power / range
~~~
burning  3  5
wet  2  5
push  4  4
stunned  3  4
frozen  2  3
electrified  2  5
~~~
Use the values after fitting lenses. Recovery takes 10 + 2 × power ticks. A cast costs power plus half the range rounded up, plus 1 for frozen or electrified and 1 for any lens except light.
Each route starts with 29 hunger points. Each wave needs one of the two listed effects. The amulet automatically fires the cheapest equipped rune that meets all three limits. It can reuse a rune. Even the last wave has a recovery deadline.
Route 1 · effects (either) / min range / min power / max recovery
~~~
wet  electrified  2  2  20
frozen  electrified  3  2  20
stunned  electrified  3  3  16
electrified  stunned  3  3  20
~~~
Route 2 · effects (either) / min range / min power / max recovery
~~~
burning  frozen  4  3  16
burning  stunned  3  3  20
stunned  frozen  3  2  18
stunned  burning  2  2  20
~~~
