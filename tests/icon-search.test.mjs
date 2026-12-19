import assert from 'node:assert/strict';
import { filterIconNames } from '../src/components/icon-picker/icon-search.ts';

const names = ['shopping-cart', 'money coins', 'calendar-days', 'coffee', 'coffee-bean'];
assert.deepEqual(filterIconNames(names, ''), names);
assert.deepEqual(filterIconNames(names, '  SHOPPING cart  '), ['shopping-cart']);
assert.deepEqual(filterIconNames(names, 'calendar-days'), ['calendar-days']);
assert.deepEqual(filterIconNames(names, 'coins money'), ['money coins']);
assert.deepEqual(filterIconNames(names, 'coffee'), ['coffee', 'coffee-bean']);
assert.deepEqual(filterIconNames(names, 'not found'), []);
console.log('PASS icon search handles legacy and Lucide names');
