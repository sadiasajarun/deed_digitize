/*
 * LRMAP guided layer — Demo Assist (ডেমো সহায়তা).
 *
 * A small, optional helper next to the active task title in guided mode. It never completes work by itself:
 *  - Fill sample: fills the current task's EMPTY editable fields from a deterministic fictional fixture, through the same
 *    DOM input/change/click events a person produces, so the screen's own handlers run. Values are marked as assisted,
 *    stay editable and can be undone before submission. Decisions (submit, authorize, clear, return, approve, confirm)
 *    are never pressed.
 *  - Walk me through: an anchored, non-blocking hint on the next outstanding field or decision. It advances when the
 *    field becomes valid; Fill this / Continue / Skip hint / Close. The on/off preference is remembered.
 *  - Skip scene: hides optional explanation panels on this screen, or opens a prepared sample at a later point through
 *    the single isolated preview mechanism (core.js previewStep / exitPreview). The live journey is saved and restored
 *    exactly; nothing skipped is marked as done on the live record.
 *
 * Task fixtures are registered with G.registerAssist(stepId, { steps, optional }) — see assist-fixtures.js.
 * A step: { tid, kind: 'text'|'select'|'choice'|'check'|'click'|'decision', value, group, hint: [bn, en],
 *           fill (default true except 'decision'), when(), done(el), doneWhen(), allowAction, wait }.
 */
