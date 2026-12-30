/*
 * LRMAP guided workflow layer — the six working stages.
 *
 *   #/w/stage/register-assign             1  Register & assign        (Record Keeper → Site Coordinator)
 *   #/w/stage/scan-organize               2  Scan & organize          (Scanning Operator)
 *   #/w/stage/return-read/:deedId         3  Return book & read text  (Site Coordinator → Record Keeper; Scanning Operator)
 *   #/w/stage/review-index/:deedId        4  Review & index           (Maker)
 *   #/w/stage/verify-approve/:deedId      5  Verify & approve         (Checker → [Maker rework] → Checker → Approver)
 *   #/w/stage/find-use/:deedId            6  Find & use the record    (Search officer)
 *   #/w/dashboard                         Project Monitoring (observer; not a stage)
 *
 * A stage is one persistent workspace. Completed tasks fold into receipts, the active task opens in place and later
 * tasks are one line. The existing task screens are composed unchanged (their routes are called directly); the old
 * task routes redirect here, so there is one working surface in guided and role mode alike. The 18 internal STEPS stay
 * as the audited event sequence and drive the presenter state.
 */
(function () {
  'use strict';
  const G = window.LRMAP && window.LRMAP.guided;
  if (!G) return;
  const { h, R, L, Icon, tx, num, toBn, t, fmt, cx, BOOK, BATCH, STEPS, SEARCH_Q, userForRole, uname, roleName, isGov, snap, gmeta, setGmeta,
    stepStatus, firstOpen, liveBlocker, useJump, previewStep, exitPreview, inPreview, startGuided, exitGuided, resetAll, stageAtLeast, focusDeedId,
    Btn, Chip, Panel, Note, StageCtx, takeTransitions, resetWatch, markVisited, stepMatches, cleared, currentPath, requireUser, route } = G;
  const { repo, reference } = L;

  // ================================================================== the six stages
  const STAGE6 = [
    { id: 'register-assign', n: 1, bn: 'নিবন্ধন ও বরাদ্দ', en: 'Register & assign', steps: ['register', 'handover', 'intake'], deed: false },
    { id: 'scan-organize', n: 2, bn: 'স্ক্যান ও বিন্যাস', en: 'Scan & organize', steps: ['capture', 'enhance', 'separate'], deed: false },
    { id: 'return-read', n: 3, bn: 'বই ফেরত ও টেক্সট পড়া', en: 'Return book & read text', steps: ['release', 'return', 'ocr'], deed: true },
    { id: 'review-index', n: 4, bn: 'রিভিউ ও ইনডেক্স', en: 'Review & index', steps: ['text', 'organize'], deed: true },
    { id: 'verify-approve', n: 5, bn: 'যাচাই ও অনুমোদন', en: 'Verify & approve', steps: ['check', 'correct', 'recheck', 'approve'], deed: true },
    { id: 'find-use', n: 6, bn: 'খুঁজুন ও ব্যবহার করুন', en: 'Find & use the record', steps: ['archive', 'search'], deed: true },
  ];
  const stageById = (id) => STAGE6.find((s) => s.id === id) || null;
  const stageOfStep = (stepId) => STAGE6.find((s) => s.steps.includes(stepId)) || null;
  G.stageNumberOf = (stepId) => { const s = stageOfStep(stepId); return s ? s.n : null; };
  const stepIdx = (id) => STEPS.findIndex((x) => x.id === id);
  const MONITOR = '/w/dashboard';
  /** Business-outcome labels of the primary action of each task (one language at a time). */
  const ACTION_LABEL = {
    register: ['বই রেজিস্টার করুন', 'Register the book'], handover: ['সাইট সমন্বয়কারীকে হস্তান্তর করুন', 'Hand over to the Site Coordinator'],
    intake: ['স্ক্যান অপারেটরকে দিন', 'Assign to the Scanning Operator'], capture: ['স্ক্যান করা পৃষ্ঠা নিশ্চিত করুন', 'Confirm the scanned pages'],
    enhance: ['ইমেজ QC পাস করুন', 'Pass image QC'], separate: ['দলিল খসড়া তৈরি করুন', 'Create the deed drafts'],
    release: ['বই রেকর্ড রুমে ফেরত পাঠান', 'Send the book back to the record room'], return: ['শেলফে ফেরত গ্রহণ করুন', 'Accept the book back on the shelf'],
    ocr: ['টেক্সট পড়ে মেকারকে পাঠান', 'Read the text and send to the Maker'], text: ['রিভিউ করা টেক্সট নিশ্চিত করুন', 'Confirm the reviewed text'],
    organize: ['চেকারকে পাঠান', 'Send to the Checker'], check: ['যাচাই করে অ্যাপ্রুভারকে পাঠান বা ফেরত দিন', 'Verify: send to the Approver or return'],
    correct: ['সংশোধন করে চেকারকে আবার পাঠান', 'Correct and resubmit to the Checker'], recheck: ['পুনর্যাচাই করে অ্যাপ্রুভারকে পাঠান', 'Re-verify and send to the Approver'],
    approve: ['অনুমোদন করে আর্কাইভে প্রকাশ করুন', 'Approve and publish to the archive'], archive: ['অনুমোদিত রেকর্ড দেখুন', 'Open the approved record'],
    search: ['সার্চ করুন', 'Search'],
  };
  const actLabel = (id) => (ACTION_LABEL[id] ? tx(ACTION_LABEL[id][0], ACTION_LABEL[id][1]) : id);

  // ================================================================== record context and task model
  function deedStageId(d) {
    if (!d) return 'register-assign';
    switch (d.stage) {
      case 'not_captured': case 'capturing': return d.batchId === BATCH ? 'scan-organize' : 'return-read';
      case 'ocr_pending': return 'return-read';
      case 'maker_draft': return 'review-index';
      case 'submitted': case 'rework': case 'resubmitted': case 'checker_cleared': return 'verify-approve';
      case 'published': return 'find-use';
      default: return 'return-read';
    }
  }
  const stageHref = (stageId, deedId) => (stageById(stageId)?.deed ? `/w/stage/${stageId}/${encodeURIComponent(deedId || focusDeedId())}` : `/w/stage/${stageId}`);
  const deedLabel = (d) => (d ? `${num(d.deedNo)}/${num(d.year)}` : '—');
  const pr = (b) => (b?.pageRange ? `${num(b.pageRange.from)}–${num(b.pageRange.to)}` : '');
  const ocrSent = (d) => !!d && (!!d.textReview?.sentAt || (!d.textReview && stageAtLeast(d, 'maker_draft')));
  const textDone = (d) => !!d && (!!d.textReview?.reviewedAt || (!d.textReview && stageAtLeast(d, 'maker_draft')));
  /** Tasks of a stage for the given records. Same rules in guided and role mode; derived from the records, never from the URL. */
  function tasksFor(stageId, c) {
    const { book, batch, deed: d } = c;
    const own = !d || d.bookId === BOOK;
    const rw = (d?.reworkCount || 0) > 0;
    switch (stageId) {
      case 'register-assign': return [
        { id: 'register', role: 'rk', done: !!book?.physicalRegistration?.at, at: book?.physicalRegistration?.at,
          fact: () => book?.physicalRegistration ? tx(`${book.physicalRegistration.room}, ${book.physicalRegistration.shelf} · আইডি ${book.physicalRegistration.demoId}`, `${book.physicalRegistration.room}, ${book.physicalRegistration.shelf} · ID ${book.physicalRegistration.demoId}`) : '' },
        { id: 'handover', role: 'rk', done: !!book?.handover?.authorizedAt, at: book?.handover?.authorizedAt, fact: () => tx('রেকর্ড কিপার → সাইট সমন্বয়কারী', 'Record Keeper → Site Coordinator') },
        { id: 'intake', role: 'sc', done: !!batch?.intakeAt, at: batch?.intakeAt,
          fact: () => (batch ? tx(`ব্যাচ ${batch.id} · বই পৃ. ${pr(batch)}`, `Batch ${batch.id} · book pp. ${pr(batch)}`) : '') },
      ];
      case 'scan-organize': return [
        { id: 'capture', role: 'so', done: !!batch?.capture?.confirmedAt, at: batch?.capture?.confirmedAt, fact: () => tx(`${num(batch?.capture?.pages?.length || 0)}টি মাস্টার ইমেজ`, `${batch?.capture?.pages?.length || 0} master images`) },
        { id: 'enhance', role: 'so', done: !!batch?.qualityConfirmedAt, at: batch?.qualityConfirmedAt, fact: () => tx('মূল ইমেজ অপরিবর্তিত', 'Masters unchanged') },
        { id: 'separate', role: 'so', done: !!batch?.separatedAt, at: batch?.separatedAt,
          fact: () => repo.Qd().filter((x) => x.batchId === BATCH).map((x) => `${num(x.deedNo)} (${num(x.capture?.pages?.length || 0)})`).join(' · ') },
      ];
      case 'return-read': return [
        ...(own ? [
          { id: 'release', role: 'sc', done: !!book?.handover?.releasedAt, at: book?.handover?.releasedAt, fact: () => (book?.postScanCondition ? G.condLabel(book.postScanCondition) : '') },
          { id: 'return', role: 'rk', done: !!book?.handover?.returnedAt, at: book?.handover?.returnedAt, fact: () => tx('বই রেকর্ড রুমের তাকে', 'Book back on the shelf') },
        ] : []),
        { id: 'ocr', role: 'so', done: ocrSent(d), at: d?.textReview?.sentAt, fact: () => tx('কাঁচা OCR টেক্সট সংরক্ষিত', 'Raw OCR text kept') },
      ];
      case 'review-index': return [
        ...(d?.textReview ? [{ id: 'text', role: 'maker', done: textDone(d), at: d.textReview.reviewedAt, fact: () => tx('কাঁচা OCR অপরিবর্তিত; রিভিউ করা টেক্সট আলাদা', 'Raw OCR unchanged; reviewed text kept separately') }] : []),
        { id: 'organize', role: 'maker', done: stageAtLeast(d, 'submitted'), at: null, fact: () => tx('মেটাডেটা উৎস-পৃষ্ঠাসহ', 'Metadata with source pages') },
      ];
      case 'verify-approve': return [
        { id: 'check', role: 'checker', done: rw || cleared(d), at: null, tone: rw ? 'amber' : null,
          ok: rw ? ['সংশোধনের জন্য মেকারের কাছে ফেরত', 'Returned to the Maker for correction'] : null,
          fact: () => (rw ? tx(`ফেরত ×${toBn(d.reworkCount)} — ঘরভিত্তিক কারণসহ`, `Returned ×${d.reworkCount} — with field-level reasons`) : tx('সব গুরুত্বপূর্ণ ঘর স্বাধীনভাবে যাচাই', 'All critical fields verified independently')) },
        ...(rw || d?.stage === 'rework' ? [
          { id: 'correct', role: 'maker', done: d?.stage !== 'rework', at: null, fact: () => tx('ফেরত আসা ঘর সংশোধিত', 'Returned fields corrected') },
          { id: 'recheck', role: 'checker', done: cleared(d), at: null, fact: () => tx('সংশোধন স্বাধীনভাবে যাচাই', 'Correction verified independently') },
        ] : []),
        { id: 'approve', role: 'approver', done: d?.stage === 'published', at: d?.publishedAt || null, fact: () => tx('ডিজিটাল রেকর্ড অনুমোদিত — আইনগত মালিকানার সনদ নয়', 'Digital record authorized — not a certification of legal ownership') },
      ];
      case 'find-use': {
        const v = gmeta().visited || {};
        const focus = d && d.id === focusDeedId();
        return [
          { id: 'archive', role: 'search', done: d?.stage === 'published' && (!focus || !!v.archive), at: null, visit: true, fact: () => d?.recordId || '' },
          { id: 'search', role: 'search', done: d?.stage === 'published' && (!focus || !!v.search), at: null, visit: true, fact: () => tx('নিয়মভিত্তিক সার্চ', 'Rule-based search') },
        ];
      }
      default: return [];
    }
  }
  /** The active task: the first open one. A task whose prerequisites lie in an earlier stage leaves the stage blocked. */
  function activeTask(tasks) { return tasks.find((x) => !x.done) || null; }
  function stagePrereqMet(stageId, c) {
    const { book, batch, deed: d } = c;
    switch (stageId) {
      case 'register-assign': return true;
      case 'scan-organize': return !!batch?.intakeAt;
      case 'return-read': return !!batch?.separatedAt || (!!d && d.batchId !== BATCH && stageAtLeast(d, 'ocr_pending'));
      case 'review-index': return stageAtLeast(d, 'maker_draft') && ocrSent(d);
      case 'verify-approve': return stageAtLeast(d, 'submitted');
      case 'find-use': return d?.stage === 'published';
      default: return false;
    }
  }

  // ================================================================== office / district scope (brief §7; local demo assignment, not authentication)
  function scopeOfficeIds(user) {
    if (!user) return [];
    if (user.officeId) return [user.officeId];
    if (user.district) return reference.k0.filter((o) => o.district === user.district).map((o) => o.id);
    return null; // national (Project Director, authorized search officer)
  }
  const outOfScope = (user, d) => { const ids = scopeOfficeIds(user); return !!ids && !!d && !ids.includes(d.officeId); };
  // A record outside the user's scope and a record that does not exist look the same: no office, parties or existence leak.
  function ScopeDenied({ user }) {
    const home = (L.ROLE_HOME && user && L.ROLE_HOME[user.role]) || '/';
    return h(Panel, { 'data-testid': 'scope-denied' }, h('div', { className: 'g-row g-wrap' }, h(Icon, { name: 'lock', size: 22 }),
      h('div', { className: 'g-grow' }, h('b', null, tx('রেকর্ডটি খোলা যাচ্ছে না', 'This record cannot be opened')),
        h('div', { className: 'g-muted' }, tx('রেকর্ডটি নেই, অথবা আপনার দায়িত্বের অফিস/জেলার বাইরে। প্রয়োজনে তত্ত্বাবধায়কের সাথে যোগাযোগ করুন।', 'The record does not exist or is outside your assigned office or district. Contact your supervisor if you need access.'))),
      user && !repo.t0().active ? h(L.ui.Link, { href: home, className: 'g-btn g-btn-sm', 'data-testid': 'scope-denied-home' }, tx('আমার কাজের তালিকা', 'My worklist')) : null));
  }
  const prevBefore = L.beforeAction;
  L.beforeAction = (actor, action) => {
    const ids = scopeOfficeIds(actor);
    if (ids) {
      const d = action.deedId ? repo.bT(action.deedId) : null;
      const b = action.bookId ? repo.QY(action.bookId) : null;
      const office = d ? d.officeId : b ? b.officeId : null;
      if (office && !ids.includes(office)) L.wf.ensure(false, 'এই রেকর্ড আপনার দায়িত্বের অফিস/জেলার বাইরে — কার্যক্রম অনুমোদিত নয়।', 'This record is outside your assigned office or district — the action is not permitted.');
    }
    if (prevBefore) prevBefore(actor, action);
  };
  Object.assign(G, { outOfScope, ScopeDenied, scopeOfficeIds });

  // ================================================================== original task routes (composed, not rewritten)
  const ORIG = {};
  const keep = (pattern) => { const r = L.routes.find((x) => x.pattern === pattern); if (r) ORIG[pattern] = r.page; };
  ['/w/records/:bookId/register', '/w/records/:bookId/handover', '/w/records/:bookId/intake', '/w/records/:bookId/release', '/w/records/:bookId/return',
    '/w/batch/:batchId/capture', '/w/batch/:batchId/enhance', '/w/batch/:batchId/separate', '/w/read/:deedId', '/w/text/:deedId', '/w/indexing/:deedId',
    '/w/review/:deedId', '/w/approval/:deedId', '/w/archived/:deedId', '/w/search', '/w/dashboard'].forEach(keep);
  const call = (pattern, params, search = {}) => ORIG[pattern]({ params: Promise.resolve(params), searchParams: Promise.resolve(search) });
  const TASK_VIEW = {
    register: () => call('/w/records/:bookId/register', { bookId: BOOK }),
    handover: () => call('/w/records/:bookId/handover', { bookId: BOOK }),
    intake: () => call('/w/records/:bookId/intake', { bookId: BOOK }),
    capture: () => call('/w/batch/:batchId/capture', { batchId: BATCH }),
    enhance: () => call('/w/batch/:batchId/enhance', { batchId: BATCH }),
    separate: () => call('/w/batch/:batchId/separate', { batchId: BATCH }),
    release: () => call('/w/records/:bookId/release', { bookId: BOOK }),
    return: () => call('/w/records/:bookId/return', { bookId: BOOK }),
    ocr: (d) => call('/w/read/:deedId', { deedId: d.id }),
    text: (d) => call('/w/text/:deedId', { deedId: d.id }),
    organize: (d) => call('/w/indexing/:deedId', { deedId: d.id }),
    check: (d) => call('/w/review/:deedId', { deedId: d.id }),
    correct: (d) => call('/w/indexing/:deedId', { deedId: d.id }, { tab: 'rework' }),
    recheck: (d) => call('/w/review/:deedId', { deedId: d.id }),
    approve: (d) => call('/w/approval/:deedId', { deedId: d.id }),
    archive: (d) => call('/w/archived/:deedId', { deedId: d.id }),
  };

  // ================================================================== hand-over receipt, focus and the guided advance
  let receipt = null;
  let wantFocus = null; // step id whose task should receive focus once it is the active card
  const receiptListeners = new Set();
  // A-03: the receipt expires on one module-level timer, so a re-render or remount of the shell never restarts or loses it.
  let receiptTimer = null;
  function showReceipt(r) {
    clearTimeout(receiptTimer);
    receipt = r ? { ...r, key: Date.now() } : null;
    if (receipt) receiptTimer = setTimeout(() => showReceipt(null), 7000);
    receiptListeners.forEach((fn) => fn(receipt));
  }
  function HandoverReceipt() {
    const [r, setR] = R.useState(receipt);
    R.useEffect(() => { receiptListeners.add(setR); setR(receipt); return () => { receiptListeners.delete(setR); }; }, []);
    if (!r) return null;
    return h('div', { className: cx('g-receipt', r.tone && `is-${r.tone}`), role: 'status', 'aria-live': 'polite', 'data-testid': 'handover-receipt' },
      h(Icon, { name: r.tone === 'amber' ? 'loop' : 'check', size: 18 }),
      h('div', { className: 'g-grow' },
        h('b', null, r.title),
        r.from ? h('div', { className: 'g-receipt-flow' }, r.to ? `${r.from} → ${r.to}` : r.from, ' · ', fmt(new Date().toISOString())) : null),
      h('button', { type: 'button', className: 'g-iconbtn', 'aria-label': tx('বন্ধ', 'Close'), onClick: () => showReceipt(null), 'data-testid': 'handover-receipt-close' }, h(Icon, { name: 'x', size: 16 })));
  }
  /** Next open step of the live journey (Project Monitoring is an observer view, not a journey step). */
  function nextJourneyIdx() {
    const status = stepStatus();
    const s = snap();
    for (let k = 0; k < STEPS.length; k++) {
      const st = STEPS[k];
      if (st.id === 'dashboard') continue;
      if (!status[k] && !(st.skipped && st.skipped(s))) return k;
    }
    return null;
  }
  async function onStepsDone(ids) {
    const work = ids.filter((id) => id !== 'dashboard');
    if (!work.length) return;
    const last = STEPS[stepIdx(work[work.length - 1])];
    const target = nextJourneyIdx();
    const nx = target != null ? STEPS[target] : null;
    const d = repo.bT(focusDeedId());
    if (!last.visit) {
      const returned = last.id === 'check' && d?.stage === 'rework' || last.id === 'recheck' && d?.stage === 'rework';
      showReceipt({
        title: returned ? tx('সংশোধনের জন্য মেকারের কাছে ফেরত দেওয়া হয়েছে', 'Returned to the Maker for correction') : tx(last.ok[0], last.ok[1]),
        tone: returned ? 'amber' : null,
        from: `${roleName(last.role)} · ${uname(userForRole(last.role))}`,
        to: nx && nx.role !== last.role ? `${roleName(nx.role)} · ${uname(userForRole(nx.role))}` : null,
      });
    }
    if (!nx) { L.nav.bumpVersion(); return; }
    await L.act.setPresenter(true, target);
    const me = await L.session.getCurrentUser();
    if (!me || me.role !== nx.role) await L.act.switchRole(nx.role);
    wantFocus = nx.id;
    const here = currentPath().pathname;
    if (here !== nx.href.split('?')[0]) L.nav.navigate(nx.href); else L.nav.bumpVersion();
  }
  /** Moves focus to the first field of the newly active task (never to its primary button), else to its title. */
  function focusActive() {
    const box = document.querySelector('[data-stage-active]');
    if (box && box.contains(document.activeElement) && document.activeElement !== box) return true;
    if (!box) return false;
    // D1: show the task from its top; focus its first field only if that field is on the first screen, else the task title.
    box.scrollIntoView({ block: 'start' });
    const vis = (e) => e.offsetParent !== null && e.getClientRects().length > 0;
    const onScreen = (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight - 80; };
    const first = [...box.querySelectorAll('input:not([disabled]):not([type=hidden]):not([type=file]), select:not([disabled]), textarea:not([disabled])')].find(vis);
    const f = first && onScreen(first) ? first : box.querySelector('[data-stage-title]') || first;
    if (!f) return false;
    if (!f.hasAttribute('tabindex') && !/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(f.tagName)) f.setAttribute('tabindex', '-1');
    f.focus({ preventScroll: true });
    return document.activeElement === f;
  }

  // ================================================================== header, strip, object header, drawers
  function RoleChip({ user }) {
    const off = user.officeId ? reference.RA(user.officeId) : null;
    return h('div', { className: 'g-role', 'data-testid': 'guided-user', title: off ? tx(off.nameBn, off.nameEn) : '' },
      h(Icon, { name: 'user', size: 16 }),
      h('b', { 'data-testid': 'guided-role' }, roleName(user.role)),
      h('small', null, uname(user)),
      h('small', { className: 'g-role-org' }, isGov(user.role) ? tx('সরকার', 'Government') : 'Riseup Labs'));
  }
  function GuidedHeader({ user, monitorBack }) {
    const [menu, setMenu] = R.useState(false);
    return h('header', { className: 'g-gh', 'data-testid': 'guided-header' },
      h('img', { className: 'g-gh-emblem is-logo', src: 'assets/brand/ministry-emblem.png', alt: tx('গণপ্রজাতন্ত্রী বাংলাদেশ সরকারের প্রতীক', 'Emblem of the Government of the People’s Republic of Bangladesh'), 'data-testid': 'guided-emblem' }),
      h(L.ui.Link, { href: '/', className: 'g-gh-org', 'data-testid': 'guided-home' }, h('b', null, tx(t('common.ministry_bn'), t('common.ministry_en')))),
      h('span', { className: 'g-gh-app' }, tx('LRMAP · দলিল আর্কাইভ', 'LRMAP · Deed archive')),
      h('span', { className: 'g-sp' }),
      monitorBack ? h(Btn, { size: 'sm', icon: 'arrowL', 'data-testid': 'monitor-back', onClick: monitorBack }, tx('প্রদর্শনীতে ফিরুন', 'Back to the demonstration')) : null,
      h(RoleChip, { user }),
      // In the Assisted Presentation the band holds Restart / Exit; the guided-demo Presenter menu (and its Reset of the saved journey) is not offered.
      G.isPresenting && G.isPresenting() ? null : h('button', { type: 'button', className: 'g-btn g-btn-sm', 'aria-expanded': menu, 'aria-haspopup': 'dialog', onClick: () => setMenu((v) => !v), 'data-testid': 'presenter-menu' }, h(Icon, { name: 'menu', size: 17 }), tx('উপস্থাপক', 'Presenter')),
      h(L.ui.LangToggle, {}),
      menu ? h(PresenterMenu, { onClose: () => setMenu(false) }) : null);
  }
  function stageStatusList(guided, routeStage, deed) {
    const status = stepStatus();
    const s = snap();
    const curIdx = guided ? Math.max(0, Math.min(repo.t0().step, STEPS.length - 1)) : -1;
    const curStage = guided ? stageOfStep(STEPS[curIdx].id)?.id : routeStage;
    return STAGE6.map((sg) => {
      const idxs = sg.steps.map(stepIdx);
      const applicable = idxs.filter((k) => !(STEPS[k].skipped && STEPS[k].skipped(s)));
      let done;
      if (guided || !deed) done = applicable.every((k) => status[k]);
      else { const order = STAGE6.findIndex((x) => x.id === deedStageId(deed)); done = sg.n - 1 < order || (sg.id === 'find-use' && deed.stage === 'published'); }
      const blocked = guided ? liveBlocker(idxs[0]) != null : false;
      return { ...sg, done, cur: sg.id === curStage, view: sg.id === routeStage, blocked };
    });
  }
  const STAGE_SHORT = {
    'register-assign': ['নিবন্ধন', 'Register'], 'scan-organize': ['স্ক্যান', 'Scan'], 'return-read': ['ফেরত ও টেক্সট', 'Return'],
    'review-index': ['রিভিউ', 'Review'], 'verify-approve': ['যাচাই', 'Verify'], 'find-use': ['খুঁজুন', 'Find'],
  };
  function StageStrip({ guided, routeStage, deed, user }) {
    const jump = useJump();
    const [gate, setGate] = R.useState(null);
    const [busy, setBusy] = R.useState(false);
    const stepNow = repo.t0().step;
    R.useEffect(() => { setGate(null); }, [routeStage, stepNow, guided]); // D17: no stale gate after navigation or reset
    R.useEffect(() => { if (!gate) return undefined; const k = (e) => { if (e.key === 'Escape') setGate(null); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [gate]);
    const prepared = guided && inPreview() && !(G.isPresenting && G.isPresenting()); // in a prepared sample, finished stages are example data, not real work
    const list = stageStatusList(guided, routeStage, deed);
    const d = deed || repo.bT(focusDeedId());
    const rw = d ? d.reworkCount || 0 : 0;
    const open = async (sg) => {
      setGate(null);
      if (!guided) { L.nav.navigate(stageHref(sg.id, deed?.id)); return; }
      if (sg.cur) { const k = repo.t0().step; L.nav.navigate(STEPS[k].href); return; }
      if (sg.done) { L.nav.navigate(stageHref(sg.id)); return; }
      setGate(sg.id);
    };
    const doPreview = async (sg) => { setGate(null); setBusy(true); try { await jump(stepIdx(sg.steps[0]), { preview: true }); } finally { setBusy(false); } };
    const doMissing = async () => { setGate(null); const k = repo.t0().step; await jump(liveBlocker(k) ?? k); };
    return h('nav', { className: 'g-stagebar', 'aria-label': tx('প্রক্রিয়ার পর্যায়', 'Process stages'), 'data-testid': 'stage-strip', 'aria-busy': busy || undefined },
      h('ol', null, list.map((sg, i) => h(R.Fragment, { key: sg.id },
        i > 0 ? h('li', { className: cx('g-sb-sep', list[i - 1].done && 'on'), 'aria-hidden': true }) : null,
        h('li', { className: 'g-sb-li' },
          h('button', { type: 'button', className: cx('g-stage-btn', sg.done && 'is-done', sg.cur && 'is-current', sg.view && !sg.cur && 'is-view', !sg.done && !sg.cur && 'is-upcoming'), 'aria-current': sg.cur ? 'step' : undefined, onClick: () => { void open(sg); }, 'data-testid': `stage-strip-${sg.id}`, title: tx(sg.bn, sg.en) },
            h('span', { className: cx('n', prepared && sg.done && !sg.cur && 'is-prepared'), title: prepared && sg.done && !sg.cur ? tx('প্রস্তুত নমুনা — প্রকৃত কাজ নয়', 'Prepared sample — not real work') : undefined }, num(sg.n)),
            h('span', { className: 'l' }, tx(sg.bn, sg.en)),
            h('span', { className: 's', 'aria-hidden': true }, tx(STAGE_SHORT[sg.id][0], STAGE_SHORT[sg.id][1])),
            sg.id === 'verify-approve' && rw ? h('span', { className: 'g-sb-flag', 'data-testid': 'tracker-rework-loop' }, h(Icon, { name: 'loop', size: 13 }), tx(`ফেরত ${toBn(rw)}`, `Returned ${rw}`)) : null),
          gate === sg.id ? h('div', { className: 'g-gate', role: 'dialog', 'aria-label': tx('পর্যায় এখনো খোলেনি', 'Stage not open yet'), 'data-testid': 'stage-gate' },
            (() => { const b = liveBlocker(stepIdx(sg.steps[0])); const bs = b != null ? STEPS[b] : null; return h('p', null, tx(`এই পর্যায় এখনো খোলেনি। বাকি: ${bs ? `${bs.action[0]} — ${roleName(bs.role)} (পর্যায় ${toBn(stageOfStep(bs.id).n)})` : ''}`, `This stage is not open yet. Missing: ${bs ? `${bs.action[1]} — ${roleName(bs.role)} (stage ${stageOfStep(bs.id).n})` : ''}`)); })(),
            h('div', { className: 'g-row g-wrap' },
              h(Btn, { kind: 'primary', size: 'sm', 'data-testid': 'stage-gate-open', onClick: () => { void doMissing(); } }, tx('বাকি কাজটি খুলুন', 'Open the missing task')),
              h(Btn, { size: 'sm', 'data-testid': 'stage-gate-preview', onClick: () => { void doPreview(sg); } }, tx('প্রস্তুত নমুনায় খুলুন', 'Open in a prepared sample')),
              h('button', { type: 'button', className: 'g-iconbtn', 'aria-label': tx('বন্ধ', 'Close'), onClick: () => setGate(null) }, h(Icon, { name: 'x', size: 16 })))) : null)))),
      h('span', { className: 'g-sp' }),
      busy ? h('span', { className: 'g-sb-busy', role: 'status', 'data-testid': 'stage-preview-busy' }, h('span', { className: 'g-spin', 'aria-hidden': true }), tx('প্রস্তুত নমুনা তৈরি হচ্ছে… (কয়েক সেকেন্ড)', 'Preparing the preview… (a few seconds)')) : null,
      h('button', { type: 'button', className: 'g-sb-mon', 'data-testid': 'stage-monitoring', onClick: () => { void openMonitoring(); } }, h(Icon, { name: 'grid', size: 15 }), tx('প্রকল্প পর্যবেক্ষণ', 'Project Monitoring')),
      h('span', { className: 'g-sb-note' }, tx('কাল্পনিক তথ্য', 'Fictional data')));
  }
  async function openMonitoring() {
    const guided = repo.t0().active;
    const me = await L.session.getCurrentUser();
    if (guided) {
      const p = currentPath();
      if (p.pathname !== MONITOR) setGmeta({ monitorReturn: { route: p.pathname + (p.search || ''), role: me ? me.role : null } });
      if (!me || me.role !== 'pd') await L.act.switchRole('pd');
    } else if (!me || !L.wf.canOpenPage(me.role, 'dashboard')) await L.act.switchRole('pd');
    L.nav.navigate(MONITOR);
    L.nav.bumpVersion();
  }
  async function closeMonitoring() {
    const back = gmeta().monitorReturn;
    setGmeta({ monitorReturn: null });
    const k = Math.max(0, Math.min(repo.t0().step, STEPS.length - 1));
    const role = back?.role || STEPS[k].role;
    const me = await L.session.getCurrentUser();
    if (!me || me.role !== role) await L.act.switchRole(role);
    L.nav.navigate(back?.route || STEPS[k].href);
    L.nav.bumpVersion();
  }
  G.openMonitoring = openMonitoring;

  // DU-21: readable names for the guided layer's own audit actions (the bundle's actions have i18n keys).
  const GUIDED_AUDIT = {
    'inventory.registered': ['ভৌত বই নিবন্ধিত', 'Physical book registered'],
    'custody.handover_authorized': ['হস্তান্তর অনুমোদিত', 'Handover authorized'],
    'batch.created': ['ব্যাচ তৈরি ও বরাদ্দ', 'Batch created and assigned'],
    'capture.confirmed': ['স্ক্যান করা পৃষ্ঠা নিশ্চিত', 'Scanned pages confirmed'],
    'capture.exception_recorded': ['স্ক্যান ব্যতিক্রম লিপিবদ্ধ', 'Capture exception recorded'],
    'capture.exception_authorized': ['স্ক্যান ব্যতিক্রম অনুমোদিত', 'Capture exception authorized'],
    'batch.separated': ['দলিল অনুযায়ী পৃষ্ঠা বিভাজন', 'Pages separated into deeds'],
    'deed.created': ['দলিলের খসড়া তৈরি', 'Deed draft created'],
    'page.removed': ['পৃষ্ঠা সরানো হয়েছে', 'Page removed'],
    'page.rescanned': ['পৃষ্ঠা পুনরায় স্ক্যান', 'Page rescanned'],
    'custody.release_for_return': ['বই ফেরতের জন্য পাঠানো', 'Book sent back'],
    'custody.returned_unscanned': ['স্ক্যান ছাড়া তাকে ফেরত', 'Returned to shelf unscanned'],
    'custody.hold_placed': ['বই স্থগিত (ক্ষতিগ্রস্ত)', 'Book placed on hold (damaged)'],
    'custody.hold_reviewed': ['স্থগিত বই পর্যালোচিত', 'Book on hold reviewed'],
    'custody.hold_kept': ['স্থগিত বহাল', 'Hold kept'],
    'custody.hold_released': ['স্থিতিশীলকরণের পর মুক্ত', 'Released after stabilization'],
    'ocr.recognition_run': ['টেক্সট শনাক্তকরণ চালানো (সিমুলেটেড)', 'Text recognition run (simulated)'],
    'ocr.manual_transcription': ['ম্যানুয়াল ট্রান্সক্রিপশনে পাঠানো', 'Sent for manual transcription'],
    'ocr.text_sent': ['টেক্সট মেকারের কাছে পাঠানো', 'Text sent to the Maker'],
    'text.reviewed': ['রিভিউ করা টেক্সট নিশ্চিত', 'Reviewed text confirmed'],
    'text.revised': ['টেক্সট সংশোধিত', 'Text revised'],
  };
  function auditLabel(a) {
    const g = GUIDED_AUDIT[a.action];
    if (g) return tx(g[0], g[1]);
    const key = `audit.a_${String(a.action).replace(/\./g, '_')}`;
    const v = t(key);
    return v && v !== key ? v : String(a.action).replace(/[._]/g, ' ');
  }
  // Bilingual comments are stored as 'Bangla ‖ English'; the drawer shows the half for the current language.
  const commentText = (c) => { if (!c) return ''; const i = String(c).indexOf(' ‖ '); return i < 0 ? c : tx(c.slice(0, i), c.slice(i + 3)); };
  // Audit values are stored as codes; the drawer shows them in words (stage, custody or condition label).
  const stateLabel = (v) => {
    if (v == null || v === '') return '';
    const code = String(v);
    if (/^u-[a-z0-9-]+$/.test(code)) { const u = G.userById(code); return u ? uname(u) : code; }
    if (code === 'SIMULATED') return tx('সিমুলেটেড', 'simulated');
    const rd = /^([a-z_]+) · readability: ([a-z]+)$/.exec(code);
    if (rd) return `${stateLabel(rd[1])} · ${tx('পাঠযোগ্যতা', 'readability')}: ${tx({ clear: 'স্পষ্ট', faded: 'বিবর্ণ', illegible: 'অপাঠ্য' }[rd[2]] || rd[2], rd[2])}`;
    if (!/^[a-z][a-z0-9_]*$/.test(code)) return code;
    for (const k of [`stages.${code}`, `stages.custody_${code}`, `common.cond_${code}`]) { const x = t(k); if (x && x !== k) return x; }
    return code.replace(/_/g, ' ');
  };
  function AuditDrawer({ ids, onClose }) {
    const rows = R.useMemo(() => {
      const seen = new Set();
      const out = [];
      for (const id of ids) for (const r of repo._u({ entityId: id, limit: 200 })) if (!seen.has(r.id)) { seen.add(r.id); out.push(r); }
      out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
      // Repeated identical entries by the same person (e.g. one mark per field) are shown once with a count.
      const grouped = [];
      for (const r of out) {
        const last = grouped[grouped.length - 1];
        const key = `${auditLabel(r)}|${r.actorId}|${r.comment || ''}|${r.before || ''}|${r.after || ''}`;
        if (last && last.key === key) last.n += 1; else grouped.push({ ...r, key, n: 1 });
      }
      return grouped.slice(0, 80);
    }, [ids.join('|')]);
    R.useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
    return h('aside', { className: 'g-drawer', role: 'dialog', 'aria-modal': 'false', 'aria-label': tx('কাজের ইতিহাস', 'Activity history'), 'data-testid': 'audit-drawer' },
      h('div', { className: 'g-drawer-h' }, h('h2', null, tx('কাজের ইতিহাস', 'Activity history')), h('span', { className: 'g-sp' }),
        h('button', { type: 'button', className: 'g-iconbtn', 'aria-label': tx('বন্ধ', 'Close'), onClick: onClose, 'data-testid': 'audit-drawer-close' }, h(Icon, { name: 'x', size: 18 }))),
      h('ol', { className: 'g-audit' }, rows.length ? rows.map((r) => {
        const u = G.userById(r.actorId);
        return h('li', { key: r.id, className: r.seeded ? 'seeded' : '' },
          h('b', null, auditLabel(r), r.n > 1 ? h('span', { className: 'g-audit-n' }, ` ×${toBn(r.n)}`) : null),
          h('div', { className: 'g-small g-muted' }, `${fmt(r.at)} · ${u ? uname(u) : r.actorId} (${roleName(r.actorRole)})${r.seeded ? tx(' · সিড ইতিহাস', ' · seeded history') : ''}`),
          r.after || r.comment ? h('div', { className: 'g-small' }, r.before ? `${stateLabel(r.before)} → ` : '', stateLabel(r.after), r.comment ? ` — ${commentText(r.comment)}` : '') : null);
      }) : h('li', null, tx('এখনো কোনো কাজ নথিভুক্ত হয়নি।', 'No activity recorded yet.'))),
      h('div', { className: 'g-drawer-f g-small g-muted' }, tx('প্রতিটি কাজ অডিট ট্রেইলে লিখিত (প্রোটোটাইপ হ্যাশ-চেইন)।', 'Every action is written to the audit trail (prototype hash chain).')));
  }
  const custodyLabel = (c) => { if (!c) return '—'; const k = `stages.custody_${c}`; const v = t(k); return v && v !== k ? v : c; };
  function ObjectHeader({ stage, c, tasks, act, user, guided }) {
    const [drawer, setDrawer] = R.useState(false);
    const { book, batch, deed: d } = c;
    const off = book ? reference.RA(book.officeId) : d ? reference.RA(d.officeId) : null;
    let title; let ids; const chips = [];
    // Names come from the record being shown (never the primary demo book's constants).
    const bookNoBn = book?.bookNo || '—'; const bookNoEn = G.toAscii ? G.toAscii(bookNoBn) : bookNoBn;
    const yr = book?.yearFrom || d?.year; const yearBn = yr ? toBn(yr) : '—'; const yearEn = yr ? String(yr) : '—';
    if (stage.id === 'register-assign') {
      title = tx(`বালাম বই নং ${bookNoBn} (${yearBn})`, `Register book ${bookNoEn} (${yearEn})`);
      ids = [book?.id, batch?.id].filter(Boolean);
      chips.push(h(Chip, { key: 'c', tone: book?.handover?.authorizedAt ? 'gov' : 'outline', 'data-testid': 'object-custody' }, tx('হেফাজত: ', 'Custody: '), custodyLabel(book?.custody)));
      if (book?.condition && book.condition !== 'unknown') chips.push(h(Chip, { key: 'k', tone: book.condition === 'damaged' ? 'red' : book.condition === 'fragile' ? 'amber' : 'green' }, G.condLabel(book.condition)));
    } else if (stage.id === 'scan-organize') {
      title = tx(`ব্যাচ ${batch?.id || BATCH} · বালাম বই ${bookNoBn}`, `Batch ${batch?.id || BATCH} · register ${bookNoEn}`);
      ids = [batch?.id, book?.id].filter(Boolean);
      const n = batch?.capture?.pages?.length || 0;
      chips.push(h(Chip, { key: 'n', tone: batch?.capture?.confirmedAt ? 'green' : 'outline', 'data-testid': 'object-count' }, tx(`${toBn(n)}/${toBn(batch?.expectedPages || 25)} স্ক্যান করা`, `${n}/${batch?.expectedPages || 25} scanned`)));
      if (batch?.qualityConfirmedAt) chips.push(h(Chip, { key: 'q', tone: 'green' }, tx('QC পাস', 'QC passed')));
    } else {
      title = tx(`দলিল ${deedLabel(d)}`, `Deed ${deedLabel(d)}`);
      ids = [d?.id, d?.bookId, d?.batchId].filter(Boolean);
      if (d) chips.push(h(Chip, { key: 's', tone: d.stage === 'rework' ? 'red' : d.stage === 'published' ? 'green' : 'outline', 'data-testid': 'object-stage' }, t(`stages.${d.stage}`)));
      if (stage.id === 'return-read' && book) chips.push(h(Chip, { key: 'b', tone: book.handover?.returnedAt ? 'green' : 'gov', 'data-testid': 'object-custody' }, tx('বই: ', 'Book: '), book.handover?.returnedAt ? tx('রেকর্ড রুমে ফেরত', 'Back in the record room') : tx('স্ক্যানিং দলের হেফাজতে', 'With the scanning team')));
    }
    // A damaged book on hold: the Record Keeper decides (release / keep / return), then intake resumes with the Site Coordinator.
    const holding = act && act.id === 'intake' && book && G.holdOpen && G.holdOpen(book);
    const actRole = holding ? 'rk' : act?.role;
    const nextRole = holding ? 'sc' : act ? (STEPS.find((x) => x.id === act.id)?.next ?? null) : null;
    return h('div', { className: 'g-objhead', 'data-testid': 'object-header' },
      h('nav', { className: 'g-crumbs', 'aria-label': tx('অবস্থান', 'Location') },
        h('span', null, off ? tx(off.nameBn, off.nameEn) : tx('দপ্তর', 'Office')), h('span', { 'aria-hidden': true }, '›'),
        h('span', null, tx(`বালাম বই ${bookNoBn}/${yearBn}`, `Register ${bookNoEn}/${yearEn}`)),
        stage.deed && d ? h(R.Fragment, null, h('span', { 'aria-hidden': true }, '›'), h('span', null, tx(`দলিল ${deedLabel(d)}`, `Deed ${deedLabel(d)}`))) : null),
      h('div', { className: 'g-objhead-main' },
        h('h1', { 'data-testid': 'object-title' }, title),
        d?.recordId && stage.deed ? h('span', { className: 'g-mono' }, d.recordId) : null,
        h('div', { className: 'g-row g-wrap g-objhead-chips' }, chips)),
      h('div', { className: 'g-objhead-side' },
        act ? h('span', { className: 'g-next', 'data-testid': 'object-next' }, tx('এখন: ', 'Now: '), h('b', null, roleName(actRole)), nextRole && nextRole !== actRole ? h(R.Fragment, null, h(Icon, { name: 'arrowR', size: 14 }), tx('পরবর্তী: ', 'next: '), h('b', null, roleName(nextRole))) : null) : null,
        G.SampleSelector && ['register-assign', 'scan-organize', 'return-read', 'review-index'].includes(stage.id) ? h(G.SampleSelector, { stage: stage.id }) : null,
        // Stage 6 has no task card head (the search page is composed directly), so Demo Assist sits here.
        guided && stage.id === 'find-use' && G.AssistBar ? h(G.AssistBar, { stepId: act && ['archive', 'search'].includes(act.id) ? act.id : 'search' }) : null,
        h(Btn, { size: 'sm', icon: 'clock', 'aria-expanded': drawer, 'data-testid': 'object-history', onClick: () => setDrawer((v) => !v) }, tx('ইতিহাস', 'History'))),
      drawer ? h(AuditDrawer, { ids, onClose: () => setDrawer(false) }) : null);
  }
  function ReceiptRow({ task, stage, deedId, open }) {
    const st = STEPS.find((x) => x.id === task.id);
    const ok = task.ok || st?.ok || ['', ''];
    const u = userForRole(task.role);
    const href = `${stageHref(stage.id, deedId)}${open ? '' : `?task=${task.id}`}`;
    return h('div', { className: cx('g-rcpt', task.tone && `is-${task.tone}`), 'data-testid': `stage-receipt-${task.id}` },
      h(Icon, { name: task.tone === 'amber' ? 'loop' : 'check', size: 17 }),
      h('div', { className: 'g-grow' },
        h('b', null, tx(ok[0], ok[1])),
        h('span', { className: 'g-rcpt-meta' }, ` — ${roleName(task.role)} ${uname(u)}${task.at ? ` · ${fmt(task.at)}` : ''}${task.fact && task.fact() ? ` · ${task.fact()}` : ''}`)),
      task.visit ? null : h(L.ui.Link, { href, className: 'g-rcpt-more', 'data-testid': `stage-receipt-${task.id}-toggle` }, open ? tx('লুকান', 'Hide') : tx('বিস্তারিত', 'Details')));
  }
  function UpcomingRow({ task }) {
    return h('div', { className: 'g-upcoming', 'data-testid': `stage-upcoming-${task.id}` },
      h('span', { className: 'g-upcoming-dot', 'aria-hidden': true }), tx('পরবর্তী: ', 'Next: '), h('b', null, actLabel(task.id)), ` — ${roleName(task.role)}`);
  }

  // ================================================================== the stage page
  // Maker / Checker / Approver screens come from the bundle without a task header of their own: the stage card gets one,
  // so every active task shows the same title, actor line and (guided mode) Demo Assist.
  const BUNDLE_TASKS = new Set(['organize', 'check', 'correct', 'recheck', 'approve']);
  function BundleHead({ act, guided }) {
    const st = STEPS.find((x) => x.id === act.id);
    const nr = st?.next;
    return h('div', { className: 'g-task-head-wrap g-card-head', 'data-testid': `task-${act.id}` },
      h('div', { className: 'g-task-head' },
        h('div', { className: 'g-grow' },
          h('h2', { tabIndex: -1, className: 'g-card-title', 'data-stage-title': '' }, st ? tx(st.action[0], st.action[1]) : actLabel(act.id)),
          st ? h('div', { className: 'g-ctx', 'data-testid': 'task-context' },
            h('span', { className: 'g-ctx-i' }, h(Icon, { name: 'user', size: 15 }), h('b', null, roleName(st.role)), h('span', null, uname(userForRole(st.role)))),
            nr && nr !== st.role ? h('span', { className: 'g-ctx-i' }, h(Icon, { name: 'arrowR', size: 15 }), tx('পরবর্তী: ', 'Next: '), h('b', null, roleName(nr))) : null) : null),
        guided && G.AssistBar ? h('div', { className: 'g-task-head-r' }, h(G.AssistBar, { stepId: act.id })) : null));
  }
  function StagePage({ stage, c, tasks, act, user, guided, activeEl, openEl, openId, blocked, extra, complete, deedId }) {
    R.useEffect(() => {
      if (wantFocus && act && act.id === wantFocus) {
        wantFocus = null;
        let tries = 0;
        const tick = () => { if (!focusActive() && ++tries < 20) setTimeout(tick, 50); };
        requestAnimationFrame(() => requestAnimationFrame(tick));
      }
    });
    const idx = act ? tasks.indexOf(act) : tasks.length;
    const done = tasks.slice(0, idx).filter((x) => x.done);
    const later = act ? tasks.slice(idx + 1) : [];
    const ctx = R.useMemo(() => ({ stageId: stage.id }), [stage.id]);
    return h('div', { className: 'g-stage', 'data-testid': `stage-${stage.id}` },
      h(ObjectHeader, { stage, c, tasks, act, user, guided }),
      h('div', { className: 'g-stage-body' },
        done.length && stage.id !== 'find-use' ? h('div', { className: 'g-rcpts' }, done.map((x) => h(R.Fragment, { key: x.id },
          h(ReceiptRow, { task: x, stage, deedId, open: openId === x.id }),
          openId === x.id && openEl ? h('section', { className: 'g-stage-card is-readonly', 'data-testid': `stage-open-${x.id}` }, h(StageCtx.Provider, { value: ctx }, openEl)) : null))) : null,
        blocked || null,
        act && activeEl ? h('section', { className: 'g-stage-card', 'data-stage-active': act.id, 'data-testid': `stage-active-${act.id}` }, BUNDLE_TASKS.has(act.id) ? h(BundleHead, { act, guided }) : null, h(StageCtx.Provider, { value: ctx }, activeEl)) : null,
        later.length && stage.id !== 'find-use' ? h('div', { className: 'g-upcomings' }, later.map((x) => h(UpcomingRow, { key: x.id, task: x }))) : null,
        extra || null,
        complete || null));
  }
  function StageBlocked({ stage, c, guided }) {
    const jump = useJump();
    const [busy, setBusy] = R.useState(false);
    const k = stepIdx(stage.steps[0]);
    const b = guided ? liveBlocker(k) : null;
    const bs = b != null ? STEPS[b] : null;
    const d = c.deed;
    return h(Panel, { 'data-testid': `stage-blocked-${stage.id}` },
      h('div', { className: 'g-row g-wrap' },
        h(Icon, { name: 'lock', size: 22, className: 'g-muted' }),
        h('div', { className: 'g-grow' },
          h('b', null, tx('এই পর্যায় এখনো খোলেনি', 'This stage is not open yet')),
          h('div', { className: 'g-muted' }, bs ? tx(`বাকি: ${bs.action[0]} — ${roleName(bs.role)} (পর্যায় ${toBn(stageOfStep(bs.id).n)})`, `Missing: ${bs.action[1]} — ${roleName(bs.role)} (stage ${stageOfStep(bs.id).n})`)
            : d ? tx(`দলিলটি এখন “${t(`stages.${d.stage}`)}” অবস্থায় — পর্যায় ${toBn(stageById(deedStageId(d)).n)}`, `The deed is now “${t(`stages.${d.stage}`)}” — stage ${stageById(deedStageId(d)).n}`) : '')),
        guided && b != null ? h(Btn, { kind: 'primary', disabled: busy, 'data-testid': 'stage-blocked-open', onClick: async () => { setBusy(true); try { await jump(b); } finally { setBusy(false); } } }, tx('বাকি কাজটি খুলুন', 'Open the missing task')) : null,
        guided ? h(Btn, { disabled: busy, 'data-testid': 'stage-blocked-preview', onClick: async () => { setBusy(true); try { await jump(k, { preview: true }); } finally { setBusy(false); } } }, tx('প্রস্তুত নমুনায় খুলুন', 'Open in a prepared sample')) : null,
        !guided && d ? h(L.ui.Link, { href: stageHref(deedStageId(d), d.id), className: 'g-btn g-btn-primary', 'data-testid': 'stage-blocked-current' }, tx('বর্তমান পর্যায় খুলুন', 'Open the current stage')) : null));
  }
  function StageComplete({ stage, guided, deedId }) {
    const nextStage = STAGE6[stage.n] || null;
    // Stage 6 has no finish panel: the approved record, search and lineage stay the working view (Monitoring is in the strip).
    if (stage.id === 'find-use') return null;
    return h('div', { className: 'g-upcoming is-done', 'data-testid': 'stage-complete' }, h(Icon, { name: 'check', size: 16 }), tx('এই পর্যায় সম্পন্ন।', 'This stage is complete.'),
      nextStage ? h(L.ui.Link, { href: stageHref(nextStage.id, deedId), className: guided && inPreview() ? 'g-btn g-btn-sm g-btn-primary' : 'g-rcpt-more', 'data-testid': 'stage-complete-next' }, tx(`পর্যায় ${toBn(nextStage.n)}: ${nextStage.bn}`, `Stage ${nextStage.n}: ${nextStage.en}`), guided && inPreview() ? h(Icon, { name: 'arrowR', size: 15 }) : null) : null);
  }
  /** Stage 6: the selected record stays pinned above the search results. */
  function PinnedRecord({ d, href }) {
    return h('div', { className: 'g-pin', 'data-testid': 'stage-pinned' }, h(Icon, { name: 'pin', size: 16 }),
      tx('নির্বাচিত রেকর্ড: ', 'Selected record: '), h('b', null, tx(`দলিল ${deedLabel(d)}`, `Deed ${deedLabel(d)}`)), d?.recordId ? h('span', { className: 'g-mono' }, d.recordId) : null,
      h('span', { className: 'g-sp' }), h(L.ui.Link, { href, className: 'g-btn g-btn-sm', 'data-testid': 'stage-pinned-open' }, tx('রেকর্ডে ফিরুন', 'Back to the record')));
  }

  async function stagePage(stageId, deedId, search) {
    const user = await requireUser();
    const stage = stageById(stageId);
    if (!stage) L.session.redirect('/');
    const guided = repo.t0().active;
    const d = stage.deed ? repo.bT(deedId || focusDeedId()) : (repo.fH(BATCH)?.separatedAt ? repo.bT(focusDeedId()) : null);
    if (stage.deed && !d) return h(ScopeDenied, { user });
    if (d && G.outOfScope && G.outOfScope(user, d)) return G.ScopeDenied ? h(G.ScopeDenied, { user, deed: d }) : h(L.ui.AccessDenied, { user });
    const c = { book: repo.QY(d?.bookId || BOOK), batch: repo.fH(d?.batchId || BATCH), deed: d };
    const tasks = tasksFor(stageId, c);
    const ready = stagePrereqMet(stageId, c);
    const act = ready ? activeTask(tasks) : null;
    const openId = typeof search.task === 'string' ? search.task : null;
    const openTask = openId ? tasks.find((x) => x.id === openId && x.done && TASK_VIEW[x.id]) : null;
    let activeEl = null;
    let extra = null;
    if (act && TASK_VIEW[act.id] && !(stageId === 'find-use')) activeEl = await TASK_VIEW[act.id](d);
    const openEl = openTask ? await TASK_VIEW[openTask.id](d) : null;
    if (stageId === 'find-use' && ready) {
      const q = typeof search.q === 'string' ? search.q : '';
      const view = typeof search.view === 'string' ? search.view : '';
      const focus = d.id === focusDeedId();
      if (guided && focus && (!inPreview() || (G.isPresenting && G.isPresenting())) && user.role === 'search') {
        markVisited('archive');
        if (q) markVisited('search');
      }
      const here = stageHref('find-use', d.id);
      if (view === 'lineage') {
        const sp = { ...search }; delete sp.view;
        extra = h('div', { style: { display: 'grid', gap: 12 } }, h(PinnedRecord, { d, href: here }), h(L.pages.LineagePage, { params: Promise.resolve({}), searchParams: Promise.resolve(sp) }));
      } else {
        // One search box (the archive search itself); results directly under it. Before a search the approved record
        // is the working view; after a search the selected record stays one click away.
        extra = h('div', { className: 'g-find', 'data-testid': 'stage-find' },
          q ? h(PinnedRecord, { d, href: here }) : null,
          await call('/w/search', {}, q ? { q } : {}),
          q ? null : await TASK_VIEW.archive(d));
      }
    }
    const blocked = !ready ? h(StageBlocked, { stage, c, guided }) : null;
    const allDone = ready && tasks.every((x) => x.done);
    const complete = allDone ? h(StageComplete, { stage, guided, deedId: d?.id }) : null;
    return h(StagePage, { stage, c, tasks, act: stageId === 'find-use' ? null : act, user, guided, activeEl, openEl, openId: openTask ? openTask.id : null, blocked, extra, complete, deedId: d?.id });
  }

  route('/w/stage/:stageId', async ({ params, searchParams }) => { const { stageId } = await params; return stagePage(stageId, null, (await searchParams) || {}); });
  route('/w/stage/:stageId/:deedId', async ({ params, searchParams }) => { const { stageId, deedId } = await params; return stagePage(stageId, deedId, (await searchParams) || {}); });

  // ================================================================== old task routes open the stage workspace (both modes)
  const redirectRoute = (pattern, fn) => L.routes.unshift({ pattern, page: async (props) => { const p = await props.params; const sp = (await props.searchParams) || {}; const to = fn(p, sp); if (to) L.session.redirect(to); return ORIG[pattern] ? ORIG[pattern](props) : h(L.ui.AccessDenied, { user: await requireUser() }); }, workspace: true });
  ['register', 'handover', 'intake'].forEach((x) => redirectRoute(`/w/records/:bookId/${x}`, (p) => (p.bookId === BOOK ? `/w/stage/register-assign${x === 'register' ? '' : `?task=${x}`}` : null)));
  ['release', 'return'].forEach((x) => redirectRoute(`/w/records/:bookId/${x}`, (p) => (p.bookId === BOOK ? stageHref('return-read', focusDeedId()) : null)));
  ['capture', 'enhance', 'separate'].forEach((x) => redirectRoute(`/w/batch/:batchId/${x}`, (p) => (p.batchId === BATCH ? '/w/stage/scan-organize' : null)));
  redirectRoute('/w/read/:deedId', (p) => stageHref('return-read', p.deedId));
  redirectRoute('/w/text/:deedId', (p) => stageHref('review-index', p.deedId));
  ['/w/indexing/:deedId', '/w/review/:deedId', '/w/approval/:deedId', '/w/archived/:deedId'].forEach((pat) => redirectRoute(pat, (p) => { const d = repo.bT(p.deedId); return d ? stageHref(deedStageId(d), d.id) : null; }));
  // Direct archive-record links are scope-guarded like the stage routes.
  L.routes.unshift({ pattern: '/w/archive/:deedId', workspace: true, page: async (props) => {
    const user = await requireUser();
    const { deedId } = await props.params;
    const d = repo.bT(deedId);
    if (!d || outOfScope(user, d)) return h(ScopeDenied, { user });
    return h(L.pages.ArchiveRecordPage, props);
  } });
  // Guided mode keeps search and the documented history inside stage 6, so the selected record is never lost.
  L.routes.unshift({ pattern: '/w/search', workspace: true, page: async (props) => {
    const sp = (await props.searchParams) || {};
    if (repo.t0().active) L.session.redirect(`${stageHref('find-use', focusDeedId())}${sp.q ? `?q=${encodeURIComponent(sp.q)}` : ''}`);
    return ORIG['/w/search'](props);
  } });
  L.routes.unshift({ pattern: '/w/lineage', workspace: true, page: async (props) => {
    const sp = (await props.searchParams) || {};
    if (repo.t0().active) L.session.redirect(`${stageHref('find-use', focusDeedId())}?${new URLSearchParams({ ...sp, view: 'lineage' }).toString()}`);
    return h(L.pages.LineagePage, props);
  } });
  // After a bundle decision the bundle opens its queue; in guided mode the journey continues in the stage instead.
  const QUEUE_INTERCEPT = ['/w/indexing', '/w/review', '/w/approval'].map((pattern) => ({ pattern, workspace: true, guidedOnly: true, page: async () => {
    const k = nextJourneyIdx();
    L.session.redirect(k != null ? STEPS[k].href : stageHref('find-use', focusDeedId()));
    return null;
  } }));
  function syncQueueIntercepts(active) {
    const has = L.routes.some((r) => r.guidedOnly);
    if (active && !has) L.routes.unshift(...QUEUE_INTERCEPT);
    if (!active && has) for (let i = L.routes.length - 1; i >= 0; i--) if (L.routes[i].guidedOnly) L.routes.splice(i, 1);
  }

  // ================================================================== presenter menu (header)
  function PresenterMenu({ onClose }) {
    const toast = L.ui.useToast();
    const jump = useJump();
    const [confirmReset, setConfirmReset] = R.useState(false);
    const [busy, setBusy] = R.useState(false);
    const ref = R.useRef(null);
    const prev = inPreview();
    const status = stepStatus();
    const s = snap();
    const cur = Math.max(0, Math.min(repo.t0().step, STEPS.length - 1));
    const curStage = stageOfStep(STEPS[cur].id);
    const notes = curStage ? curStage.steps.map((id) => STEPS[stepIdx(id)]).filter((x) => x.note) : [];
    const wrap = (fn) => async () => { if (busy) return; setBusy(true); try { await fn(); } finally { setBusy(false); } };
    R.useEffect(() => {
      const k = (e) => { if (e.key === 'Escape') { onClose(); const b = document.querySelector('[data-testid="presenter-menu"]'); if (b) b.focus(); } }; // DU-11: focus returns to the opener
      window.addEventListener('keydown', k);
      requestAnimationFrame(() => ref.current?.querySelector('button')?.focus());
      return () => window.removeEventListener('keydown', k);
    }, []);
    return h('div', { className: 'g-menu', role: 'dialog', 'aria-label': tx('উপস্থাপকের মেনু', 'Presenter menu'), 'data-testid': 'presenter-menu-panel', ref },
      h('div', { className: 'g-menu-h' }, h('b', null, tx('ছয়টি পর্যায়', 'Six stages')), h('span', { className: 'g-sp' }), h('button', { type: 'button', className: 'g-iconbtn', onClick: onClose, 'aria-label': tx('বন্ধ', 'Close'), 'data-testid': 'presenter-menu-close' }, h(Icon, { name: 'x', size: 16 }))),
      h('ol', { className: 'g-menu-steps' }, STAGE6.map((sg) => {
        const k = stepIdx(sg.steps[0]);
        const needsPreview = !prev && liveBlocker(k) != null;
        const idxs = sg.steps.map(stepIdx).filter((i) => !(STEPS[i].skipped && STEPS[i].skipped(s)));
        const done = idxs.every((i) => status[i]);
        const firstOpenHere = idxs.find((i) => !status[i]);
        return h('li', { key: sg.id },
          h('button', { type: 'button', disabled: busy, className: cx(done && 'done', curStage?.id === sg.id && 'cur'), 'data-testid': `presenter-stage-${sg.id}`,
            onClick: wrap(async () => { onClose(); if (done) L.nav.navigate(stageHref(sg.id)); else await jump(firstOpenHere != null ? firstOpenHere : k, { preview: needsPreview }); }) },
            h('span', { className: 'n' }, done ? '✓' : num(sg.n)),
            h('span', { className: 'g-grow' }, tx(sg.bn, sg.en), needsPreview ? h('span', { className: 'g-prev-tag' }, tx('প্রস্তুত নমুনা', 'Prepared sample')) : null,
              h('small', null, idxs.map((i) => `${status[i] ? '✓' : '○'} ${tx(STEPS[i].title[0], STEPS[i].title[1])}`).join(' · ')))));
      })),
      notes.length ? h('div', { className: 'g-menu-note', 'data-testid': 'presenter-note' }, h(Icon, { name: 'info', size: 16 }), h('div', null, notes.map((x) => h('p', { key: x.id }, tx(x.note[0], x.note[1]))))) : null,
      h('div', { className: 'g-menu-note' }, h(Icon, { name: 'info', size: 16 }), h('div', null,
        h('p', null, h('b', null, tx('সংশোধনের পথ দেখাতে: ', 'To show the correction path: ')), tx('পর্যায় ৪-এ দাগ ৩৪৩ রেখেই চেকারকে পাঠান; চেকার পুনরায় লিখে অমিল ধরবেন ও ঘরভিত্তিক কারণসহ ফেরত দেবেন।', 'In stage 4 send dag 343 unchanged; the Checker re-keys it, finds the mismatch and returns it with a field-level reason.')),
        h('p', null, h('b', null, tx('ক্ষতিগ্রস্ত নথি দেখাতে: ', 'To show a damaged record: ')), tx('যেকোনো পর্যায়ের “নমুনা” থেকে “ক্ষতিগ্রস্ত রেকর্ড” খুলুন — মূল রেকর্ড অপরিবর্তিত থাকে।', 'Open “Damaged record” from “Samples” in any stage — the main record stays unchanged.')))),
      prev ? h('div', { className: 'g-menu-prev' }, h(Btn, { kind: 'primary', size: 'sm', icon: 'arrowL', 'data-testid': 'presenter-menu-exit-preview', onClick: wrap(async () => { onClose(); await exitPreview(); }) }, tx('আমার যাত্রায় ফিরুন', 'Return to my journey'))) : null,
      h('div', { className: 'g-menu-actions' },
        h(Btn, { size: 'sm', icon: 'grid', 'data-testid': 'presenter-monitoring', onClick: wrap(async () => { onClose(); await openMonitoring(); }) }, tx('প্রকল্প পর্যবেক্ষণ', 'Project Monitoring')),
        h(Btn, { size: 'sm', icon: 'folder', 'data-testid': 'presenter-cases', onClick: () => { onClose(); L.nav.navigate('/cases'); } }, tx('নমুনা কেস', 'Sample cases')),
        h(Btn, { size: 'sm', icon: 'info', 'data-testid': 'presenter-overview', onClick: () => { onClose(); L.nav.navigate('/overview'); } }, tx('ওভারভিউ ও সীমাবদ্ধতা', 'Overview & limits')),
        h(Btn, { size: 'sm', icon: 'reset', 'data-testid': 'presenter-reset', onClick: () => setConfirmReset(true) }, tx('রিসেট', 'Reset')),
        h(Btn, { size: 'sm', icon: 'power', 'data-testid': 'presenter-exit', onClick: wrap(async () => { onClose(); await exitGuided(); }) }, tx('রোল মোডে যান', 'Exit to role mode'))),
      h('div', { className: 'g-menu-foot' }, tx('প্রদর্শনী প্রোটোটাইপ প্রস্তুতকারী: Riseup Labs · সরকারি অনুমোদন বা চুক্তি বোঝায় না', 'Demonstration prototype by Riseup Labs · implies no government endorsement or contract')),
      h(L.ui.ConfirmDialog, {
        open: confirmReset, title: tx('প্রদর্শনী রিসেট করবেন?', 'Reset the demonstration?'),
        body: tx('সব প্রদর্শনী কার্যক্রম মুছে প্রাথমিক অবস্থায় ফিরবে। পর্যায় ১ থেকে আবার শুরু হবে।', 'All demonstration activity is cleared and the seed state restored. The demonstration restarts at stage 1.'),
        confirmLabel: tx('রিসেট করুন', 'Reset'), tone: 'danger', onClose: () => setConfirmReset(false),
        onConfirm: wrap(async () => { setConfirmReset(false); onClose(); showReceipt(null); const r = await resetAll(); if (r && r.ok) { if (G.markAssetsCurrent) G.markAssetsCurrent(); } if (r && r.ok) toast('success', tx('প্রদর্শনী প্রাথমিক অবস্থায় ফিরেছে', 'Demonstration restored to the seed state')); }),
      }));
  }

  // ================================================================== workspace shell (replaces the bundle's layout)
  function PreviewBand() {
    const [busy, setBusy] = R.useState(false);
    const toast = L.ui.useToast();
    return h('div', { className: 'g-prevband', role: 'status', 'data-testid': 'preview-band' },
      h(Icon, { name: 'info', size: 18 }),
      h('span', { className: 'g-grow' }, h('b', null, tx('ডেমো নমুনা — প্রস্তুত প্রেক্ষাপট', 'Demo sample — prepared context')), ' ', tx('আগের কাজগুলো উদাহরণ তথ্যে আলাদা কপিতে প্রস্তুত — এখানে কাজ চালিয়ে দেখানো যায়, কিন্তু কিছুই প্রকৃত রেকর্ডে যায় না। আপনার যাত্রা সংরক্ষিত ও অপরিবর্তিত।', 'Earlier tasks were prepared with example inputs in a separate copy — you can keep working here, but nothing reaches the real record. Your journey is saved and unchanged.')),
      h(Btn, { kind: 'primary', size: 'sm', icon: 'arrowL', disabled: busy, 'aria-busy': busy || undefined, 'data-testid': 'preview-exit', onClick: async () => { setBusy(true); try { await exitPreview(); if (G.takeLostJourney && G.takeLostJourney()) toast('error', tx('সংরক্ষিত যাত্রা পাওয়া যায়নি — প্রস্তুত নমুনার তথ্য গ্রহণ না করে ডেমো নতুন করে শুরু হয়েছে।', 'The saved journey was not found — the demo restarted cleanly instead of keeping the prepared example data.')); } finally { setBusy(false); } } }, busy ? h(R.Fragment, null, h('span', { className: 'g-spin', 'aria-hidden': true }), tx('লাইভ অবস্থা ফেরানো হচ্ছে…', 'Restoring the live state…')) : tx('আমার যাত্রায় ফিরুন', 'Return to my journey')));
  }
  // B-10: a handoff reaches the recipient. The first open task of the sample book's journey is shown to the role that owns
  // it ("Awaiting you", opens the real task screen); every other role sees whose turn it is. Read-only: it changes nothing.
  function RoleHandoff({ user }) {
    const status = stepStatus();
    if (status.every(Boolean)) return null;
    let st = STEPS[firstOpen(status)];
    if (!st) return null;
    const bk = repo.QY && repo.QY(BOOK);
    if (st.id === 'intake' && G.holdOpen && G.holdOpen(bk)) st = { ...st, role: 'rk', title: ['স্থগিত বইয়ের সিদ্ধান্ত (মুক্ত / বহাল / তাকে ফেরত)', 'Decide the book on hold (release / keep / return)'] };
    // DU-05: name the record the task is about, so it is never read as the next step of the page being viewed.
    const onDeed = /\/w\/stage\/(return-read|review-index|verify-approve|find-use)\//.test(st.href) && st.id !== 'release' && st.id !== 'return';
    const dd = onDeed ? repo.bT(focusDeedId()) : null;
    const yr = bk ? toBn(bk.yearFrom) : '';
    const obj = dd ? tx(`দলিল ${deedLabel(dd)}`, `Deed ${deedLabel(dd)}`) : bk ? tx(`বই ${bk.bookNo}/${yr}`, `Book ${G.toAscii ? G.toAscii(bk.bookNo) : bk.bookNo}/${bk.yearFrom}`) : '';
    const title = tx(st.title[0], st.title[1]);
    const full = obj ? `${obj} · ${title}` : title;
    if (st.role === user.role) {
      return h(L.ui.Link, { href: st.href, className: 'g-rolebar-task is-mine', title: full, 'data-testid': 'role-task-open' },
        h('b', null, tx('আপনার অপেক্ষায়:', 'Awaiting you:')), h('span', { className: 'g-rolebar-task-t' }, full), h(Icon, { name: 'arrowR', size: 15 }));
    }
    return h('span', { className: 'g-rolebar-task', title: `${obj ? obj + ' · ' : ''}${roleName(st.role)} — ${title}`, 'data-testid': 'role-task-next' },
      obj ? h('span', { className: 'g-rolebar-task-obj' }, obj) : null, tx('পরবর্তী:', 'Next:'), h('b', null, roleName(st.role)), h('span', { className: 'g-rolebar-task-t' }, '— ' + title));
  }
  // Role mode: daily work, no presentation controls. Identity and office, the own worklist, one "Switch demo role" link.
  function RoleBar({ user }) {
    const home = (L.ROLE_HOME && L.ROLE_HOME[user.role]) || '/select-role';
    const off = user.officeId ? reference.RA(user.officeId) : null;
    const scope = off ? tx(off.nameBn, off.nameEn) : user.district ? tx(`${t(`common.${user.district}`)} জেলা`, `${t(`common.${user.district}`)} district`) : tx('জাতীয় পর্যায়', 'National');
    return h('div', { className: 'g-rolebar', 'data-testid': 'role-bar' },
      h('span', { className: 'g-rolebar-id', title: `${roleName(user.role)} · ${uname(user)} · ${scope}`, 'aria-label': `${roleName(user.role)}, ${uname(user)}, ${tx('দায়িত্বের পরিধি', 'scope')}: ${scope}`, 'data-testid': 'role-identity' }, h(Icon, { name: 'shield', size: 16 }), h('span', null, tx('পরিধি:', 'Scope:')), h('b', null, scope)),
      h(L.ui.Link, { href: home, className: 'g-btn g-btn-sm g-btn-primary', 'data-testid': 'role-worklist' }, h(Icon, { name: 'list', size: 15 }), tx('আমার কাজের তালিকা', 'My worklist')),
      h(RoleHandoff, { user }),
      h('span', { className: 'g-sp' }),
      h(L.ui.Link, { href: '/cases', className: 'g-btn g-btn-sm g-rolebar-sec', title: tx('অনুশীলন নমুনা', 'Practice samples'), 'data-testid': 'nav-cases' }, h(Icon, { name: 'folder', size: 15 }), h('span', { className: 'g-rolebar-lbl' }, tx('অনুশীলন নমুনা', 'Practice samples'))),
      h(L.ui.Link, { href: '/select-role', className: 'g-btn g-btn-sm', 'data-testid': 'role-switch' }, h(Icon, { name: 'users', size: 15 }), tx('ডেমো ভূমিকা বদলান', 'Switch demo role')),
      h(L.ui.Link, { href: '/', className: 'g-btn g-btn-sm', 'data-testid': 'role-home' }, tx('হোম', 'Home')));
  }
  // Scans were re-generated (asset version stamp). A saved session that still points at the old bytes is offered a reset.
  const AV_KEY = 'lrmap-asset-version';
  let staleState = null; // null = unchecked, false = fine, number = stale page count
  const staleListeners = new Set();
  async function checkStale() {
    if (staleState !== null || !L.assets) return;
    staleState = false;
    try {
      if (localStorage.getItem(AV_KEY) === L.assets.version) return;
      const s = await L.assets.findStale();
      if (s.length) { staleState = s.length; staleListeners.forEach((fn) => fn(staleState)); } else localStorage.setItem(AV_KEY, L.assets.version);
    } catch (e) { staleState = false; }
  }
  G.markAssetsCurrent = () => { try { if (L.assets) localStorage.setItem(AV_KEY, L.assets.version); } catch (e) { /* storage unavailable */ } staleState = false; staleListeners.forEach((fn) => fn(false)); };
  function StaleBanner() {
    const [n, setN] = R.useState(staleState);
    const [busy, setBusy] = R.useState(false);
    R.useEffect(() => { staleListeners.add(setN); void checkStale(); return () => { staleListeners.delete(setN); }; }, []);
    if (!n) return null;
    return h('div', { className: 'g-prevband', role: 'alert', 'data-testid': 'asset-stale' }, h(Icon, { name: 'alert', size: 18 }),
      h('span', { className: 'g-grow' }, tx(`নমুনা স্ক্যানগুলো হালনাগাদ হয়েছে; সংরক্ষিত প্রদর্শনীর ${toBn(n)}টি পৃষ্ঠা পুরনো ইমেজ দেখায়। নতুন ইমেজে চালাতে প্রদর্শনী রিসেট করুন।`, `The sample scans were updated; ${n} page(s) of the saved demonstration point at the old images. Reset the demonstration to use the new images.`)),
      h(Btn, { kind: 'primary', size: 'sm', disabled: busy, 'data-testid': 'asset-stale-reset', onClick: async () => { setBusy(true); try { await resetAll(); G.markAssetsCurrent(); } finally { setBusy(false); } } }, tx('রিসেট করুন', 'Reset')),
      h(Btn, { size: 'sm', 'data-testid': 'asset-stale-dismiss', onClick: () => { staleState = false; setN(false); } }, tx('পরে', 'Later')));
  }
  const STAGE_ROUTE = /^\/w\/stage\/([a-z-]+)(?:\/([^/?]+))?/;
  L.renderWorkspace = ({ children, user, shell }) => {
    const pres = repo.t0();
    const guided = pres.active;
    syncQueueIntercepts(guided);
    const path = currentPath();
    if (guided && path.pathname === MONITOR && (!inPreview() || (G.isPresenting && G.isPresenting()))) markVisited('dashboard');
    const flips = takeTransitions();
    if (guided && flips.length) setTimeout(() => { void onStepsDone(flips); }, 0);
    const m = STAGE_ROUTE.exec(path.pathname);
    const routeStage = m ? m[1] : null;
    const routeDeed = m && m[2] ? repo.bT(decodeURIComponent(m[2])) : null;
    const strip = m || guided ? h(StageStrip, { guided, routeStage, deed: routeDeed, user }) : null;
    if (guided) {
      const onMonitor = path.pathname === MONITOR;
      return h('div', { className: 'min-h-screen g-root g-focus', 'data-testid': 'guided-shell' },
        h(GuidedHeader, { user, monitorBack: onMonitor ? () => { void closeMonitoring(); } : null }),
        onMonitor ? null : strip,
        onMonitor && G.AssistBar ? h('div', { className: 'g-monitor-assist' }, h(G.AssistBar, { stepId: 'dashboard' })) : null,
        inPreview() ? h(G.isPresenting && G.isPresenting() && G.PresentBand ? G.PresentBand : PreviewBand) : null,
        h(StaleBanner),
        h(HandoverReceipt),
        G.ExerciseHost ? h(G.ExerciseHost) : null,
        h('main', { className: 'g-shell-main' }, children));
    }
    return h('div', { className: 'min-h-screen g-root' },
      h(L.ui.Header, { user, notifications: shell.notifications, unread: shell.unread }),
      h('div', { className: 'flex' },
        h(R.Suspense, null, h(L.ui.Sidebar, { user, counters: shell.counters })),
        h('div', { className: 'flex min-w-0 flex-1 flex-col' },
          h(RoleBar, { user }),
          inPreview() ? h(G.isPresenting && G.isPresenting() && G.PresentBand ? G.PresentBand : PreviewBand) : null,
          h(StaleBanner),
          h(HandoverReceipt),
          G.ExerciseHost ? h(G.ExerciseHost) : null,
          h('main', { className: 'g-shell-main' }, children),
          h('footer', { className: 'g-foot' }, h('span', null, t('common.disclaimer')), h('span', { className: 'ml-auto' }, t('common.prepared_by'))))));
  };

  Object.assign(G, { STAGE6, stageById, stageOfStep, stageHref, deedStageId, tasksFor, showReceipt, openMonitoring, closeMonitoring, ACTION_LABEL });
})();
