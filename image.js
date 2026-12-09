/*
 * Browser-side image handling and the call to /api/extract.
 * - resizeImage: max 1280 px on the long side, JPEG quality 0.8, must end up under 4 MB.
 * - runPool: run N jobs at a time (3 by default).
 * - extract: POST one image, retry once on 429 / 5xx / network error with backoff.
 * Nothing is cached or stored; the base64 lives only in page memory.
 */
(function (root) {
  'use strict';

  const MAX_DIM = 1280;
  const QUALITY = 0.8;
  const MAX_BYTES = 4 * 1024 * 1024;

  function err(code, extra) {
    const e = new Error(code);
    e.code = code;
    if (extra) Object.assign(e, extra);
    return e;
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function loadBitmap(file) {
    if (typeof createImageBitmap === 'function') {
      try {
        return await createImageBitmap(file, { imageOrientation: 'from-image' });
      } catch (_) {
        /* fall back to <img> */
      }
    }
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(err('decode'));
      };
      img.src = url;
    });
  }

  function base64Bytes(b64) {
    const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
    return Math.floor((b64.length * 3) / 4) - pad;
  }

  async function resizeImage(file, opts) {
    const o = Object.assign({ maxDim: MAX_DIM, quality: QUALITY, maxBytes: MAX_BYTES }, opts || {});
    if (file.type && !file.type.startsWith('image/')) throw err('not_image');
    const bmp = await loadBitmap(file);
    const w = bmp.width;
    const h = bmp.height;
    if (!w || !h) throw err('decode');
    const scale = Math.min(1, o.maxDim / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(bmp, 0, 0, cw, ch);
    if (bmp.close) bmp.close();
    let q = o.quality;
    let dataUrl = canvas.toDataURL('image/jpeg', q);
    let b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
    while (base64Bytes(b64) > o.maxBytes && q > 0.4) {
      q -= 0.15;
      dataUrl = canvas.toDataURL('image/jpeg', q);
      b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
    }
    if (base64Bytes(b64) > o.maxBytes) throw err('too_large');
    return { dataUrl, base64: b64, mimeType: 'image/jpeg', bytes: base64Bytes(b64), width: cw, height: ch };
  }

  async function runPool(items, limit, worker) {
    let next = 0;
    const n = Math.max(1, Math.min(limit || 3, items.length));
    const runners = Array.from({ length: n }, async () => {
      while (next < items.length) {
        const idx = next++;
        await worker(items[idx], idx);
      }
    });
    await Promise.all(runners);
  }

  function backoffMs(resp, attempt) {
    const ra = resp && resp.headers && Number(resp.headers.get('Retry-After'));
    if (ra && ra > 0) return Math.min(ra, 8) * 1000;
    return 1200 * Math.pow(2, attempt) + Math.floor(Math.random() * 400);
  }

  async function extract(kind, img, opts) {
    const retries = opts && opts.retries != null ? opts.retries : 1;
    const body = JSON.stringify({ kind, imageBase64: img.base64, mimeType: img.mimeType });
    for (let attempt = 0; ; attempt++) {
      let resp;
      try {
        resp = await fetch('/api/extract', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      } catch (_) {
        if (attempt < retries) {
          await sleep(backoffMs(null, attempt));
          continue;
        }
        throw err('network');
      }
      if (resp.ok) {
        const j = await resp.json().catch(() => null);
        if (!j || !j.data) throw err('bad_response');
        return j.data;
      }
      let code = null;
      try {
        code = (await resp.json()).error || null;
      } catch (_) {
        /* not JSON */
      }
      const retryable = (resp.status === 429 || resp.status >= 500) && code !== 'not_configured';
      if (retryable && attempt < retries) {
        await sleep(backoffMs(resp, attempt));
        continue;
      }
      if (!code) code = resp.status === 429 ? 'rate_limited' : resp.status === 413 ? 'too_large' : resp.status === 404 ? 'not_configured' : 'server';
      throw err(code, { status: resp.status });
    }
  }

  root.Img = { resizeImage, runPool, extract, MAX_BYTES, MAX_DIM };
})(typeof self !== 'undefined' ? self : this);
