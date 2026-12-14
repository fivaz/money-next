import assert from 'node:assert/strict';
import { formatChf } from '../src/lib/shared/utils.ts';
assert.equal(formatChf(879611), "CHF\u00a08'796.11");
assert.equal(formatChf(-879611), "CHF-8'796.11");
assert.equal(formatChf(0), 'CHF\u00a00.00');
assert.equal(formatChf(5), 'CHF\u00a00.05');
assert.equal(formatChf(123456789), "CHF\u00a01'234'567.89");
console.log('CHF output is independent of ICU grouping conventions.');
