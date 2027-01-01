# Aurora Vault

The vault keeper lets me carry one amulet inside. I have to clear whichever gallery opens, and there's no time to eat between the sentries. Which runes would you set in it?

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Amulet sockets
runes is an object mapping three different effects to lenses. Use each lens once. reach adds 1 range, force adds 1 power, light leaves both unchanged.
Effect / power / range
~~~
burning  2  3
wet  3  4
push  2  3
stunned  2  5
frozen  2  4
electrified  2  4
~~~
Use the values after fitting lenses. Recovery takes 10 + 2 × power ticks. A cast costs power plus half the range rounded up, plus 1 for frozen or electrified and 1 for any lens except light.
Each route starts with 22 hunger points. Each wave needs one of the two listed effects. The amulet automatically fires the cheapest equipped rune that meets all three limits. It can reuse a rune. Even the last wave has a recovery deadline.
Route 1 · effects (either) / min range / min power / max recovery
~~~
frozen  burning  2  2  18
wet  push  2  2  20
stunned  wet  4  2  20
frozen  burning  2  2  16
~~~
Route 2 · effects (either) / min range / min power / max recovery
~~~
push  wet  3  3  16
wet  electrified  2  2  20
wet  frozen  4  2  20
push  frozen  3  2  18
~~~
