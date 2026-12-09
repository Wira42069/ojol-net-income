/*
 * English (default) and Bahasa Indonesia strings, plus formatting helpers.
 * Wording rule: neutral. Show numbers and itemised lines only; no legal judgement and no blame.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.I18n = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STRINGS = {
    en: {
      'app.name': 'Net Ojol',
      'app.tagline': 'Driver net income audit',
      'lang.label': 'Language',

      'hero.eyebrow': 'For two-wheeler ride-hailing drivers',
      'hero.title': 'The commission cap is 8%. Is it 8% on your trips?',
      'hero.lede': 'Type in your trips or upload earnings screenshots. See what the customer paid, every deduction, the share that did not reach you, and your take-home pay per hour after fuel and costs. Then print a neutral evidence report.',
      'hero.sample': 'Try sample day',
      'hero.own': 'Enter my trips',
      'hero.privacy': 'Nothing is stored. No account, no database. Screenshots go to an AI model only to read the numbers, then they are discarded.',
      'hero.how': 'AI only reads screenshots. Every percentage and rupiah figure comes from plain, tested code.',

      'ctx.title': 'Why this exists',
      'ctx.cap': 'From 1 July 2026, the maximum commission on two-wheeler passenger rides was cut from 20% to 8%.',
      'ctx.case': 'A drivers’ union reported a trip where the customer paid Rp15,500 and Rp3,500 was deducted (app fee Rp2,500 plus insurance Rp1,000). That is about 22.6%.',
      'ctx.net': 'A deputy chair of DPR Commission VII said the policy should be judged by drivers’ net income, after costs. The Transport Minister has said not all money a customer pays becomes driver income, because the platform has its own costs.',
      'ctx.tool': 'This tool does not take sides. It shows your own numbers, line by line.',
      'ctx.source': 'Source: 2026 news reports; the union example as reported by detikFinance (Jul 2026).',

      'setup.title': 'Your day: assumptions',
      'setup.hint': 'Your own numbers. They are used only for the fuel and net calculations.',
      'setup.fuel': 'Fuel price per litre (Rp)',
      'setup.kmpl': 'Your motorbike: km per litre',
      'setup.other': 'Other costs today: meals, data, maintenance (Rp)',
      'setup.hours': 'Hours online today',

      'add.title': 'Add trips',
      'add.tabManual': 'Type it in',
      'add.tabUpload': 'Upload screenshots',

      'f.service': 'Service',
      'svc.ride': 'Passenger ride (two-wheeler)',
      'svc.food': 'Food delivery',
      'svc.goods': 'Goods / parcel',
      'svc.unknown': 'Not shown',
      'svcShort.ride': 'Ride',
      'svcShort.food': 'Food',
      'svcShort.goods': 'Goods',
      'svcShort.unknown': '–',
      'f.paid': 'Customer paid (Rp)',
      'f.deductions': 'Deductions shown on your screen',
      'line.app_fee': 'App fee',
      'line.insurance': 'Insurance fee',
      'line.other_deduction': 'Other deductions',
      'line.unitemised': 'Not itemised (difference)',
      'f.lineLabel': 'Label',
      'f.lineAmount': 'Amount (Rp)',
      'f.addLine': '+ Add a deduction line',
      'f.removeLine': 'Remove line',
      'f.received': 'You received (Rp)',
      'f.receivedHint': 'Leave empty to use customer paid minus deductions.',
      'f.tip': 'Tip or bonus included in “you received” (Rp, optional)',
      'f.km': 'Distance (km)',
      'f.min': 'Minutes',
      'f.time': 'Time (optional)',
      'f.timePh': '07:15',
      'f.add': 'Add trip',
      'f.added': 'Trip added.',
      'f.errPaid': 'Enter what the customer paid, or what you received plus the deductions.',
      'f.errAmount': 'Amount not recognised. Example: 15.500',
      'f.errNumber': 'Number not recognised. Example: 4,2',
      'f.errTime': 'Time not recognised. Example: 07:15',

      'up.hint': 'Earnings screenshots, one per trip or one per day (up to {max}). The AI reads the numbers; check them afterwards.',
      'up.add': 'Add screenshots',
      'up.drop': 'or drop images here',
      'up.read': 'Read screenshots',
      'up.reading': 'Reading {done} of {total}…',
      'up.limit': 'Only {max} screenshots per day. The extra images were not added.',
      'up.done': '{n} trip(s) added from screenshots. Check the values in the table.',
      'up.typeInstead': 'You can still type this trip in.',

      'card.queued': 'Ready',
      'card.resizing': 'Preparing…',
      'card.reading': 'Reading…',
      'card.done': 'Added as a trip',
      'card.error': 'Could not read',
      'card.remove': 'Remove',

      'err.not_configured': 'AI reading is not set up on this server. You can still try the sample day or type your trips in.',
      'err.rate_limited': 'The AI quota is used up for now. Try again later, or type the trip in.',
      'err.too_large': 'This image is too large, even after resizing (limit 4 MB).',
      'err.not_image': 'This file is not an image.',
      'err.decode': 'This image could not be opened. Try a JPG or PNG screenshot.',
      'err.network': 'Network problem. Check your connection and try again.',
      'err.bad_response': 'The AI answer could not be used. Type the trip in.',
      'err.blocked': 'The AI declined to read this image. Type the trip in.',
      'err.bad_request': 'The image could not be sent. Try another screenshot.',
      'err.server': 'The server had a problem reading this image.',

      'res.title': 'Your day',
      'res.sampleBanner': 'Illustrative sample, based on a case reported by a drivers’ union (detikFinance, Jul 2026). Trip 1 is the reported case; the other trips and the assumptions are invented for the demo. No AI call is made.',
      'res.empty': 'No trips yet. Add a trip above, or try the sample day.',

      'wf.title': 'Where the customer’s money went',
      'wf.scope': 'Show',
      'wf.day': 'Whole day',
      'wf.trip': 'Trip #{n}',
      'wf.paid': 'Customer paid',
      'wf.received': 'Driver received',
      'wf.tip': 'Tips / bonus',
      'wf.incomplete': 'Trips without a customer price',
      'wf.fuel': 'Fuel (estimate)',
      'wf.other': 'Other costs',
      'wf.net': 'Net income',
      'wf.empty': 'Add a trip with the customer price to see the chart.',

      'sum.gross': 'Gross received',
      'sum.deductions': 'Total deductions',
      'sum.share': '{pct} of customer payments',
      'sum.fuel': 'Fuel (estimate)',
      'sum.fuelSub': '{km} km ÷ {kmpl} km/l × {price}',
      'sum.other': 'Other costs',
      'sum.net': 'Net income',
      'sum.perHour': 'Net per hour',
      'sum.perHourSub': '{hours} hours online',
      'sum.trips': '{n} trips · {km} km',
      'sum.capNote': 'Deductions above 8% of the customer payment: {amount} (itemised below). Some may be fees the platform counts separately.',
      'sum.capScope': 'Compared only for two-wheeler passenger rides ({n} of them today).',
      'warn.INCOMPLETE_TRIPS': '{n} trip(s) have no customer price, so they are left out of the percentages (but counted as income).',
      'warn.KM_MISSING': '{n} trip(s) have no distance, so their fuel is not counted.',
      'warn.FUEL_UNKNOWN': 'Add the fuel price and km per litre to include fuel.',
      'warn.HOURS_MISSING': 'Add hours online to see net per hour.',

      'tbl.title': 'Trips',
      'tbl.no': '#',
      'tbl.time': 'Time',
      'tbl.service': 'Service',
      'tbl.paid': 'Customer paid',
      'tbl.deductions': 'Deductions',
      'tbl.received': 'You received',
      'tbl.cut': 'Effective cut',
      'tbl.vs': 'vs 8%',
      'tbl.km': 'km',
      'tbl.derived': 'calculated',
      'tbl.reported': 'reported case',
      'tbl.tip': 'incl. tip {amount}',
      'tbl.noLines': 'none shown',
      'tbl.chart': 'Chart',
      'vs.above': 'Above 8% by {amount}',
      'vs.within': 'Within 8%',
      'vs.na': 'Cap compared for passenger rides only',
      'vs.unknown': 'Set the service to compare',
      'vs.incomplete': 'Needs the customer price',

      'btn.edit': 'Edit',
      'btn.save': 'Save',
      'btn.cancel': 'Cancel',
      'btn.delete': 'Delete',
      'btn.close': 'Close',

      'act.print': 'Print evidence report',
      'act.csv': 'Export CSV',
      'act.clear': 'Start a new day',
      'act.printHint': 'Choose “Save as PDF” in the print dialog to keep a copy.',

      'rep.title': 'Earnings evidence report',
      'rep.generated': 'Generated {date}',
      'rep.summary': 'Summary',
      'rep.assumptions': 'Assumptions entered by the driver',
      'rep.trips': 'Trips',
      'rep.method': 'How it is calculated: effective cut = (customer paid − driver received) ÷ customer paid. Deductions above 8% = customer paid − driver received − 8% of customer paid (two-wheeler passenger rides only). Fuel = km ÷ km per litre × price per litre. Net = received − fuel − other costs. Tips are counted as income, not in the cut.',
      'rep.neutral': 'This report shows the numbers and itemised lines as provided. It does not decide whether any deduction is lawful. Some deductions may be fees the platform counts separately.',
      'rep.footer': 'Generated from data provided by the driver. Unverified. Rates and rules may change.',
      'rep.notSet': 'not set',
      'rep.sample': 'Illustrative sample data, not a real driver’s day.',

      'footer.disclaimer': 'Net Ojol is not a legal or financial service and is not affiliated with any ride-hailing platform. It shows the numbers you provide and does not decide whether any deduction is lawful.',
      'footer.privacy': 'Nothing is stored: no database, no accounts, no logs of your screenshots.',
      'footer.ai': 'AI disclosure: screenshots are read by a Google Gemini model. The app was coded with help from Claude.',
    },

    id: {
      'app.name': 'Net Ojol',
      'app.tagline': 'Audit pendapatan bersih driver',
      'lang.label': 'Bahasa',

      'hero.eyebrow': 'Untuk driver ojol roda dua',
      'hero.title': 'Batas komisi 8%. Apakah 8% juga di trip Anda?',
      'hero.lede': 'Ketik trip Anda atau unggah screenshot pendapatan. Lihat berapa yang dibayar pelanggan, setiap potongan, bagian yang tidak sampai ke Anda, dan pendapatan bersih per jam setelah BBM dan biaya lain. Lalu cetak laporan bukti yang netral.',
      'hero.sample': 'Coba contoh hari',
      'hero.own': 'Masukkan trip saya',
      'hero.privacy': 'Tidak ada yang disimpan. Tanpa akun, tanpa database. Screenshot hanya dikirim ke model AI untuk dibaca angkanya, lalu dibuang.',
      'hero.how': 'AI hanya membaca screenshot. Semua persentase dan angka rupiah dihitung oleh kode biasa yang sudah diuji.',

      'ctx.title': 'Kenapa alat ini ada',
      'ctx.cap': 'Sejak 1 Juli 2026, komisi maksimal untuk ojek penumpang roda dua turun dari 20% menjadi 8%.',
      'ctx.case': 'Serikat pengemudi melaporkan trip di mana pelanggan membayar Rp15.500 dan Rp3.500 dipotong (biaya aplikasi Rp2.500 ditambah asuransi Rp1.000). Itu sekitar 22,6%.',
      'ctx.net': 'Wakil Ketua Komisi VII DPR mengatakan kebijakan ini sebaiknya dinilai dari pendapatan bersih driver, setelah biaya. Menteri Perhubungan mengatakan tidak semua uang yang dibayar pelanggan menjadi pendapatan driver, karena platform juga punya biaya sendiri.',
      'ctx.tool': 'Alat ini tidak memihak. Alat ini menampilkan angka Anda sendiri, baris demi baris.',
      'ctx.source': 'Sumber: pemberitaan 2026; contoh serikat sebagaimana diberitakan detikFinance (Jul 2026).',

      'setup.title': 'Hari Anda: asumsi',
      'setup.hint': 'Angka Anda sendiri. Hanya dipakai untuk menghitung BBM dan pendapatan bersih.',
      'setup.fuel': 'Harga BBM per liter (Rp)',
      'setup.kmpl': 'Motor Anda: km per liter',
      'setup.other': 'Biaya lain hari ini: makan, kuota, perawatan (Rp)',
      'setup.hours': 'Jam online hari ini',

      'add.title': 'Tambah trip',
      'add.tabManual': 'Ketik manual',
      'add.tabUpload': 'Unggah screenshot',

      'f.service': 'Layanan',
      'svc.ride': 'Antar penumpang (roda dua)',
      'svc.food': 'Antar makanan',
      'svc.goods': 'Kirim barang / paket',
      'svc.unknown': 'Tidak tertera',
      'svcShort.ride': 'Penumpang',
      'svcShort.food': 'Makanan',
      'svcShort.goods': 'Barang',
      'svcShort.unknown': '–',
      'f.paid': 'Dibayar pelanggan (Rp)',
      'f.deductions': 'Potongan yang tertera di layar',
      'line.app_fee': 'Biaya aplikasi',
      'line.insurance': 'Asuransi',
      'line.other_deduction': 'Potongan lain',
      'line.unitemised': 'Tidak dirinci (selisih)',
      'f.lineLabel': 'Nama potongan',
      'f.lineAmount': 'Jumlah (Rp)',
      'f.addLine': '+ Tambah baris potongan',
      'f.removeLine': 'Hapus baris',
      'f.received': 'Anda terima (Rp)',
      'f.receivedHint': 'Kosongkan untuk memakai dibayar pelanggan dikurangi potongan.',
      'f.tip': 'Tip atau bonus yang termasuk di “Anda terima” (Rp, opsional)',
      'f.km': 'Jarak (km)',
      'f.min': 'Menit',
      'f.time': 'Jam (opsional)',
      'f.timePh': '07:15',
      'f.add': 'Tambah trip',
      'f.added': 'Trip ditambahkan.',
      'f.errPaid': 'Isi yang dibayar pelanggan, atau yang Anda terima ditambah potongannya.',
      'f.errAmount': 'Jumlah tidak dikenali. Contoh: 15.500',
      'f.errNumber': 'Angka tidak dikenali. Contoh: 4,2',
      'f.errTime': 'Jam tidak dikenali. Contoh: 07:15',

      'up.hint': 'Screenshot pendapatan, satu per trip atau satu per hari (maksimal {max}). AI membaca angkanya; periksa lagi sesudahnya.',
      'up.add': 'Tambah screenshot',
      'up.drop': 'atau seret gambar ke sini',
      'up.read': 'Baca screenshot',
      'up.reading': 'Membaca {done} dari {total}…',
      'up.limit': 'Maksimal {max} screenshot per hari. Gambar sisanya tidak ditambahkan.',
      'up.done': '{n} trip ditambahkan dari screenshot. Periksa angkanya di tabel.',
      'up.typeInstead': 'Anda tetap bisa mengetik trip ini manual.',

      'card.queued': 'Siap',
      'card.resizing': 'Menyiapkan…',
      'card.reading': 'Membaca…',
      'card.done': 'Ditambahkan sebagai trip',
      'card.error': 'Gagal dibaca',
      'card.remove': 'Hapus',

      'err.not_configured': 'Pembacaan AI belum diatur di server ini. Anda tetap bisa mencoba contoh hari atau mengetik trip manual.',
      'err.rate_limited': 'Kuota AI sedang habis. Coba lagi nanti, atau ketik trip manual.',
      'err.too_large': 'Gambar terlalu besar, bahkan setelah diperkecil (batas 4 MB).',
      'err.not_image': 'File ini bukan gambar.',
      'err.decode': 'Gambar tidak bisa dibuka. Coba screenshot JPG atau PNG.',
      'err.network': 'Masalah jaringan. Periksa koneksi lalu coba lagi.',
      'err.bad_response': 'Jawaban AI tidak bisa dipakai. Ketik trip manual.',
      'err.blocked': 'AI menolak membaca gambar ini. Ketik trip manual.',
      'err.bad_request': 'Gambar tidak bisa dikirim. Coba screenshot lain.',
      'err.server': 'Server bermasalah saat membaca gambar ini.',

      'res.title': 'Hari Anda',
      'res.sampleBanner': 'Contoh ilustrasi, berdasarkan kasus yang dilaporkan serikat pengemudi (detikFinance, Jul 2026). Trip 1 adalah kasus yang dilaporkan; trip lain dan asumsinya dibuat untuk demo. Tidak ada panggilan AI.',
      'res.empty': 'Belum ada trip. Tambahkan trip di atas, atau coba contoh hari.',

      'wf.title': 'Ke mana uang pelanggan pergi',
      'wf.scope': 'Tampilkan',
      'wf.day': 'Seharian',
      'wf.trip': 'Trip #{n}',
      'wf.paid': 'Dibayar pelanggan',
      'wf.received': 'Driver terima',
      'wf.tip': 'Tip / bonus',
      'wf.incomplete': 'Trip tanpa harga pelanggan',
      'wf.fuel': 'BBM (perkiraan)',
      'wf.other': 'Biaya lain',
      'wf.net': 'Pendapatan bersih',
      'wf.empty': 'Tambahkan trip dengan harga pelanggan untuk melihat grafik.',

      'sum.gross': 'Pendapatan kotor',
      'sum.deductions': 'Total potongan',
      'sum.share': '{pct} dari pembayaran pelanggan',
      'sum.fuel': 'BBM (perkiraan)',
      'sum.fuelSub': '{km} km ÷ {kmpl} km/l × {price}',
      'sum.other': 'Biaya lain',
      'sum.net': 'Pendapatan bersih',
      'sum.perHour': 'Bersih per jam',
      'sum.perHourSub': '{hours} jam online',
      'sum.trips': '{n} trip · {km} km',
      'sum.capNote': 'Potongan di atas 8% dari pembayaran pelanggan: {amount} (dirinci di bawah). Sebagian mungkin biaya yang dihitung terpisah oleh platform.',
      'sum.capScope': 'Hanya dibandingkan untuk ojek penumpang roda dua ({n} trip hari ini).',
      'warn.INCOMPLETE_TRIPS': '{n} trip tidak punya harga pelanggan, jadi tidak masuk perhitungan persentase (tetap dihitung sebagai pendapatan).',
      'warn.KM_MISSING': '{n} trip tidak punya jarak, jadi BBM-nya tidak dihitung.',
      'warn.FUEL_UNKNOWN': 'Isi harga BBM dan km per liter agar BBM ikut dihitung.',
      'warn.HOURS_MISSING': 'Isi jam online untuk melihat pendapatan bersih per jam.',

      'tbl.title': 'Trip',
      'tbl.no': '#',
      'tbl.time': 'Jam',
      'tbl.service': 'Layanan',
      'tbl.paid': 'Dibayar pelanggan',
      'tbl.deductions': 'Potongan',
      'tbl.received': 'Anda terima',
      'tbl.cut': 'Potongan efektif',
      'tbl.vs': 'vs 8%',
      'tbl.km': 'km',
      'tbl.derived': 'dihitung',
      'tbl.reported': 'kasus yang dilaporkan',
      'tbl.tip': 'termasuk tip {amount}',
      'tbl.noLines': 'tidak tertera',
      'tbl.chart': 'Grafik',
      'vs.above': 'Di atas 8% sebesar {amount}',
      'vs.within': 'Dalam 8%',
      'vs.na': 'Batas hanya dibandingkan untuk antar penumpang',
      'vs.unknown': 'Pilih layanan untuk membandingkan',
      'vs.incomplete': 'Perlu harga pelanggan',

      'btn.edit': 'Ubah',
      'btn.save': 'Simpan',
      'btn.cancel': 'Batal',
      'btn.delete': 'Hapus',
      'btn.close': 'Tutup',

      'act.print': 'Cetak laporan bukti',
      'act.csv': 'Ekspor CSV',
      'act.clear': 'Mulai hari baru',
      'act.printHint': 'Pilih “Simpan sebagai PDF” di dialog cetak untuk menyimpan salinan.',

      'rep.title': 'Laporan bukti pendapatan',
      'rep.generated': 'Dibuat {date}',
      'rep.summary': 'Ringkasan',
      'rep.assumptions': 'Asumsi yang dimasukkan driver',
      'rep.trips': 'Trip',
      'rep.method': 'Cara hitung: potongan efektif = (dibayar pelanggan − diterima driver) ÷ dibayar pelanggan. Potongan di atas 8% = dibayar pelanggan − diterima driver − 8% dari dibayar pelanggan (hanya ojek penumpang roda dua). BBM = km ÷ km per liter × harga per liter. Bersih = diterima − BBM − biaya lain. Tip dihitung sebagai pendapatan, bukan potongan.',
      'rep.neutral': 'Laporan ini menampilkan angka dan rincian sebagaimana diberikan. Laporan ini tidak menilai apakah suatu potongan sah. Sebagian potongan mungkin biaya yang dihitung terpisah oleh platform.',
      'rep.footer': 'Dibuat dari data yang diberikan driver. Belum diverifikasi. Tarif dan aturan dapat berubah.',
      'rep.notSet': 'belum diisi',
      'rep.sample': 'Data contoh ilustrasi, bukan data driver sungguhan.',

      'footer.disclaimer': 'Net Ojol bukan layanan hukum atau keuangan dan tidak berafiliasi dengan platform ojol mana pun. Aplikasi ini menampilkan angka yang Anda berikan dan tidak menilai apakah suatu potongan sah.',
      'footer.privacy': 'Tidak ada yang disimpan: tanpa database, tanpa akun, tanpa log screenshot Anda.',
      'footer.ai': 'Pengungkapan AI: screenshot dibaca oleh model Google Gemini. Aplikasi ini dikodekan dengan bantuan Claude.',
    },
  };

  const MONTHS_SHORT = {
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  };

  let lang = 'en';
  const listeners = [];

  function t(key, params) {
    let s = (STRINGS[lang] && STRINGS[lang][key]) != null ? STRINGS[lang][key] : STRINGS.en[key];
    if (s == null) return key;
    if (params) s = s.replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? String(params[k]) : m));
    return s;
  }

  function getLang() {
    return lang;
  }

  function setLang(next) {
    if (!STRINGS[next]) return;
    lang = next;
    try {
      localStorage.setItem('lang', next);
    } catch (_) {
      /* storage blocked: fine */
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
      applyI18n(document);
    }
    listeners.forEach((fn) => fn(next));
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  function initialLang() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q && STRINGS[q]) return q;
      const saved = localStorage.getItem('lang');
      if (saved && STRINGS[saved]) return saved;
    } catch (_) {
      /* ignore */
    }
    return 'en';
  }

  function applyI18n(rootEl) {
    rootEl.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n, el.dataset.i18nMax ? { max: el.dataset.i18nMax } : null);
    });
    rootEl.querySelectorAll('[data-i18n-ph]').forEach((el) => el.setAttribute('placeholder', t(el.dataset.i18nPh)));
    rootEl.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  }

  /** Rupiah with dots for thousands, the Indonesian way: Rp 1.250.000 */
  function formatIdr(n) {
    if (n == null || !Number.isFinite(Number(n))) return '–';
    const v = Math.round(Number(n));
    const s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 ? '−' : '') + 'Rp ' + s;
  }

  /** dt from Matcher.parseDateTime -> "08 Des 2026 09:13 WIB" */
  function formatDt(dt, opts) {
    if (!dt) return '–';
    const [y, m, d] = dt.date.split('-');
    let s = `${d} ${MONTHS_SHORT[lang][Number(m) - 1]} ${y}`;
    if (dt.hasTime) s += ' ' + dt.time.slice(0, 5);
    if (dt.hasTime && dt.tz && !(opts && opts.noTz)) s += ' ' + dt.tz;
    return s;
  }

  function formatDate(ymd) {
    if (!ymd) return '–';
    const [y, m, d] = ymd.split('-');
    return `${d} ${MONTHS_SHORT[lang][Number(m) - 1]} ${y}`;
  }

  /** 22.6% (EN) or 22,6% (ID) */
  function formatPct(v, digits) {
    if (v == null || !Number.isFinite(v)) return '–';
    const s = v.toFixed(digits == null ? 1 : digits);
    return (lang === 'id' ? s.replace('.', ',') : s) + '%';
  }

  function formatNum(v, digits) {
    if (v == null || !Number.isFinite(v)) return '–';
    const s = String(Math.round(v * Math.pow(10, digits || 0)) / Math.pow(10, digits || 0));
    return lang === 'id' ? s.replace('.', ',') : s;
  }

  return { STRINGS, t, getLang, setLang, onChange, initialLang, applyI18n, formatIdr, formatDt, formatDate, formatPct, formatNum };
});
