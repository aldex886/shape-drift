'use strict';

const $ = id => document.getElementById(id);
const a = $('before');
const b = $('after');
const copy = $('copy');
const body = document.querySelector('tbody');
const table = document.querySelector('table');
let report = '';

function update() {
  copy.textContent = 'Copy report';
  body.replaceChildren();
  const values = [];
  const errors = [];
  for (const [input, status, name] of [[a, 'leftStatus', 'Before'], [b, 'rightStatus', 'After']]) {
    $(status).textContent = '';
    if (!input.value.trim()) continue;
    try {
      values.push(ShapeDrift.parse(input.value, name));
      $(status).textContent = 'Valid JSON';
    } catch (error) {
      $(status).textContent = 'Invalid JSON';
      errors.push(error.message);
    }
  }
  let rows = [];
  if (values.length === 2) {
    try { rows = ShapeDrift.compare(...values); }
    catch (error) { errors.push(error.message); }
  }
  const ready = !errors.length && values.length === 2;
  report = ready ? ShapeDrift.format(rows) : '';
  copy.disabled = !ready;
  $('summary').textContent = ready ? rows.length + ' observed change' + (rows.length === 1 ? '' : 's') : 'Observed changes';
  table.hidden = !rows.length;
  $('message').hidden = !!rows.length;
  $('message').textContent = errors.join(' ') || report || 'Enter both samples to compare.';
  for (const {change, path, left, right} of rows) {
    const tr = body.insertRow();
    const badge = document.createElement('b');
    badge.className = change;
    badge.textContent = change;
    tr.insertCell().append(badge);
    const key = document.createElement('code');
    key.textContent = path;
    tr.insertCell().append(key);
    tr.insertCell().textContent = left;
    tr.insertCell().textContent = right;
  }
}

function loadExample() {
  a.value = `{
  "orders": [
    { "id": 318, "total": 42, "coupon": "SAVE" },
    { "id": 319, "total": 16, "coupon": null }
  ],
  "page": 1
}`;
  b.value = `{
  "orders": [
    { "id": 711, "total": "42.00", "currency": "USD" },
    { "id": 712, "total": "16.00" }
  ],
  "page": 2
}`;
  update();
}

$('swap').onclick = () => { [a.value, b.value] = [b.value, a.value]; update(); };
$('clear').onclick = () => { a.value = b.value = ''; update(); a.focus(); };
$('example').onclick = loadExample;
copy.onclick = async () => {
  try { await navigator.clipboard.writeText(report); copy.textContent = 'Copied'; }
  catch { window.prompt('Copy this report', report); }
};
a.oninput = b.oninput = update;
loadExample();
