// Run: node tests/evaluators.test.js
const assert = require('assert');
const { analyse } = require('../js/circuit-board.js');
const L = require('../js/lessons.js');
const one = L.find(x => x.slug === 'one-way-switch').board;
const two = L.find(x => x.slug === 'two-way-switching').board;
const k = (cfg, wires, pos) => analyse(cfg, wires, pos || {}).key;

// one-way
assert.strictEqual(k(one, []), 'empty');
assert.strictEqual(k(one, [['L', 'S1'], ['S2', 'A'], ['B', 'N']]), 'ok');
assert.strictEqual(k(one, [['L', 'S2'], ['S1', 'B'], ['A', 'N']]), 'ok');
assert.strictEqual(k(one, [['L', 'N']]), 'short');
assert.strictEqual(k(one, [['L', 'A'], ['B', 'S1'], ['S2', 'N']]), 'neutral');
assert.strictEqual(k(one, [['L', 'A'], ['B', 'N']]), 'noswitch');
assert.strictEqual(k(one, [['L', 'S1'], ['S2', 'A']]), 'open');
assert.strictEqual(k(one, [['L', 'S1'], ['L', 'S2'], ['S1', 'A'], ['B', 'N']]), 'bypass');
assert.strictEqual(analyse(one, [['L', 'S1'], ['S2', 'A'], ['B', 'N']], { sw1: 0 }).lit, false);
assert.strictEqual(analyse(one, [['L', 'S1'], ['S2', 'A'], ['B', 'N']], { sw1: 1 }).lit, true);

// two-way
const good = [['L', 'C1'], ['T1a', 'T2a'], ['T1b', 'T2b'], ['C2', 'A'], ['B', 'N']];
const crossed = [['L', 'C1'], ['T1a', 'T2b'], ['T1b', 'T2a'], ['C2', 'A'], ['B', 'N']];
assert.strictEqual(k(two, good), 'ok');
assert.strictEqual(k(two, crossed), 'ok');
assert.strictEqual(k(two, [['L', 'C1'], ['T1a', 'T2a'], ['C2', 'A'], ['B', 'N']]), 'partial');
assert.strictEqual(k(two, [['L', 'C1'], ['C1', 'C2'], ['C2', 'A'], ['B', 'N']]), 'always');
assert.strictEqual(k(two, [['L', 'N']]), 'short');
assert.strictEqual(k(two, [['L', 'C1'], ['T1a', 'T2a'], ['T1b', 'T2b']]), 'open');
assert.strictEqual(k(two, [['L', 'A'], ['B', 'C2'], ['T1a', 'T2a'], ['T1b', 'T2b'], ['C1', 'N']]), 'neutral');
assert.strictEqual(analyse(two, good, { sw1: 0, sw2: 0 }).lit, true);
assert.strictEqual(analyse(two, good, { sw1: 1, sw2: 0 }).lit, false);
assert.strictEqual(analyse(two, good, { sw1: 1, sw2: 1 }).lit, true);
console.log('All evaluator tests passed');
