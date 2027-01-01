# Glacier Lock

The ice shifts faster than the lock gates. Whichever side we get trapped on, I need to drive off the guards before the next one reaches the boat. All I've got for lunch is what's in my pocket.

## What to submit

Save your design to `/app/out/build.json`. Use one unchanged design for all encounters. Each starts fresh. Submit only the fields listed below in one plain JSON object, with whole numbers for numeric values. The file must be a regular file of at most 8192 bytes.

## Amulet sockets
runes is an object mapping three different effects to lenses. Use each lens once. reach adds 1 range, force adds 1 power, light leaves both unchanged.
Effect / power / range
~~~
burning  3  4
wet  3  5
push  2  3
stunned  4  5
frozen  4  5
electrified  2  4
~~~
Use the values after fitting lenses. Recovery takes 10 + 2 × power ticks. A cast costs power plus half the range rounded up, plus 1 for frozen or electrified and 1 for any lens except light.
Each route starts with 30 hunger points. Each wave needs one of the two listed effects. The amulet automatically fires the cheapest equipped rune that meets all three limits. It can reuse a rune. Even the last wave has a recovery deadline.
Route 1 · effects (either) / min range / min power / max recovery
~~~
electrified  wet  5  2  18
electrified  burning  3  2  18
wet  burning  2  4  18
wet  burning  4  2  18
~~~
Route 2 · effects (either) / min range / min power / max recovery
~~~
electrified  burning  5  2  16
burning  electrified  2  3  20
stunned  wet  5  3  18
burning  frozen  5  3  20
~~~
