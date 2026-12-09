'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../calc.js');

const close = (a, b, eps) => assert.ok(Math.abs(a - b) < (eps || 0.01), `${a} is not close to ${b}`);

// The case reported by the drivers' union: customer pays Rp15,500, the app takes Rp3,500
// (app fee Rp2,500 + insurance Rp1,000).
const REPORTED = {
  serviceType: 'ride',
  customerPaidIdr: 15500,
  lines: [{ label: 'Biaya aplikasi', amountIdr: 2500 }, { label: 'Asuransi', amountIdr: 1000 }],
  driverReceivedIdr: 12000,
  distanceKm: 4.2,
  durationMin: 14,
};

// ------------------------------------------------------------- formulas
test('effective cut: reported example is about 22.6%', () => {
  close(C.effectiveCutPct(15500, 12000), 22.58);
  assert.equal(C.effectiveCutPct(15500, 12000).toFixed(1), '22.6');
  close(C.tripMetrics(REPORTED).cutPct, 22.58);
});

test('effective cut: exactly 8% and zero cut', () => {
  close(C.effectiveCutPct(20000, 18400), 8);
  assert.equal(C.effectiveCutPct(10000, 10000), 0);
});

test('deductions above the 8% cap', () => {
  // 15,500 - 12,000 - 1,240 = 2,260
  assert.equal(C.deductionsAboveCap(15500, 12000), 2260);
  assert.equal(C.deductionsAboveCap(20000, 18400), 0);
  assert.equal(C.deductionsAboveCap(20000, 19000), 0, 'never negative');
  assert.equal(C.deductionsAboveCap(10001, 9000), 201, 'rounded to whole rupiah (200.92 -> 201)');
});

test('fuel cost: km / km per litre * price, rounded', () => {
  assert.equal(C.fuelCost(41.9, 40, 10000), 10475);
  assert.equal(C.fuelCost(10, 3, 10000), 33333);
  assert.equal(C.fuelCost('4,2', '40', 'Rp 10.000'), 1050);
  assert.equal(C.fuelCost(0, null, null), 0, 'no km means no fuel');
  assert.equal(C.fuelCost(10, 0, 10000), null, 'km per litre of zero is unknown, not infinite');
  assert.equal(C.fuelCost(10, null, 10000), null);
  assert.equal(C.fuelCost(10, 40, null), null);
});

test('net and net per hour', () => {
  assert.equal(C.netIncome(135060, 10475, 30000), 94585);
  assert.equal(C.netIncome(100000, null, null), 100000);
  assert.equal(C.netPerHour(94585, 8), 11823);
  assert.equal(C.netPerHour(-5000, 2), -2500, 'a loss stays visible');
});

test('net per hour: zero, missing or junk hours give null, never Infinity', () => {
  assert.equal(C.netPerHour(50000, 0), null);
  assert.equal(C.netPerHour(50000, null), null);
  assert.equal(C.netPerHour(50000, 'abc'), null);
  assert.equal(C.netPerHour(null, 8), null);
});

// ------------------------------------------------------------- parsing
test('parsing: rupiah and decimals in Indonesian format', () => {
  assert.equal(C.parseIdr('Rp 15.500'), 15500);
  assert.equal(C.parseIdr('Rp1.250.000,00'), 1250000);
  assert.equal(C.parseIdr('2.500'), 2500);
  assert.equal(C.parseIdr('abc'), null);
  assert.equal(C.parseDecimal('4,2'), 4.2);
  assert.equal(C.parseDecimal('12.5'), 12.5);
  assert.equal(C.parseDecimal('1.234,5'), 1234.5);
  assert.equal(C.parseDecimal('x'), null);
});

// ------------------------------------------------------------- trips
test('trip: missing "you received" is derived from paid minus lines, and flagged', () => {
  const n = C.normalizeTrip(Object.assign({}, REPORTED, { driverReceivedIdr: null }));
  assert.equal(n.received, 12000);
  assert.equal(n.derivedReceived, true);
  assert.equal(n.complete, true);
});

test('trip: missing "customer paid" is derived from received plus lines', () => {
  const n = C.normalizeTrip(Object.assign({}, REPORTED, { customerPaidIdr: null }));
  assert.equal(n.paid, 15500);
  assert.equal(n.derivedPaid, true);
});

test('trip: lines that do not add up leave a "not itemised" difference', () => {
  const n = C.normalizeTrip({ customerPaidIdr: 20000, driverReceivedIdr: 16000, lines: [{ label: 'Biaya aplikasi', amountIdr: 1600 }] });
  assert.equal(n.deductions, 4000);
  assert.equal(n.unitemised, 2400);
});

test('trip: missing both totals is incomplete and gives no percentage', () => {
  const m = C.tripMetrics({ serviceType: 'ride', lines: [{ label: 'x', amountIdr: 1000 }] });
  assert.equal(m.trip.complete, false);
  assert.equal(m.cutPct, null);
  assert.equal(m.aboveCap, null);
});

test('trip: zero or missing fields do not crash', () => {
  for (const t of [{}, null, { customerPaidIdr: 0, driverReceivedIdr: 0 }, { customerPaidIdr: 'abc' }, { lines: 'nope' }]) {
    const m = C.tripMetrics(t);
    assert.equal(m.cutPct, null);
  }
});

