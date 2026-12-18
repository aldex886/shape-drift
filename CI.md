# Catch changed types in CI while allowing new fields

Suppose a client calculates a subtotal from numeric order totals. An extra currency field is fine, but returning a string for a total can break the calculation. The built-in `--check` fails on every change. For a narrower policy, save this example as `check-orders.cjs` beside `drift.js`.

```js
const { readFileSync } = require('node:fs');
const { compare, format, parse } = require('./drift.js');

try {
  const read = path => parse(readFileSync(path), path);
  const changes = compare(read(process.argv[2]), read(process.argv[3]));
  const failures = changes.filter(row => row.change !== 'added');
  if (failures.length) {
    console.error(format(failures));
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
```

If you copied an earlier example, update `drift.js` and replace `readFileSync(path, 'utf8')` with `readFileSync(path)`. Passing raw bytes lets the parser reject malformed UTF-8 before Node.js replaces invalid bytes with a replacement character.

Run this command in a CI step that has Node.js and both local fixtures available.

```sh
node check-orders.cjs before.json after.json
```

With the included fixtures this deliberately exits with code 1 and prints two lines.

```text
removed  $.orders[].coupon  null | string -> absent
changed  $.orders[].total  number -> string
```

The new currency field passes. Changes to observed optionality or nullability also fail this policy. Invalid JSON, malformed UTF-8 or unreadable fixtures exit with code 2. If the only changes are new fields or different values of the same type, the check exits with code 0.

In your project, keep a reviewed baseline and generate the second fixture from a deterministic test. Include representative items in arrays. Empty arrays give no evidence about item types. Avoid production data and review field names before storing logs.
