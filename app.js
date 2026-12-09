/*
 * Net Ojol UI. Every number comes from calc.js; this file only collects inputs and renders.
 * All user and AI text goes through textContent (never innerHTML).
 */
(function () {
  'use strict';

  const { t, formatIdr, formatPct, formatNum } = I18n;
  const MAX_SHOTS = 15;
  const CONCURRENCY = 3;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const DEFAULT_LINES = ['app_fee', 'insurance', 'other_deduction'];

  const $ = (sel, root) => (root || document).querySelector(sel);

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  function s(tag, attrs, text) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) el.setAttribute(k, v);
    if (text != null) el.textContent = text;
    return el;
  }

  /** replaceChildren, skipping null/false (replaceChildren would print them as text). */
  function fill(el, ...kids) {
    el.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
  }

  let seq = 0;
  const uid = () => 'u' + ++seq;

  const state = {
    setup: { fuelPricePerLitre: '', kmPerLitre: '', otherDailyCosts: '', hoursOnline: '' },
    trips: [],   // { uid, source, thumb, reported, serviceType, customerPaidIdr, lines, driverReceivedIdr, tipIdr, distanceKm, durationMin, time }
    shots: [],   // { uid, img, thumb, status, error }
    sample: false,
    scope: 'day',
    editing: null,
    tab: 'manual',
    formMsg: null,
    upMsg: '',
    busy: false,
  };

  // ---------------------------------------------------------- helpers
  const lineLabel = (l) => (l.key && I18n.STRINGS.en['line.' + l.key] ? t('line.' + l.key) : l.label);
  const amountStr = (n) => (n == null ? '' : formatIdr(n).replace(/^Rp /, ''));
  const numStr = (n) => (n == null ? '' : formatNum(n, 2));
  const tripNo = (trip) => state.trips.indexOf(trip) + 1;
  const svcShort = (svc) => t('svcShort.' + (svc || 'unknown'));

  // these error texts already tell the driver to type the trip in
  const SAYS_TYPE_IN = new Set(['not_configured', 'rate_limited', 'bad_response', 'blocked']);
  function errorText(code) {
    const k = 'err.' + code;
    const v = t(k);
    return v === k ? t('err.server') : v;
  }

  function metricsFor(trip) {
    return Calc.tripMetrics(trip);
  }

  // ----------------------------------------------------------- trip form
  function lineRow(line) {
    const label = h('input', { type: 'text', class: 'lbl', 'aria-label': t('f.lineLabel'), value: lineLabel(line), autocomplete: 'off' });
    const amt = h('input', { type: 'text', class: 'amt', inputmode: 'numeric', 'aria-label': t('f.lineAmount'), placeholder: 'Rp', value: line.amountRaw != null ? line.amountRaw : amountStr(line.amountIdr), autocomplete: 'off' });
    const row = h('div', { class: 'line-row' },
      h('label', { class: 'field' }, h('span', { class: 'small', text: t('f.lineLabel') }), label),
      h('label', { class: 'field' }, h('span', { class: 'small', text: t('f.lineAmount') }), amt),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('f.removeLine'), title: t('f.removeLine'), onclick: () => row.remove() }, '×'));
    row.dataset.key = line.key || '';
    row.dataset.orig = lineLabel(line);
    return row;
  }

  function field(labelKey, input, opts) {
    const o = opts || {};
    return h('label', { class: 'field' + (o.span2 ? ' span2' : '') },
      h('span', { text: t(labelKey) }), input,
      o.hint ? h('span', { class: 'hint', text: t(o.hint) }) : null,
      h('span', { class: 'field-err', 'data-err': o.name || '' }));
  }

  /** One form for manual entry and for editing any trip (manual, screenshot or sample). */
  function tripForm(trip, onSave, onCancel, onDelete) {
    const d = trip || {};
    const lines = d.lines && d.lines.length ? d.lines : DEFAULT_LINES.map((key) => ({ key, label: t('line.' + key), amountIdr: null }));
    const svc = h('select', { name: 'svc' }, ['ride', 'food', 'goods', ''].map((v) =>
      h('option', { value: v, selected: (d.serviceType || (trip ? '' : 'ride')) === v }, t('svc.' + (v || 'unknown')))));
    const linesBox = h('div', { class: 'lines-box' }, lines.map(lineRow));
    const f = h('form', { class: 'trip-form', novalidate: true },
      h('div', { class: 'grid' },
        field('f.service', svc, { span2: true }),
        field('f.paid', h('input', { name: 'paid', inputmode: 'numeric', placeholder: 'Rp', value: amountStr(d.customerPaidIdr), autocomplete: 'off' }), { name: 'paid' }),
        field('f.time', h('input', { name: 'time', inputmode: 'numeric', placeholder: t('f.timePh'), value: d.time || '', autocomplete: 'off' }), { name: 'time' })),
      h('fieldset', null, h('legend', { text: t('f.deductions') }), linesBox,
        h('button', { type: 'button', class: 'link-btn', text: t('f.addLine'), onclick: () => linesBox.append(lineRow({ key: null, label: '', amountIdr: null })) }),
        h('span', { class: 'field-err', 'data-err': 'lines' })),
      h('div', { class: 'grid' },
        field('f.received', h('input', { name: 'received', inputmode: 'numeric', placeholder: 'Rp', value: d.derivedReceived ? '' : amountStr(d.driverReceivedIdr), autocomplete: 'off' }), { name: 'received', hint: 'f.receivedHint', span2: true }),
        field('f.tip', h('input', { name: 'tip', inputmode: 'numeric', placeholder: 'Rp', value: d.tipIdr ? amountStr(d.tipIdr) : '', autocomplete: 'off' }), { name: 'tip', span2: true }),
        field('f.km', h('input', { name: 'km', inputmode: 'decimal', placeholder: 'km', value: numStr(d.distanceKm), autocomplete: 'off' }), { name: 'km' }),
        field('f.min', h('input', { name: 'min', inputmode: 'numeric', placeholder: 'min', value: numStr(d.durationMin), autocomplete: 'off' }), { name: 'min' })),
      h('div', { class: 'form-actions' },
        h('button', { type: 'submit', class: 'btn btn-primary', text: trip ? t('btn.save') : t('f.add') }),
        onCancel ? h('button', { type: 'button', class: 'btn btn-ghost', text: t('btn.cancel'), onclick: onCancel }) : null,
        onDelete ? h('button', { type: 'button', class: 'btn btn-danger-ghost', text: t('btn.delete'), onclick: onDelete }) : null));

    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      f.querySelectorAll('.field-err').forEach((e) => (e.textContent = ''));
      const errAt = (name, key) => { f.querySelector(`[data-err="${name}"]`).textContent = t(key); ok = false; };
      let ok = true;
      const money = (name) => {
        const raw = f.elements[name].value.trim();
        if (!raw) return null;
        const v = Calc.parseIdr(raw);
        if (v == null) errAt(name, 'f.errAmount');
        return v;
      };
      const dec = (name) => {
        const raw = f.elements[name].value.trim();
        if (!raw) return null;
        const v = Calc.parseDecimal(raw);
        if (v == null) errAt(name, 'f.errNumber');
        return v;
      };
      const paid = money('paid');
      const received = money('received');
      const tip = money('tip');
      const km = dec('km');
      const min = dec('min');
      const time = f.elements.time.value.trim().replace('.', ':');
      if (time && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(time)) errAt('time', 'f.errTime');
      const outLines = [];
      linesBox.querySelectorAll('.line-row').forEach((row) => {
        const lbl = $('.lbl', row).value.trim();
        const raw = $('.amt', row).value.trim();
        if (!raw) return;
        const v = Calc.parseIdr(raw);
        if (v == null) { errAt('lines', 'f.errAmount'); return; }
        if (v === 0) return;
        const keep = row.dataset.key && lbl === row.dataset.orig;
        outLines.push({ key: keep ? row.dataset.key : null, label: lbl || t('line.other_deduction'), amountIdr: v });
      });
      if (paid == null && received == null) errAt('paid', 'f.errPaid');
      if (!ok) return;
      onSave({
        serviceType: f.elements.svc.value || null,
        customerPaidIdr: paid,
        lines: outLines,
        driverReceivedIdr: received,
        tipIdr: tip,
        distanceKm: km,
        durationMin: min,
        time: time || null,
      });
    });
    return f;
  }

  function renderManualPane() {
    const pane = $('#pane-manual');
    fill(pane,
      tripForm(null, (data) => {
        state.trips.push(Object.assign({ uid: uid(), source: 'manual' }, data));
        state.formMsg = { cls: 'ok', text: t('f.added') };
        renderManualPane();
        renderResults();
      }),
      state.formMsg ? h('p', { class: 'form-msg ' + state.formMsg.cls, role: 'status', text: state.formMsg.text }) : null);
  }

  // -------------------------------------------------------------- upload
  async function addShots(files) {
    const list = Array.from(files || []);
    const room = MAX_SHOTS - state.shots.length;
    state.upMsg = list.length > room ? t('up.limit', { max: MAX_SHOTS }) : '';
    for (const file of list.slice(0, Math.max(0, room))) {
      const item = { uid: uid(), img: null, thumb: null, status: 'resizing', error: null };
      state.shots.push(item);
      renderUpload();
      try {
        item.img = await Img.resizeImage(file);
        item.thumb = item.img.dataUrl;
        item.status = 'queued';
      } catch (e) {
        item.status = 'error';
        item.error = e.code || 'decode';
      }
      renderUpload();
    }
  }

  async function readShots() {
    const jobs = state.shots.filter((x) => x.status === 'queued');
    if (!jobs.length || state.busy) return;
    state.busy = true;
    let done = 0;
    let added = 0;
    const progress = () => { state.upMsg = t('up.reading', { done, total: jobs.length }); renderUpload(); };
    progress();
    await Img.runPool(jobs, CONCURRENCY, async (item) => {
      item.status = 'reading';
      renderUpload();
      try {
        const d = await Img.extract('ride_earning', item.img);
        state.trips.push({
          uid: uid(), source: 'screenshot', thumb: item.thumb,
          serviceType: d.serviceType || null,
          customerPaidIdr: d.customerPaidIdr,
          lines: (d.lines || []).map((l) => ({ key: null, label: l.label, amountIdr: l.amountIdr })),
          driverReceivedIdr: d.driverReceivedIdr,
          tipIdr: null,
          distanceKm: d.distanceKm,
          durationMin: d.durationMin,
          time: d.datetimeIso && d.datetimeIso.length > 10 ? d.datetimeIso.slice(11, 16) : null,
          confidence: d.confidence,
        });
        item.status = 'done';
        added++;
      } catch (e) {
        item.status = 'error';
        item.error = e.code || 'server';
      }
      done++;
      progress();
      renderResults();
    });
    state.busy = false;
    state.upMsg = t('up.done', { n: added });
    renderUpload();
    renderResults();
  }

  function renderUpload() {
    $('#shot-cards').replaceChildren(...state.shots.map((item, i) => h('div', { class: 'card' },
      item.thumb ? h('div', { class: 'thumb' }, h('img', { src: item.thumb, alt: '#' + (i + 1) })) : h('div', { class: 'thumb' }),
      h('div', { class: 'card-body' },
        h('strong', { text: '#' + (i + 1) + ' · ' + t('card.' + item.status) }),
        item.status === 'reading' || item.status === 'resizing' ? h('div', { class: 'bar' }, h('span')) : null,
        item.error ? h('div', { class: 'card-err', text: errorText(item.error) + (SAYS_TYPE_IN.has(item.error) ? '' : ' ' + t('up.typeInstead')) }) : null),
      h('button', {
        type: 'button', class: 'icon-btn', 'aria-label': t('card.remove'), disabled: state.busy,
        onclick: () => { state.shots.splice(state.shots.indexOf(item), 1); renderUpload(); },
      }, '×'))));
    const btn = $('#btn-read');
    btn.hidden = !state.shots.some((x) => x.status === 'queued');
    btn.disabled = state.busy;
    $('#up-msg').textContent = state.upMsg;
  }

  function setTab(tab) {
    state.tab = tab;
    $('#tab-manual').setAttribute('aria-selected', String(tab === 'manual'));
    $('#tab-upload').setAttribute('aria-selected', String(tab === 'upload'));
    $('#pane-manual').hidden = tab !== 'manual';
    $('#pane-upload').hidden = tab !== 'upload';
  }

  // ----------------------------------------------------------- waterfall
  function stepLabel(step) {
    if (step.line) return step.key ? t('line.' + step.key) : step.label;
    return t('wf.' + step.key);
  }

  function stepColor(step) {
    if (step.key === 'net') return step.value < 0 ? '#d2553a' : '#1f7a52';
    if (step.kind === 'total') return '#34424d';
    if (step.kind === 'subtotal') return '#3f7cac';
    if (step.kind === 'up') return '#2e9d6a';
    return '#d2553a';
  }

  /** Horizontal waterfall drawn at the real pixel width, so text stays readable on phones. */
  function waterfallSvg(steps, width, opts) {
    const o = Object.assign({ rowH: 32, barH: 18 }, opts || {});
    const W = Math.max(280, Math.round(width));
    const labelW = Math.min(190, Math.round(W * 0.36));
    const valueW = 104;
    const x0 = labelW + 8;
    const barW = Math.max(60, W - x0 - valueW - 8);
    const lo = Math.min(0, ...steps.map((st) => Math.min(st.from, st.to)));
    const hi = Math.max(1, ...steps.map((st) => Math.max(st.from, st.to)));
    const x = (v) => x0 + ((v - lo) / (hi - lo)) * barW;
    const H = steps.length * o.rowH + 6;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': steps.map((st) => `${stepLabel(st)} ${formatIdr(st.value)}`).join(', ') });
    svg.append(s('line', { x1: x(0), x2: x(0), y1: 0, y2: H, class: 'wf-grid' }));
    const maxChars = Math.floor(labelW / 7);
    steps.forEach((st, i) => {
      const y = i * o.rowH + 3;
      const by = y + (o.rowH - o.barH) / 2;
      const a = x(Math.min(st.from, st.to));
      const b = x(Math.max(st.from, st.to));
      const label = stepLabel(st);
      const weight = st.kind === 'down' || st.kind === 'up' ? 400 : 700;
      const cut = label.length > maxChars ? label.lastIndexOf(' ', maxChars) : -1;
      if (cut > 0 && label.length - cut - 1 <= maxChars) {
        // two short lines instead of a truncated one
        svg.append(s('text', { x: 0, y: by + o.barH / 2 - 1, class: 'wf-label wf-label-2', 'font-weight': weight }, label.slice(0, cut)));
        svg.append(s('text', { x: 0, y: by + o.barH / 2 + 10, class: 'wf-label wf-label-2', 'font-weight': weight }, label.slice(cut + 1)));
      } else {
        const one = label.length > maxChars ? label.slice(0, maxChars - 1) + '…' : label;
        svg.append(s('text', { x: 0, y: by + o.barH - 4, class: 'wf-label', 'font-weight': weight }, one));
      }
      svg.append(s('rect', { x: a, y: by, width: Math.max(2, b - a), height: o.barH, rx: 3, fill: stepColor(st) }));
      const sign = st.kind === 'down' ? '−' : st.kind === 'up' ? '+' : '';
      svg.append(s('text', { x: W, y: by + o.barH - 4, 'text-anchor': 'end', class: 'wf-value', fill: st.kind === 'down' ? '#b4432b' : null }, sign + formatIdr(Math.abs(st.value))));
      const next = steps[i + 1];
      if (next && (next.kind === 'down' || next.kind === 'up')) {
        svg.append(s('line', { x1: x(st.to), x2: x(st.to), y1: by + o.barH, y2: by + o.rowH, class: 'wf-link' }));
      }
    });
    return svg;
  }

  function chartCard(day) {
    const complete = state.trips.filter((tr) => metricsFor(tr).trip.complete);
    let scope = state.scope;
    if (scope !== 'day' && !complete.some((tr) => tr.uid === scope)) scope = 'day';
    const trip = scope === 'day' ? null : state.trips.find((tr) => tr.uid === scope);
    const steps = trip ? Calc.waterfallTrip(trip) : Calc.waterfallDay(state.trips, state.setup);
    const select = h('select', { 'aria-label': t('wf.scope'), onchange: (e) => { state.scope = e.target.value; renderResults(); } },
      h('option', { value: 'day', selected: scope === 'day' }, t('wf.day')),
      complete.map((tr) => h('option', { value: tr.uid, selected: scope === tr.uid }, `${t('wf.trip', { n: tripNo(tr) })} · ${formatIdr(tr.customerPaidIdr || metricsFor(tr).trip.paid)}`)));
    const box = h('div', { class: 'waterfall', id: 'wf-box' });
    const card = h('section', { class: 'chart-card', id: 'chart', 'aria-labelledby': 'wf-title' },
      h('div', { class: 'chart-head' }, h('h3', { id: 'wf-title', text: t('wf.title') }),
        h('label', { class: 'small' }, t('wf.scope') + ' ', select)),
      box);
    if (!steps.length) box.append(h('p', { class: 'muted', text: t('wf.empty') }));
    if (trip) {
      const m = metricsFor(trip);
      card.append(h('p', { class: 'wf-caption' },
        h('strong', { class: 'cut', text: formatPct(m.cutPct) }), ' ',
        `${t('tbl.cut').toLowerCase()} · ${t('tbl.deductions').toLowerCase()} ${formatIdr(m.trip.deductions)} / ${formatIdr(m.trip.paid)}`,
        m.capApplies ? h('span', null, ' · ', vsChip(m)) : null));
    }
    // draw after insertion so we know the real width
    requestAnimationFrame(() => {
      if (!steps.length || !box.isConnected) return;
      box.replaceChildren(waterfallSvg(steps, box.clientWidth || 600));
    });
    card._steps = steps;
    return card;
  }

  // ------------------------------------------------------------- results
  function vsChip(m) {
    if (!m.trip.complete) return h('span', { class: 'vs vs-na', text: t('vs.incomplete') });
    if (!m.trip.serviceType) return h('span', { class: 'vs vs-na', text: t('vs.unknown') });
    if (!m.capApplies) return h('span', { class: 'vs vs-na', text: t('vs.na') });
    return m.isAboveCap
      ? h('span', { class: 'vs vs-above', text: t('vs.above', { amount: formatIdr(m.aboveCap) }) })
      : h('span', { class: 'vs vs-within', text: t('vs.within') });
  }

  function summaryTiles(day) {
    const tile = (cls, label, value, sub) => h('div', { class: 'tile ' + cls },
      h('span', { class: 'tile-l', text: label }), h('span', { class: 'tile-v', text: value }), sub ? h('span', { class: 'tile-s', text: sub }) : null);
    const fuelSub = day.fuelCost != null && day.totalKm
      ? t('sum.fuelSub', { km: formatNum(day.totalKm, 1), kmpl: formatNum(Calc.parseDecimal(state.setup.kmPerLitre), 1), price: formatIdr(Calc.parseIdr(state.setup.fuelPricePerLitre)) })
      : null;
    return h('div', { class: 'summary' },
      tile('t-gross', t('sum.gross'), formatIdr(day.grossReceived), t('sum.trips', { n: day.tripCount, km: formatNum(day.totalKm, 1) })),
      tile('t-down', t('sum.deductions'), formatIdr(day.totalDeductions), day.deductionSharePct != null ? t('sum.share', { pct: formatPct(day.deductionSharePct) }) : null),
      tile('t-down', t('sum.fuel'), day.fuelCost == null ? '–' : formatIdr(day.fuelCost), fuelSub),
      tile('t-down', t('sum.other'), formatIdr(day.otherCosts)),
      tile('t-net', t('sum.net'), formatIdr(day.net)),
      tile('t-hour', t('sum.perHour'), day.netPerHour == null ? '–' : formatIdr(day.netPerHour), day.hoursOnline ? t('sum.perHourSub', { hours: formatNum(day.hoursOnline, 1) }) : null));
  }

  function tripsTable() {
    const head = h('thead', null, h('tr', null,
      h('th', { text: t('tbl.no') }), h('th', { text: t('tbl.time') }), h('th', { text: t('tbl.service') }),
      h('th', { class: 'r', text: t('tbl.paid') }), h('th', { text: t('tbl.deductions') }), h('th', { class: 'r', text: t('tbl.received') }),
      h('th', { class: 'r', text: t('tbl.cut') }), h('th', { text: t('tbl.vs') }), h('th', { class: 'r', text: t('tbl.km') }),
      h('th', null, h('span', { class: 'sr-only', text: t('btn.edit') }))));
    const body = h('tbody');
    state.trips.forEach((trip, i) => {
      const m = metricsFor(trip);
      const n = m.trip;
      const lines = n.lines.length || n.unitemised
        ? h('ul', { class: 'lines' },
          n.lines.map((l) => h('li', null, h('span', { text: lineLabel(l) }), h('span', { text: '−' + formatIdr(l.amount) }))),
          n.unitemised ? h('li', null, h('span', { text: t('line.unitemised') }), h('span', { text: (n.unitemised > 0 ? '−' : '+') + formatIdr(Math.abs(n.unitemised)) })) : null)
        : h('span', { class: 'muted small', text: t('tbl.noLines') });
      body.append(h('tr', { class: state.scope === trip.uid ? 'is-selected' : '' },
        h('td', { 'data-label': t('tbl.no') }, String(i + 1), trip.reported ? h('div', null, h('span', { class: 'tag tag-rep', text: t('tbl.reported') })) : null),
        h('td', { class: 'num', 'data-label': t('tbl.time'), text: trip.time || '–' }),
        h('td', { 'data-label': t('tbl.service'), text: svcShort(n.serviceType) }),
        h('td', { class: 'r num', 'data-label': t('tbl.paid') }, formatIdr(n.paid), n.derivedPaid ? h('div', null, h('span', { class: 'tag', text: t('tbl.derived') })) : null),
        h('td', { 'data-label': t('tbl.deductions') }, lines),
        h('td', { class: 'r num', 'data-label': t('tbl.received') }, formatIdr(n.received),
          n.derivedReceived ? h('div', null, h('span', { class: 'tag', text: t('tbl.derived') })) : null,
          n.tip ? h('div', null, h('span', { class: 'tag', text: t('tbl.tip', { amount: formatIdr(n.tip) }) })) : null),
        h('td', { class: 'r', 'data-label': t('tbl.cut') }, h('span', { class: 'cut', text: formatPct(m.cutPct) })),
        h('td', { 'data-label': t('tbl.vs') }, vsChip(m)),
        h('td', { class: 'r num', 'data-label': t('tbl.km'), text: n.distanceKm == null ? '–' : formatNum(n.distanceKm, 1) }),
        h('td', { class: 'c-actions' }, h('div', { class: 'row-actions' },
          n.complete ? h('button', { type: 'button', class: 'btn btn-small btn-ghost', text: t('tbl.chart'), onclick: () => { state.scope = trip.uid; renderResults(); $('#chart').scrollIntoView({ behavior: 'smooth', block: 'center' }); } }) : null,
          h('button', { type: 'button', class: 'btn btn-small btn-secondary', text: t('btn.edit'), onclick: () => { state.editing = trip.uid; renderResults(); } })))));
      if (state.editing === trip.uid) {
        body.append(h('tr', { class: 'edit-row' }, h('td', { colspan: 10 }, tripForm(trip, (data) => {
          Object.assign(trip, data);
          state.editing = null;
          renderResults();
        }, () => { state.editing = null; renderResults(); }, () => {
          state.trips.splice(state.trips.indexOf(trip), 1);
          state.editing = null;
          renderResults();
        }))));
      }
    });
    return h('section', { 'aria-labelledby': 'tbl-title' }, h('h3', { id: 'tbl-title', class: 'sr-only', text: t('tbl.title') }),
      h('div', { class: 'table-wrap' }, h('table', { class: 'trips-table' }, head, body)));
  }

  function renderResults() {
    const sec = $('#results');
    if (!state.trips.length) {
      sec.replaceChildren(h('div', { class: 'empty', text: t('res.empty') }));
      return;
    }
    const day = Calc.daySummary(state.trips, state.setup);
    const warns = day.warnings.map((w) => t('warn.' + w.code, w));
    fill(sec,
      state.sample ? h('div', { class: 'banner banner-info', role: 'note', text: t('res.sampleBanner') }) : null,
      h('div', { class: 'results-head' },
        h('h2', { id: 'res-title', text: t('res.title') }),
        h('span', { class: 'muted', text: t('sum.trips', { n: day.tripCount, km: formatNum(day.totalKm, 1) }) })),
      warns.length ? h('ul', { class: 'warns' }, warns.map((w) => h('li', { text: w }))) : null,
      summaryTiles(day),
      day.ridesCount ? h('div', { class: 'capnote' },
        h('p', { text: t('sum.capNote', { amount: formatIdr(day.aboveCapTotal) }) }),
        h('p', { class: 'scope', text: t('sum.capScope', { n: day.ridesCount }) })) : null,
      chartCard(day),
      tripsTable(),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-accent', text: '🖨 ' + t('act.print'), onclick: printReport }),
        h('button', { type: 'button', class: 'btn btn-secondary', text: t('act.csv'), onclick: exportCsv }),
        h('button', { type: 'button', class: 'btn btn-ghost', text: '↺ ' + t('act.clear'), onclick: clearDay }),
        h('span', { class: 'hint', text: t('act.printHint') })));
  }

  // -------------------------------------------------------------- report
  function buildReport() {
    const rep = $('#report');
    const day = Calc.daySummary(state.trips, state.setup);
    const steps = Calc.waterfallDay(state.trips, state.setup);
    const kv = (rows) => h('table', { class: 'kv' }, h('tbody', null, rows.map(([k, v, big]) => h('tr', { class: big ? 'big' : '' }, h('td', { text: k }), h('td', { text: v })))));
    const set = state.setup;
    const notSet = t('rep.notSet');
    const now = new Date();
    const stamp = `${I18n.formatDate(now.toISOString().slice(0, 10))} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const wf = h('div', { class: 'wf' });
    if (steps.length) wf.append(waterfallSvg(steps, 360, { rowH: 17, barH: 11 }));
    const assumptions = [
      `${t('setup.fuel')}: ${set.fuelPricePerLitre ? formatIdr(Calc.parseIdr(set.fuelPricePerLitre)) : notSet}`,
      `${t('setup.kmpl')}: ${set.kmPerLitre ? formatNum(Calc.parseDecimal(set.kmPerLitre), 1) : notSet}`,
      `${t('setup.other')}: ${set.otherDailyCosts ? formatIdr(Calc.parseIdr(set.otherDailyCosts)) : notSet}`,
      `${t('setup.hours')}: ${set.hoursOnline ? formatNum(Calc.parseDecimal(set.hoursOnline), 1) : notSet}`,
    ].join(' · ');
    const widths = [4, 6, 9, 10, 35, 11, 9, 10, 6];
    fill(rep,
      h('div', { class: 'r-head' },
        h('div', null, h('h1', { text: t('rep.title') }), h('div', { text: t('app.name') + ' · ' + t('app.tagline') }),
          state.sample ? h('div', { class: 'r-sample', text: t('rep.sample') }) : null),
        h('div', { class: 'r-meta', text: t('rep.generated', { date: stamp }) })),
      h('div', { class: 'r-cols' },
        h('div', null, h('h2', { text: t('rep.summary') }), kv([
          [t('sum.trips', { n: day.tripCount, km: formatNum(day.totalKm, 1) }), ''],
          [t('tbl.paid'), formatIdr(day.customerPaid)],
          [t('sum.deductions'), `${formatIdr(day.totalDeductions)} (${formatPct(day.deductionSharePct)})`],
          [t('sum.gross'), formatIdr(day.grossReceived)],
          [t('sum.fuel'), day.fuelCost == null ? notSet : formatIdr(day.fuelCost)],
          [t('sum.other'), formatIdr(day.otherCosts)],
          [t('sum.net'), formatIdr(day.net), true],
          [t('sum.perHour'), day.netPerHour == null ? notSet : formatIdr(day.netPerHour), true],
        ])),
        h('div', null, h('h2', { text: t('wf.title') }), wf)),
      h('p', { class: 'note' }, h('strong', { text: t('rep.assumptions') + ': ' }), assumptions),
      day.ridesCount ? h('div', { class: 'capline', text: t('sum.capNote', { amount: formatIdr(day.aboveCapTotal) }) + ' ' + t('sum.capScope', { n: day.ridesCount }) }) : null,
      h('h2', { text: t('rep.trips') }),
      h('table', { class: 'trips' },
        h('colgroup', null, widths.map((w) => h('col', { width: w + '%' }))),
        h('thead', null, h('tr', null, ['tbl.no', 'tbl.time', 'tbl.service', 'tbl.paid', 'tbl.deductions', 'tbl.received', 'tbl.cut', 'tbl.vs', 'tbl.km'].map((k, i) =>
          h('th', { class: [3, 5, 6, 8].includes(i) ? 'r' : '', text: t(k) })))),
        h('tbody', null, state.trips.map((trip, i) => {
          const m = metricsFor(trip);
          const n = m.trip;
          const vs = !n.complete ? t('vs.incomplete') : !m.capApplies ? '–' : m.isAboveCap ? '+' + formatIdr(m.aboveCap) : t('vs.within');
          const lines = n.lines.map((l) => `${lineLabel(l)} ${formatIdr(l.amount)}`);
          if (n.unitemised) lines.push(`${t('line.unitemised')} ${formatIdr(n.unitemised)}`);
          return h('tr', null,
            h('td', { text: String(i + 1) + (trip.reported ? '*' : '') }),
            h('td', { class: 'num', text: trip.time || '–' }),
            h('td', { text: svcShort(n.serviceType) }),
            h('td', { class: 'r num', text: formatIdr(n.paid) }),
            h('td', { text: lines.join(' · ') || '–' }),
            h('td', { class: 'r num' }, formatIdr(n.received), n.tip ? h('span', { class: 'ln', text: t('tbl.tip', { amount: formatIdr(n.tip) }) }) : null),
            h('td', { class: 'r num', text: formatPct(m.cutPct) }),
            h('td', { text: vs }),
            h('td', { class: 'r num', text: n.distanceKm == null ? '–' : formatNum(n.distanceKm, 1) }));
        }))),
      h('p', { class: 'note' },
        state.trips.some((tr) => tr.reported) ? '* ' + t('tbl.reported') + ' (detikFinance, Jul 2026). ' : '',
        t('tbl.vs') + ': ' + t('sum.capScope', { n: day.ridesCount })),
      h('p', { class: 'note', text: t('rep.method') }),
      h('p', { class: 'note', text: t('rep.neutral') }),
      h('div', { class: 'r-foot', text: t('rep.footer') }));
  }

  function printReport() {
    buildReport();
    window.print();
  }

  // ----------------------------------------------------------------- CSV
  function exportCsv() {
    const rows = [['trip_no', 'time', 'service_type', 'customer_paid_idr', 'deduction_lines', 'deductions_total_idr', 'driver_received_idr',
      'tip_idr', 'effective_cut_pct', 'above_8pct_idr', 'distance_km', 'duration_min', 'source']];
    state.trips.forEach((trip, i) => {
      const m = metricsFor(trip);
      const n = m.trip;
      rows.push([
        i + 1, trip.time || '', n.serviceType || '', n.paid, n.lines.map((l) => `${lineLabel(l)}: ${l.amount}`).join('; '),
        n.deductions, n.received, n.tip || 0, m.cutPct == null ? '' : Math.round(m.cutPct * 100) / 100,
        m.aboveCap == null ? '' : m.aboveCap, n.distanceKm == null ? '' : n.distanceKm, n.durationMin == null ? '' : n.durationMin,
        trip.reported ? 'sample (reported case)' : trip.source,
      ]);
    });
    const day = Calc.daySummary(state.trips, state.setup);
    rows.push([]);
    rows.push(['summary', 'value']);
    [['customer_paid_idr', day.customerPaid], ['total_deductions_idr', day.totalDeductions],
      ['deduction_share_pct', day.deductionSharePct == null ? '' : Math.round(day.deductionSharePct * 100) / 100],
      ['deductions_above_8pct_rides_idr', day.aboveCapTotal], ['gross_received_idr', day.grossReceived], ['total_km', day.totalKm],
      ['fuel_cost_idr', day.fuelCost == null ? '' : day.fuelCost], ['other_costs_idr', day.otherCosts], ['net_idr', day.net],
      ['hours_online', day.hoursOnline == null ? '' : day.hoursOnline], ['net_per_hour_idr', day.netPerHour == null ? '' : day.netPerHour],
      ['note', t('rep.footer')]].forEach((r) => rows.push(r));
    Csv.download(`net-ojol-${new Date().toISOString().slice(0, 10)}.csv`, Csv.toCsv(rows));
  }

  // ------------------------------------------------------------- actions
  function syncSetupInputs() {
    $('#s-fuel').value = state.setup.fuelPricePerLitre;
    $('#s-kmpl').value = state.setup.kmPerLitre;
    $('#s-other').value = state.setup.otherDailyCosts;
    $('#s-hours').value = state.setup.hoursOnline;
  }

  function loadSample() {
    state.setup = Object.assign({}, Samples.setup);
    state.trips = Samples.trips.map((tr) => Object.assign({ uid: uid(), source: 'sample', time: tr.datetimeIso.slice(11, 16) }, JSON.parse(JSON.stringify(tr))));
    state.sample = true;
    state.scope = state.trips[0].uid; // open on the reported Rp15,500 trip
    state.editing = null;
    state.formMsg = null;
    syncSetupInputs();
    renderManualPane();
    renderResults();
    $('#results').focus({ preventScroll: true });
    $('#results').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function clearDay() {
    state.trips = [];
    state.shots = [];
    state.sample = false;
    state.scope = 'day';
    state.editing = null;
    state.formMsg = null;
    state.upMsg = '';
    state.setup = { fuelPricePerLitre: '', kmPerLitre: '', otherDailyCosts: '', hoursOnline: '' };
    syncSetupInputs();
    renderManualPane();
    renderUpload();
    renderResults();
    $('#add').scrollIntoView({ behavior: 'smooth' });
  }

  function syncLangButtons() {
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === I18n.getLang())));
  }

  function init() {
    I18n.setLang(I18n.initialLang());
    syncLangButtons();
    I18n.onChange(() => { syncLangButtons(); state.formMsg = null; renderManualPane(); renderUpload(); renderResults(); });
    document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => I18n.setLang(b.dataset.lang)));

    $('#btn-sample').addEventListener('click', loadSample);
    $('#tab-manual').addEventListener('click', () => setTab('manual'));
    $('#tab-upload').addEventListener('click', () => setTab('upload'));
    const setupMap = { 's-fuel': 'fuelPricePerLitre', 's-kmpl': 'kmPerLitre', 's-other': 'otherDailyCosts', 's-hours': 'hoursOnline' };
    for (const [id, key] of Object.entries(setupMap)) {
      $('#' + id).addEventListener('input', (e) => { state.setup[key] = e.target.value; renderResults(); });
    }
    $('#file-shots').addEventListener('change', (e) => { addShots(e.target.files); e.target.value = ''; });
    const drop = $('#drop');
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); addShots(e.dataTransfer.files); });
    $('#btn-read').addEventListener('click', readShots);
    window.addEventListener('beforeprint', buildReport);
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(renderResults, 150); });

    renderManualPane();
    renderUpload();
    renderResults();
    try {
      const q = new URLSearchParams(location.search);
      if (q.get('sample') === '1') loadSample();
      if (q.get('report') === '1') { buildReport(); document.body.classList.add('show-report'); }
    } catch (_) { /* ignore */ }
  }

  init();
})();
