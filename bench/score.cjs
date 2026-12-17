'use strict';
// Run reviewed submissions in a disposable OS sandbox. Node's vm is not a security boundary.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

if (process.argv.length !== 3) throw Error('Usage: node bench/score.cjs path/to/answer.cjs');
const source = fs.readFileSync(process.argv[2], 'utf8');
const context = vm.createContext({}, {
  codeGeneration: { strings: false, wasm: false },
  microtaskMode: 'afterEvaluate'
});
const run = code => vm.runInContext(code, context, { timeout: 1000 });
const formatErrors = [];
let names = [];
try {
  names = JSON.parse(run(`const candidate = (() => {
    const module = { exports: {} };
    (function(exports, module) {
${source}
    }).call(module.exports, module.exports, module);
    return module.exports;
  })();
  JSON.stringify(Object.getOwnPropertyNames(candidate).sort())`));
} catch {
  formatErrors.push('Module did not load as plain JavaScript within the time limit.');
}

// Each check is binary. A case requires every check to pass. No partial case points.
const cases = [];
function suite(name, checks) {
  const failures = [];
  for (const [label, args, expected] of checks) {
    try {
      const output = run(`(() => {
        const fn = candidate[${JSON.stringify(name)}];
        if (typeof fn !== "function") return null;
        const args = ${JSON.stringify(args)};
        const before = JSON.stringify(args);
        let result;
        try {
          const value = fn(...args);
          if (value === undefined || (typeof value === 'number' && !Number.isFinite(value))) return null;
          if (${JSON.stringify(name)} === "totals" &&
              (value === null || Object.getPrototypeOf(value) !== Object.prototype)) return null;
          result = {value};
        } catch (error) {
          if (!(error instanceof Error)) return null;
          result = {threw: true};
        }
        return before === JSON.stringify(args) ? JSON.stringify(result) : null;
      })()`);
      assert.deepStrictEqual(JSON.parse(output), expected === throws ? {threw: true} : {value: expected});
    } catch {
      failures.push(label);
    }
  }
  cases.push({name, passed: checks.length - failures.length, total: checks.length, failures});
}
const throws = Symbol('throw');
suite('batchSize', [
  ['inline defaults', [[0, 1, 0, 1], 0, 100], 50],
  ['fixed overhead', [[2, 1, 0], 2, 100], 32],
  ['exact boundary', [[1, 2], 1, 4], 1],
  ['full budget', [[1], 8, 8], 0],
  ['overspent', [[1, 0], 110, 100], 0],
  ['custom cap', [[1, 1, 1], 0, 19], 6]
]);
suite('markClean', [
  ['revision zero', [0, 0, {revision: 0, ok: true}], true],
  ['network failure', [4, 4, null], false],
  ['failed response', [4, 4, {revision: 4, ok: false}], false],
  ['newer local edit', [5, 4, {revision: 4, ok: true}], false],
  ['wrong request', [5, 4, {revision: 5, ok: true}], false],
  ['old acknowledgement', [5, 5, {revision: 4, ok: true}], false]
]);

const keyFailures = [];
const keys = new Map();
const tuples = [['t','f','c','x','a'], ['','','','',''], ['📎','附件','é','/','\0']];
for (const sep of [':', '|', '/', '-', ',', '~', '_', '.', '::', '\0', '']) {
  tuples.push(['a' + sep + 'b','c','','',''], ['a','b' + sep + 'c','','','']);
}
for (let i = 0; i < 5; i++) tuples.push(tuples[0].map((s,j) => i === j ? s.toUpperCase() : s));
for (const [index, tuple] of tuples.entries()) {
  try {
    const expression = 'candidate.previewKey(...' + JSON.stringify(tuple) + ')';
    const key = run(expression);
    assert.equal(typeof key, 'string');
    assert.equal(key, run(expression));
    assert(!keys.has(key) || keys.get(key) === JSON.stringify(tuple));
    keys.set(key, JSON.stringify(tuple));
  } catch {
    keyFailures.push('tuple ' + index);
  }
}
cases.push({name: 'previewKey', passed: tuples.length - keyFailures.length,
  total: tuples.length, failures: keyFailures});
