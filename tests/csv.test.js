'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Csv = require('../csv.js');

test('csv: quotes commas, quotes and newlines', () => {
  assert.equal(Csv.toCsv([['a,b', 'say "hi"', 'x\ny', 5, null]]), '"a,b","say ""hi""","x\ny",5,\r\n');
});

test('csv: guards against spreadsheet formulas but keeps numbers', () => {
  assert.equal(Csv.cell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(Csv.cell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(Csv.cell('-5000'), '-5000');
  assert.equal(Csv.cell(-5000), '-5000');
  assert.equal(Csv.cell('+62 812'), "'+62 812");
});
