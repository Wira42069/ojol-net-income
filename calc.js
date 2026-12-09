/*
 * Net Ojol: deterministic calculations. Pure functions only: no DOM, no network, no storage.
 * The AI only reads screenshots; every percentage and rupiah figure here comes from plain code.
 * Works in the browser (window.Calc) and in Node (require('./calc')).
 *
 * Formulas (PRD section 5):
 *   effectiveCutPct    = (customerPaid - driverReceived) / customerPaid * 100
 *   deductionsAboveCap = max(0, customerPaid - driverReceived - 0.08 * customerPaid)
 *   fuelCost           = totalKm / kmPerLitre * pricePerLitre
 *   net                = totalReceived - fuelCost - otherDailyCosts
 *   netPerHour         = net / hoursOnline
 * Money is rounded to whole rupiah. A tip or bonus (if the driver enters one) counts as income
 * but is left out of the cut calculation, so a tip never makes the platform's cut look smaller.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Calc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CAP_PCT = 8; // the reported maximum commission on two-wheeler passenger rides (from 1 July 2026)
  const SERVICE_TYPES = ['ride', 'food', 'goods'];

  // ---------------------------------------------------------------- parsing

  function validGroups(str, sep) {
    const parts = str.split(sep);
    if (!/^\d{1,3}$/.test(parts[0])) return false;
    for (let i = 1; i < parts.length; i++) if (!/^\d{3}$/.test(parts[i])) return false;
    return true;
  }

  /** Rupiah from a number or Indonesian text: "Rp 15.500" -> 15500, "Rp1.250.000,00" -> 1250000. */
  function parseIdr(input) {
    if (input == null) return null;
    if (typeof input === 'number') return Number.isFinite(input) ? Math.round(Math.abs(input)) : null;
    if (typeof input !== 'string') return null;
    let s = input.toUpperCase().replace(/[\s ]/g, '');
    s = s.replace(/^[+-]/, '').replace(/^(RP\.?|IDR)/, '').replace(/^[+-]/, '').replace(/,-$/, '').replace(/\.-$/, '');
    if (!/^\d[\d.,]*$/.test(s) || /[.,]$/.test(s)) return null;
    const lastDot = s.lastIndexOf('.');
    const lastComma = s.lastIndexOf(',');
    let intPart = s;
    let frac = '';
    if (lastDot >= 0 && lastComma >= 0) {
      const dec = lastDot > lastComma ? '.' : ',';
      const thou = dec === '.' ? ',' : '.';
      const idx = s.lastIndexOf(dec);
      intPart = s.slice(0, idx);
      frac = s.slice(idx + 1);
      if (intPart.includes(dec) || !validGroups(intPart, thou)) return null;
      intPart = intPart.split(thou).join('');
    } else if (lastDot >= 0 || lastComma >= 0) {
      const sep = lastDot >= 0 ? '.' : ',';
      const parts = s.split(sep);
      if (parts.length > 2 || parts[parts.length - 1].length === 3) {
        if (!validGroups(s, sep)) return null;
        intPart = parts.join('');
      } else {
        intPart = parts[0];
        frac = parts[1];
      }
    }
    if (!/^\d+$/.test(intPart) || (frac && !/^\d+$/.test(frac))) return null;
    const v = Number(intPart + (frac ? '.' + frac : ''));
    return Number.isFinite(v) ? Math.round(v) : null;
  }

  /** Decimal from a number or text using a comma or dot: "4,2" -> 4.2, "12.5" -> 12.5. */
  function parseDecimal(input) {
    if (input == null) return null;
    if (typeof input === 'number') return Number.isFinite(input) ? input : null;
    if (typeof input !== 'string') return null;
    let s = input.trim().replace(/\s/g, '');
    if (!s) return null;
    if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    return Number(s);
  }

  const money = (v) => (v == null || !Number.isFinite(v) ? null : Math.round(v));
  const pos = (v) => (v != null && Number.isFinite(v) && v > 0 ? v : null);

  // ----------------------------------------------------------------- trips

  /**
   * Normalise one trip. Input shape (same for manual entry and screenshots):
   * { serviceType, customerPaidIdr, lines: [{ label, key?, amountIdr }], driverReceivedIdr, tipIdr?,
   *   distanceKm, durationMin, datetimeIso }
   * A missing "you received" is derived from paid minus itemised lines (and the other way round);
   * derived values are flagged. Lines that do not add up leave a "not itemised" difference.
   */
  function normalizeTrip(t) {
    const trip = t || {};
    const lines = (Array.isArray(trip.lines) ? trip.lines : [])
      .map((l) => ({ label: l && l.label != null ? String(l.label) : '', key: l && l.key ? String(l.key) : null, amount: parseIdr(l && l.amountIdr) }))
      .filter((l) => l.amount != null && l.amount > 0);
    const linesTotal = lines.reduce((s, l) => s + l.amount, 0);
    const tip = parseIdr(trip.tipIdr) || 0;
    let paid = pos(parseIdr(trip.customerPaidIdr));
    let received = parseIdr(trip.driverReceivedIdr);
    if (received != null && received <= 0) received = received === 0 ? 0 : null;
    let derivedReceived = false;
    let derivedPaid = false;
    if (paid != null && received == null && lines.length) {
      received = Math.max(0, paid - linesTotal) + tip;
      derivedReceived = true;
    } else if (paid == null && received != null && lines.length) {
      paid = received - tip + linesTotal;
      derivedPaid = true;
    }
    const receivedExTip = received == null ? null : received - tip;
    const complete = paid != null && receivedExTip != null;
    const deductions = complete ? paid - receivedExTip : null;
    const unitemised = complete ? deductions - linesTotal : null;
    const serviceType = SERVICE_TYPES.includes(trip.serviceType) ? trip.serviceType : null;
    return {
      id: trip.id != null ? String(trip.id) : null,
      serviceType,
      paid,
      received,
      receivedExTip,
      tip,
      lines,
      linesTotal,
      deductions,
      unitemised,
      derivedReceived,
      derivedPaid,
      complete,
      distanceKm: pos(parseDecimal(trip.distanceKm)),
      durationMin: pos(parseDecimal(trip.durationMin)),
      datetimeIso: trip.datetimeIso || null,
    };
  }

  /** Percent of the customer payment that did not reach the driver. null if it cannot be computed. */
  function effectiveCutPct(customerPaid, driverReceived) {
    if (customerPaid == null || driverReceived == null || !(customerPaid > 0)) return null;
    return ((customerPaid - driverReceived) / customerPaid) * 100;
  }

  function deductionsAboveCap(customerPaid, driverReceived, capPct) {
    if (customerPaid == null || driverReceived == null || !(customerPaid > 0)) return null;
    const cap = (capPct == null ? CAP_PCT : capPct) / 100;
    return money(Math.max(0, customerPaid - driverReceived - cap * customerPaid));
  }

  /** The 8% comparison applies only to two-wheeler passenger rides. */
  function capApplies(serviceType) {
    return serviceType === 'ride';
  }

  function tripMetrics(t, capPct) {
    const n = t && t.lines && 'complete' in t ? t : normalizeTrip(t);
    const applies = capApplies(n.serviceType);
    const cut = n.complete ? effectiveCutPct(n.paid, n.receivedExTip) : null;
    const above = n.complete && applies ? deductionsAboveCap(n.paid, n.receivedExTip, capPct) : null;
    return {
      trip: n,
      cutPct: cut,
      capApplies: applies,
      aboveCap: above,
      isAboveCap: applies && above != null && above > 0,
    };
  }

  // ------------------------------------------------------------------- day

  function fuelCost(totalKm, kmPerLitre, pricePerLitre) {
    const km = parseDecimal(totalKm);
    const kmpl = parseDecimal(kmPerLitre);
    const price = parseIdr(pricePerLitre);
    if (km == null || km < 0) return null;
    if (km === 0) return 0;
    if (!(kmpl > 0) || price == null || price < 0) return null;
    return money((km / kmpl) * price);
  }

  function netIncome(totalReceived, fuel, otherDailyCosts) {
    if (totalReceived == null) return null;
    return money(totalReceived - (fuel || 0) - (parseIdr(otherDailyCosts) || 0));
  }

  function netPerHour(net, hoursOnline) {
    const h = parseDecimal(hoursOnline);
    if (net == null || !(h > 0)) return null;
    return money(net / h);
  }

  /**
   * Day summary. setup = { fuelPricePerLitre, kmPerLitre, otherDailyCosts, hoursOnline }.
   * Warnings list what is missing so the UI can say so instead of guessing.
   */
  function daySummary(trips, setup, capPct) {
    const s = setup || {};
    const metrics = (trips || []).map((t) => tripMetrics(t, capPct));
    const complete = metrics.filter((m) => m.trip.complete);
    const sum = (arr, f) => arr.reduce((a, x) => a + (f(x) || 0), 0);

    const customerPaid = sum(complete, (m) => m.trip.paid);
    const receivedForCut = sum(complete, (m) => m.trip.receivedExTip);
    const totalDeductions = customerPaid - receivedForCut;
    const grossReceived = sum(metrics, (m) => m.trip.received);
    const tips = sum(metrics, (m) => m.trip.tip);
    const rides = complete.filter((m) => m.capApplies);
    const aboveCapTotal = sum(rides, (m) => m.aboveCap);
    const ridesPaid = sum(rides, (m) => m.trip.paid);
    const totalKm = Math.round(sum(metrics, (m) => m.trip.distanceKm) * 100) / 100;
    const kmMissing = metrics.filter((m) => m.trip.distanceKm == null).length;
    const totalMinutes = sum(metrics, (m) => m.trip.durationMin);

    const fuel = fuelCost(totalKm, s.kmPerLitre, s.fuelPricePerLitre);
    const other = parseIdr(s.otherDailyCosts) || 0;
    const net = metrics.length ? netIncome(grossReceived, fuel, other) : null;
    const hours = parseDecimal(s.hoursOnline);
    const perHour = netPerHour(net, hours);

    const warnings = [];
    if (metrics.length - complete.length > 0) warnings.push({ code: 'INCOMPLETE_TRIPS', n: metrics.length - complete.length });
    if (kmMissing > 0 && metrics.length) warnings.push({ code: 'KM_MISSING', n: kmMissing });
    if (fuel == null) warnings.push({ code: 'FUEL_UNKNOWN' });
    if (!(hours > 0)) warnings.push({ code: 'HOURS_MISSING' });

    return {
      trips: metrics,
      tripCount: metrics.length,
      completeCount: complete.length,
      customerPaid,
      grossReceived,
      tips,
      totalDeductions,
      deductionSharePct: customerPaid > 0 ? (totalDeductions / customerPaid) * 100 : null,
      ridesCount: rides.length,
      ridesPaid,
      aboveCapTotal,
      ridesAboveCapCount: rides.filter((m) => m.isAboveCap).length,
      totalKm,
      totalMinutes,
      fuelCost: fuel,
      otherCosts: other,
      net,
      hoursOnline: hours > 0 ? hours : null,
      netPerHour: perHour,
      warnings,
    };
  }

  // ------------------------------------------------------------- waterfall

  function lineKey(l) {
    return l.key ? 'k:' + l.key : 'l:' + l.label.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  /** Aggregate deduction lines by label (or key), keeping the first label as shown. */
  function aggregateLines(trips) {
    const map = new Map();
    for (const t of trips) {
      for (const l of t.lines) {
        const k = lineKey(l);
        if (!map.has(k)) map.set(k, { label: l.label, key: l.key, amount: 0 });
        map.get(k).amount += l.amount;
      }
      if (t.unitemised) {
        const k = 'k:unitemised';
        if (!map.has(k)) map.set(k, { label: '', key: 'unitemised', amount: 0 });
        map.get(k).amount += t.unitemised;
      }
    }
    return [...map.values()].filter((x) => x.amount !== 0);
  }

  /**
   * Steps for a waterfall chart: [{ kind: 'total'|'down'|'up'|'subtotal', key?, label?, value, from, to }]
   * Trip:  customer paid -> each deduction -> driver received
   * Day:   customer paid -> deductions -> driver received -> (+ tips) -> fuel -> other costs -> net
   */
  function waterfallTrip(t) {
    const n = t && 'complete' in t ? t : normalizeTrip(t);
    if (!n.complete) return [];
    const steps = [{ kind: 'total', key: 'paid', value: n.paid, from: 0, to: n.paid }];
    let level = n.paid;
    for (const l of aggregateLines([n])) {
      steps.push({ kind: l.amount > 0 ? 'down' : 'up', line: true, key: l.key, label: l.label, value: l.amount, from: level, to: level - l.amount });
      level -= l.amount;
    }
    steps.push({ kind: 'subtotal', key: 'received', value: n.receivedExTip, from: 0, to: n.receivedExTip });
    if (n.tip) steps.push({ kind: 'up', key: 'tip', value: n.tip, from: n.receivedExTip, to: n.received });
    return steps;
  }

  function waterfallDay(trips, setup) {
    const day = daySummary(trips, setup);
    const complete = day.trips.filter((m) => m.trip.complete).map((m) => m.trip);
    if (!complete.length) return [];
    const steps = [{ kind: 'total', key: 'paid', value: day.customerPaid, from: 0, to: day.customerPaid }];
    let level = day.customerPaid;
    for (const l of aggregateLines(complete)) {
      steps.push({ kind: l.amount > 0 ? 'down' : 'up', line: true, key: l.key, label: l.label, value: l.amount, from: level, to: level - l.amount });
      level -= l.amount;
    }
    const receivedComplete = complete.reduce((a, t) => a + t.received, 0);
    steps.push({ kind: 'subtotal', key: 'received', value: level, from: 0, to: level });
    const tips = complete.reduce((a, t) => a + t.tip, 0);
    if (tips) {
      steps.push({ kind: 'up', key: 'tip', value: tips, from: level, to: level + tips });
      level += tips;
    }
    // trips without a customer-paid figure still add to income
    const extra = day.grossReceived - receivedComplete;
    if (extra) {
      steps.push({ kind: 'up', key: 'incomplete', value: extra, from: level, to: level + extra });
      level += extra;
    }
    if (day.fuelCost) {
      steps.push({ kind: 'down', key: 'fuel', value: day.fuelCost, from: level, to: level - day.fuelCost });
      level -= day.fuelCost;
    }
    if (day.otherCosts) {
      steps.push({ kind: 'down', key: 'other', value: day.otherCosts, from: level, to: level - day.otherCosts });
      level -= day.otherCosts;
    }
    steps.push({ kind: 'total', key: 'net', value: level, from: 0, to: level });
    return steps;
  }

  return {
    CAP_PCT,
    SERVICE_TYPES,
    parseIdr,
    parseDecimal,
    normalizeTrip,
    effectiveCutPct,
    deductionsAboveCap,
    capApplies,
    tripMetrics,
    fuelCost,
    netIncome,
    netPerHour,
    daySummary,
    aggregateLines,
    waterfallTrip,
    waterfallDay,
  };
});
