'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../calc.js');
const S = require('../samples.js');

test('sample day: 8 trips, every trip adds up (paid - lines + tip = received)', () => {
  assert.equal(S.trips.length, 8);
  for (const t of S.trips) {
    const n = C.normalizeTrip(t);
    assert.equal(n.unitemised, 0, `trip at ${t.datetimeIso} has an unexplained difference`);
  }
});

test('sample day: includes the reported example at about 22.6%', () => {
  const reported = S.trips.filter((t) => t.reported);
  assert.equal(reported.length, 1);
  assert.equal(reported[0].customerPaidIdr, 15500);
  assert.equal(C.normalizeTrip(reported[0]).deductions, 3500);
  assert.equal(C.tripMetrics(reported[0]).cutPct.toFixed(1), '22.6');
});

test('sample day: summary has waterfall, net and net per hour', () => {
  const d = C.daySummary(S.trips, S.setup);
  assert.equal(d.grossReceived, 135060);
  assert.equal(d.totalKm, 41.9);
  assert.equal(d.fuelCost, 10475);
  assert.equal(d.net, 94585);
  assert.equal(d.netPerHour, 11823);
  assert.deepEqual(d.warnings, []);
  const w = C.waterfallDay(S.trips, S.setup);
  assert.equal(w[w.length - 1].value, 94585);
});
