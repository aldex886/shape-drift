# Shape Drift

**Find the one API change hidden among hundreds of new IDs and timestamps.** Compare two JSON samples by field presence and type, ignoring values and array order. Runs locally in a browser or with Node.js. Zero dependencies.

[Open the browser demo](https://aldex886.github.io/shape-drift/) · [Download ZIP](https://github.com/aldex886/shape-drift/archive/refs/heads/main.zip)

A checkout endpoint starts returning prices as strings. The orders have all changed since yesterday. Here is the full diff for [yesterday](before.json) and [today](after.json).

```text
removed  $.orders[].coupon  null | string -> absent
added  $.orders[].currency  absent -> string (optional)
changed  $.orders[].total  number -> string
```

Each row describes a path across the whole sample. In this example, only one of the two new orders has a currency.

## Browser

Open the demo or unzip the download and open `index.html` offline. Paste a response into each pane. Use **Swap** to reverse the comparison and **Copy report** to share the result in a review. The page processes samples in memory without uploading them. Check field names before sharing, especially when your data uses IDs as keys.

## CLI

Use Node.js 18 or newer and UTF-8 JSON files (with or without a BOM). No install or build step.

```sh
git clone https://github.com/aldex886/shape-drift.git
cd shape-drift
node drift.js before.json after.json
```

For a CI check, compare a baseline fixture to a new sample. Add `--json` for a machine-readable array of changes.

Need to allow additive fields while failing removed fields and type changes? See the [CI policy example](CI.md).

```sh
node drift.js before.json after.json --check --json
```

| Exit | Meaning |
| --- | --- |
| 0 | Comparison finished, with no differences if using `--check` |
| 1 | `--check` found at least one change, including additions |
| 2 | Invalid input, unreadable file, nesting limit or usage error |

## What counts as a change?

- `[]` groups array items across all records. A field is optional if only some objects at that path contain it. A present `null` counts as a value.
- If one array has no items, the tool skips item comparisons at that path. A new or removed subtree produces a single row.
- Changes in values, array length, ordering and the frequency of already optional fields are ignored. Numbers share one type.
- A sample can miss cases. Use representative fixtures. The tool does not infer required fields, validate a formal schema or preserve correlations between fields.
- Inputs must fit in memory. Comparison stops beyond 100 levels. Duplicate object keys follow JavaScript JSON parsing rules.

## Development

Run `node --test drift.test.js`. The browser and CLI share the same comparison code in `drift.js`. For bug reports, include two small synthetic samples, the actual result and the result you expected. Keep production data private.

MIT licensed.
