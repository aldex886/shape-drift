// Shared by the static page and the Node CLI. Paths are display labels only.
(function (root) {
  'use strict';

  function kind(value) {
    if (value === null) return 'null';
    return Array.isArray(value) ? 'array' : typeof value;
  }

  function field(key) {
    return /^[A-Za-z_$][\w$]*$/.test(key) ? '.' + key : '[' + JSON.stringify(key) + ']';
  }

  // Compare populations of objects at the same path. A missing property
  // differs from a present property whose value is null.
  function compare(before, after) {
    const rows = [];
    function visit(path, a, b, leftTotal, rightTotal, depth) {
      if (depth > 100) throw new Error('Comparison exceeds 100 nested levels.');
      const describe = (values, total) => {
        if (!values.length) return 'absent';
        const types = [...new Set(values.map(kind))].sort().join(' | ');
        return values.length < total ? types + ' (optional)' : types;
      };
      const left = describe(a, leftTotal);
      const right = describe(b, rightTotal);
      if (left !== right) {
        rows.push({ path, change: !a.length ? 'added' : !b.length ? 'removed' : 'changed', left, right });
      }
      // Collapse whole additions/removals and avoid inferring item types
      // from an empty array.
      if (!a.length || !b.length) return;
      const objects = values => values.filter(v => kind(v) === 'object');
      const l = objects(a);
      const r = objects(b);
      if (l.length && r.length) {
        function group(records) {
          const fields = new Map();
          for (const record of records) {
            for (const key of Object.keys(record)) {
              if (!fields.has(key)) fields.set(key, []);
              fields.get(key).push(record[key]);
            }
          }
          return fields;
        }
        const x = group(l);
        const y = group(r);
        for (const key of [...new Set([...x.keys(), ...y.keys()])].sort()) {
          visit(path + field(key), x.get(key) || [], y.get(key) || [], l.length, r.length, depth + 1);
        }
      }
      const items = values => values.filter(Array.isArray).flat();
      const u = items(a);
      const v = items(b);
      if (u.length && v.length) visit(path + '[]', u, v, u.length, v.length, depth + 1);
    }
    visit('$', [before], [after], 1, 1, 0);
    return rows;
  }

  function parse(text, label) {
    if (text instanceof Uint8Array) {
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(text); }
      catch { throw new Error(label + ' is not valid UTF-8.'); }
    }
    try { return JSON.parse(text); }
    catch { throw new Error(label + ' is not valid JSON. Check quotes, commas and brackets.'); }
  }

  function format(rows) {
    return rows.map(row => row.change + '  ' + row.path + '  ' + row.left + ' -> ' + row.right)
      .join('\n') || 'No observed shape changes.';
  }

  const api = { compare, format, parse };
  if (typeof module === 'undefined') {
    root.ShapeDrift = api;
    return;
  }
  module.exports = api;
  if (require.main !== module) return;
  const fs = require('node:fs');
  const args = process.argv.slice(2);
  const files = args.filter(x => !x.startsWith('--'));
  if (args.includes('--help') || files.length !== 2 ||
      args.some(x => x.startsWith('--') && !['--json', '--check'].includes(x))) {
    console.log('Usage: node drift.js before.json after.json [--json] [--check]');
    process.exitCode = args.includes('--help') ? 0 : 2;
    return;
  }
  try {
    const rows = compare(...files.map(file => parse(fs.readFileSync(file), file)));
    console.log(args.includes('--json') ? JSON.stringify(rows, null, 2) : format(rows));
    if (args.includes('--check') && rows.length) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
})(globalThis);
