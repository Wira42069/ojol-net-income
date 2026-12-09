/*
 * Sample day: a FICTIONAL day of 8 trips, clearly labelled illustrative.
 * Trip 1 is the case reported by a drivers' union (detikFinance, Jul 2026): the customer paid Rp15,500
 * and Rp3,500 was deducted (app fee Rp2,500 + insurance Rp1,000). All other trips and the setup values
 * are invented for the demo and are meant to be replaced with the driver's own numbers.
 * Precomputed: no AI call is made.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Samples = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const L = (key, label, amountIdr) => ({ key, label, amountIdr });

  const setup = { fuelPricePerLitre: '10000', kmPerLitre: '40', otherDailyCosts: '30000', hoursOnline: '8' };

  const trips = [
    { reported: true, serviceType: 'ride', datetimeIso: '2026-12-08T07:15:00', customerPaidIdr: 15500,
      lines: [L('app_fee', 'Biaya aplikasi', 2500), L('insurance', 'Asuransi', 1000)], driverReceivedIdr: 12000, distanceKm: 4.2, durationMin: 14 },
    { serviceType: 'ride', datetimeIso: '2026-12-08T08:05:00', customerPaidIdr: 22000,
      lines: [L('app_fee', 'Biaya aplikasi', 1760)], driverReceivedIdr: 20240, distanceKm: 6.1, durationMin: 19 },
    { serviceType: 'food', datetimeIso: '2026-12-08T09:10:00', customerPaidIdr: 18000,
      lines: [L(null, 'Biaya layanan', 3600)], driverReceivedIdr: 14400, distanceKm: 3.5, durationMin: 22 },
    { serviceType: 'ride', datetimeIso: '2026-12-08T10:30:00', customerPaidIdr: 12000,
      lines: [L('app_fee', 'Biaya aplikasi', 960), L('insurance', 'Asuransi', 1000)], driverReceivedIdr: 10040, distanceKm: 2.8, durationMin: 11 },
    { serviceType: 'ride', datetimeIso: '2026-12-08T12:00:00', customerPaidIdr: 31500,
      lines: [L('app_fee', 'Biaya aplikasi', 2520), L('insurance', 'Asuransi', 1000)], driverReceivedIdr: 27980, distanceKm: 9.4, durationMin: 27 },
    { serviceType: 'goods', datetimeIso: '2026-12-08T13:40:00', customerPaidIdr: 25000,
      lines: [L(null, 'Biaya layanan', 5000)], driverReceivedIdr: 20000, distanceKm: 7.0, durationMin: 30 },
    { serviceType: 'ride', datetimeIso: '2026-12-08T16:20:00', customerPaidIdr: 18500,
      lines: [L('app_fee', 'Biaya aplikasi', 1480), L('insurance', 'Asuransi', 1000), L('other_deduction', 'Potongan lain', 500)], driverReceivedIdr: 15520, distanceKm: 5.0, durationMin: 16 },
    { serviceType: 'ride', datetimeIso: '2026-12-08T18:05:00', customerPaidIdr: 14000,
      lines: [L('app_fee', 'Biaya aplikasi', 1120)], driverReceivedIdr: 14880, tipIdr: 2000, distanceKm: 3.9, durationMin: 13 },
  ];

  return { setup, trips };
});
