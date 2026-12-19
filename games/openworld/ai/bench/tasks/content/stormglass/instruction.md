# Stormglass

I've got three lenses from a broken weather glass. The watch can mount them only once. The coast road and the inland road both need defending, and we're down to half rations.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Amulet sockets
runes is an object mapping three different effects to lenses. Use each lens once. reach adds 1 range, force adds 1 power, light leaves both unchanged.
Effect / power / range
~~~
burning  2  5
wet  2  3
push  3  5
stunned  2  5
frozen  3  5
electrified  4  5
~~~
Use the values after fitting lenses. Recovery takes 10 + 2 × power ticks. A cast costs power plus half the range rounded up, plus 1 for frozen or electrified and 1 for any lens except light.
Each route starts with 29 hunger points. Each wave needs one of the two listed effects. The amulet automatically fires the cheapest equipped rune that meets all three limits. It can reuse a rune. Even the last wave has a recovery deadline.
Route 1 · effects (either) / min range / min power / max recovery
~~~
burning  push  3  2  16
electrified  burning  4  2  20
frozen  burning  3  3  18
frozen  burning  2  2  16
~~~
Route 2 · effects (either) / min range / min power / max recovery
~~~
burning  frozen  2  2  16
push  stunned  3  2  18
electrified  stunned  3  3  18
push  electrified  3  3  20
~~~