(function () {
  'use strict';
  const G = window.LRMAP && window.LRMAP.guided;
  if (!G) return;
  const { h, R, L, Icon, tx, toBn, cx, Btn } = G;
  const repo = L.repo;

  const DEFS = {};
  G.registerAssist = (id, def) => { DEFS[id] = def; };
  G.assistDefs = DEFS;

  // ------------------------------------------------------------------ DOM helpers
  const sel = (t) => (/^[[#.]/.test(t) ? t : `[data-testid="${t}"]`);
  const cardRoot = () => document.querySelector('[data-stage-active]') || document;
  const find = (s) => (s.tid ? cardRoot().querySelector(sel(s.tid)) || document.querySelector(sel(s.tid)) : null);
  const shown = (e) => !!e && e.getClientRects().length > 0;
  const val = (s) => { const v = typeof s.value === 'function' ? s.value() : s.value; return Array.isArray(v) ? tx(v[0], v[1]) : v; };
  const pressed = (e) => !!e && (e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true' || e.getAttribute('aria-selected') === 'true'
    || (e.type === 'radio' || e.type === 'checkbox' ? e.checked : false)
    || /(^|\s)(on|is-on|active|is-active|sel|selected|is-selected|is-sel)(\s|$)/.test(e.className || ''));
  const isText = (e) => e && (e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'file', 'range'].includes(e.type)));
  // Business decisions are never pressed by the assistant, whatever a fixture says.
  const DECISION_RX = /(submit|authori[sz]e|approve|clear|reject|confirm|send|release|return-|resubmit|publish|apply|decision)/i;
  const kindOf = (s) => s.kind || 'text';
  const fillable = (s) => kindOf(s) !== 'decision' && s.fill !== false && (!DECISION_RX.test(s.tid || '') || s.allowAction === true);
  const applies = (s) => { try { return !s.when || !!s.when(); } catch (e) { return false; } };

  function isDone(s, e) {
    try {
      if (s.done) return !!s.done(e);
      if (s.doneWhen) return !!s.doneWhen();
    } catch (err) { return false; }
    const k = kindOf(s);
    if (!e) return k !== 'decision';
    if (k === 'text') return String(e.value || '').trim() !== '';
    if (k === 'select') return e.dataset.lrTouched === '1' || (s.value != null && e.value === String(val(s)));
    if (k === 'choice' || k === 'check') {
      if (s.group) return [...cardRoot().querySelectorAll(s.group)].some(pressed);
      return pressed(e);
    }
    if (k === 'click') return false;
    return false; // decision: outstanding until the screen moves on
  }
  // A person's own change marks a select as touched (so a deliberate different choice is respected).
  document.addEventListener('change', (ev) => { const e = ev.target; if (e && e.tagName === 'SELECT' && ev.isTrusted) e.dataset.lrTouched = '1'; }, true);

  function setNative(e, v) {
    const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(e, v);
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const tick = (ms) => new Promise((r) => setTimeout(r, ms));
  async function fillOne(s, e) {
    const k = kindOf(s);
    if (k === 'text' || (k === 'select' && e.tagName === 'SELECT')) {
      const prev = e.value;
      setNative(e, String(val(s) ?? ''));
      if (k === 'select') e.dataset.lrTouched = '1';
      e.setAttribute('data-assisted', '1');
      return { tid: s.tid, prev };
    }
    e.click();
    e.setAttribute('data-assisted', '1');
    return null;
  }
  /** Fills empty fields (or, with replace, also overwrites differing ones). Returns what changed. */
  async function fillTask(def, { replace = false, only = null } = {}) {
    const filled = []; const undo = []; const clicked = new Set();
    for (let pass = 0; pass < 5; pass++) {
      let moved = false;
      for (const s of def.steps) {
        if (only && s !== only) continue;
        if (!fillable(s) || !applies(s) || clicked.has(s)) continue;
        const e = find(s);
        if (!e || e.disabled || !shown(e)) continue;
        const done = isDone(s, e);
        const differs = replace && isText(e) && String(e.value || '').trim() !== String(val(s) ?? '').trim();
        if (done && !differs) continue;
        const u = await fillOne(s, e);
        if (u) undo.push(u);
        if (kindOf(s) !== 'text' && kindOf(s) !== 'select') clicked.add(s);
        filled.push(s);
        moved = true;
        await tick(s.wait || 90);
      }
      if (!moved || only) break;
    }
    return { filled, undo };
  }
  function counts(def) {
    let done = 0; let left = 0; let kept = 0; let decision = null;
    for (const s of def.steps) {
      if (!applies(s)) continue;
      const e = find(s);
      if (kindOf(s) === 'decision') { if (!decision && e && shown(e)) decision = s; continue; }
      if (s.fill === false) continue;
      if (!e) continue;
      if (isDone(s, e)) { done++; if (isText(e) && s.value != null && !e.hasAttribute('data-assisted') && String(e.value).trim() !== String(val(s) ?? '').trim()) kept++; } else left++;
    }
    return { done, left, kept, decision };
  }

  // ------------------------------------------------------------------ shared assist state (survives re-renders)
  const WALK_KEY = 'lrmap-assist-walk';
  const st = { walk: (() => { try { return localStorage.getItem(WALK_KEY) === '1'; } catch (e) { return false; } })(), skipped: {}, hidden: {}, undo: {}, closedFor: null };
  const subs = new Set();
  const emit = () => subs.forEach((fn) => fn({ ...st }));
  function setWalk(on) { st.walk = on; try { localStorage.setItem(WALK_KEY, on ? '1' : '0'); } catch (e) { /* storage unavailable */ } emit(); }
  function useAssistState() {
    const [, set] = R.useState(0);
    R.useEffect(() => { const fn = () => set((n) => n + 1); subs.add(fn); return () => { subs.delete(fn); }; }, []);
    return st;
  }
  // Optional explanation panels hidden by "Skip scene" stay hidden while the task is open (no business status changes).
  function applyHidden(stepId, def) {
    const on = !!st.hidden[stepId];
    for (const q of def.optional || []) document.querySelectorAll(q).forEach((e) => { if (on) e.setAttribute('data-assist-hidden', '1'); else e.removeAttribute('data-assist-hidden'); });
  }

  function currentWalkStep(stepId, def) {
    const skipped = st.skipped[stepId] || new Set();
    for (let i = 0; i < def.steps.length; i++) {
      const s = def.steps[i];
      if (skipped.has(i) || !applies(s)) continue;
      const e = find(s);
      if (!e || !shown(e)) continue;
      if (kindOf(s) !== 'decision' && isDone(s, e)) continue;
      return { s, e, i };
    }
    return null;
  }
  const bringIntoView = (e) => { const r = e.getBoundingClientRect(); if (r.top < 110 || r.bottom > innerHeight - 90) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); };

  // ------------------------------------------------------------------ the walkthrough callout (anchored, non-blocking)
  function Coach({ stepId, def, onFillThis }) {
    useAssistState();
    const [, force] = R.useState(0);
    const [pos, setPos] = R.useState(null);
    const curRef = R.useRef(null);
    const boxRef = R.useRef(null);
    const cur = st.walk && st.closedFor !== stepId ? currentWalkStep(stepId, def) : null;
    R.useEffect(() => {
      // Re-evaluate on user input and keep the callout attached while panels scroll.
      const t = setInterval(() => force((n) => n + 1), 300);
      return () => clearInterval(t);
    }, []);
    R.useLayoutEffect(() => {
      const prev = curRef.current;
      if (prev && (!cur || prev !== cur.e)) prev.removeAttribute('data-coach');
      curRef.current = cur ? cur.e : null;
      if (!cur) { if (pos) setPos(null); return; }
      cur.e.setAttribute('data-coach', '1');
      const r = cur.e.getBoundingClientRect();
      const W = Math.min(340, innerWidth - 24);
      // PB-02: place from the callout's measured height and keep it inside the viewport (never off-screen).
      const H = (boxRef.current && boxRef.current.offsetHeight) || 190;
      const fitsBelow = r.bottom + 10 + H <= innerHeight - 8;
      const fitsAbove = r.top - 10 - H >= 8;
      const below = fitsBelow || !fitsAbove;
      const top = fitsBelow ? r.bottom + 10 : fitsAbove ? r.top - 10 : Math.max(8, Math.min(innerHeight - H - 8, r.bottom + 10));
      const left = Math.max(12, Math.min(r.left, innerWidth - W - 12));
      const next = { top: Math.round(top), left: Math.round(left), w: W, below, offscreen: r.bottom < 0 || r.top > innerHeight };
      if (!pos || pos.top !== next.top || pos.left !== next.left || pos.below !== next.below || pos.offscreen !== next.offscreen) setPos(next);
    });
    R.useEffect(() => () => { if (curRef.current) curRef.current.removeAttribute('data-coach'); }, []);
    // DU-12: Esc closes the callout for this task (Walk stays on for the next task).
    const open = !!(cur && pos);
    R.useEffect(() => {
      if (!open) return undefined;
      const k = (e) => { if (e.key === 'Escape' && !document.querySelector('[role="menu"], .g-menu, [data-testid="audit-drawer"]')) { st.closedFor = stepId; emit(); } };
      window.addEventListener('keydown', k);
      return () => window.removeEventListener('keydown', k);
    }, [open, stepId]);
    if (!cur || !pos) return null;
    const { s, i } = cur;
    const total = def.steps.filter((x) => applies(x)).length;
    const isDecision = kindOf(s) === 'decision';
    const skip = () => { const set = st.skipped[stepId] || new Set(); set.add(i); st.skipped[stepId] = set; emit(); setTimeout(() => { const n = currentWalkStep(stepId, def); if (n) bringIntoView(n.e); }, 30); };
    return h('div', {
      className: cx('g-coach', pos.below ? 'is-below' : 'is-above', pos.offscreen && 'is-off'), role: 'dialog', 'aria-modal': 'false',
      'aria-label': tx('ধাপে ধাপে সহায়তা', 'Step-by-step help'), 'data-testid': 'assist-coach', ref: boxRef,
      style: { top: pos.top, left: pos.left, width: pos.w, transform: pos.below ? 'none' : 'translateY(-100%)' },
    },
      h('div', { className: 'g-coach-h' },
        h('span', { className: 'g-coach-n' }, tx(`ধাপ ${toBn(Math.min(i + 1, total))}/${toBn(total)}`, `Step ${Math.min(i + 1, total)}/${total}`)),
        isDecision ? h('span', { className: 'g-coach-tag' }, tx('আপনার সিদ্ধান্ত', 'Your decision')) : null,
        h('span', { className: 'g-sp' }),
        h('button', { type: 'button', className: 'g-iconbtn', 'aria-label': tx('বন্ধ', 'Close'), 'data-testid': 'assist-coach-close', onClick: () => setWalk(false) }, h(Icon, { name: 'x', size: 14 }))),
      h('p', { className: 'g-coach-t', 'data-testid': 'assist-coach-text' }, s.hint ? tx(s.hint[0], s.hint[1]) : ''),
      pos.offscreen ? h('button', { type: 'button', className: 'g-linkbtn', 'data-testid': 'assist-coach-show', onClick: () => bringIntoView(cur.e) }, tx('ঘরটি দেখান', 'Show the field')) : null,
      h('div', { className: 'g-coach-a' },
        fillable(s) && !isDecision ? h(Btn, { size: 'sm', kind: 'primary', 'data-testid': 'assist-coach-fill', onClick: async () => { await onFillThis(s); } }, tx('এটি পূরণ করুন', 'Fill this')) : null,
        h(Btn, { size: 'sm', 'data-testid': 'assist-coach-continue', onClick: skip }, tx('চালিয়ে যান', 'Continue')),
        h(Btn, { size: 'sm', 'data-testid': 'assist-coach-skip', onClick: () => { st.closedFor = stepId; emit(); } }, tx('সহায়তা বাদ দিন', 'Skip hint'))));
  }

  // ------------------------------------------------------------------ the Demo Assist bar
  function SkipMenu({ stepId, onClose }) {
    const jump = G.useJump();
    const def = DEFS[stepId] || { steps: [] };
    const idx = G.STEPS.findIndex((x) => x.id === stepId);
    const cur = G.stageOfStep ? G.stageOfStep(stepId) : null;
    const later = (G.STAGE6 || []).filter((sg) => cur && sg.n > cur.n);
    const next = idx >= 0 && idx < G.STEPS.length - 1 ? G.STEPS[idx + 1] : null;
    const [busy, setBusy] = R.useState(false);
    const ref = R.useRef(null);
    R.useEffect(() => {
      // DU-11: Esc closes the menu and returns focus to the button that opened it.
      const k = (e) => { if (e.key === 'Escape') { onClose(); const b = document.querySelector('[data-testid="assist-skip"]'); if (b) b.focus(); } };
      const c = (e) => { if (ref.current && !ref.current.contains(e.target) && !e.target.closest('[data-testid="assist-skip"]')) onClose(); };
      window.addEventListener('keydown', k); document.addEventListener('mousedown', c);
      requestAnimationFrame(() => ref.current?.querySelector('button')?.focus());
      return () => { window.removeEventListener('keydown', k); document.removeEventListener('mousedown', c); };
    }, []);
    const go = (fn) => async () => { if (busy) return; setBusy(true); try { onClose(); await fn(); } finally { setBusy(false); } };
    const hasOptional = (def.optional || []).some((q) => document.querySelector(q));
    return h('div', { className: 'g-assist-menu', role: 'menu', ref, 'data-testid': 'assist-skip-menu' },
      hasOptional ? h('button', { type: 'button', role: 'menuitem', 'data-testid': 'assist-skip-explain', onClick: () => { st.hidden[stepId] = !st.hidden[stepId]; applyHidden(stepId, def); emit(); onClose(); } },
        h(Icon, { name: 'eye', size: 15 }), st.hidden[stepId] ? tx('ব্যাখ্যা ও অনুশীলন আবার দেখান', 'Show explanations and practice again') : tx('এই পর্দার ব্যাখ্যা ও অনুশীলন লুকান', 'Hide explanations and practice on this screen')) : null,
      next ? h('button', { type: 'button', role: 'menuitem', disabled: busy, 'data-testid': 'assist-skip-task', onClick: go(() => jump(idx + 1, { preview: true })) },
        h(Icon, { name: 'arrowR', size: 15 }), h('span', null, tx('এই কাজটি বাদ দিয়ে প্রস্তুত নমুনায় পরের কাজ খুলুন', 'Skip this task — open the next task in a prepared sample'), h('small', null, tx(`পরবর্তী: ${next.action[0]}`, `Next: ${next.action[1]}`)))) : null,
      later.length ? h('div', { className: 'g-assist-menu-h' }, tx('প্রস্তুত নমুনায় সরাসরি যান', 'Jump to a prepared sample')) : null,
      later.map((sg) => {
        const k = G.STEPS.findIndex((x) => x.id === sg.steps[0]);
        return h('button', { key: sg.id, type: 'button', role: 'menuitem', disabled: busy, 'data-testid': `assist-skip-stage-${sg.id}`, onClick: go(() => jump(k, { preview: true })) },
          h('span', { className: 'g-assist-n' }, toBn(sg.n)), tx(sg.bn, sg.en));
      }),
      h('div', { className: 'g-assist-menu-foot' }, tx('প্রস্তুত নমুনা আলাদা কপিতে চলে; আপনার যাত্রা সংরক্ষিত থাকে ও “আমার যাত্রায় ফিরুন” দিয়ে হুবহু ফেরে।', 'A prepared sample runs in a separate copy; your journey is saved and “Return to my journey” restores it exactly.')),
      G.inPreview() ? h('button', { type: 'button', role: 'menuitem', disabled: busy, 'data-testid': 'assist-skip-return', onClick: go(() => G.exitPreview()) }, h(Icon, { name: 'arrowL', size: 15 }), tx('আমার যাত্রায় ফিরুন', 'Return to my journey')) : null);
  }

  function AssistBar({ stepId }) {
    useAssistState();
    const toast = L.ui.useToast();
    const def = DEFS[stepId];
    const [menu, setMenu] = R.useState(false);
    const [busy, setBusy] = R.useState(false);
    const [, force] = R.useState(0);
    R.useEffect(() => { const t = setInterval(() => force((n) => n + 1), 600); return () => clearInterval(t); }, []);
    R.useEffect(() => { if (def) applyHidden(stepId, def); });
    if (!repo.t0().active) return null;
    // Assisted Presentation: one contextual action replaces Fill / Walk / Skip on every screen (present.js).
    if (G.isPresenting && G.isPresenting() && G.PresentBar) return h(G.PresentBar, { stepId });
    const c = def ? counts(def) : { done: 0, left: 0, kept: 0, decision: null };
    const undo = st.undo[stepId] || [];
    const canFill = !!def && c.left > 0;
    const doFill = async (opts) => {
      if (busy || !def) return;
      setBusy(true);
      try {
        const r = await fillTask(def, opts || {});
        if (r.undo.length) st.undo[stepId] = [...(st.undo[stepId] || []), ...r.undo];
        emit();
        const after = counts(def);
        if (!r.filled.length) toast('info', tx('পূরণ করার মতো খালি ঘর নেই — আপনার লেখা অপরিবর্তিত।', 'No empty field to fill — your entries are unchanged.'));
        else toast('success', tx(`নমুনা তথ্য বসানো হয়েছে: ${toBn(r.filled.length)}টি${after.decision ? ' — এখন সিদ্ধান্তটি আপনার' : ''}`, `Sample values filled: ${r.filled.length}${after.decision ? ' — the decision is yours' : ''}`));
        const n = currentWalkStep(stepId, def);
        if (n) bringIntoView(n.e);
      } finally { setBusy(false); }
    };
    const doUndo = () => {
      for (const u of [...undo].reverse()) { const e = document.querySelector(sel(u.tid)); if (e && isText(e) || (e && e.tagName === 'SELECT')) { setNative(e, u.prev ?? ''); e.removeAttribute('data-assisted'); } }
      st.undo[stepId] = []; emit();
      toast('info', tx('নমুনা তথ্য সরানো হয়েছে', 'Sample values removed'));
    };
    return h('div', { className: 'g-assist', role: 'group', 'aria-label': tx('ডেমো সহায়তা', 'Demo Assist'), 'data-testid': 'assist-bar' },
      h('span', { className: 'g-assist-lbl' }, h(Icon, { name: 'info', size: 14 }), tx('ডেমো সহায়তা', 'Demo Assist')),
      def ? h('button', { type: 'button', className: 'g-assist-btn', disabled: busy || !canFill, 'aria-busy': busy || undefined, title: canFill ? '' : tx('খালি ঘর নেই', 'Nothing left to fill'), 'data-testid': 'assist-fill', onClick: () => doFill() },
        busy ? h('span', { className: 'g-spin', 'aria-hidden': true }) : h(Icon, { name: 'edit', size: 15 }), tx('নমুনা পূরণ', 'Fill sample')) : null,
      def ? h('button', { type: 'button', className: cx('g-assist-btn', st.walk && 'is-on'), 'aria-pressed': st.walk, 'data-testid': 'assist-walk',
        onClick: () => { const on = !st.walk; if (on) { st.closedFor = null; st.skipped[stepId] = new Set(); } setWalk(on); if (on) setTimeout(() => { const n = currentWalkStep(stepId, def); if (n) bringIntoView(n.e); }, 40); } },
        h(Icon, { name: 'play', size: 15 }), tx('ধাপে ধাপে দেখান', 'Walk me through')) : null,
      h('div', { className: 'g-assist-skipwrap' },
        h('button', { type: 'button', className: 'g-assist-btn', 'aria-expanded': menu, 'aria-haspopup': 'menu', 'data-testid': 'assist-skip', onClick: () => setMenu((v) => !v) },
          h(Icon, { name: 'arrowR', size: 15 }), tx('এই অংশ বাদ দিন', 'Skip scene'), ' ▾'),
        menu ? h(SkipMenu, { stepId, onClose: () => setMenu(false) }) : null),
      // One explicit click that does this screen's work and presses its decision (the Assisted Presentation step, present.js).
      G.QuickStep ? h(G.QuickStep, { stepId }) : null,
      def && (c.done || c.left) ? h('span', { className: 'g-assist-count', 'aria-live': 'polite', 'data-testid': 'assist-count' },
        tx(`${toBn(c.done)} পূরণ · ${toBn(c.left)} বাকি`, `${c.done} filled · ${c.left} left`),
        c.kept ? tx(` · আপনার ${toBn(c.kept)}টি লেখা রাখা`, ` · ${c.kept} of your entries kept`) : null) : null,
      c.kept && def ? h('button', { type: 'button', className: 'g-linkbtn', 'data-testid': 'assist-replace', onClick: () => doFill({ replace: true }) }, tx('নমুনা দিয়ে বদলান', 'Replace with sample')) : null,
      undo.length ? h('button', { type: 'button', className: 'g-linkbtn', 'data-testid': 'assist-undo', onClick: doUndo }, tx('পূরণ ফেরত নিন', 'Undo fill')) : null,
      def ? h(Coach, { stepId, def, onFillThis: (s) => fillTask(def, { only: s }).then((r) => { if (r.undo.length) st.undo[stepId] = [...(st.undo[stepId] || []), ...r.undo]; emit(); }) }) : null);
  }

  // ------------------------------------------------------------------ draft keeper (refresh / role switch / Back)
  // Unsubmitted values on the guided task screens are kept per task in sessionStorage (keyed by data-testid) and put back
  // once when the task card mounts again. Bundle Maker/Checker/Approver screens keep their own drafts and are skipped.
  // A task's draft is dropped as soon as that task is done.
  const DRAFT_KEY = 'lrmap-guided-drafts';
  const OWN_DRAFTS = new Set(['organize', 'check', 'correct', 'recheck', 'approve']);
  // A-01: a prepared sample keeps its drafts under its own key, dropped when the sample ends, so sample entries never reach the live journey.
  const SAMPLE_DRAFT_KEY = 'lrmap-guided-drafts-sample';
  const inSample = () => { try { return !!(G.inPreview && G.inPreview()); } catch (e) { return false; } };
  const draftKey = () => (inSample() ? SAMPLE_DRAFT_KEY : DRAFT_KEY);
  const readDrafts = () => { try { return JSON.parse(sessionStorage.getItem(draftKey()) || '{}'); } catch (e) { return {}; } };
  const writeDrafts = (d) => { try { sessionStorage.setItem(draftKey(), JSON.stringify(d)); } catch (e) { /* storage unavailable */ } };
  let restoring = false;
  function saveDraft(ev) {
    if (restoring) return;
    const el = ev.target;
    if (!el || !el.closest || !el.dataset || !el.dataset.testid) return;
    const card = el.closest('[data-stage-active]');
    if (!card) return;
    const step = card.getAttribute('data-stage-active');
    if (OWN_DRAFTS.has(step) || el.type === 'file' || el.type === 'button' || el.type === 'submit') return;
    if (!(el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) return;
    const d = readDrafts();
    const t = d[step] || {};
    if (el.type === 'radio') { if (el.checked) t[`radio:${el.name || el.dataset.testid}`] = { tid: el.dataset.testid, k: 'radio' }; } else if (el.type === 'checkbox') t[el.dataset.testid] = { tid: el.dataset.testid, k: 'check', v: el.checked }; else t[el.dataset.testid] = { tid: el.dataset.testid, k: 'value', v: el.value };
    d[step] = t;
    writeDrafts(d);
  }
  document.addEventListener('input', saveDraft, true);
  document.addEventListener('change', saveDraft, true);
  const restoredCards = new WeakSet();
  let lastSample = null;
  setInterval(() => {
    const sample = inSample();
    if (sample !== lastSample) {
      // Entering or leaving a sample: drop any sample drafts and let the cards be restored from the store now in use.
      try { sessionStorage.removeItem(SAMPLE_DRAFT_KEY); } catch (e) { /* storage unavailable */ }
      if (lastSample !== null) document.querySelectorAll('[data-stage-active]').forEach((c) => restoredCards.delete(c));
      lastSample = sample;
    }
    let d = readDrafts();
    // Drop drafts of finished tasks.
    let st0;
    try { st0 = G.stepStatus(); } catch (e) { st0 = null; }
    if (st0) {
      let changed = false;
      for (const k of Object.keys(d)) { const i = G.STEPS.findIndex((x) => x.id === k); if (i >= 0 && st0[i]) { delete d[k]; changed = true; } }
      if (changed) writeDrafts(d);
    }
    const card = document.querySelector('[data-stage-active]');
    if (!card || restoredCards.has(card)) return;
    restoredCards.add(card);
    const step = card.getAttribute('data-stage-active');
    const t = d[step];
    if (!t || OWN_DRAFTS.has(step)) return;
    restoring = true;
    try {
      for (const e of Object.values(t)) {
        const el = card.querySelector(`[data-testid="${e.tid}"]`);
        if (!el || el.disabled || el.readOnly) continue;
        if (e.k === 'radio') { if (!el.checked) el.click(); } else if (e.k === 'check') { if (el.checked !== !!e.v) el.click(); } else if (el.value !== e.v) setNative(el, e.v);
      }
    } finally { restoring = false; }
  }, 400);

  G.AssistBar = AssistBar;
  G.assist = { fillTask, counts, isDone, find, DEFS };
})();