test('trip: a tip counts as income but not in the cut', () => {
  const m = C.tripMetrics({ serviceType: 'ride', customerPaidIdr: 14000, lines: [{ label: 'Biaya aplikasi', amountIdr: 1120 }], driverReceivedIdr: 14880, tipIdr: 2000 });
  close(m.cutPct, 8);
  assert.equal(m.aboveCap, 0);
  assert.equal(m.trip.received, 14880);
});

test('cap comparison only for two-wheeler passenger rides', () => {
  assert.equal(C.capApplies('ride'), true);
  assert.equal(C.capApplies('food'), false);
  assert.equal(C.capApplies('goods'), false);
  assert.equal(C.capApplies(null), false);
  const food = C.tripMetrics(Object.assign({}, REPORTED, { serviceType: 'food' }));
  close(food.cutPct, 22.58);
  assert.equal(food.aboveCap, null);
  assert.equal(food.isAboveCap, false);
  assert.equal(C.tripMetrics(REPORTED).isAboveCap, true);
});

// ------------------------------------------------------------- day
const SETUP = { fuelPricePerLitre: 10000, kmPerLitre: 40, otherDailyCosts: 30000, hoursOnline: 8 };

test('day summary: totals, share of customer payments, fuel, net, net per hour', () => {
  const trips = [
    REPORTED,
    { serviceType: 'ride', customerPaidIdr: 22000, lines: [{ label: 'Biaya aplikasi', amountIdr: 1760 }], driverReceivedIdr: 20240, distanceKm: 6.1 },
    { serviceType: 'food', customerPaidIdr: 18000, lines: [{ label: 'Biaya layanan', amountIdr: 3600 }], driverReceivedIdr: 14400, distanceKm: 3.5 },
  ];
  const d = C.daySummary(trips, SETUP);
  assert.equal(d.customerPaid, 55500);
  assert.equal(d.grossReceived, 46640);
  assert.equal(d.totalDeductions, 8860);
  close(d.deductionSharePct, 15.96);
  assert.equal(d.ridesCount, 2);
  assert.equal(d.aboveCapTotal, 2260);
  assert.equal(d.ridesAboveCapCount, 1);
  assert.equal(d.totalKm, 13.8);
  assert.equal(d.fuelCost, 3450);
  assert.equal(d.net, 46640 - 3450 - 30000);
  assert.equal(d.netPerHour, Math.round((46640 - 3450 - 30000) / 8));
  assert.deepEqual(d.warnings, []);
});

test('day summary: zero hours, missing fuel inputs and missing km are reported, not guessed', () => {
  const d = C.daySummary([{ customerPaidIdr: 10000, driverReceivedIdr: 9200 }], { hoursOnline: 0 });
  assert.equal(d.netPerHour, null);
  assert.equal(d.fuelCost, 0, 'no km entered, so no fuel to count');
  const codes = d.warnings.map((w) => w.code);
  assert.ok(codes.includes('HOURS_MISSING'));
  assert.ok(codes.includes('KM_MISSING'));
  const d2 = C.daySummary([{ customerPaidIdr: 10000, driverReceivedIdr: 9200, distanceKm: 5 }], { hoursOnline: 2 });
  assert.equal(d2.fuelCost, null);
  assert.ok(d2.warnings.some((w) => w.code === 'FUEL_UNKNOWN'));
  assert.equal(d2.net, 9200, 'net shown without fuel, with a warning');
});

test('day summary: empty day', () => {
  const d = C.daySummary([], SETUP);
  assert.equal(d.tripCount, 0);
  assert.equal(d.net, null);
  assert.equal(d.deductionSharePct, null);
});

// ------------------------------------------------------------- waterfall
test('waterfall (trip): paid, each deduction, received', () => {
  const w = C.waterfallTrip(REPORTED);
  assert.deepEqual(w.map((s) => [s.kind, s.value]), [['total', 15500], ['down', 2500], ['down', 1000], ['subtotal', 12000]]);
  assert.equal(w[2].to, 12000);
});

test('waterfall (day): ends at the same net as the day summary', () => {
  const trips = [
    REPORTED,
    { serviceType: 'ride', customerPaidIdr: 14000, lines: [{ label: 'biaya aplikasi', amountIdr: 1120 }], driverReceivedIdr: 14880, tipIdr: 2000, distanceKm: 3.9 },
    { serviceType: 'ride', driverReceivedIdr: 5000, distanceKm: 1 },
  ];
  const w = C.waterfallDay(trips, SETUP);
  const d = C.daySummary(trips, SETUP);
  assert.equal(w[w.length - 1].key, 'net');
  assert.equal(w[w.length - 1].value, d.net);
  const app = w.find((s) => s.label && s.label.toLowerCase() === 'biaya aplikasi');
  assert.equal(app.value, 3620, 'lines with the same label are added together');
  assert.ok(w.some((s) => s.key === 'tip' && s.value === 2000));
  assert.ok(w.some((s) => s.key === 'incomplete' && s.value === 5000));
});
