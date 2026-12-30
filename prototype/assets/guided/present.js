/*
 * LRMAP guided layer — Assisted Presentation (সহায়ক উপস্থাপনা), 2026-12-29.
 *
 * A third way to show the prototype, next to the Interactive Guided Demo and the Role-Based Workspaces.
 * It follows the same screens, rules, sample deed and role hand-overs, but each actionable screen gets ONE contextual
 * button ("Register Sample Book", "Perform QC & Continue", ...). A click does the work of that screen through the
 * screen's own controls — fields are filled from the fictional fixtures, the simulated activity runs, the result is shown,
 * then the screen's own decision button is pressed, so the existing validation and workflow handlers decide. The journey
 * then moves on exactly as in the guided demo (next task, next role). Nothing advances without a click.
 *
 * Isolation: the presentation runs in its own copy of the demo data, started from the fictional seed state
 * (core.js startPresentation / exitPresentation). The guided journey and the role workspaces are saved and restored
 * exactly on "Exit presentation". Scenarios rebuild that copy and open the screen where the scenario starts.
 * Checker values come from the page ground truth (independent of the Maker). Approval is still a separate click by the
 * presenter acting as the Approver. Values the presenter typed are kept (the button fills empty fields only).
 */
(function () {
  'use strict';
  const G = window.LRMAP && window.LRMAP.guided;
  if (!G || !G.assist) return;
  const { h, R, L, Icon, tx, toBn, cx, Btn, STEPS } = G;
  const repo = L.repo;
  const DEFS = G.assistDefs || {};

  // ------------------------------------------------------------------ scenarios
  const SCEN = [
    { id: 'handwritten', start: 'register', t: ['হাতের লেখা-ধাঁচের বাংলা দলিল — মূল যাত্রা', 'Handwritten Bangla deed — main journey'],
      d: ['বই নিবন্ধন থেকে আর্কাইভ, সার্চ ও মক RRP পর্যন্ত পুরো যাত্রা।', 'The full journey from registering the book to the archive, search and the mock RRP.'] },
    { id: 'printed', start: 'ocr', t: ['মুদ্রিত সাধারণ দলিল', 'Standard printed deed'],
      d: ['রেকর্ড করা প্রকৃত OCR (tesseract.js) — মুদ্রিত পৃষ্ঠা, তারপর মূল দলিলের লেখা শনাক্তকরণ।', 'Recorded real OCR (tesseract.js) on a printed page, then text recognition of the main deed.'] },
    { id: 'damaged', start: 'intake', t: ['ক্ষতিগ্রস্ত বা বিবর্ণ দলিল', 'Damaged or faded deed'],
      d: ['লাল অবস্থা → বই স্থগিত, স্ক্যান বন্ধ → রেকর্ড কিপারের স্থিতিশীলকরণ সিদ্ধান্ত → মুক্ত → ব্যাচ।', 'Red condition → book on hold, scanning blocked → Record Keeper’s stabilization decision → release → batch.'] },
    { id: 'pages', start: 'capture', t: ['অনুপস্থিত বা ভুল ক্রমের পৃষ্ঠা', 'Missing or out-of-order page'],
      d: ['একটি পৃষ্ঠা বাদ ও দুটি পৃষ্ঠা অদলবদল — সিস্টেম ধরে ও নিশ্চিত করা আটকায়; পুনরায় স্ক্যান ও ক্রম ঠিক করে নিশ্চিত।', 'One page dropped and two swapped — the system catches both and blocks confirmation; rescan and reorder, then confirm.'] },
    { id: 'ocrError', start: 'text', t: ['ভুল OCR মান', 'Incorrect OCR value'],
      d: ['OCR দাগ নং ৩৪৩ পড়েছে; মূল ছবিতে ৩৪৮ — মেকার উৎস দেখে সংশোধন করেন, মেটাডেটায় প্রস্তাব নেন।', 'OCR read dag 343; the source image shows 348 — the Maker corrects it from the source and takes the suggestion into the metadata.'] },
    { id: 'rework', start: 'text', t: ['চেকারের প্রত্যাখ্যান ও সংশোধন', 'Checker rejection and rework'],
      d: ['ভুল দাগ (৩৪৩) রেখে পাঠানো হয় — চেকারের স্বাধীন এন্ট্রি অমিল ধরে ফেরত দেয় — মেকার সংশোধন করে আবার পাঠান।', 'The misread dag (343) is sent on — the Checker’s independent entry catches the mismatch and returns it — the Maker corrects and resubmits.'] },
    { id: 'multi', start: 'organize', t: ['একাধিক পক্ষ ও তফসিল', 'Multiple parties and parcels'],
      d: ['দলিল ১২৫৪-এর পাশাপাশি বণ্টননামা ১২৫৬ (তিন পক্ষ, দুই তফসিল) — একাধিক পক্ষ ও তফসিল আলাদা ঘরে।', 'Alongside deed 1254, partition deed 1256 (three parties, two parcels) — each party and parcel in its own fields.'] },
    { id: 'lineage', start: 'approve', t: ['অনুপস্থিত পূর্বসূত্র সংযোগ', 'Missing lineage link'],
      d: ['অনুমোদক পূর্ববর্তী দলিলের সংযোগ নিশ্চিত করেন না — পূর্বসূত্রে ফাঁকটি “নিশ্চিত নয়” হিসেবে দেখায়; কিছু অনুমান করা হয় না।', 'The Approver does not confirm the earlier-deed link — the lineage shows the gap as “not confirmed”; nothing is inferred.'] },
  ];
  const scen = () => { const m = G.presentMeta ? G.presentMeta() : null; return (m && m.scenario) || 'handwritten'; };
  // Progress inside multi-press screens: in the presentation copy it is stored with the copy; in the guided demo
  // (the one-click Demo Assist button) it is kept for this page session only and never touches the guided metadata.
  const localSeen = {};
  const presenting = () => !!(G.isPresenting && G.isPresenting());
  const seen = () => (presenting() ? ((G.presentMeta && G.presentMeta()) || {}).seen || {} : localSeen);
  const markSeen = (k) => { if (presenting()) { if (G.setPresentMeta) G.setPresentMeta({ seen: { ...seen(), [k]: new Date().toISOString() } }); } else localSeen[k] = new Date().toISOString(); };
  const stepIdx = (id) => STEPS.findIndex((s) => s.id === id);

  // ------------------------------------------------------------------ runner state (outlives re-renders and role switches)
  const rs = { busy: false, msg: null, err: null, keepView: false, quiet: false, replaceDE: false };
  // Bangla/Latin digits and spacing do not make two values different.
  const norm = (x) => String(x == null ? '' : x).replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/\s+/g, ' ').trim().toLowerCase();
  const subs = new Set();
  const emit = () => subs.forEach((fn) => fn({ ...rs }));
  function useRs() {
    const [, set] = R.useState(0);
    R.useEffect(() => { const fn = () => set((n) => n + 1); subs.add(fn); return () => { subs.delete(fn); }; }, []);
    return rs;
  }
  const say = (bn, en) => { rs.msg = [bn, en]; emit(); };

  // ------------------------------------------------------------------ DOM helpers (real events, so the screen's own handlers run)
  const sel = (t) => (/^[[#.]/.test(t) ? t : `[data-testid="${t}"]`);
  const q = (t) => document.querySelector(sel(t));
  const shown = (e) => !!e && e.getClientRects().length > 0;
  const tick = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitFor(fn, ms = 6000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      try { const v = fn(); if (v) return v; } catch (e) { /* keep waiting */ }
      await tick(80);
    }
    return null;
  }
  const usable = (t) => () => { const e = q(t); return e && !e.disabled && shown(e) ? e : null; };
  async function spot(e, hold = 260) {
    const r = e.getBoundingClientRect();
    // Quiet mode (Checker grid): scroll only when the element is out of the window, and by the least amount.
    if (rs.quiet) { /* highlight only: the run moves the view itself, once per part */ }
    else if (r.top < 120 || r.bottom > innerHeight - 160) e.scrollIntoView({ block: 'center', behavior: 'smooth' });
    e.setAttribute('data-present-hl', '1');
    setTimeout(() => e.removeAttribute('data-present-hl'), 1500);
    await tick(hold);
  }
  function setNative(e, v) {
    const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(e, v);
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
  }
  async function click(t, ms = 6000) {
    const e = await waitFor(usable(t), ms);
    if (!e) throw new Error(tx('পর্দাটি এখনো প্রস্তুত নয় — বোতামটি আবার চাপুন; বাকি কাজ সেখান থেকেই চলবে।', 'The screen is not ready yet — press the button again; the work continues from where it stopped.'));
    await spot(e, 220);
    e.click();
    await tick(160);
    return e;
  }
  async function clickIf(t) { const e = usable(t)(); if (e) { await spot(e, 200); e.click(); await tick(160); return true; } return false; }
  async function tickBox(t) { const e = await waitFor(usable(t), 4000); if (!e) return false; if (!e.checked) { await spot(e, 160); e.click(); await tick(120); } return true; }
  async function put(t, v, { replace = false } = {}) {
    const e = await waitFor(usable(t), 4000);
    if (!e) return false;
    if (!replace && String(e.value || '').trim()) return true; // the presenter's own entry is kept
    await spot(e, 160);
    setNative(e, String(v));
    if (e.tagName === 'SELECT') e.dataset.lrTouched = '1';
    e.setAttribute('data-assisted', '1');
    await tick(140);
    return true;
  }
  /** Fills the empty fields of a task from its Demo Assist fixture (never presses a decision). */
  async function fillFixture(stepId) {
    const def = DEFS[stepId];
    if (!def) return 0;
    let n = 0;
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const s of def.steps) {
        const k = s.kind || 'text';
        if (k === 'decision' || s.fill === false || k === 'click') continue;
        try { if (s.when && !s.when()) continue; } catch (e) { continue; }
        const e = G.assist.find(s);
        if (!e || e.disabled || !shown(e)) continue;
        if (G.assist.isDone(s, e)) continue;
        await spot(e, 140);
        if (k === 'text' || (k === 'select' && e.tagName === 'SELECT')) {
          const v = typeof s.value === 'function' ? s.value() : s.value;
          setNative(e, String((Array.isArray(v) ? tx(v[0], v[1]) : v) ?? ''));
          if (k === 'select') e.dataset.lrTouched = '1';
        } else e.click();
        e.setAttribute('data-assisted', '1');
        n++; moved = true;
        await tick(130);
      }
      if (!moved) break;
    }
    return n;
  }
  /** The screen's own confirmation of the decision just pressed: the presentation's one click answers it. */
  async function answerDialog() { const e = await waitFor(() => { const x = q('confirm-ok'); return x && shown(x) ? x : null; }, 1500); if (e) { await tick(500); e.click(); await tick(400); } }
  const stepDone = (id) => { try { return !!G.stepStatus()[stepIdx(id)]; } catch (e) { return false; } };
  async function decide(t, stepId, ms = 9000) {
    await click(t);
    // A confirmation the screen asks for is the same decision: the presentation's one click answers it.
    const ok = await waitFor(() => stepDone(stepId) || (q('confirm-ok') && shown(q('confirm-ok')) ? 'dialog' : null), ms);
    if (ok === 'dialog') { await click('confirm-ok'); await waitFor(() => stepDone(stepId), ms); }
  }

  // ------------------------------------------------------------------ per-screen plans
  const deed = () => repo.bT(G.focusDeedId());
  const gt = (path) => { const d = deed(); return d && G.groundTruth ? G.groundTruth(d, path) : null; };
  const DE_PATHS = ['registration.deedNumber', 'parcels.l1.dag', 'parcels.l1.khatian', 'parcels.l1.transferredArea'];
  const GROUPS = ['registration', 'parties', 'parcels', 'transaction', 'supporting'];
  const groupTid = (g) => (q(`review-wb-confirm-${g}`) ? `review-wb-confirm-${g}` : `review-group-correct-${g}`);
  const anyIncorrect = () => { const d = deed(); return !!d && Object.values(d.reviews || {}).some((r) => r && r.mark === 'incorrect'); };
  const misread = () => { const d = deed(); const f = d && L.fields && L.fields.VI ? L.fields.VI(d.metadata, 'parcels.l1.dag') : null; const v = f && f.value; return v != null && gt('parcels.l1.dag') != null && String(v).trim() !== String(gt('parcels.l1.dag')).trim(); };

  async function checkerRun(stepId, { stopAtMismatch = false } = {}) {
    rs.quiet = true; rs.mismatch = null;
    try { await checkerSteps(stepId, stopAtMismatch); } finally { rs.quiet = false; }
  }
  async function checkerSteps(stepId, stopAtMismatch) {
    if (q('review-recheck-panel')) { await spot(q('review-recheck-panel'), 900); }
    else { const first = q(`review-field-${DE_PATHS[0]}-de`); if (first) { first.scrollIntoView({ block: 'center', behavior: 'smooth' }); await tick(500); } }
    for (const p of DE_PATHS) {
      const F = `review-field-${p}`;
      const v = gt(p);
      if (q(`${F}-de`) && v != null) {
        const cur = String(q(`${F}-de`).value || '').trim();
        const differs = cur && norm(cur) !== norm(v);
        if (differs) say('আপনার এন্ট্রি উৎস পৃষ্ঠার সাথে মেলে না — পৃষ্ঠা থেকে মান বসানো হচ্ছে…', 'Your entry does not match the source page — keying the value from the page…');
        else say(`স্বাধীন এন্ট্রি: মূল পৃষ্ঠা থেকে মান লেখা হচ্ছে (মেকারের মান লুকানো)…`, 'Independent entry: keying the value from the source page (the Maker’s value is hidden)…');
        // The Checker keys from the source page: an entry that does not match the page (a typo) is replaced, never compared as is —
        // otherwise a correct Maker value would be rejected and the rework could not be cleared.
        await put(`${F}-de`, v, { replace: !!differs });
        if (differs) await tick(300);
      }
      if (usable(`${F}-compare`)()) { await click(`${F}-compare`); await waitFor(() => q(`${F}-de-result`) || q(`${F}-mark`), 3000); }
      const res = q(`${F}-de-result`);
      if (res && !q(`${F}-mark`) && !q(`${F}-reject-box`)) {
        await spot(res, 700);
        if (res.classList.contains('bad')) {
          rs.mismatch = p;
          say('অমিল পাওয়া গেছে — ঘরটি “ভুল” চিহ্নিত ও কারণ লেখা হচ্ছে', 'Mismatch found — marking the field incorrect with a reason');
          await click(`${F}-incorrect`);
          await put(`${F}-comment`, G.CHECKER_COMMENT);
          await clickIf(`${F}-reject-submit`);
        } else await clickIf(`${F}-correct`);
        await tick(150);
      }
    }
    say('বাকি ঘরগুলো দলগতভাবে যাচাই…', 'Verifying the remaining field groups…');
    { const g0 = q(groupTid(GROUPS[0])); if (g0) { g0.scrollIntoView({ block: 'center', behavior: 'smooth' }); await tick(700); } }
    // Each confirmation re-renders the panel: confirm one group at a time and re-check until none is pending.
    for (let pass = 0; pass < 4; pass++) {
      let did = false;
      for (const g of GROUPS) {
        const t = groupTid(g);
        if (!usable(t)()) continue;
        await click(t);
        const dlg = await waitFor(() => (q('confirm-ok') && shown(q('confirm-ok')) ? q('confirm-ok') : null), 400);
        if (dlg) { dlg.click(); await tick(300); }
        await waitFor(() => !usable(groupTid(g))(), 1500);
        did = true;
      }
      if (!did || usable(anyIncorrect() ? 'review-reject' : 'review-clear')()) break;
      await tick(300);
    }
    await waitFor(usable(anyIncorrect() ? 'review-reject' : 'review-clear'), 4000);
    await tick(300);
    if (anyIncorrect() && stopAtMismatch) {
      // Leave the mismatch on screen so it can be explained; returning it is the next press.
      const mp = rs.mismatch ? `review-field-${rs.mismatch}` : null;
      const bad = (mp && (q(`${mp}-de-result`) || q(`${mp}-de`) || q(`${mp}-compare`) || q(`${mp}-reject-box`))) || [...document.querySelectorAll('[data-testid$="-de-result"].bad')][0] || q('review-reject');
      if (bad) { await tick(700); const row = bad.closest('tr') || bad; const r = row.getBoundingClientRect(); window.scrollBy({ top: r.top - viewBox().top - 120, behavior: 'instant' }); await spot(row, 600); }
      rs.keepView = true;
      markSeen(`cmp-${stepId}`);
      return;
    }
    if (anyIncorrect()) { say('অমিলসহ মেকারের কাছে ফেরত…', 'Returning to the Maker with the mismatch…'); await decide('review-reject', stepId); }
    else { say('সব ঘর যাচাইকৃত — অনুমোদকের কাছে পাঠানো হচ্ছে…', 'Every field verified — sending to the Approver…'); await decide('review-clear', stepId); }
  }

  async function textRun(keepMisread) {
    say('পৃষ্ঠা ৩ খোলা হচ্ছে — দাগ নম্বর এখানে…', 'Opening page 3 — the dag number is here…');
    await clickIf('text-page-3');
    await tick(400);
    if (q('text-word-lw5')) { await click('text-word-lw5'); await spot(q('text-word-lw5'), 900); }
    const img = q('text-viewer-image'); if (img) await spot(img, 700);
    if (!keepMisread) {
      const t = await waitFor(usable('text-edit'), 3000);
      if (t && /দাগ নং ৩৪৩/.test(t.value || '')) {
        say('মূল ছবিতে ৩৪৮ — টেক্সট সংশোধন: ৩৪৩ → ৩৪৮', 'The source image says 348 — correcting the text: 343 → 348');
        await spot(t, 300);
        setNative(t, t.value.replace('দাগ নং ৩৪৩', 'দাগ নং ৩৪৮'));
        t.setAttribute('data-assisted', '1');
        await tick(900);
      }
    } else say('ভুল মান (৩৪৩) রেখে এগোনো হচ্ছে — চেকার তা ধরবেন', 'Leaving the misread value (343) — the Checker will catch it');
    await tick(500);
    await click('text-confirm');
    // Confirming a changed text offers the matching metadata update first (the screen's own rule); take it, then confirm.
    const r = await waitFor(() => stepDone('text') || (q('text-suggest') ? 'suggest' : null), 9000);
    if (r === 'suggest') {
      say('টেক্সট থেকে মেটাডেটায় প্রস্তাব: দাগ নং ৩৪৮ — প্রয়োগ…', 'Suggested metadata update from the text: dag 348 — applying…');
      await spot(q('text-suggest'), 900);
      await tickBox('text-suggest-accept-dag');
      await click('text-suggest-apply');
      await waitFor(() => stepDone('text') || !q('text-suggest'), 6000);
      if (!stepDone('text') && usable('text-confirm')()) await decide('text-confirm', 'text');
      else await waitFor(() => stepDone('text'), 6000);
    }
  }

  async function findRun(kind) {
    const href = G.stageHref('find-use', G.focusDeedId());
    if (kind === 'search') {
      if (!q('search-input')) { L.nav.navigate(href); await waitFor(usable('search-input'), 5000); }
      say('প্রশ্ন লেখা হচ্ছে ও অনুসন্ধান…', 'Typing the question and searching…');
      await put('search-input', G.SEARCH_Q, { replace: true });
      await click('search-submit');
      const r = await waitFor(() => q('search-results') || q('search-no-results'), 6000);
      if (r) await spot(r, 400);
      markSeen('search');
    } else if (kind === 'lineage') {
      say('দাগ ৩৪৮-এর দলিলের পূর্বসূত্র খোলা হচ্ছে…', 'Opening the deed lineage for dag 348…');
      L.nav.navigate(`/w/lineage?dag=${encodeURIComponent('348')}&mouza=${encodeURIComponent('চরপাড়া')}`);
      const ch = await waitFor(() => q('lineage-chain'), 6000);
      await tick(500);
      // An unconfirmed link is the point of the gap scenario: bring it into view; otherwise show the chain itself.
      const gap = q('lineage-unconfirmed-note');
      if (gap || ch) { (gap || ch).scrollIntoView({ block: 'center', behavior: 'smooth' }); await spot(gap || ch, 900); rs.keepView = true; }
      markSeen('lineage');
    } else if (kind === 'rrp') {
      if (!q('mock-rrp-select')) { L.nav.navigate(href); await waitFor(() => q('mock-rrp-select'), 6000); }
      say('মক RRP অনুরোধ পাঠানো হচ্ছে (প্রকৃত সংযোগ নয়)…', 'Sending the mock RRP request (not a real connection)…');
      await put('mock-rrp-select', G.focusDeedId(), { replace: true });
      await click('mock-rrp-request');
      const r = await waitFor(() => q('mock-rrp-response'), 6000);
      if (r) { await tick(200); r.scrollIntoView({ block: 'start', behavior: 'smooth' }); await tick(700); window.scrollBy({ top: r.getBoundingClientRect().top - viewBox().top - 12 }); await spot(r, 600); rs.keepView = true; }
      markSeen('rrp');
    }
  }

  /** The one action for the current screen (or null while it waits for someone else). */
  // ------------------------------------------------------------------ scenario: multiple parties and parcels (partition deed 1256)
  // Deed 1256 has no prepared OCR, so the Maker transcribes it. The transcripts below were typed from the ten fictional
  // page images (demo-assets/deeds/1256-1985) — the same text a person reads on screen, no invented content.
  const D1256 = 'deed-mym-sadar-1985-1256';
  const HDR = (n, bp) => `দলিলের পৃষ্ঠা ${toBn(n)}/১০\nবালাম বই নং ০৭ · পৃষ্ঠা ${toBn(bp)}\n`;
  const TR1256 = [
    'বণ্টননামা দলিল\nদলিল নং: ১২৫৬/১৯৮৫\nদলিলের প্রকৃতি: বণ্টননামা\nসাব-রেজিস্ট্রি অফিস: ময়মনসিংহ সদর\nজেলা: ময়মনসিংহ\nবালাম বই নং ০৭, পৃষ্ঠা ১৫৭–১৬৬\nসম্পাদনের তারিখ: ১৮ মার্চ ১৯৮৫\nরেজিস্ট্রির তারিখ: ১৯ মার্চ ১৯৮৫\nপক্ষগণ: তিন সহোদর (বিবরণ পৃষ্ঠা ২)\nমৌজা: কেওয়াটখালী, জে.এল. নং ৬১',
    'পক্ষগণের পরিচয়\n১ম পক্ষ: মোঃ আনোয়ার হোসেন, পিতা মৃত ইউসুফ আলী\n২য় পক্ষ: মোঃ মোশারফ হোসেন, পিতা মৃত ইউসুফ আলী\n৩য় পক্ষ: মোছাঃ নুরজাহান বেগম, পিতা মৃত ইউসুফ আলী\nসকলের সাং কেওয়াটখালী, উপজেলা ময়মনসিংহ সদর, জেলা ময়মনসিংহ।',
    'বণ্টনের পটভূমি\nআমাদের পিতা মৃত ইউসুফ আলী নিম্ন তফসিল বর্ণিত জমির মালিক ছিলেন। তাঁহার মৃত্যুর পর আমরা ওয়ারিশসূত্রে যৌথভাবে মালিক হই।\nভবিষ্যৎ বিরোধ এড়াইতে আমরা পারস্পরিক সম্মতিতে জমি নিম্নরূপে বণ্টন করিলাম।',
    'তফসিল ও বণ্টন তালিকা\nমৌজা: কেওয়াটখালী, জে.এল. নং ৬১, আর.এস. খতিয়ান নং ১৪৪\nতফসিল | আর.এস. দাগ | শ্রেণি | মোট জমি | ১ম পক্ষ | ২য় পক্ষ | ৩য় পক্ষ\nক | ৭০১ | নাল | ৯০ | ৩৫ | ৩৫ | ২০\nখ | ৭০২ | ভিটা | ১৫ | — | — | ১৫\nমোট | | | ১০৫ | ৩৫ | ৩৫ | ৩৫\n(সকল পরিমাণ শতাংশে)\nপিতার মালিকানার সূত্র: মৃত ইউসুফ আলীর খরিদা দলিল নং ২৯৮১/১৯৬৪, ময়মনসিংহ সদর সাব-রেজিস্ট্রি অফিস।',
    'তফসিল — খ\nমৌজা: কেওয়াটখালী, জে.এল. নং ৬১\nআর.এস. খতিয়ান নং ১৪৪\nআর.এস. দাগ নং ৭০২\nজমির শ্রেণি: ভিটা\nমোট জমি: ১৫ শতাংশ',
    '১ম পক্ষের প্রাপ্য\n১ম পক্ষ মোঃ আনোয়ার হোসেন পাইবেন:\nতফসিল-ক দাগের উত্তরাংশে ৩৫ শতাংশ।\nচৌহদ্দি: উত্তরে খাল, দক্ষিণে ২য় পক্ষের অংশ।',
    '২য় পক্ষের প্রাপ্য\n২য় পক্ষ মোঃ মোশারফ হোসেন পাইবেন:\nতফসিল-ক দাগের দক্ষিণাংশে ৩৫ শতাংশ।\nচৌহদ্দি: উত্তরে ১ম পক্ষের অংশ, দক্ষিণে রাস্তা।',
    '৩য় পক্ষের প্রাপ্য\n৩য় পক্ষ মোছাঃ নুরজাহান বেগম পাইবেন:\nতফসিল-ক দাগের ২০ শতাংশ এবং\nতফসিল-খ দাগের সম্পূর্ণ ১৫ শতাংশ ভিটা জমি।',
    'সাক্ষী ও স্বাক্ষর\nসাক্ষী ১: মোঃ আব্দুল কাদের, সাং কেওয়াটখালী\nসাক্ষী ২: মোঃ ফজলুর রহমান, সাং কেওয়াটখালী\nদলিল লেখক: মোঃ শামসুল আলম\n১ম পক্ষের স্বাক্ষর: মোঃ আনোয়ার হোসেন [স্বাক্ষর]\n২য় পক্ষের স্বাক্ষর: মোঃ মোশারফ হোসেন [স্বাক্ষর]\n৩য় পক্ষের স্বাক্ষর: মোছাঃ নুরজাহান বেগম [স্বাক্ষর]',
    'নিবন্ধন পৃষ্ঠাঙ্কন (নমুনা)\nঅত্র দলিল ১৯ মার্চ ১৯৮৫ তারিখে ময়মনসিংহ সদর সাব-রেজিস্ট্রি অফিসে নিবন্ধনের জন্য দাখিল করা হয়। দলিলটি বালাম বই নং ০৭-এর ১৫৭ হইতে ১৬৬ পৃষ্ঠায় নকল করা হইল। দলিল নং ১২৫৬, সন ১৯৮৫।\nনিবন্ধনকারী কর্মকর্তা (নমুনা) [স্বাক্ষর]\n(এই পৃষ্ঠায় কোনো সরকারি সিলমোহর নেই — এটি কাল্পনিক প্রদর্শনী নমুনা।)',
  ].map((t, i) => HDR(i + 1, 157 + i) + t);
  const PARTIES_1256 = ['মোঃ আনোয়ার হোসেন', 'মোঃ মোশারফ হোসেন', 'মোছাঃ নুরজাহান বেগম'];
  const ADDR_1256 = 'সাং কেওয়াটখালী, উপজেলা ময়মনসিংহ সদর, জেলা ময়মনসিংহ';
  const PARCELS_1256 = [
    { dag: '৭০১', landClass: 'নাল', totalArea: '৯০ শতাংশ' },
    { dag: '৭০২', landClass: 'ভিটা', totalArea: '১৫ শতাংশ' },
  ];
  const routeDeedId = () => { const m = /#\/w\/stage\/[a-z-]+\/([^/?#]+)/.exec(location.hash); return m ? decodeURIComponent(m[1]) : null; };
  async function setField(path, v) {
    const F = `indexing-field-${path}`;
    let inp = q(`${F}-input`);
    if (!inp) {
      const st = q(`${F}-state`);
      if (!st) return false;
      await spot(st, 100);
      setNative(st, 'value');
      inp = await waitFor(() => q(`${F}-input`), 2500);
      if (!inp) return false;
    }
    if (String(inp.value || '').trim()) return true;
    await spot(inp, 120);
    if (inp.tagName === 'SELECT') { const o = [...inp.options].find((x) => x.value && (x.textContent.includes(v) || x.value === v)) || [...inp.options].find((x) => x.value); if (o) setNative(inp, o.value); }
    else setNative(inp, v);
    inp.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    inp.setAttribute('data-assisted', '1');
    await tick(110);
    return true;
  }
  async function transcribe1256() {
    for (let p = 1; p <= 10; p++) {
      say(`পৃষ্ঠা ${toBn(p)}/১০ — স্ক্যান দেখে টেক্সট লেখা হচ্ছে…`, `Page ${p}/10 — typing the text from the scan…`);
      await clickIf(`text-page-${p}`);
      if (p === 4) { const v = q('text-viewer-image'); if (v) await spot(v, 600); }
      const ta = await waitFor(usable('text-edit'), 3000);
      if (ta && !String(ta.value || '').trim()) { setNative(ta, TR1256[p - 1]); ta.setAttribute('data-assisted', '1'); }
      await tick(p === 4 ? 900 : 220);
    }
    await click('text-confirm');
    await answerDialog();
    await waitFor(() => { const d = repo.bT(D1256); return d && d.textReview && d.textReview.reviewedAt; }, 6000);
    await tick(600);
  }
  async function partiesParcels1256() {
    const M = () => (repo.bT(D1256)?.metadata) || { parties: [], parcels: [], previousDeeds: [] };
    const others = () => M().parties.filter((x) => x.role === 'other');
    // 1. Structure first (each add or remove re-renders the form, so values are entered only once the rows exist).
    say('পক্ষ: বণ্টননামায় তিনজনই “পক্ষ” — বিক্রেতা/ক্রেতা নয়…', 'Parties: in a partition all three are “parties” — not seller and buyer…');
    while (others().length < 3) {
      await put('indexing-party-role', 'other', { replace: true });
      const n = M().parties.length;
      await click('indexing-add-party');
      await waitFor(() => M().parties.length > n, 3000);
      await tick(250);
    }
    // The draft's default seller/buyer rows do not apply to a partition: removed once the three parties exist.
    for (const pr of M().parties.filter((x) => x.role !== 'other')) {
      if (usable(`indexing-remove-${pr.id}`)()) { await click(`indexing-remove-${pr.id}`); await answerDialog(); await waitFor(() => !M().parties.some((x) => x.id === pr.id), 3000); await tick(250); }
    }
    if (M().parcels.length < 2) { await click('indexing-add-parcel'); await waitFor(() => M().parcels.length > 1, 3000); await tick(300); }
    if (!M().previousDeeds.length) { await click('indexing-add-previous'); await waitFor(() => M().previousDeeds.length > 0, 3000); await tick(300); }
    await tick(400);
    // 2. Values, as read on pages 2, 4 and 5.
    const pids = others().map((x) => x.id);
    for (let i = 0; i < pids.length && i < 3; i++) {
      await setField(`parties.${pids[i]}.name`, PARTIES_1256[i]);
      await setField(`parties.${pids[i]}.parentName`, 'মৃত ইউসুফ আলী');
      await setField(`parties.${pids[i]}.address`, ADDR_1256);
      await setField(`parties.${pids[i]}.share`, '৩৫ শতাংশ');
    }
    say('তফসিল: দাগ ৭০১ ও ৭০২ আলাদা দুটি তফসিলে…', 'Schedule: dag 701 and 702 as two separate parcels…');
    const lids = M().parcels.map((x) => x.id);
    for (let i = 0; i < lids.length && i < 2; i++) {
      const L1 = `parcels.${lids[i]}`;
      await setField(`${L1}.district`, 'ময়মনসিংহ');
      await setField(`${L1}.upazila`, 'ময়মনসিংহ সদর');
      await setField(`${L1}.mouza`, 'কেওয়াটখালী');
      await setField(`${L1}.jlNumber`, '৬১');
      await setField(`${L1}.khatian`, '১৪৪');
      await setField(`${L1}.dag`, PARCELS_1256[i].dag);
      await setField(`${L1}.landClass`, PARCELS_1256[i].landClass);
      await setField(`${L1}.totalArea`, PARCELS_1256[i].totalArea);
    }
    say('পূর্ববর্তী দলিল ২৯৮১/১৯৬৪ — আর্কাইভে নেই, অমীমাংসিত সূত্র হিসেবে থাকে…', 'Previous deed 2981/1964 — not in the archive, kept as an unresolved reference…');
    const bid = M().previousDeeds[0]?.id;
    if (bid) {
      await setField(`previousDeeds.${bid}.deedNumber`, '২৯৮১');
      await setField(`previousDeeds.${bid}.year`, '১৯৬৪');
      await setField(`previousDeeds.${bid}.office`, 'ময়মনসিংহ সদর');
      await setField(`previousDeeds.${bid}.method`, 'খরিদা');
    }
    // 3. Save once.
    if (usable('indexing-save')()) { await click('indexing-save'); await answerDialog(); await tick(900); }
    markSeen('m1256');
    const g = q('indexing-group-parties'); if (g) { g.scrollIntoView({ block: 'start' }); await tick(200); }
  }
  function multiPlan(stepId, P) {
    const d6 = repo.bT(D1256);
    if (!d6) return undefined;
    const sent = ['submitted', 'resubmitted', 'checker_cleared', 'published', 'rework'].includes(d6.stage);
    if (routeDeedId() === D1256) {
      if (sent) return P('দলিল ১২৫৪-এ ফিরে যান', 'Back to Deed 1254', async () => { L.nav.navigate(G.stageHref('review-index', G.focusDeedId())); await tick(700); },
        ['দলিল ১২৫৬ চেকারের সারিতে; মূল যাত্রা (দলিল ১২৫৪) যেখানে ছিল সেখান থেকে চলবে।', 'Deed 1256 is in the Checker’s queue; the main journey (deed 1254) continues where it was.']);
      const reviewed = !!(d6.textReview && d6.textReview.reviewedAt);
      if (!reviewed) return P('দলিল ১২৫৬ লিপিবদ্ধ করে নিশ্চিত করুন', 'Transcribe Deed 1256 & Confirm', transcribe1256,
        ['প্রস্তুত OCR নেই — মেকার ১০ পৃষ্ঠার স্ক্যান দেখে লেখেন (পৃষ্ঠা ৪: তফসিল ও বণ্টন তালিকা)।', 'No prepared OCR — the Maker types the ten pages from the scans (page 4: schedule and allocation table).']);
      if (!seen().m1256) return P('তিন পক্ষ ও দুই তফসিল লিখুন', 'Enter 3 Parties & 2 Parcels', partiesParcels1256,
        ['প্রতিটি পক্ষ ও প্রতিটি তফসিল আলাদা ঘরে; পূর্ববর্তী দলিল ২৯৮১/১৯৬৪ আর্কাইভে নেই — অমীমাংসিত সূত্র।', 'Each party and each parcel in its own fields; previous deed 2981/1964 is not in the archive — an unresolved reference.']);
      return P('দলিল ১২৫৬ চেকারের কাছে পাঠান', 'Submit Deed 1256 to Checker', async () => {
        await click('indexing-submit');
        const w = await waitFor(() => (['submitted', 'resubmitted'].includes(repo.bT(D1256)?.stage) ? 'done' : usable('indexing-warn-submit')() ? 'warn' : null), 6000);
        if (w === 'warn') { await click('indexing-warn-submit'); await waitFor(() => ['submitted', 'resubmitted'].includes(repo.bT(D1256)?.stage), 6000); }
        await tick(500);
      }, ['টেক্সটের সাথে মিল যাচাই করে চেকারের কাছে — সতর্কতা থাকলে তা দেখিয়ে।', 'Checked against the text, then sent to the Checker — any warning is shown first.']);
    }
    if (stepId === 'organize' && !sent) return P('বণ্টননামা ১২৫৬ খুলুন (৩ পক্ষ, ২ তফসিল)', 'Open Partition Deed 1256 (3 Parties, 2 Parcels)', async () => {
      say('দলিল ১২৫৬ খোলা হচ্ছে — ম্যানুয়াল ট্রান্সক্রিপশন…', 'Opening deed 1256 — manual transcription…');
      if (d6.stage === 'ocr_pending') { const r = await L.act.performAction({ type: 'guided.ocr.manual', deedId: D1256 }); if (!r.ok) throw new Error(tx(r.error.bn, r.error.en)); }
      L.nav.navigate(G.stageHref('review-index', D1256));
      await tick(900);
    }, ['মূল দলিলের পাশাপাশি একটি আলাদা রেকর্ড — দলিল ১২৫৪ অপরিবর্তিত থাকে।', 'A separate record alongside the main deed — deed 1254 stays unchanged.']);
    return undefined;
  }

  function planFor(stepId) {
    const s = scen();
    const P = (bn, en, run, note) => ({ label: [bn, en], run, note });
    if (s === 'multi') { const m = multiPlan(stepId, P); if (m !== undefined) return m; }
    switch (stepId) {
      case 'register': return P('নমুনা বই নিবন্ধন', 'Register Sample Book', async () => {
        say('ক্যাটালগ তথ্য পূরণ…', 'Filling the catalogue details…'); await fillFixture('register'); await tick(400);
        await decide('register-submit', 'register');
      }, ['ধরন, অবস্থান ও আনুমানিক পৃষ্ঠা পূরণ, তারপর নিবন্ধন — বইয়ের আইডি ও QR তৈরি হয়।', 'Fills type, location and estimated pages, then registers — the book ID and QR are created.']);
      case 'handover': return P('হস্তান্তর নিশ্চিত করে এগিয়ে যান', 'Confirm Handover & Continue', async () => {
        say('বইয়ের QR পড়া হচ্ছে (সিমুলেটেড)…', 'Reading the book QR (simulated)…');
        if (q('handover-qr')) { await click('handover-qr'); await waitFor(() => q('handover-id-match'), 3000); if (q('handover-id-match')) await spot(q('handover-id-match'), 600); }
        await fillFixture('handover');
        await tickBox('handover-verified');
        await tick(300);
        await decide('handover-authorize', 'handover');
      }, ['QR পড়ে আইডি মেলানো, উদ্দেশ্য লেখা, শনাক্তকরণ প্রত্যয়ন ও হস্তান্তর অনুমোদন।', 'Reads the QR and matches the ID, writes the purpose, attests identity and authorizes the handover.']);
      case 'intake': {
        const book = repo.QY(G.BOOK);
        if (q('hold-form') || q('hold-request-rk')) return P('স্থগিত পর্যালোচনা — বই মুক্ত করুন', 'Review Hold & Release Book', async () => {
          if (q('hold-request-rk')) { say('রেকর্ড কিপারের ভূমিকায় যাওয়া হচ্ছে — সিদ্ধান্ত শুধু তাঁর…', 'Switching to the Record Keeper — only they decide…'); await click('hold-request-rk'); await waitFor(() => q('hold-form'), 6000); }
          await click('hold-decision-release');
          say('বিশেষজ্ঞ পর্যালোচনা ও স্থিতিশীলকরণের প্রমাণ লেখা হচ্ছে…', 'Recording the conservator review and stabilization evidence…');
          await fillFixture('intake');
          await tickBox('hold-stabilized');
          await fillFixture('intake');
          await tick(400);
          await click('hold-submit');
          await answerDialog();
          await waitFor(() => !q('hold-form'), 6000);
          await tick(600);
        }, ['রেকর্ড কিপার: বিশেষজ্ঞের পর্যালোচনা, স্থিতিশীলকরণ, অনুমোদিত পদ্ধতি (বুক-ক্রেডল) — তারপর বই মুক্ত।', 'Record Keeper: conservator review, stabilization, allowed method (book cradle) — then the book is released.']);
        if (s === 'damaged' && book && !book.hold && !(book.holds && book.holds.length) && q('intake-cond-damaged')) return P('অবস্থা মূল্যায়ন — ক্ষতিগ্রস্ত, স্থগিত', 'Assess Book — Damaged, Place on Hold', async () => {
          say('লাল অবস্থা বেছে নেওয়া হচ্ছে — স্ক্যান বন্ধ থাকবে…', 'Choosing Red — scanning will be blocked…');
          await click('intake-cond-damaged');
          await clickIf('intake-read-faded');
          await fillFixture('intake');
          await tick(500);
          await click('intake-submit');
          await answerDialog();
          await waitFor(() => q('hold-request-rk') || q('hold-form') || q('intake-hold-rk'), 6000);
          await tick(500);
        }, ['লাল (ক্ষতিগ্রস্ত) অবস্থা, স্থগিতের কারণ ও ছবি — বই স্থগিত, ব্যাচ ও স্ক্যান বন্ধ।', 'Red (damaged) condition, hold reason and photo — the book goes on hold; batch and scanning are blocked.']);
        return P('মূল্যায়ন করে বই বরাদ্দ করুন', 'Assess & Assign Book', async () => {
          say('অবস্থা, পাঠযোগ্যতা ও অপারেটর বেছে নেওয়া হচ্ছে…', 'Choosing condition, readability and the operator…');
          await fillFixture('intake'); await tick(400);
          await decide('intake-submit', 'intake');
        }, ['অবস্থা (হলুদ), পাঠযোগ্যতা, পরিদর্শন নোট ও স্ক্যানিং অপারেটর — তারপর ব্যাচ তৈরি ও বরাদ্দ।', 'Condition (Amber), readability, inspection note and scanning operator — then the batch is created and assigned.']);
      }
      case 'capture': {
        const pagesIn = !!q('capture-page-1');
        if (s === 'pages' && !pagesIn) return P('নমুনা পৃষ্ঠা স্ক্যান করুন', 'Scan Sample Pages', async () => {
          say('নমুনা স্ক্যান লোড হচ্ছে (স্ক্যানার সংযোগ নয়)…', 'Loading the sample scans (no scanner connection)…');
          await click('capture-load-demo'); await waitFor(() => q('capture-page-1'), 8000);
          const g = q('capture-gallery'); if (g) await spot(g, 500);
        }, ['২৫টি বান্ডেল করা পৃষ্ঠা লোড — এরপর একটি সমস্যা তৈরি করে দেখানো হবে।', 'Loads the 25 bundled pages — next, a problem is introduced to show the checks.']);
        if (s === 'pages' && pagesIn && !seen().capProblem) return P('পৃষ্ঠা বাদ ও ক্রম ভুল করে দেখান', 'Drop a Page & Swap Two', async () => {
          say('পৃষ্ঠা #৫ সরানো হচ্ছে…', 'Removing page #5…');
          await click('capture-drill-skip'); await waitFor(() => q('capture-issue-missing'), 4000);
          say('পৃষ্ঠা #১০ ও #১১ অদলবদল…', 'Swapping pages #10 and #11…');
          await clickIf('capture-drill-swap'); await tick(600);
          const iss = q('capture-issues'); if (iss) await spot(iss, 600);
          markSeen('capProblem');
        }, ['সিস্টেম অনুপস্থিত পৃষ্ঠা ও ভুল ক্রম ধরে এবং নিশ্চিত করা বন্ধ রাখে।', 'The system catches the missing page and the wrong order and blocks confirmation.']);
        if (s === 'pages' && pagesIn && q('capture-issues')) return P('পুনরায় স্ক্যান ও ক্রম ঠিক করে নিশ্চিত করুন', 'Rescan, Reorder & Confirm', async () => {
          say('অনুপস্থিত পৃষ্ঠা পুনরায় স্ক্যান…', 'Rescanning the missing page…');
          await clickIf('capture-issue-rescan'); await tick(700);
          if (q('capture-issues') && usable('capture-drill-swap')()) { say('ক্রম ঠিক করা হচ্ছে…', 'Putting the pages back in order…'); await click('capture-drill-swap'); await tick(600); }
          const ok = await waitFor(() => q('capture-valid'), 4000); if (ok) await spot(ok, 700);
          await decide('capture-confirm', 'capture');
        }, ['পুনরায় স্ক্যান, ক্রম সংশোধন — সব যাচাই উত্তীর্ণ হলে স্ক্যান নিশ্চিত।', 'Rescan and reorder — once every check passes, the capture is confirmed.']);
        return P('নমুনা পৃষ্ঠা স্ক্যান করুন', 'Scan Sample Pages', async () => {
          if (!pagesIn) { say('নমুনা স্ক্যান লোড হচ্ছে (স্ক্যানার সংযোগ নয়)…', 'Loading the sample scans (no scanner connection)…'); await click('capture-load-demo'); await waitFor(() => q('capture-page-1'), 8000); }
          const g = q('capture-gallery'); if (g) await spot(g, 600);
          const ok = await waitFor(() => q('capture-valid'), 3000); if (ok) await spot(ok, 900);
          await decide('capture-confirm', 'capture');
        }, ['২৫টি পৃষ্ঠা লোড, পূর্ণতা-ক্রম-ডুপ্লিকেট যাচাই, তারপর স্ক্যান নিশ্চিত।', 'Loads 25 pages, runs the completeness, order and duplicate checks, then confirms the capture.']);
      }
      case 'enhance': {
        if (!q('enhance-saved') && !seen().enhanced) return P('উন্নত করে এগিয়ে যান', 'Enhance & Continue', async () => {
          say('নয়েজ হ্রাস প্রয়োগ — মূল ও উন্নত পাশাপাশি…', 'Applying noise reduction — original and enhanced side by side…');
          if (!q('enhance-denoise') && usable('enhance-advanced-toggle')()) await click('enhance-advanced-toggle');
          // A visible change, so original and enhanced differ on screen: lift contrast and brightness, then reduce noise.
          for (const [k, v] of [['contrast', 30], ['brightness', 10]]) { const e = usable(`enhance-${k}`)(); if (e && Number(e.value) === 0) { await spot(e, 200); setNative(e, String(v)); e.setAttribute('data-assisted', '1'); await tick(450); } }
          await tickBox('enhance-denoise');
          const cmp = q('enhance-compare'); if (cmp) await spot(cmp, 900);
          if (usable('enhance-save')()) { await click('enhance-save'); await waitFor(() => q('enhance-saved'), 6000); }
          markSeen('enhanced');
          const sv = q('enhance-saved') || q('enhance-compare'); if (sv) await spot(sv, 500);
        }, ['উন্নত সংস্করণ আলাদা ফাইলে সংরক্ষিত; মূল মাস্টার অপরিবর্তিত।', 'The enhanced version is saved as a separate file; the original master is unchanged.']);
        return P('মান যাচাই করে এগিয়ে যান', 'Perform QC & Continue', async () => {
          say('মান যাচাই: পূর্ণতা, ক্রম, স্পষ্টতা, দিক…', 'Quality check: completeness, order, clarity, orientation…');
          const qc = q('enhance-qc'); if (qc) await spot(qc, 400);
          for (const k of ['completeness', 'sequence', 'clarity', 'orientation']) await tickBox(`enhance-qc-${k}`);
          await tick(600);
          await decide('enhance-confirm', 'enhance');
        }, ['চারটি QC শর্ত যাচাই করে চিত্রের মান নিশ্চিত।', 'Checks the four QC conditions and confirms image quality.']);
      }
      case 'separate': return P('দলিল আলাদা করে এগিয়ে যান', 'Separate Deeds & Continue', async () => {
        say('ক্যাটালগ অনুযায়ী পৃষ্ঠা ভাগ: ১২৫৪ (১–৮), ১২৫৫ (৯–১৫), ১২৫৬ (১৬–২৫)…', 'Splitting pages per the catalogue: 1254 (1–8), 1255 (9–15), 1256 (16–25)…');
        await fillFixture('separate');
        const ok = await waitFor(() => q('separate-valid'), 3000); if (ok) await spot(ok, 700);
        await decide('separate-submit', 'separate');
      }, ['২৫ পৃষ্ঠা তিনটি দলিলে ভাগ, ওভারল্যাপ যাচাই, তারপর দলিল খসড়া তৈরি।', 'Splits 25 pages into three deeds, checks overlaps, then creates the deed drafts.']);
      case 'release': return P('বই রেকর্ড রুমে ফেরত পাঠান', 'Return Book to Record Room', async () => {
        say('স্ক্যান-পরবর্তী অবস্থা ও পৃষ্ঠা গণনা মেলানো হচ্ছে…', 'Recording the post-scan condition and reconciling the page count…');
        await fillFixture('release');
        await tickBox('release-pages-checked');
        await tick(400);
        await decide('release-submit', 'release');
      }, ['অবস্থা ও নোট, পৃষ্ঠা গণনা (২৫ = ২৫ + ০) মিলিয়ে বই ফেরত।', 'Condition and note, page count reconciled (25 = 25 + 0), book sent back.']);
      case 'return': return P('বই ফেরত নিশ্চিত করুন', 'Confirm Book Return', async () => {
        say('রেকর্ড কিপার অক্ষত ফেরত ও তাকে রাখা নিশ্চিত করছেন…', 'The Record Keeper confirms an intact return and the shelf…');
        await fillFixture('return');
        await tickBox('return-complete'); await tickBox('return-shelf');
        await tick(400);
        await decide('return-submit', 'return');
      }, ['অক্ষত ফেরত ও মূল তাকে রাখা — হেফাজত রেকর্ড রুমে ফেরে।', 'Intact return and original shelf — custody goes back to the record room.']);
      case 'ocr': {
        if (s === 'printed' && !seen().printed) return P('মুদ্রিত দলিলের OCR দেখান', 'Show Printed Deed OCR', async () => {
          say('মুদ্রিত নমুনা পৃষ্ঠা ও রেকর্ড করা OCR খোলা হচ্ছে…', 'Opening the printed sample page and its recorded OCR…');
          if (q('cases-ocr-toggle') && !q('cases-ocr-a')) await click('cases-ocr-toggle');
          await click('cases-ocr-a');
          const d = await waitFor(() => q('cases-ocr-detail'), 3000); if (d) await spot(d, 600);
          markSeen('printed');
        }, ['মুদ্রিত পৃষ্ঠায় রেকর্ড করা প্রকৃত OCR (লাইভ নয়) — তুলনার জন্য; মূল ব্যাচ অপরিবর্তিত।', 'Recorded real OCR on a printed page (not live) — for comparison; the main batch is unchanged.']);
        return P('টেক্সট শনাক্ত করে এগিয়ে যান', 'Extract Text & Continue', async () => {
          say('রেকর্ড করা OCR চালানো হচ্ছে (লাইভ AI নয়)…', 'Running the recorded OCR (not live AI)…');
          if (usable('ocr2-run')()) { await click('ocr2-run'); }
          const r = await waitFor(() => q('ocr2-results'), 8000); if (r) await spot(r, 1100);
          await decide('ocr2-send', 'ocr');
        }, ['পৃষ্ঠাভিত্তিক টেক্সট শনাক্তকরণ, ফলাফল দেখানো, তারপর মেকারের কাছে পাঠানো।', 'Recognizes the text page by page, shows the result, then sends it to the Maker.']);
      }
      case 'text':
        if (s === 'rework') return P('OCR টেক্সট রেখে এগিয়ে যান', 'Keep OCR Text & Continue', async () => { await textRun(true); },
          ['ভুল দাগ (৩৪৩) ইচ্ছাকৃতভাবে রেখে টেক্সট নিশ্চিত — চেকার তা ধরবেন।', 'Confirms the text with the misread dag (343) left in on purpose — the Checker will catch it.']);
        return P(s === 'ocrError' ? 'ভুল OCR মান সংশোধন করে এগিয়ে যান' : 'টেক্সট সংশোধন করে এগিয়ে যান', s === 'ocrError' ? 'Correct OCR Value & Continue' : 'Correct Text & Continue', async () => { await textRun(false); },
          ['অনিশ্চিত শব্দ দেখানো, মূল ছবি দেখে ৩৪৩ → ৩৪৮ সংশোধন, মেটাডেটায় প্রস্তাব প্রয়োগ, টেক্সট নিশ্চিত।', 'Shows the uncertain word, corrects 343 → 348 from the source image, applies the suggestion to the metadata, confirms the text.']);
      case 'organize': return P('মেটাডেটা পূরণ করে চেকারের কাছে পাঠান', 'Populate & Submit to Checker', async () => {
        say('মেটাডেটা ঘরগুলো দেখানো হচ্ছে — উৎস পৃষ্ঠাসহ…', 'Showing the metadata fields with their source pages…');
        for (const t of ['indexing-field-registration.volume-state', 'indexing-field-parcels.l1.dag-input']) { const e = q(t); if (e) await spot(e, 700); }
        await clickIf('consistency-fix-dag');
        await tick(300);
        await click('indexing-submit');
        const w = await waitFor(() => stepDone('organize') || (usable('indexing-warn-submit')() ? 'warn' : null), 6000);
        if (w === 'warn') await decide('indexing-warn-submit', 'organize');
        else if (!stepDone('organize')) await waitFor(() => stepDone('organize'), 6000);
      }, ['টেক্সট থেকে আসা মেটাডেটা উৎস পৃষ্ঠাসহ — টেক্সটের সাথে মিল যাচাই করে চেকারের কাছে।', 'Metadata taken from the text, each with its source page — checked against the text, then sent to the Checker.']);
      case 'check':
      case 'recheck': {
        const bad = misread();
        if (bad && !seen()[`cmp-${stepId}`]) return P('স্বাধীনভাবে যাচাই করে অমিল দেখান', 'Verify & Show Mismatch', async () => { await checkerRun(stepId, { stopAtMismatch: true }); },
          ['চেকার মূল পৃষ্ঠা থেকে মান লেখেন (মেকারের মান লুকানো) ও তুলনা করেন — অমিল ঘরটি কারণসহ “ভুল” চিহ্নিত হয়।', 'The Checker keys values from the source page (the Maker’s hidden) and compares — the mismatched field is marked incorrect with a reason.']);
        if (bad && anyIncorrect()) return P('মেকারের কাছে ফেরত দিন', 'Return to Maker', async () => { say('অমিলসহ মেকারের কাছে ফেরত…', 'Returning to the Maker with the mismatch…'); await decide('review-reject', stepId); },
          ['শুধু অমিল ঘরটি সংশোধনের জন্য মেকারের কাছে যায়; বাকি যাচাই সংরক্ষিত থাকে।', 'Only the mismatched field goes back to the Maker; the other checks are kept.']);
        return P(bad ? 'যাচাই করে মেকারের কাছে ফেরত দিন' : stepId === 'recheck' ? 'পুনরায় যাচাই করে অনুমোদকের কাছে পাঠান' : 'যাচাই করে অনুমোদকের কাছে পাঠান',
          bad ? 'Verify & Return to Maker' : stepId === 'recheck' ? 'Re-verify & Forward to Approver' : 'Verify & Forward to Approver', async () => { await checkerRun(stepId); },
          ['চেকার মূল পৃষ্ঠা থেকে চারটি ঘর স্বাধীনভাবে লেখেন (মেকারের মান লুকানো), তুলনা করেন, তারপর সিদ্ধান্ত।', 'The Checker keys four fields independently from the source page (the Maker’s value hidden), compares, then decides.']);
      }
      case 'correct': return P('সংশোধন করে আবার পাঠান', 'Correct & Resubmit', async () => {
        // Every field the Checker returned is resolved against the source page: a wrong value is corrected; a value that already
        // matches the page (the Checker mis-keyed it) is kept with the screen's own "Value is correct — keep" — both go back for re-check.
        const open = () => { const d = deed(); return d ? Object.entries(d.reviews || {}).filter(([, r]) => r && r.mark === 'incorrect').map(([p]) => p).filter((p) => { const f = L.fields.VI(d.metadata, p); return f && f.verification !== 'maker_corrected'; }) : []; };
        const fix = [];
        for (const p of open()) {
          const v = gt(p); const f = L.fields.VI(deed().metadata, p); const cur = f && f.state === 'value' ? String(f.value || '') : '';
          if (v != null && cur && norm(cur) === norm(v) && usable(`indexing-rework-keep-${p}`)()) {
            say('চেকারের ফেরত দেওয়া একটি মান উৎস পৃষ্ঠার সাথে মেলে — মান অপরিবর্তিত রাখা হচ্ছে…', 'One returned value already matches the source page — keeping it unchanged…');
            const item = q(`indexing-rework-item-${p}`); if (item) await spot(item, 500);
            await click(`indexing-rework-keep-${p}`);
            await waitFor(() => !open().includes(p), 4000);
          } else if (v != null) fix.push([p, v]);
        }
        for (const [p, v] of fix) {
          say(p === 'parcels.l1.dag' ? 'চেকার যা ফেরত দিয়েছেন শুধু তা সংশোধন: দাগ ৩৪৮…' : 'চেকারের ফেরত দেওয়া ঘর উৎস পৃষ্ঠা থেকে সংশোধন…', p === 'parcels.l1.dag' ? 'Fixing only what the Checker returned: dag 348…' : 'Correcting a returned field from the source page…');
          await put(`indexing-field-${p}-input`, v, { replace: true });
        }
        if (usable('indexing-save')()) { await click('indexing-save'); await tick(700); }
        await clickIf('consistency-fix-dag');
        await tick(400);
        await click('indexing-submit');
        const w = await waitFor(() => stepDone('correct') || (usable('indexing-warn-submit')() ? 'warn' : null), 6000);
        if (w === 'warn') await decide('indexing-warn-submit', 'correct');
      }, ['চেকারের ফেরত দেওয়া প্রতিটি ঘর উৎস পৃষ্ঠা ৩ অনুযায়ী সংশোধন (সঠিক মান অপরিবর্তিত), টেক্সটেও একই সংশোধন, তারপর আবার চেকারের কাছে।', 'Resolves every returned field against source page 3 (a correct value is kept), applies the same fix to the text, then resubmits to the Checker.']);
      case 'approve': return P(s === 'lineage' ? 'অনুমোদন ও আর্কাইভ (সংযোগ নিশ্চিত নয়)' : 'অনুমোদন ও আর্কাইভ', s === 'lineage' ? 'Approve & Archive (link not confirmed)' : 'Approve & Archive', async () => {
        say('চূড়ান্ত চেকলিস্ট যাচাই…', 'Checking the final checklist…');
        for (const k of ['pages', 'metadata', 'checksums', 'noOpenRejections', 'links']) await tickBox(`approval-check-${k}`);
        if (s !== 'lineage') for (const e of document.querySelectorAll('[data-testid^="approval-link-"][type="checkbox"]')) { if (!e.checked && !e.disabled) { await spot(e, 300); e.click(); await tick(150); } }
        else say('পূর্ববর্তী দলিলের সংযোগ ইচ্ছাকৃতভাবে নিশ্চিত করা হচ্ছে না…', 'Deliberately leaving the earlier-deed link unconfirmed…');
        await put('approval-comment', 'যাচাই সম্পন্ন; আইনগত মালিকানার সনদ নয়');
        await tick(500);
        await decide('approval-approve', 'approve');
      }, s === 'lineage' ? ['চেকলিস্ট পূর্ণ, কিন্তু পূর্ববর্তী দলিলের সংযোগ নিশ্চিত করা হয় না — পরে পূর্বসূত্রে ফাঁক দেখাবে।', 'Checklist complete, but the earlier-deed link is not confirmed — the lineage will show the gap.']
        : ['অনুমোদক হিসেবে চেকলিস্ট, পূর্ববর্তী দলিলের সংযোগ ও মন্তব্য — তারপর অনুমোদন ও প্রকাশ।', 'As the Approver: checklist, the earlier-deed link and a comment — then approve and publish.']);
      case 'archive':
      case 'search': {
        const sn = seen();
        if (!sn.search) return P('নমুনা দলিল খুঁজুন', 'Search Sample Deed', () => findRun('search'), ['বাংলায় প্রশ্ন: চরপাড়া মৌজার ৩৪৮ দাগ — ফলাফলে কেন মিলেছে তা দেখায়।', 'A Bangla question: dag 348 of mouza Charpara — the results show why each one matched.']);
        if (!sn.lineage) return P('দলিলের পূর্বসূত্র দেখান', 'Show Deed Lineage', () => findRun('lineage'), ['বায়া দলিলের উল্লেখ থেকে সাজানো দলিলের ধারা — মালিকানা নির্ধারণ নয়।', 'The chain of deeds from previous-deed references — not an ownership determination.']);
        if (!sn.rrp) return P('RRP প্রতিক্রিয়া দেখান', 'Show RRP Response', () => findRun('rrp'), ['মক RRP অনুরোধ — দলিলের তথ্য ও জমির পরিমাণ (লিখিত অনুযায়ী); প্রকৃত সংযোগ নয়।', 'A mock RRP request — deed details and the area as written; not a real connection.']);
        return P('প্রকল্প পর্যবেক্ষণ খুলুন', 'Open Project Monitoring', async () => { say('প্রকল্প পরিচালকের পর্যবেক্ষণ খোলা হচ্ছে…', 'Opening the Project Director’s monitoring…'); await G.openMonitoring(); await tick(600); },
          ['অগ্রগতি, মান ও পর্যায়ভিত্তিক সংখ্যা — শুধু পর্যবেক্ষণ।', 'Progress, quality and per-stage counts — observation only.']);
      }
      case 'dashboard':
        if (!seen().monitor) return P('অফিস অনুযায়ী পর্যবেক্ষণ দেখান', 'Filter Monitoring by Office', async () => {
          say('অফিস ও লট বেছে নেওয়া হচ্ছে…', 'Choosing the office and lot…');
          await fillFixture('dashboard'); await tick(600); markSeen('monitor');
        }, ['অফিস ও লট বেছে নিলে মেট্রিক ও সারি দুটোই বদলায়।', 'Choosing an office and lot changes both the metrics and the rows.']);
        return null;
      default: return null;
    }
  }

  /** No hunting for the next button: once the next screen has settled, its action is brought into view (the task head). */
  /** The visible area between the sticky chrome (header, strip, presentation band) and the bottom action bar. */
  function viewBox() {
    let top = 0;
    for (const e of document.querySelectorAll('.g-gh, .g-stagebar, [data-testid="present-band"], [data-testid="preview-band"]')) {
      const r = e.getBoundingClientRect();
      if (r.height && r.top >= -1 && r.top < 260) top = Math.max(top, r.bottom);
    }
    const bar = document.querySelector('.g-actionbar');
    const bottom = bar && shown(bar) ? Math.min(innerHeight, bar.getBoundingClientRect().top) : innerHeight;
    return { top: top || 0, bottom };
  }
  /** True when the element is fully visible inside the free area (not under the band, not under the action bar). */
  const inView = (e) => {
    const r = e.getBoundingClientRect();
    if (!r.height || r.bottom <= 0 || r.top >= innerHeight) return false;
    // Hit-test the top and bottom of the button: anything sticky drawn over it (band, header, action bar) makes it hidden.
    const x = Math.min(innerWidth - 2, Math.max(2, r.left + Math.min(40, r.width / 2)));
    return [r.top + 3, r.bottom - 3].every((y) => { if (y < 0 || y > innerHeight) return false; const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); });
  };
  async function bringNextIntoView(sameScreen) {
    // Smooth scrolls started by the run and late re-renders can move the button again: check a few times.
    for (let i = 0; i < 3; i++) { await bringOnce(sameScreen, i); await tick(250); const e = q(rs.actionTid || 'present-action'); if (!e || inView(e)) return; }
  }
  async function bringOnce(sameScreen, i) {
    await tick(i ? 500 : sameScreen ? 400 : 700);
    const b = await waitFor(() => { const e = q(rs.actionTid || 'present-action'); return e && shown(e) ? e : null; }, 4000);
    if (!b || inView(b)) return;
    const v = viewBox();
    const r = b.getBoundingClientRect();
    // Same screen: only uncover a button hidden under the band or the action bar (the result stays in view).
    if (sameScreen) { if (r.bottom > v.top - 120 && r.top < v.bottom + 120) window.scrollBy({ top: r.top < v.top ? r.top - v.top - 12 : r.bottom - v.bottom + 12, behavior: 'instant' }); return; }
    const card = b.closest('[data-stage-active]');
    if (card) {
      const c = card.getBoundingClientRect();
      window.scrollBy({ top: c.top - v.top - 8, behavior: 'instant' });
      await tick(60);
      if (inView(b)) return;
    }
    const r2 = b.getBoundingClientRect();
    window.scrollBy({ top: r2.top - v.top - 16, behavior: 'instant' });
  }
  async function runPlan(plan, toast) {
    if (rs.busy || !plan) return;
    rs.busy = true; rs.err = null; rs.msg = null; rs.keepView = false; emit();
    const before = `${location.hash}|${(G.firstOpen ? G.firstOpen(G.stepStatus()) : '')}`;
    try {
      await plan.run();
      rs.msg = null;
      // A new screen or task: bring its action into view. The same screen: keep the result in view (the floating action
      // below stays reachable without scrolling).
      await tick(300);
      if (!rs.keepView) await bringNextIntoView(`${location.hash}|${(G.firstOpen ? G.firstOpen(G.stepStatus()) : '')}` === before);
    } catch (e) {
      rs.err = String(e && e.message || e);
      toast('error', tx(`এই ধাপটি সম্পন্ন করা যায়নি: ${rs.err}`, `This step could not be completed: ${rs.err}`));
    } finally { rs.busy = false; rs.doneAt = Date.now(); emit(); }
  }

  // ------------------------------------------------------------------ the contextual action (replaces the Demo Assist bar)
  function PresentBar({ stepId }) {
    useRs();
    const toast = L.ui.useToast();
    const [, force] = R.useState(0);
    R.useEffect(() => { const t = setInterval(() => force((n) => n + 1), 700); return () => clearInterval(t); }, []);
    const plan = planFor(stepId);
    const finished = !plan && stepId === 'dashboard';
    const btnRef = R.useRef(null);
    const [off, setOff] = R.useState(false);
    // The floating copy appears whenever the main button is not fully visible between the sticky chrome and the action bar.
    R.useEffect(() => {
      const check = () => {
        const el = btnRef.current;
        if (!el || !shown(el)) { setOff(false); return; }
        // Just after a press, late re-renders can slide the next button partly under the band or the action bar: nudge it back.
        if (!rs.busy && !rs.keepView && Date.now() - (rs.doneAt || 0) < 3000 && !inView(el)) {
          const r = el.getBoundingClientRect(); const v = viewBox();
          if (r.top < v.top && r.bottom > v.top - 60) window.scrollBy({ top: r.top - v.top - 12, behavior: 'instant' });
          else if (r.bottom > v.bottom && r.top < v.bottom + 60) window.scrollBy({ top: r.bottom - v.bottom + 12, behavior: 'instant' });
        }
        setOff(!inView(el));
      };
      check();
      addEventListener('scroll', check, { passive: true });
      addEventListener('resize', check);
      const t = setInterval(check, 300);
      return () => { removeEventListener('scroll', check); removeEventListener('resize', check); clearInterval(t); };
    }, [plan && plan.label[1]]);
    return h('div', { className: cx('g-present', rs.busy && 'is-busy'), role: 'group', 'aria-label': tx('সহায়ক উপস্থাপনা', 'Assisted Presentation'), 'data-testid': 'present-bar' },
      plan ? h('button', { type: 'button', ref: btnRef, className: 'g-btn g-btn-primary g-present-btn', disabled: rs.busy, 'aria-busy': rs.busy || undefined, 'data-testid': 'present-action', onClick: () => runPlan(plan, toast) },
        rs.busy ? h('span', { className: 'g-spin', 'aria-hidden': true }) : h(Icon, { name: 'play', size: 17 }), tx(plan.label[0], plan.label[1])) : null,
      // The same action, pinned at the bottom while the main button is scrolled out of view (or the run status while busy).
      plan && off ? h('div', { className: 'g-present-float', role: 'group', 'aria-label': tx('পরবর্তী উপস্থাপনা কাজ', 'Next presentation action'), 'data-testid': 'present-float' },
        rs.busy ? h('span', { className: 'g-present-float-msg', 'aria-live': 'polite' }, h('span', { className: 'g-spin', 'aria-hidden': true }), rs.msg ? tx(rs.msg[0], rs.msg[1]) : tx('চলছে…', 'Working…'))
          : h('button', { type: 'button', className: 'g-btn g-btn-primary g-present-btn', 'data-testid': 'present-float-action', onClick: () => runPlan(plan, toast) }, h(Icon, { name: 'play', size: 17 }), tx(plan.label[0], plan.label[1]))) : null,
      h('span', { className: 'g-present-note', 'aria-live': 'polite', 'data-testid': 'present-note' },
        rs.busy && rs.msg ? tx(rs.msg[0], rs.msg[1])
          : finished ? tx('উপস্থাপনা সম্পন্ন — প্রকাশিত রেকর্ড সার্চ, পূর্বসূত্র ও পর্যবেক্ষণে দেখা যাচ্ছে। উপরের বার থেকে আবার শুরু বা বের হন।', 'Presentation complete — the published record shows in search, lineage and monitoring. Restart or exit from the bar above.')
            : plan && plan.note ? tx(plan.note[0], plan.note[1]) : tx('অন্য ভূমিকার কাজের অপেক্ষায়।', 'Waiting for another role’s task.')),
      plan && !rs.busy ? h('span', { className: 'g-present-edit' }, tx('যেকোনো মান আগে নিজে বদলাতে পারেন — বোতাম আপনার লেখা রাখে।', 'You can change any value first — the button keeps your entries.')) : null);
  }

  // ------------------------------------------------------------------ the session band (scenario, restart, exit)
  function PresentBand() {
    useRs();
    const [busy, setBusy] = R.useState(false);
    const cur = SCEN.find((x) => x.id === scen()) || SCEN[0];
    const go = (fn) => async () => { if (busy || rs.busy) return; setBusy(true); try { await fn(); } finally { setBusy(false); } };
    const restartAs = (id) => { const sc = SCEN.find((x) => x.id === id) || SCEN[0]; return G.startPresentation(sc.id, Math.max(0, stepIdx(sc.start))); };
    const [noAction, setNoAction] = R.useState(false);
    R.useEffect(() => { document.body.setAttribute('data-presenting', '1'); return () => document.body.removeAttribute('data-presenting'); }, []);
    R.useEffect(() => { const t = setInterval(() => setNoAction(!rs.busy && !document.querySelector('[data-testid="present-bar"]')), 600); return () => clearInterval(t); }, []);
    const done = (() => { try { return G.stepStatus().every(Boolean); } catch (e) { return false; } })();
    return h('div', { className: 'g-prevband g-presentband', role: 'region', 'aria-label': tx('সহায়ক উপস্থাপনা', 'Assisted Presentation'), 'data-testid': 'present-band' },
      h(Icon, { name: 'play', size: 18 }),
      h('span', { className: 'g-grow' },
        h('b', null, tx('সহায়ক উপস্থাপনা · কাল্পনিক সেশন', 'Assisted Presentation · fictional session')), ' ',
        h('span', { className: 'g-presentband-sub' }, tx('আলাদা কপিতে চলে — নির্দেশিত ডেমো ও ভূমিকার কর্মক্ষেত্র অপরিবর্তিত।', 'Runs in a separate copy — the guided demo and role workspaces are untouched.'))),
      h('label', { className: 'g-present-scn', title: tx(cur.d[0], cur.d[1]) },
        h('span', null, tx('দৃশ্যপট', 'Scenario')),
        h('select', { value: cur.id, disabled: busy || rs.busy, 'data-testid': 'present-scenario', onChange: (e) => { const v = e.target.value; void go(() => restartAs(v))(); } },
          SCEN.map((x) => h('option', { key: x.id, value: x.id }, tx(x.t[0], x.t[1]))))),
      // After browser Back (or any detour) the current task may be off this screen: one click brings it back.
      noAction && !done ? h(Btn, { size: 'sm', kind: 'primary', icon: 'arrowR', disabled: busy || rs.busy, 'data-testid': 'present-resume', onClick: go(() => G.openStep(G.firstOpen(G.stepStatus()))) }, tx('বর্তমান ধাপে যান', 'Go to current step')) : null,
      h(Btn, { size: 'sm', icon: 'reset', disabled: busy || rs.busy, 'data-testid': 'present-restart', onClick: go(() => restartAs(cur.id)) }, tx('আবার শুরু', 'Restart presentation')),
      h(Btn, { size: 'sm', icon: 'x', disabled: busy || rs.busy, 'data-testid': 'present-exit', onClick: go(() => G.exitPresentation()) }, tx('বের হন', 'Exit presentation')));
  }

  // ------------------------------------------------------------------ guided demo: the same one-click step, offered in the Demo Assist bar
  // It is an explicit choice, labelled with what it will do (including the decision it presses). In the Checker step a hand-typed
  // independent entry that does not match the source page is replaced by the page value (the Maker's value is never used).
  function QuickStep({ stepId }) {
    useRs();
    const toast = L.ui.useToast();
    const [, force] = R.useState(0);
    R.useEffect(() => { const t = setInterval(() => force((n) => n + 1), 700); return () => clearInterval(t); }, []);
    const btnRef = R.useRef(null);
    const [off, setOff] = R.useState(false);
    R.useEffect(() => {
      const check = () => { const el = btnRef.current; setOff(!!el && shown(el) && !inView(el)); };
      check(); addEventListener('scroll', check, { passive: true }); addEventListener('resize', check);
      const t = setInterval(check, 400);
      return () => { removeEventListener('scroll', check); removeEventListener('resize', check); clearInterval(t); };
    }, []);
    if (presenting()) return null;
    try { if (G.stepStatus().every((x) => !x)) for (const k of Object.keys(localSeen)) delete localSeen[k]; } catch (e) { /* ignore */ }
    const plan = planFor(stepId);
    if (!plan) return null;
    const run = async () => {
      rs.replaceDE = true; rs.actionTid = 'assist-do';
      try {
        await runPlan(plan, toast);
        // Where the result was kept in view, still uncover the Demo Assist bar if it ended just under the sticky strip.
        await tick(300);
        const e = q('assist-do');
        if (e && !inView(e)) { const r = e.getBoundingClientRect(); const v = viewBox(); if (r.top < v.top && r.bottom > v.top - 120) window.scrollBy({ top: r.top - v.top - 8, behavior: 'instant' }); }
      } finally { rs.replaceDE = false; rs.actionTid = null; }
    };
    const label = h(R.Fragment, null, tx('এক ক্লিকে: ', 'One click: '), h('b', null, tx(plan.label[0], plan.label[1])));
    return h(R.Fragment, null,
      h('button', { type: 'button', ref: btnRef, className: 'g-assist-btn g-assist-do', disabled: rs.busy, 'aria-busy': rs.busy || undefined,
        title: plan.note ? tx(plan.note[0], plan.note[1]) : '', 'data-testid': 'assist-do', onClick: run },
        rs.busy ? h('span', { className: 'g-spin', 'aria-hidden': true }) : h(Icon, { name: 'play', size: 15 }),
        rs.busy && rs.msg ? tx(rs.msg[0], rs.msg[1]) : label),
      // Whenever the Demo Assist bar is scrolled away, the one-click step floats at the bottom left.
      off ? h('div', { className: 'g-present-float', role: 'group', 'aria-label': tx('পরবর্তী এক-ক্লিক ধাপ', 'Next one-click step'), 'data-testid': 'assist-do-float' },
        rs.busy ? h('span', { className: 'g-present-float-msg', 'aria-live': 'polite' }, h('span', { className: 'g-spin', 'aria-hidden': true }), rs.msg ? tx(rs.msg[0], rs.msg[1]) : tx('চলছে…', 'Working…'))
          : h('button', { type: 'button', className: 'g-btn g-btn-primary g-present-btn', 'data-testid': 'assist-do-float-action', onClick: run }, h(Icon, { name: 'play', size: 17 }), label)) : null);
  }

  Object.assign(G, { PresentBar, PresentBand, QuickStep, PRESENT_SCENARIOS: SCEN, presentPlanFor: planFor });
})();
