const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {compare, parse, format} = require('./drift.js');
const before = require('./before.json');
const after = require('./after.json');

test('order example', () => {
  assert.equal(format(compare(before, after)), [
    'removed  $.orders[].coupon  null | string -> absent',
    'added  $.orders[].currency  absent -> string (optional)',
    'changed  $.orders[].total  number -> string'
  ].join('\n'));
});
test('ignores changes in values, counts and order', () => {
  assert.deepEqual(compare([{id: 1}, true], [false, {id: 3}, {id: 4}]), []);
});
test('missing differs from explicit null', () => {
  assert.equal(format(compare({x: null}, {})), 'removed  $.x  null -> absent');
});
test('presence is calculated among sibling objects', () => {
  assert.equal(format(compare([{a: 2}, null], [{}, {a: 1}, null])),
    'changed  $[].a  number -> number (optional)');
});
test('nested arrays', () => {
  assert.equal(format(compare([[1]], [[false]])), 'changed  $[][]  number -> boolean');
});
test('empty arrays do not imply removed items', () => {
  assert.deepEqual(compare([1], []), []);
});
test('added subtree collapses into one row', () => {
  assert.equal(format(compare({}, {a: {b: 1}})), 'added  $.a  absent -> object');
});
test('unusual keys have unambiguous paths', () => {
  assert.deepEqual(compare({}, JSON.parse('{"a.b":null,"__proto__":false,"[]":1}'))
    .map(row => row.path), ['$["[]"]', '$.__proto__', '$["a.b"]']);
});
test('root type changes', () => {
  assert.equal(format(compare(1, null)), 'changed  $  number -> null');
});
test('errors omit source values', () => {
  assert.throws(() => parse('private value', 'Before'), /^Error: Before is not valid JSON\. Check quotes, commas and brackets\.$/);
});
test('excessive nesting fails clearly', () => {
  const nested = JSON.parse('['.repeat(101) + '0' + ']'.repeat(101));
  assert.throws(() => compare(nested, nested), /100 nested levels/);
});
test('CLI output and exit codes', () => {
  const cli = (...args) => spawnSync(process.execPath, ['drift.js', ...args], {cwd: __dirname, encoding: 'utf8'});
  const result = cli('before.json', 'after.json', '--json');
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), compare(before, after));
  assert.equal(cli('before.json', 'after.json', '--check').status, 1);
  assert.equal(cli('before.json', 'before.json', '--check').status, 0);
  assert.equal(cli('drift.js', 'after.json').status, 2);
  assert.equal(cli('--unknown').status, 2);
});