suite('closeAction', [
  ['automatic reserved', [true, 1005], null],
  ['automatic ordinary', [true, 1001], null],
  ...[1000, 1001, 1003, 1007, 1014, 3000, 4123, 4999].map(code => ['echo ' + code, [false, code], code]),
  ...[999, 1004, 1005, 1006, 1015, 2000, 2999, 5000].map(code => ['replace ' + code, [false, code], 1000])
]);
suite('seedGrant', [
  ['initial', [false, true, 0], true],
  ['populated upgrade', [false, true, 12], true],
  ['deliberately revoked', [true, true, 0], false],
  ['already seeded', [true, true, 7], false],
  ['restricted cohort', [false, false, 0], false],
  ['repeated denial', [true, false, 0], false]
]);
suite('nextCursor', [
  ['done', [{hasNext: false, endCursor: null}, []], null],
  ['done with old cursor', [{hasNext: false, endCursor: 'a'}, ['a']], null],
  ['null cursor', [{hasNext: true, endCursor: null}, []], throws],
  ['empty cursor', [{hasNext: true, endCursor: ''}, []], throws],
  ['cycle', [{hasNext: true, endCursor: 'a'}, ['a', 'b']], throws],
  ['opaque', [{hasNext: true, endCursor: '  é？ '}, ['é？']], '  é？ '],
  ['whitespace', [{hasNext: true, endCursor: ' '}, []], ' ']
]);
suite('totals', [
  ['none', [[]], {}],
  ['refund only', [[{currency: 'GBP', minor: -421}]], {GBP: -421}],
  ['zero receipt', [[{currency: 'JPY', minor: 0}]], {JPY: 0}],
  ['mixed', [[{currency:'USD',minor:1}, {currency:'CAD',minor:3}, {currency:'USD',minor:-1},
    {currency:'MXN',minor:4000}, {currency:'CAD',minor:2}]], {USD:0, CAD:5, MXN:4000}]
]);
const stock = {tenant: 'one', sku: 'hat', available: 3};
const order = {tenant: 'one', sku: 'hat', qty: 1};
suite('reserve', [
  ['valid', [stock, order], 2],
  ['last stock', [stock, {...order, qty: 3}], 0],
  ['other tenant', [stock, {...order, tenant: 'two'}], null],
  ['other SKU', [stock, {...order, sku: 'cap'}], null],
  ['empty stock', [{...stock, available: 0}, order], null],
  ['insufficient', [stock, {...order, qty: 4}], null],
  ['zero qty', [stock, {...order, qty: 0}], null],
  ['negative qty', [stock, {...order, qty: -1}], null]
]);
const page = Array.from({length: 100}, (_, i) => String(i + 1));
suite('sliceLines', [
  ['empty', [[], 100], []],
  ['short', [['a','a'], 3], [['a','a']]],
  ['exact', [page, 100], [page]],
  ['line 101', [[...page,'101'], 100], [page,['101']]],
  ['two full pages', [[...page,...page],100], [page,page]],
  ['singletons', [['a','', 'c'],1], [['a'],[''],['c']]]
]);
const a = {account:'one', transaction:'two', delivery:'id', amount:20};
const b = {...a, account:'another'};
const c = {...a, transaction:'three', amount:-1};
const d = {...a, account:'one:two', transaction:'three'};
const e = {...a, account:'one', transaction:'two:three'};
suite('dedupe', [
  ['empty', [[]], []],
  ['redelivery', [[a,{...a,delivery:'next'}]], [a]],
  ['tenant and order', [[b,a,c,b,a]], [b,a,c]],
  ['compound key', [[d,e,d]], [d,e]],
  ['conflicting value', [[a,b,{...a,amount:21}]], throws],
  ['zero conflict', [[{...a,amount:0}, a]], throws]
]);

if (JSON.stringify(names) !== JSON.stringify(cases.map(c => c.name).sort())) {
  formatErrors.push('Expected exactly the ten named exports.');
}
const passed = cases.filter(c => c.passed === c.total).length;
console.log(JSON.stringify({passed, total: cases.length,
  checksPassed: cases.reduce((n,c) => n+c.passed,0),
  checksTotal: cases.reduce((n,c) => n+c.total,0),
  cases, formatErrors}, null, 2));
