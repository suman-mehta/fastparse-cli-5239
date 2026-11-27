import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFile, readFile, rm } from 'node:fs/promises';
import { parseJSON, parseCSV, serialize } from '../src/index.js';

test('parseJSON correctly parses a JSON string', () => {
  const input = '{"x":10,"y":"test"}';
  const result = parseJSON(input);
  assert.deepEqual(result, { x: 10, y: 'test' });
});

test('parseCSV correctly parses a simple CSV', () => {
  const csv = 'name,age
Alice,30
Bob,25';
  const rows = parseCSV(csv);
  assert.deepEqual(rows, [
    { name: 'Alice', age: '30' },
    { name: 'Bob', age: '25' }
  ]);
});

test('serialize produces pretty‑printed JSON', () => {
  const data = { foo: 'bar', num: 42 };
  const out = serialize(data);
  assert.equal(out, JSON.stringify(data, null, 2));
});