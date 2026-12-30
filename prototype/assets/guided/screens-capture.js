/*
 * LRMAP guided workflow layer — opening screen, workflow overview and the physical-record / capture steps:
 *   /                                   opening screen
 *   /overview                           five-phase workflow overview
 *   /w/records/:bookId/handover         step 1  Record Handover            (Record Keeper)
 *   /w/records/:bookId/intake           step 2  Inventory and Assignment   (Site Coordinator)
 *   /w/batch/:batchId/capture           step 3  Scan and Capture           (Scanning Operator)
 *   /w/batch/:batchId/enhance           step 4  Image Enhancement          (Scanning Operator)
 *   /w/batch/:batchId/separate          step 5  Document Separation        (Scanning Operator)
 */
(function () {

  // The stored enhancement log is in English; Bangla mode shows it in words and Bangla digits.
  const enhBn = (x) => String(x || '')
    .replace(/noise reduction \(3×3 median\)/g, 'নয়েজ হ্রাস (৩×৩ মিডিয়ান)').replace(/brightness/g, 'উজ্জ্বলতা').replace(/contrast/g, 'কনট্রাস্ট')
    .replace(/grayscale/gi, 'গ্রেস্কেল').replace(/rotate(d)? left/gi, 'বামে ঘোরানো').replace(/rotate(d)? right/gi, 'ডানে ঘোরানো').replace(/margin crop/gi, 'মার্জিন ক্রপ')
    .replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);  'use strict';
  const G = window.LRMAP && window.LRMAP.guided;
  if (!G) return;
  const { h, R, L, Icon, tx, num, toBn, t, fmt, cx, BOOK, BATCH, STEPS, PHASES, DEMO_SETS, userById, userForRole, uname, roleName, isGov,
    useRun, Btn, Chip, Panel, Note, TaskHead, ActionBar, DoneBanner, WrongRole, Waiting, route, requireUser } = G;
  // DU-19: stored Bangla catalogue strings shown in English mode without Bangla words or digits.
  const enDigits = (v) => tx(String(v ?? ''), G.toAscii ? G.toAscii(String(v ?? '')) : String(v ?? ''));
  const volLabel = (v) => tx(String(v ?? ''), (G.toAscii ? G.toAscii(String(v ?? '')) : String(v ?? '')).replace(/খণ্ড/g, 'Vol.'));
  const { repo, reference } = L;
  const office = (id) => reference.RA(id);
  const officeName = (id) => { const o = office(id); return o ? tx(o.nameBn, o.nameEn) : id; };
  const condLabel = (c) => (c ? t(`common.cond_${c}`) : t('common.cond_unassessed'));

  // ================================================================== opening screen
  function Landing() {
    const [busy, setBusy] = R.useState(false);
    const [more, setMore] = R.useState(false);
    const [bounds, setBounds] = R.useState(false);
    const go = async (fn) => { if (busy) return; setBusy(true); try { await fn(); } finally { setBusy(false); } };
    const presenting = !!(G.isPresenting && G.isPresenting());
    const status = G.stepStatus();
    const started = status.some(Boolean) && !presenting;
    const S6 = G.STAGE6 || [];
    const k = started ? G.firstOpen(status) : null;
    const nextStage = k != null && G.stageOfStep ? G.stageOfStep(STEPS[k].id) : null;
    const allDone = started && S6.length && S6.every((sg) => sg.steps.every((id) => { const i = STEPS.findIndex((x) => x.id === id); return status[i] || (STEPS[i].skipped && STEPS[i].skipped(G.snap())); }));
    const BOUNDS = [
      ['কাজ করে (ব্রাউজারে)', 'Working (in this browser)', 'কর্মপ্রবাহের নিয়ম, ভূমিকা হস্তান্তর, অডিট ট্রেইল ও হ্যাশ-চেইন, SHA-256 চেকসাম, ইমেজ এনহান্সমেন্ট (ক্যানভাস), নিয়মভিত্তিক সার্চ, JSON/CSV ডাউনলোড।', 'Workflow rules, role hand-overs, audit trail and hash chain, SHA-256 checksums, image enhancement (canvas), rule-based search, JSON/CSV downloads.'],
      ['রেকর্ড করা / সিমুলেটেড', 'Recorded / simulated', 'ছাপা নমুনার OCR — আগে রেকর্ড করা Tesseract ফলাফল (লাইভ নয়)। হাতের লেখার মতো দলিল ১২৫৪ — ফন্ট থেকে তৈরি সিমুলেটেড পৃষ্ঠা ও প্রস্তুত সিমুলেটেড OCR, কোনো আস্থা স্কোর নেই। স্ক্যানার সংযোগ ও মক RRP ইন্টারফেস — সিমুলেটেড।', 'OCR of the printed sample — a previously recorded Tesseract result (not live). Handwriting-style deed 1254 — font-derived simulated pages and a prepared simulated OCR result with no confidence score. Scanner connection and the mock RRP interface — simulated.'],
      ['নেই (প্রোডাকশন লক্ষ্য)', 'Not included (production target)', 'প্রকৃত হাতের লেখা শনাক্তকরণ (HTR) বা AI, সার্ভার/API, প্রকৃত লগইন, PDF/A আউটপুট, দীর্ঘমেয়াদি সংরক্ষণ প্রমাণ, সরকারি RRP সংযোগ।', 'Real handwriting recognition (HTR) or AI, servers/APIs, real login, PDF/A output, long-term preservation proof, a government RRP connection.'],
    ];
    // One primary per state: Start (fresh), Resume (unfinished, with a guarded Restart), Start a new demo (all approved).
    // There is no separate "completed demonstration" experience: approved records stay available in search and role queues.
    const [confirmNew, setConfirmNew] = R.useState(false);
    const startLabel = !started ? tx('নির্দেশিত ইন্টারঅ্যাকটিভ ডেমো', 'Interactive Guided Demo')
      : allDone ? tx('নতুন ডেমো শুরু করুন', 'Start a new demo') : tx('ডেমো চালিয়ে যান', 'Resume the demo');
    const startSub = !started ? tx('৬টি পর্যায় নিজে চালান · ডেমো সহায়তাসহ প্রায় ৫–৭ মিনিট', 'Run the 6 stages yourself · about 5–7 minutes with Demo Assist')
      : nextStage && !allDone ? tx(`পরবর্তী: পর্যায় ${toBn(nextStage.n)} — ${nextStage.bn}`, `Next: stage ${nextStage.n} — ${nextStage.en}`) : tx('আগের রান মুছে পর্যায় ১ থেকে শুরু', 'Clears the previous run and starts at stage 1');
    const restartRun = async () => { const r = await G.resetAll(); if (r && r.ok && G.markAssetsCurrent) G.markAssetsCurrent(); await G.startGuided(); };
    const openSearch = async () => { await L.act.setPresenter(false); await L.act.switchRole('search'); L.nav.navigate('/w/search'); };
    return h('div', { className: 'g-land3 g-root', 'data-testid': 'landing' },
      h('header', { className: 'g-land3-head' },
        h('img', { className: 'g-gh-emblem is-logo', src: 'assets/brand/ministry-emblem.png', alt: tx('গণপ্রজাতন্ত্রী বাংলাদেশ সরকারের প্রতীক', 'Emblem of the Government of the People’s Republic of Bangladesh'), 'data-testid': 'landing-emblem' }),
        h('div', { className: 'g-land3-mast' },
          h('b', null, tx(t('common.ministry_bn'), t('common.ministry_en'))),
          h('span', null, tx('ভূমি নিবন্ধন ব্যবস্থাপনা স্বয়ংক্রিয়করণ প্রকল্প (LRMAP)', 'Land Registration Management Automation Project (LRMAP)'))),
        h('span', { className: 'g-sp' }),
        h(L.ui.LangToggle, {})),
      h('main', { className: 'g-land3-main' },
        h('div', { className: 'g-land3-text' },
          h('div', { className: 'g-land3-chip' }, tx('প্রদর্শনী প্রোটোটাইপ · কাল্পনিক তথ্য', 'Demonstration prototype · fictional data')),
          h('h1', { 'data-testid': 'landing-title' }, tx('দলিল ডিজিটাইজেশন ও আর্কাইভিং', 'Deed Digitization & Archiving')),
          h('p', { className: 'lead' }, tx('রেকর্ড রুমের একটি বালাম বই থেকে যাচাইকৃত, অনুসন্ধানযোগ্য আর্কাইভ রেকর্ড — প্রতিটি পর্যায়ে কে কাজ করেন এবং কাজটি কার কাছে যায়।', 'From a register book in the record room to a verified, searchable archive record — who does the work at each stage and who receives it next.')),
          h('ol', { className: 'g-land3-stages', 'aria-label': tx('ছয়টি পর্যায়', 'Six stages') }, S6.map((sg) => h('li', { key: sg.id, className: nextStage && nextStage.id === sg.id && started ? 'cur' : '' }, h('span', { className: 'n' }, num(sg.n)), tx(sg.bn, sg.en)))),
          h('div', { className: 'g-land3-entries' },
            // 2026-12-29: Assisted Presentation — one contextual click per screen, in its own fictional session copy.
            h('button', { type: 'button', className: 'g-land3-start is-present', disabled: busy, 'aria-busy': busy || undefined, 'data-testid': 'entry-present',
              onClick: () => go(async () => { if (presenting) { const st = G.stepStatus(); await G.openStep(G.firstOpen(st)); } else await G.startPresentation('handwritten', 0); }) },
              h(Icon, { name: 'play', size: 22 }), h('span', null, presenting ? tx('সহায়ক উপস্থাপনা চালিয়ে যান', 'Resume Assisted Presentation') : tx('সহায়ক উপস্থাপনা', 'Assisted Presentation'),
                h('small', null, presenting ? tx('উপস্থাপনা সেশন খোলা — আলাদা কপিতে', 'A presentation session is open — in a separate copy') : tx('প্রতিটি পর্দার কাজ এক ক্লিকে · প্রায় ৫–৭ মিনিট', 'Each screen’s work in one click · about 5–7 minutes')))),
            presenting ? h('button', { type: 'button', className: 'g-land3-start is-alt', disabled: busy, 'data-testid': 'entry-guided', onClick: () => go(async () => { await G.exitPresentation(); await G.startGuided(); }) },
              h(Icon, { name: 'edit', size: 22 }), h('span', null, tx('নির্দেশিত ইন্টারঅ্যাকটিভ ডেমো', 'Interactive Guided Demo'), h('small', null, tx('উপস্থাপনা বন্ধ করে আপনার সংরক্ষিত যাত্রা খোলে', 'Closes the presentation and opens your saved journey'))))
            : G.inPreview() ? h('button', { type: 'button', className: 'g-land3-start', disabled: busy, 'aria-busy': busy || undefined, 'data-testid': 'entry-return', onClick: () => go(() => G.exitPreview()) },
              h(Icon, { name: 'arrowL', size: 22 }), h('span', null, tx('আমার যাত্রায় ফিরুন', 'Return to my journey'), h('small', null, tx('একটি প্রস্তুত নমুনা খোলা আছে — আপনার যাত্রা সংরক্ষিত', 'A prepared sample is open — your journey is saved'))))
            : h('button', { type: 'button', className: 'g-land3-start is-alt', disabled: busy, 'aria-busy': busy || undefined, 'data-testid': 'entry-guided', onClick: () => (allDone ? setConfirmNew(true) : go(G.startGuided)) },
              h(Icon, { name: allDone ? 'reset' : 'play', size: 22 }), h('span', null, startLabel, h('small', null, startSub))),
            h('button', { type: 'button', className: 'g-land3-start is-alt', disabled: busy, 'data-testid': 'entry-enter', onClick: () => go(async () => { if (presenting) await G.exitPresentation(); await L.act.setPresenter(false); L.nav.navigate('/select-role'); }) },
              h(Icon, { name: 'users', size: 22 }), h('span', null, tx('ভূমিকাভিত্তিক কর্মক্ষেত্র', 'Role-Based Workspaces'), h('small', null, tx('প্রতিটি ভূমিকার নিজের কাজের তালিকা — প্রদর্শনী নির্দেশনা ছাড়া', 'Each role’s own worklist — no presentation guidance'))))),
          started && !G.inPreview() ? h('div', { className: 'g-land3-runline', 'data-testid': 'entry-runline' },
            allDone ? h(R.Fragment, null, h(Icon, { name: 'check', size: 16 }), tx('আগের রানের দলিল অনুমোদিত — সার্চ ও ভূমিকার তালিকায় পাওয়া যাবে। ', 'The previous run’s deed is approved — available in search and role worklists. '),
              h('button', { type: 'button', className: 'g-linkbtn', disabled: busy, 'data-testid': 'entry-search', onClick: () => go(openSearch) }, tx('অনুমোদিত রেকর্ড খুঁজুন', 'Search approved records')))
              : h(R.Fragment, null, tx('একটি ডেমো রান চলছে। ', 'A demo run is in progress. '), h('button', { type: 'button', className: 'g-linkbtn', disabled: busy, 'data-testid': 'entry-restart', onClick: () => setConfirmNew(true) }, tx('নতুন করে শুরু করুন', 'Start again')))) : null,
          h('div', { className: 'g-land3-sec' },
            h('button', { type: 'button', className: 'g-btn g-btn-sm', disabled: busy, 'data-testid': 'entry-monitoring', onClick: () => go(async () => { await L.act.setPresenter(false); await G.openMonitoring(); }) }, h(Icon, { name: 'chart', size: 18 }), tx('প্রকল্প পর্যবেক্ষণ', 'Project Monitoring')),
            h('div', { className: 'g-land3-more' },
              h('button', { type: 'button', className: 'g-btn', 'aria-expanded': more, 'data-testid': 'entry-more', onClick: () => setMore((v) => !v) }, h(Icon, { name: 'menu', size: 18 }), tx('আরও', 'More')),
              more ? h('div', { className: 'g-land3-menu', role: 'menu' },
                h('button', { type: 'button', role: 'menuitem', 'data-testid': 'entry-overview', onClick: () => L.nav.navigate('/overview') }, h(Icon, { name: 'grid', size: 16 }), tx('প্রকল্প ওভারভিউ', 'Project overview')),
                h('button', { type: 'button', role: 'menuitem', 'data-testid': 'entry-cases', onClick: () => L.nav.navigate('/cases') }, h(Icon, { name: 'folder', size: 16 }), tx('নমুনা কেস', 'Sample cases')),
                h('button', { type: 'button', role: 'menuitem', 'aria-expanded': bounds, 'data-testid': 'entry-bounds', onClick: () => { setBounds((v) => !v); setMore(false); } }, h(Icon, { name: 'info', size: 16 }), tx('প্রদর্শনীর সীমা', 'Demonstration limits'))) : null)),
          h(L.ui.ConfirmDialog, {
            open: confirmNew, title: allDone ? tx('নতুন ডেমো শুরু করবেন?', 'Start a new demo?') : tx('ডেমো নতুন করে শুরু করবেন?', 'Restart the demo?'),
            body: tx('বর্তমান রানের সব কার্যক্রম মুছে প্রাথমিক অবস্থায় ফিরবে, তারপর পর্যায় ১ খুলবে।', 'All activity of the current run is cleared and the seed state restored; stage 1 then opens.'),
            confirmLabel: tx('নতুন করে শুরু করুন', 'Start again'), tone: 'danger', onClose: () => setConfirmNew(false),
            onConfirm: () => { setConfirmNew(false); void go(restartRun); },
          }),
          bounds ? h('div', { className: 'g-land2-bounds', 'data-testid': 'landing-bounds' }, BOUNDS.map(([bn, en, dbn, den]) => h('div', { key: en }, h('b', null, tx(bn, en)), h('p', null, tx(dbn, den))))) : null),
        h('figure', { className: 'g-land3-fig' },
          h('img', { src: L.files.fileSrc('/demo-assets/register/book-07-spread.jpg'), alt: tx('কাল্পনিক বালাম বই নং ০৭ (১৯৮৫) — খোলা পাতা', 'Fictional register book 07 (1985) — open spread') }),
          h('figcaption', null, tx('বালাম বই নং ০৭ (১৯৮৫) · ময়মনসিংহ সদর — কাল্পনিক নমুনা', 'Register book 07 (1985) · Mymensingh Sadar — fictional specimen')))),
      h('footer', { className: 'g-land2-foot' },
        h('span', null, tx('সব তথ্য কাল্পনিক। সরকারি অনুমোদন বা চুক্তি প্রদান বোঝায় না। প্রতীক উপস্থাপনার জন্য সরবরাহকৃত। অফলাইনে চলে; তথ্য এই ব্রাউজারে সংরক্ষিত।', 'All data is fictional. Does not imply government endorsement or a contract award. Emblem supplied for this presentation. Runs offline; data is stored in this browser.')),
        h('span', { className: 'g-sp' }),
        h('span', { className: 'prep' }, tx('প্রোটোটাইপ প্রস্তুতকারী: Riseup Labs', 'Prototype prepared by Riseup Labs'))));
  }
  route('/', async function LandingPage() { return h(Landing); }, false);

  // ================================================================== workflow overview
  const PHASE_INFO = {
    1: { who: ['rk', 'sc'], input: ['রেকর্ড রুমের ক্যাটালগভুক্ত বালাম বই', 'Catalogued register books in the record room'], output: ['হস্তান্তর, অবস্থা মূল্যায়ন, ব্যাচ, ফেরত ও হেফাজত লগ', 'Handover, condition assessment, batch, return and custody log'] },
    2: { who: ['so'], input: ['বরাদ্দকৃত ব্যাচ ও ভৌত বই', 'Assigned batch and the physical book'], output: ['মূল ও উন্নত চিত্র; পৃথক দলিল খসড়া', 'Original and enhanced images; individual deed drafts'] },
    3: { who: ['so', 'maker'], input: ['দলিল খসড়ার পৃষ্ঠা', 'Deed draft pages'], output: ['শনাক্তকৃত ও পর্যালোচিত লেখা; কাঠামোবদ্ধ মেটাডেটা', 'Extracted and reviewed text; structured metadata'] },
    4: { who: ['checker', 'maker', 'approver'], input: ['মেকারের মেটাডেটা', 'Maker’s metadata'], output: ['যাচাইকৃত, সংশোধিত ও অনুমোদিত রেকর্ড', 'Verified, corrected and authorized record'] },
    5: { who: ['search', 'pd'], input: ['অনুমোদিত রেকর্ড', 'Approved records'], output: ['আর্কাইভ প্যাকেজ, অনুসন্ধান, দলিলের পূর্বসূত্র, ড্যাশবোর্ড', 'Archive package, search, deed lineage, dashboard'] },
  };
  const RESP = [
    ['rk', ['রেকর্ড শনাক্তকরণ, হস্তান্তর অনুমোদন, ফেরত স্বীকৃতি', 'Identifies records, authorizes handover, confirms return'], 'gov'],
    ['sc', ['গ্রহণ, তালিকা, অবস্থা মূল্যায়ন, ব্যাচ তৈরি, স্ক্যানিং বরাদ্দ', 'Receives, inventories, assesses condition, creates the batch, assigns scanning'], 'rul'],
    ['so', ['ধারণ, চিত্র উন্নয়ন, মান যাচাই, দলিল বিভাজন', 'Capture, enhancement, quality control, document separation'], 'rul'],
    ['maker', ['ওসিআর লেখা পর্যালোচনা ও মেটাডেটা প্রস্তুত', 'OCR text review and metadata preparation'], 'rul'],
    ['checker', ['স্বাধীন যাচাই (দায়িত্ব পৃথকীকরণ)', 'Independent verification (segregation of duties)'], 'rul'],
    ['approver', ['চূড়ান্ত পর্যালোচনা ও আর্কাইভে প্রকাশ', 'Final review and publication to the archive'], 'gov'],
    ['search', ['অনুমোদিত রেকর্ড অনুসন্ধান ও উদ্ধার', 'Retrieves approved records'], 'gov'],
    ['pd', ['অগ্রগতি ও মান পর্যবেক্ষণ', 'Monitors progress and quality'], 'gov'],
  ];
  function Overview() {
    const [tab, setTab] = R.useState('workflow');
    const [busy, setBusy] = R.useState(false);
    const status = G.stepStatus();
    const open = G.firstOpen(status);
    const allDone = status.every(Boolean);
    const curPhase = allDone ? null : STEPS[open].phase;
    const jump = G.useJump();
    const go = async (i) => { if (busy) return; setBusy(true); try { await jump(i, { preview: !G.inPreview() && G.liveBlocker(i) != null }); } finally { setBusy(false); } };
    return h('div', { className: 'g-ov g-root', 'data-testid': 'overview' },
      h('div', { className: 'g-ov-top' },
        h(L.ui.Link, { href: '/', className: 'g-row', 'data-testid': 'overview-home', style: { textDecoration: 'none', color: 'inherit' } }, h(Icon, { name: 'arrowL' }), h('b', null, tx('এলআরএমএপি', 'LRMAP'))),
        h('span', { className: 'g-muted g-small' }, tx('দলিল ডিজিটাইজেশন ও আর্কাইভিং সিস্টেম', 'Document Digitization & Archiving System')),
        h('span', { className: 'g-sp' }),
        h(Chip, { tone: 'amber' }, tx('ডেমো · কাল্পনিক তথ্য', 'Demo · fictional data')),
        h(L.ui.LangToggle, {}),
        h(Btn, { kind: 'primary', icon: 'play', disabled: busy, 'data-testid': 'overview-continue', onClick: () => go(open) }, status.some(Boolean) ? tx(`ধাপ ${num(open + 1)} থেকে চালিয়ে যান`, `Continue at step ${open + 1}`) : tx('প্রদর্শনী শুরু করুন', 'Start the demonstration'))),
      h('div', { className: 'g-ov-main' },
        h('div', { className: 'g-task-head', style: { marginBottom: 16 } },
          h('div', null, h('div', { className: 'g-eyebrow' }, tx('কর্মপ্রবাহ ওভারভিউ', 'Workflow overview')),
            h('h1', { style: { fontSize: 26, margin: '4px 0 0' } }, tx('ভৌত রেকর্ড থেকে যাচাইকৃত, অনুসন্ধানযোগ্য ডিজিটাল আর্কাইভ', 'From physical records to a verified, searchable digital archive')))),
        h('div', { className: 'g-tabs', role: 'tablist' },
          [['workflow', tx('পাঁচটি পর্ব', 'Five phases')], ['roles', tx('দায়িত্ব', 'Responsibilities')], ['data', tx('তথ্যের স্তরবিন্যাস', 'Data hierarchy')]].map(([k, label]) =>
            h('button', { key: k, type: 'button', role: 'tab', 'aria-selected': tab === k, onClick: () => setTab(k), 'data-testid': `overview-tab-${k}` }, label))),
        tab === 'workflow' ? h('div', { className: 'g-phases', 'data-testid': 'overview-phases' }, PHASES.map((p) => {
          const idx = STEPS.map((s, i) => [s, i]).filter(([s]) => s.phase === p.n);
          const doneN = idx.filter(([, i]) => status[i]).length;
          const pct = Math.round((doneN / idx.length) * 100);
          const state = doneN === idx.length ? 'done' : p.n === curPhase ? 'cur' : '';
          const info = PHASE_INFO[p.n];
          const target = idx.find(([, i]) => !status[i]);
          const targetIdx = target ? target[1] : idx[0][1];
          return h('div', { key: p.n, className: cx('g-phase', state), 'data-testid': `overview-phase-${p.n}` },
            h('div', { className: 'g-row' }, h('span', { className: 'num' }, state === 'done' ? h(Icon, { name: 'check', size: 18 }) : num(p.n)), h(Icon, { name: p.icon, className: 'g-muted' }), h('span', { className: 'g-sp' }),
              h(Chip, { tone: state === 'done' ? 'green' : state === 'cur' ? 'amber' : '' }, state === 'done' ? tx('সম্পন্ন', 'Complete') : state === 'cur' ? tx('চলমান', 'In progress') : tx('অপেক্ষমাণ', 'Pending'))),
            h('h3', null, tx(p.bn, p.en)),
            h('div', { className: 'g-row g-wrap', style: { gap: 6 } }, info.who.map((r) => h(Chip, { key: r, tone: isGov(r) ? 'gov' : 'rul' }, roleName(r)))),
            h('div', { className: 'io' }, h('b', null, tx('ইনপুট: ', 'Input: ')), tx(info.input[0], info.input[1])),
            h('div', { className: 'io' }, h('b', null, tx('আউটপুট: ', 'Output: ')), tx(info.output[0], info.output[1])),
            h('ul', { className: 'g-steps-mini' }, idx.map(([s, i]) => h('li', { key: s.id, className: status[i] ? 'done' : '' }, h(Icon, { name: status[i] ? 'check' : 'arrowR', size: 13 }), `${num(i + 1)}. ${tx(s.title[0], s.title[1])}`))),
            h('div', { className: 'g-prog' }, h('span', { style: { width: `${pct}%` } })),
            h('div', { className: 'g-row' }, h('span', { className: 'g-small g-muted' }, `${num(doneN)}/${num(idx.length)} ${tx('ধাপ', 'steps')}`), h('span', { className: 'g-sp' }),
              h(Btn, { size: 'sm', kind: state === 'cur' ? 'primary' : undefined, disabled: busy, 'data-testid': `overview-phase-${p.n}-open`, onClick: () => go(targetIdx) },
                state === 'done' ? tx('দেখুন', 'Review') : state === 'cur' ? tx('চালিয়ে যান', 'Continue') : tx('খুলুন', 'Open'))));
        })) : null,
        tab === 'workflow' ? h('div', { style: { marginTop: 18 } }, h(Note, { tone: 'blue' }, tx('বই ফেরত (ধাপ ৬–৭) রেকর্ড ম্যানেজমেন্টের অংশ, কিন্তু ব্যাচ স্ক্যান ও QC শেষ হলেই করা হয় — OCR ও যাচাই চলাকালীন বই রেকর্ড রুমে ফিরে যায়। হেফাজত ডিজিটাল কর্মপ্রবাহ থেকে আলাদাভাবে অনুসরণ করা হয়।', 'The book return (steps 6–7) belongs to record management but happens as soon as the batch is scanned and QC-checked — the book goes back to the record room while OCR and verification continue. Custody is tracked separately from the digital workflow.'))) : null,
        tab === 'roles' ? h(Panel, { title: tx('দায়িত্ব বণ্টন (প্রস্তাবিত মডেল — নিশ্চিত নয়)', 'Responsibilities (proposed model — not confirmed)'), icon: 'users', 'data-testid': 'overview-roles' },
          h('table', { className: 'g-resp' }, h('thead', null, h('tr', null, h('th', null, tx('ভূমিকা', 'Role')), h('th', null, tx('ডেমো ব্যবহারকারী', 'Demo user')), h('th', null, tx('দায়িত্ব', 'Responsibility')), h('th', null, tx('পক্ষ', 'Party')))),
            h('tbody', null, RESP.map(([r, d, org]) => h('tr', { key: r }, h('td', null, h('b', null, roleName(r))), h('td', null, uname(userForRole(r))), h('td', null, tx(d[0], d[1])),
              h('td', null, h(Chip, { tone: org }, org === 'gov' ? tx('সরকার', 'Government') : 'Riseup Labs')))))),
          h('div', { style: { marginTop: 14 } }, h(Note, { tone: 'amber' }, tx('এটি একটি প্রস্তাবিত দায়িত্ব-বণ্টন মডেল, চূড়ান্ত বা অনুমোদিত নয়। সরকারি দায়িত্ব (রেকর্ড হেফাজত, অনুমোদন, অনুসন্ধান, পর্যবেক্ষণ) এবং প্রস্তাবিত সহায়ক দলের কাজ পৃথকভাবে দেখানো হয়েছে।', 'This is a proposed responsibility model, not final or approved. Government responsibilities (custody, approval, search, monitoring) are shown separately from the proposed support team’s work.')))) : null,
        tab === 'data' ? h(Panel, { title: tx('তথ্যের স্তরবিন্যাস', 'Data hierarchy'), icon: 'layers', 'data-testid': 'overview-data' },
          h('div', { className: 'g-hier' }, [
            ['ভৌত রেকর্ড', 'Physical record', 'বালাম বই নং ০৭ (১৯৮৫), ক্যাটালগভুক্ত', 'Register 07 (1985), catalogued'],
            ['ডিজিটাইজেশন ব্যাচ', 'Digitization batch', 'MYM-BATCH-001: বই পৃষ্ঠা ১৪২–১৬৬', 'MYM-BATCH-001: book pages 142–166'],
            ['ধারণকৃত পৃষ্ঠা', 'Captured pages', '২৫টি মূল চিত্র (+ উন্নত সংস্করণ)', '25 master images (+ enhanced versions)'],
            ['দলিল খসড়া', 'Deed drafts', 'বিভাজনের পর: ১২৫৪, ১২৫৫, ১২৫৬', 'After separation: 1254, 1255, 1256'],
            ['ওসিআর লেখা', 'OCR text', 'কাঁচা ও পর্যালোচিত — পৃথক সংস্করণ', 'Raw and reviewed — separate versions'],
            ['মেটাডেটা', 'Metadata', 'উৎস-পৃষ্ঠাসহ কাঠামোবদ্ধ ঘর', 'Structured fields with source pages'],
            ['যাচাইকৃত রেকর্ড', 'Verified record', 'চেকারের ঘরভিত্তিক যাচাই', 'Checker’s field-level verification'],
            ['অনুমোদিত আর্কাইভ', 'Approved archive', 'অনুসন্ধানযোগ্য, রপ্তানিযোগ্য', 'Searchable and exportable'],
          ].map(([a, b, c, d]) => h('div', { key: a }, h('b', null, tx(a, b)), h('span', { className: 'g-muted' }, tx(c, d))))),
          h('div', { style: { marginTop: 14, display: 'grid', gap: 10 } },
            h(Note, null, tx('একটি বালাম বইয়ে অনেক দলিল থাকে। পৃষ্ঠা ধারণ করা হয় ব্যাচ ধরে; দলিল বিভাজনের পরই পৃথক ডিজিটাল দলিল খসড়া তৈরি বা সক্রিয় হয়।', 'A register book holds many deeds. Pages are captured per batch; individual digital deed drafts are created or activated only after document separation.')),
            h(Note, null, tx('ক্যাটালগে আগে থেকে থাকা দলিল (যেমন ১২৫৪/১৯৮৫) বিভাজনে "সক্রিয়" হয়; ক্যাটালগে না থাকা দলিল (১২৫৫, ১২৫৬) নতুন ডিজিটাল রেকর্ড হিসেবে তৈরি হয়।', 'A deed already in the catalogue (e.g. 1254/1985) is activated at separation; deeds not in the catalogue (1255, 1256) are created as new digital records.')))) : null));
  }
  route('/overview', async function OverviewPage() { return h(Overview); }, false);

  // ================================================================== step 1 — record handover (Record Keeper)
  function CatalogueCard({ book, title }) {
    return h(Panel, { title: title || tx('বিদ্যমান ক্যাটালগ এন্ট্রি', 'Existing catalogue entry'), icon: 'book', 'data-testid': 'record-catalogue' },
      h('dl', { className: 'g-kv' },
        h('dt', null, tx('সাব-রেজিস্ট্রি অফিস', 'Sub-registry office')), h('dd', null, officeName(book.officeId)),
        h('dt', null, tx('বালাম বই নং', 'Register book no.')), h('dd', null, enDigits(book.bookNo)),
        h('dt', null, tx('খণ্ড / সাল', 'Volume / year')), h('dd', null, `${volLabel(book.volume)} · ${num(book.yearFrom)}`),
        h('dt', null, tx('অবস্থান', 'Location')), h('dd', null, `${book.room}, ${book.shelf}`),
        h('dt', null, tx('আনুমানিক পৃষ্ঠা', 'Estimated pages')), h('dd', null, num(book.estPages)),
        h('dt', null, tx('বর্তমান হেফাজত', 'Current custody')), h('dd', { 'data-testid': 'record-custody' }, t(`stages.custody_${book.custody}`)),
        h('dt', null, tx('অবস্থা', 'Condition')), h('dd', null, condLabel(book.condition))));
  }
  // ================================================================== step 1 — register the physical book (Record Keeper)
  function Register({ user, book }) {
    const { run, busy } = useRun();
    const reg = book.physicalRegistration;
    const done = !!reg;
    const [f, setF] = R.useState(() => ({ bookType: 'volume', room: book.room || '', shelf: book.shelf || '', estPages: String(book.estPages || ''), label: 'removable' }));
    const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
    if (user.role !== 'rk') return h('div', { className: 'g-task' }, h(TaskHead, { step: 'register' }), h(WrongRole, { role: 'rk' }));
    const field = (label, el) => h('label', null, h('span', { className: 'g-label' }, label), el);
    return h('div', { className: 'g-task' },
      h(TaskHead, { step: 'register', desc: tx('রেকর্ড কিপার তাকে থাকা ভৌত বালাম বইটি ইনভেন্টরিতে নিবন্ধন করেন। পুরনো ক্যাটালগ এন্ট্রি থাকলেও ভৌত বইটি এখনো নিবন্ধিত নয়; নিবন্ধনের পরই হস্তান্তর সম্ভব।', 'The Record Keeper registers the physical register from the shelf in the inventory. An older catalogue entry exists, but the physical book is not yet registered; handover is possible only after registration.') }),
      h('div', { className: 'g-grid-2' },
        h(CatalogueCard, { book, title: tx('পূর্ব-বিদ্যমান ক্যাটালগ এন্ট্রি (নিবন্ধন নয়)', 'Pre-existing catalogue entry (not a registration)') }),
        h(Panel, { title: tx('ভৌত বই নিবন্ধন', 'Physical book registration'), icon: 'book', 'data-testid': 'register-form' },
          h('div', { style: { display: 'grid', gap: 12 } },
            h('div', { className: 'g-row g-wrap' },
              field(tx('অফিস', 'Office'), h('div', { className: 'g-input', style: { minWidth: 200 } }, officeName(book.officeId))),
              field(tx('সাল', 'Year'), h('div', { className: 'g-input', style: { width: 90 } }, num(book.yearFrom))),
              field(tx('বই / খণ্ড', 'Book / volume'), h('div', { className: 'g-input', style: { width: 120 } }, `${enDigits(book.bookNo)} · ${volLabel(book.volume)}`))),
            h('div', { className: 'g-row g-wrap' },
              field(tx('বইয়ের ধরন', 'Book type'), h('select', { className: 'g-select', value: f.bookType, disabled: done, onChange: set('bookType'), 'data-testid': 'register-type' }, h('option', { value: 'volume' }, tx('বালাম বই (দলিল নকল)', 'Volume (deed copies)')), h('option', { value: 'index' }, tx('সূচি বই', 'Index book')), h('option', { value: 'other' }, tx('অন্যান্য', 'Other')))),
              field(tx('কক্ষ', 'Room'), h('input', { className: 'g-input', value: f.room, readOnly: done, onChange: set('room'), 'data-testid': 'register-room' })),
              field(tx('তাক', 'Shelf'), h('input', { className: 'g-input', value: f.shelf, readOnly: done, onChange: set('shelf'), 'data-testid': 'register-shelf' })),
              field(tx('আনুমানিক পৃষ্ঠা', 'Estimated pages'), h('input', { className: 'g-input', type: 'number', style: { width: 110 }, value: f.estPages, readOnly: done, onChange: set('estPages'), 'data-testid': 'register-est' }))),
            h('div', { className: 'g-small' }, h('b', null, tx('যাচাইকৃত ব্যাচ পরিসর: ', 'Verified batch range: ')), tx('বই পৃষ্ঠা ১৪২–১৬৬ (২৫ পৃষ্ঠা) — আনুমানিক মোট পৃষ্ঠা থেকে আলাদা', 'Book pages 142–166 (25 pages) — separate from the estimated total')),
            h('div', { className: 'g-small' }, h('b', null, tx('অবস্থা: ', 'Condition: ')), tx('অজানা — সাইট সমন্বয়কারী রেকর্ড কিপারের সাথে মূল্যায়ন করবেন', 'Unknown — assessed later by the Site Coordinator with the Record Keeper')),
            field(tx('শনাক্তকরণ লেবেল', 'Identification label'), h('select', { className: 'g-select', value: f.label, disabled: done, onChange: set('label'), 'data-testid': 'register-label' }, h('option', { value: 'removable' }, tx('অপসারণযোগ্য QR জ্যাকেট/ফিতা (প্রস্তাবিত, মক)', 'Removable QR jacket/band (proposed, mock)')), h('option', { value: 'manual' }, tx('শুধু হাতে খোঁজা (QR নেই)', 'Manual lookup only (no QR)')))),
            h(Note, { tone: 'amber' }, tx('ভঙ্গুর বাঁধাইয়ে কখনো লেবেল আঠা দিয়ে লাগানো হবে না। হেফাজত (কার কাছে বই) ও ডিজিটাইজেশন অগ্রগতি আলাদাভাবে রাখা হয়।', 'Never glue a label onto fragile binding. Custody (who holds the book) and digitization progress are tracked separately.'))))),
      done ? h(DoneBanner, { testId: 'register-done' }, tx(`নিবন্ধিত — আইডি ${reg.demoId} · ${reg.room}, ${reg.shelf} · ${fmt(reg.at)}। ইনভেন্টরিতে খোঁজা যায়; এখন হস্তান্তর সম্ভব।`, `Registered — ID ${reg.demoId} · ${reg.room}, ${reg.shelf} · ${fmt(reg.at)}. Searchable in the inventory; handover is now possible.`)) : null,
      h(ActionBar, { hint: done ? tx('এই ধাপ সম্পন্ন। আবার নিবন্ধন করলে ডুপ্লিকেট সতর্কতা দেখাবে।', 'This step is complete. Registering again shows a duplicate warning.') : tx('অবস্থান ও আনুমানিক পৃষ্ঠা যাচাই করে নিবন্ধন করুন।', 'Check the location and estimated pages, then register.') },
        h(Btn, { kind: 'primary', size: 'lg', icon: 'book', disabled: !!busy, 'data-testid': 'register-submit', onClick: () => run({ type: 'guided.register', bookId: book.id, ...f, estPages: Number(f.estPages) }, tx('বই নিবন্ধিত', 'Book registered')) }, done ? tx('আবার নিবন্ধনের চেষ্টা (ডুপ্লিকেট যাচাই)', 'Try registering again (duplicate check)') : tx('বই নিবন্ধন করুন', 'Register the book'))));
  }
  function Handover({ user, book }) {
    const { run, busy } = useRun();
    const done = !!book.handover?.authorizedAt;
    if (!book.physicalRegistration) return h('div', { className: 'g-task' }, h(TaskHead, { step: 'handover' }), h(Waiting, { fixStep: 'register', title: tx('বইটি এখনো নিবন্ধিত নয়', 'The book is not registered yet'), body: tx('হস্তান্তরের আগে রেকর্ড কিপারকে বইটি ইনভেন্টরিতে নিবন্ধন করতে হবে।', 'The Record Keeper must register the book in the inventory before handover.') }));
    const [verified, setVerified] = R.useState(done);
    const [purpose, setPurpose] = R.useState(book.handover?.purpose || 'ডিজিটাইজেশন — প্রদর্শনী ব্যাচ (বই পৃষ্ঠা ১৪২–১৬৬)');
    const [idv, setIdv] = R.useState(done ? book.physicalRegistration.demoId : '');
    const [idMethod, setIdMethod] = R.useState(null);
    const sc = userForRole('sc');
    if (user.role !== 'rk') return h('div', { className: 'g-task' }, h(TaskHead, { step: 'handover' }), h(WrongRole, { role: 'rk' }));
    const regId = book.physicalRegistration.demoId;
    const idNorm = (v) => G.toAscii(v).trim().toUpperCase();
    const idMatch = idv.trim() ? idNorm(idv) === idNorm(regId) : null;
    // B-20: the ID match only enables the identity attestation; the Record Keeper ticks it with one click (no auto-tick to undo).
    const lookup = (v, method) => { setIdv(v); setIdMethod(method); if (idNorm(v) !== idNorm(regId)) setVerified(false); };
    return h('div', { className: 'g-task' },
      h(TaskHead, { step: 'handover', desc: tx('রেকর্ড কিপার ক্যাটালগের সাথে মিলিয়ে বালাম বইটি শনাক্ত করেন এবং ডিজিটাইজেশনের জন্য সাইট সমন্বয়কারীর কাছে হস্তান্তর অনুমোদন করেন। এই ধাপে কোনো পৃষ্ঠা বা মেটাডেটা নেই — শুধু ভৌত রেকর্ড।', 'The Record Keeper identifies the register against the catalogue and authorizes its handover to the Site Coordinator for digitization. At this step there are no pages or metadata — only the physical record.') }),
      h('div', { className: 'g-grid-2' },
        h(CatalogueCard, { book }),
        h(Panel, { title: tx('হস্তান্তর অনুমোদন', 'Handover authorization'), icon: 'handover', 'data-testid': 'handover-form' },
          h('div', { style: { display: 'grid', gap: 14 } },
            h('div', { 'data-testid': 'handover-id' },
              h('label', { htmlFor: 'handover-id-input', className: 'g-label' }, tx('বইয়ের আইডি বা QR লেবেল', 'Book ID or QR label')),
              h('div', { className: 'g-row' },
                h('input', { id: 'handover-id-input', className: 'g-input g-grow', value: idv, readOnly: done, placeholder: 'LRMAP-DEMO-…', onChange: (e) => lookup(e.target.value, 'typed'), 'data-testid': 'handover-id-input' }),
                h(Btn, { icon: 'scan', disabled: done, onClick: () => lookup(regId, 'qr'), 'data-testid': 'handover-qr' }, tx('QR পড়ুন (সিমুলেটেড)', 'Read QR (simulated)'))),
              idMatch === true ? h('div', { className: 'g-small g-ok', role: 'status', 'data-testid': 'handover-id-match' }, h(Icon, { name: 'check', size: 14 }), ' ', tx(`নিবন্ধিত বইয়ের সাথে মিলেছে: বালাম বই ${num(book.bookNo)} · ${num(book.yearFrom)} · ${book.physicalRegistration.room}, ${book.physicalRegistration.shelf}`, `Matches the registered book: register ${book.bookNo} · ${book.yearFrom} · ${book.physicalRegistration.room}, ${book.physicalRegistration.shelf}`))
                : idMatch === false ? h('div', { className: 'g-small', style: { color: 'var(--lr-red)' }, role: 'status', 'data-testid': 'handover-id-nomatch' }, tx('এই আইডির কোনো নিবন্ধিত বই এই রেকর্ড রুমে নেই।', 'No registered book with this ID in this record room.'))
                : h('div', { className: 'g-small g-muted' }, tx('প্রদর্শনী: QR পাঠ সিমুলেটেড; লেবেলটি অপসারণযোগ্য ট্যাগে থাকে, বইয়ে আঠা লাগানো হয় না।', 'Demonstration: the QR read is simulated; the label sits on a removable tag, never glued to the book.'))),
            h('div', null, h('span', { className: 'g-label' }, tx('গ্রহণকারী', 'Received by')), h('div', { className: 'g-row' }, h('b', null, `${roleName('sc')} · ${uname(sc)}`), h(Chip, { tone: 'rul' }, 'Riseup Labs'))),
            h('div', null, h('span', { className: 'g-label' }, tx('ব্যাচের পরিধি', 'Batch scope')), h('div', null, tx('বই পৃষ্ঠা ১৪২–১৬৬ (২৫ পৃষ্ঠা) — আংশিক বইয়ের প্রদর্শনী ব্যাচ', 'Book pages 142–166 (25 pages) — partial-book demonstration batch'))),
            h('label', null, h('span', { className: 'g-label' }, tx('উদ্দেশ্য / মন্তব্য', 'Purpose / note')), h('input', { className: 'g-input', value: purpose, readOnly: done, onChange: (e) => setPurpose(e.target.value), 'data-testid': 'handover-purpose' })),
            h('label', { className: 'g-check' }, h('input', { type: 'checkbox', checked: verified, disabled: done || idMatch !== true, title: idMatch !== true && !done ? tx('আগে QR পড়ুন বা আইডি লিখুন', 'Read the QR or type the ID first') : '', onChange: (e) => setVerified(e.target.checked), 'data-testid': 'handover-verified' }),
              h('span', null, tx('ক্যাটালগের সাথে মিলিয়ে বালাম বইটি শনাক্ত ও যাচাই করেছি (অফিস, বই নং, সাল, তাক)', 'I identified and checked the register against the catalogue (office, book no., year, shelf)'))),
            h(Note, null, tx('এখনো কোনো ধারণকৃত পৃষ্ঠা, দলিল খসড়া বা মেটাডেটা নেই। সেগুলো পরবর্তী ধাপে তৈরি হবে।', 'No captured pages, deed drafts or metadata exist yet. They are created in later steps.'))))),
      done ? h(DoneBanner, { testId: 'handover-done' }, tx(`হস্তান্তর অনুমোদিত — ${fmt(book.handover.authorizedAt)} · ${uname(userById(book.handover.authorizedBy))}। সাইট সমন্বয়কারীর কাজের সারিতে পাঠানো হয়েছে।`, `Handover authorized — ${fmt(book.handover.authorizedAt)} · ${uname(userById(book.handover.authorizedBy))}. Sent to the Site Coordinator’s work queue.`)) : null,
      h(ActionBar, { hint: done ? tx('এই ধাপ সম্পন্ন।', 'This step is complete.') : tx('শনাক্তকরণ নিশ্চিত করে হস্তান্তর অনুমোদন করুন।', 'Confirm identification, then authorize the handover.') },
        h(Btn, { kind: 'primary', size: 'lg', icon: 'handover', disabled: done || !verified || idMatch === false || !!busy, 'data-testid': 'handover-authorize', onClick: () => run({ type: 'guided.handover', bookId: book.id, verified, purpose, scannedId: idMatch ? regId : null, idMethod }, tx('হস্তান্তর অনুমোদিত', 'Handover authorized')) }, tx('রেকর্ড হস্তান্তর অনুমোদন করুন', 'Authorize Record Handover'))));
  }

  // ================================================================== step 2 — inventory and assignment (Site Coordinator)
  const methodLabel = (m) => (G.HOLD_METHODS[m] ? tx(G.HOLD_METHODS[m][0], G.HOLD_METHODS[m][1]) : '—');
  /** Damaged-book hold: status for everyone, the decision form for the Record Keeper of the office (proposed SOP, demo rules). */
  function HoldCard({ user, book }) {
    const { run, busy } = useRun();
    const hold = book.hold || {};
    const guided = repo.t0().active;
    const returned = hold.status === 'returned';
    const isRk = user.role === 'rk' && (!user.officeId || user.officeId === book.officeId);
    const rk = userById(hold.responsibleRk) || userForRole('rk');
    const [dec, setDec] = R.useState(returned ? 'release' : '');
    const [f, setF] = R.useState(() => ({ conservatorName: hold.review?.conservatorName || '', conservatorNote: hold.review?.note || '', reason: '', stabilized: false, stabilizationNote: '', evidenceRef: '', method: '', reviewBy: '' }));
    const [ask, setAsk] = R.useState(false);
    const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
    const today = new Date().toISOString().slice(0, 10);
    const missing = [];
    if (!dec) missing.push(tx('সিদ্ধান্ত বেছে নিন', 'choose a decision'));
    if (f.reason.trim().length < 10) missing.push(tx('কারণ (অন্তত ১০ অক্ষর)', 'a reason (at least 10 characters)'));
    if (dec === 'release') {
      if (!f.conservatorName.trim() || !f.conservatorNote.trim()) missing.push(tx('সংরক্ষণ বিশেষজ্ঞের নাম ও পর্যালোচনা', 'the conservator’s name and review'));
      if (!f.stabilized || !f.stabilizationNote.trim()) missing.push(tx('স্থিতিশীলকরণ নিশ্চিতকরণ ও বিবরণ', 'stabilization confirmation and description'));
      if (!f.evidenceRef) missing.push(tx('অবস্থার প্রমাণ-ছবি', 'a condition evidence photo'));
      if (!f.method) missing.push(tx('অনুমোদিত স্ক্যান পদ্ধতি', 'the allowed scanning method'));
    }
    if (dec === 'keep' && !(f.reviewBy && f.reviewBy >= today)) missing.push(tx('পরবর্তী পর্যালোচনার তারিখ (আজ বা পরে)', 'the next review date (today or later)'));
    const RELEASE = ['release', tx('স্থিতিশীলকরণের পর স্ক্যানের জন্য মুক্ত করুন', 'Release for scanning after stabilization')];
    const DEC = returned ? [RELEASE] : [RELEASE, ['keep', tx('স্থগিত বহাল রাখুন', 'Keep on hold')], ['return', tx('স্ক্যান ছাড়া তাকে ফেরত দিন', 'Return to the shelf without scanning')]];
    const submitLabel = dec === 'keep' ? tx('স্থগিত বহাল রাখুন', 'Keep on hold') : dec === 'return' ? tx('তাকে ফেরত দিন', 'Return to shelf') : tx('স্ক্যানের জন্য মুক্ত করুন', 'Release for scanning');
    const decide = async () => {
      setAsk(false);
      const base = { bookId: book.id, reason: f.reason, conservatorName: f.conservatorName, conservatorNote: f.conservatorNote };
      const action = dec === 'release' ? { type: 'guided.hold.release', ...base, stabilized: f.stabilized, stabilizationNote: f.stabilizationNote, evidenceRef: f.evidenceRef, method: f.method }
        : dec === 'keep' ? { type: 'guided.hold.keep', ...base, reviewBy: f.reviewBy } : { type: 'guided.hold.return', ...base };
      const okMsg = dec === 'release' ? tx(`মুক্ত — সাইট সমন্বয়কারীর গ্রহণ সারিতে পাঠানো হয়েছে (শুধু ${methodLabel(f.method)})`, `Released — sent to the Site Coordinator’s intake queue (${methodLabel(f.method)} only)`)
        : dec === 'keep' ? tx('স্থগিত বহাল — জেলা রেজিস্ট্রারকে জানানো হয়েছে', 'Hold kept — the District Registrar is notified') : tx('স্ক্যান ছাড়া তাকে ফেরত — নথিভুক্ত', 'Returned to the shelf without scanning — recorded');
      const ok = await run(action, guided && dec === 'release' ? null : okMsg);
      // Guided demonstration: after a release the work visibly returns to the Site Coordinator (no reset needed).
      if (ok && guided && dec === 'release') {
        if (G.showReceipt) G.showReceipt({ title: tx('বই স্ক্যানের জন্য মুক্ত — সাইট সমন্বয়কারী ব্যাচ তৈরি করবেন', 'Book released for scanning — the Site Coordinator creates the batch'), from: `${roleName('rk')} · ${uname(userForRole('rk'))}`, to: `${roleName('sc')} · ${uname(userForRole('sc'))}` });
        await L.act.switchRole('sc'); L.nav.bumpVersion();
      }
    };
    const histText = (x) => (x.type === 'release' ? tx(`মুক্ত — ${methodLabel(x.method)}; ${x.reason}`, `Released — ${methodLabel(x.method)}; ${x.reason}`)
      : x.type === 'keep' ? tx(`স্থগিত বহাল — পরবর্তী পর্যালোচনা ${toBn(x.reviewBy)}; ${x.reason}`, `Hold kept — next review ${x.reviewBy}; ${x.reason}`)
        : tx(`স্ক্যান ছাড়া তাকে ফেরত — ${x.reason}`, `Returned to shelf unscanned — ${x.reason}`));
    const hist = [{ k: 'placed', at: hold.placedAt, by: hold.placedBy, text: tx(`স্থগিত — ${hold.reason || ''}`, `Placed on hold — ${hold.reason || ''}`) }]
      .concat((hold.history || []).map((x, i) => ({ k: `h${i}`, at: x.at, by: x.by, text: histText(x) })));
    const status = h(Panel, { title: returned ? tx('স্ক্যান ছাড়া তাকে ফেরত', 'Returned to the shelf without scanning') : tx('বই স্থগিত — স্ক্যান বন্ধ', 'Book on hold — scanning blocked'), icon: 'alert', 'data-testid': 'hold-status' },
      h('div', { className: 'g-hold-grid' },
        hold.photoRef ? h('figure', { className: 'g-hold-photo' }, h('img', { src: L.files.fileSrc(hold.photoRef), alt: G.photoLabel(hold.photoRef) }), h('figcaption', null, G.photoLabel(hold.photoRef))) : null,
        h('dl', { className: 'g-kv' },
          h('dt', null, tx('অবস্থা', 'Condition')), h('dd', null, h(Chip, { tone: 'red' }, condLabel('damaged'))),
          h('dt', null, tx('কারণ', 'Reason')), h('dd', { 'data-testid': 'hold-reason-shown' }, hold.reason || '—'),
          h('dt', null, tx('স্থগিত করেছেন', 'Placed by')), h('dd', null, `${roleName('sc')} · ${uname(userById(hold.placedBy))} · ${fmt(hold.placedAt)}`),
          h('dt', null, tx('সিদ্ধান্ত নেবেন', 'Decision by')), h('dd', { 'data-testid': 'hold-decider' }, h('b', null, `${roleName('rk')} · ${uname(rk)}`)),
          h('dt', null, tx('সংরক্ষণ পর্যালোচনা', 'Conservator review')), h('dd', null, hold.review ? `${hold.review.conservatorName}: ${hold.review.note}` : tx('প্রয়োজন — এখনো লিপিবদ্ধ হয়নি', 'Required — not recorded yet')),
          hold.nextReview ? h('dt', null, tx('পরবর্তী পর্যালোচনা', 'Next review')) : null, hold.nextReview ? h('dd', null, num(hold.nextReview)) : null,
          h('dt', null, tx('স্ক্যান', 'Scanning')), h('dd', null, returned ? tx('হয়নি — বই মূল তাকে', 'Not done — book on its original shelf') : tx('বন্ধ — কোনো ব্যাচ বা অপারেটর বরাদ্দ নয়', 'Blocked — no batch or operator assigned')))),
      h('div', { className: 'g-hold-next', 'data-testid': 'hold-next' }, h(Icon, { name: 'arrowR', size: 15 }), tx('পরবর্তী কাজ: ', 'Next: '), h('b', null, `${roleName('rk')} · ${uname(rk)}`), ' — ',
        returned ? tx('নতুন মুক্তির সিদ্ধান্ত ছাড়া আর হস্তান্তর নয়', 'no further handover without a new release decision') : tx('মুক্ত, বহাল বা তাকে ফেরতের সিদ্ধান্ত', 'release, keep or return to shelf')),
      h('ol', { className: 'g-hold-hist', 'data-testid': 'hold-history' }, hist.map((x) => h('li', { key: x.k }, h('span', { className: 'g-small g-muted' }, `${fmt(x.at)} · ${uname(userById(x.by))}`), ' ', x.text))),
      h('div', { className: 'g-small g-muted' }, tx('প্রস্তাবিত SOP (প্রদর্শনী নিয়ম): লাল অবস্থার বই রেকর্ড কিপার ও সংরক্ষণ বিশেষজ্ঞের লিখিত সিদ্ধান্ত ছাড়া স্ক্যান হয় না। এটি সিমুলেশন — প্রকৃত ভৌত অনুমতি নয়।', 'Proposed SOP (demonstration rules): a red-condition register is not scanned without a written decision by the Record Keeper and a conservator. This is a simulation — not a physical permission.')));
    if (!isRk) {
      return h('div', { className: 'g-task', 'data-testid': 'hold-card' },
        h(TaskHead, { step: 'intake', title: tx('স্থগিত বই — রেকর্ড কিপারের সিদ্ধান্তের অপেক্ষায়', 'Book on hold — awaiting the Record Keeper’s decision'), nextRole: 'rk' }),
        status,
        h(Note, { tone: 'amber', icon: 'lock', 'data-testid': 'hold-readonly' },
          h('b', null, tx(`সিদ্ধান্ত নেবেন: ${roleName('rk')} ${uname(rk)}`, `Decision by: ${roleName('rk')} ${uname(rk)}`)), ' — ',
          tx(`আপনি (${roleName(user.role)}) শুধু দেখতে পারেন। স্থগিত বই মুক্ত, বহাল বা তাকে ফেরত দেওয়ার সিদ্ধান্ত শুধু এই অফিসের রেকর্ড কিপারের।`, `You (${roleName(user.role)}) can only view this. Releasing, keeping or returning a book on hold is decided only by this office’s Record Keeper.`)),
        h(ActionBar, { hint: tx('স্ক্যান বন্ধ — রেকর্ড কিপারের সিদ্ধান্তের পর এখানে কাজ ফিরবে।', 'Scanning is blocked — the task returns here after the Record Keeper decides.') },
          guided ? h(Btn, { kind: 'primary', icon: 'user', 'data-testid': 'hold-request-rk', onClick: async () => { await L.act.switchRole('rk'); L.nav.bumpVersion(); } }, tx('রেকর্ড কিপার হিসেবে সিদ্ধান্ত দিন', 'Decide as the Record Keeper'))
            : h(Btn, { kind: 'primary', disabled: true, title: tx('শুধু রেকর্ড কিপার', 'Record Keeper only'), 'data-testid': 'hold-submit' }, tx('সিদ্ধান্ত — শুধু রেকর্ড কিপার', 'Decision — Record Keeper only'))));
    }
    const field = (label, el, cls) => h('label', { className: cx('g-hold-f', cls) }, h('span', { className: 'g-label' }, label), el);
    return h('div', { className: 'g-task', 'data-testid': 'hold-card' },
      h(TaskHead, { step: 'intake', actorRole: 'rk', title: returned ? tx('তাকে ফেরত বই — নতুন সিদ্ধান্ত', 'Book returned to shelf — new decision') : tx('স্থগিত বই — আপনার সিদ্ধান্ত', 'Book on hold — your decision'), nextRole: dec === 'release' ? 'sc' : null }),
      h('div', { className: 'g-grid-2' },
        status,
        h(Panel, { title: tx('রেকর্ড কিপারের সিদ্ধান্ত', 'Record Keeper’s decision'), icon: 'shield', 'data-testid': 'hold-form' },
          h('div', { style: { display: 'grid', gap: 12 } },
            h('div', { className: 'g-row g-wrap' },
              field(tx('সংরক্ষণ বিশেষজ্ঞ', 'Conservator'), h('input', { className: 'g-input', value: f.conservatorName, onChange: set('conservatorName'), placeholder: tx('নাম (কাল্পনিক)', 'Name (fictional)'), 'data-testid': 'hold-conservator' })),
              field(tx('বিশেষজ্ঞের পর্যালোচনা', 'Conservator’s review'), h('input', { className: 'g-input', value: f.conservatorNote, onChange: set('conservatorNote'), 'data-testid': 'hold-conservator-note' }), 'g-grow')),
            h('div', { role: 'radiogroup', 'aria-label': tx('সিদ্ধান্ত', 'Decision'), 'data-testid': 'hold-decision', style: { display: 'grid', gap: 6 } }, DEC.map(([k, l]) => h('label', { key: k, className: cx('g-check g-hold-opt', dec === k && 'on') },
              h('input', { type: 'radio', name: 'hold-decision', checked: dec === k, onChange: () => setDec(k), 'data-testid': `hold-decision-${k}` }), h('b', null, l)))),
            h('label', null, h('span', { className: 'g-label' }, tx('কারণ (আবশ্যক)', 'Reason (required)')), h('textarea', { className: 'g-textarea', rows: 2, value: f.reason, onChange: set('reason'), 'data-testid': 'hold-reason' })),
            dec === 'release' ? h('div', { style: { display: 'grid', gap: 10 }, 'data-testid': 'hold-release-fields' },
              h('label', { className: 'g-check' }, h('input', { type: 'checkbox', checked: f.stabilized, onChange: set('stabilized'), 'data-testid': 'hold-stabilized' }), h('span', null, tx('স্থিতিশীলকরণ সম্পন্ন (আলগা পাতা সুরক্ষিত, ছত্রাক নেই)', 'Stabilization done (loose leaves secured, no mould)'))),
              h('label', null, h('span', { className: 'g-label' }, tx('কী করা হয়েছে', 'What was done')), h('input', { className: 'g-input', value: f.stabilizationNote, onChange: set('stabilizationNote'), 'data-testid': 'hold-stabilized-note' })),
              h('label', null, h('span', { className: 'g-label' }, tx('অবস্থার প্রমাণ (ছবি)', 'Condition evidence (photo)')),
                h('select', { className: 'g-select', value: f.evidenceRef, onChange: set('evidenceRef'), 'data-testid': 'hold-evidence' }, h('option', { value: '' }, tx('— ছবি বেছে নিন —', '— choose a photo —')), G.CONDITION_PHOTOS.map((x) => h('option', { key: x.src, value: x.src }, tx(x.bn, x.en))))),
              h('div', null, h('span', { className: 'g-label' }, tx('অনুমোদিত স্ক্যান পদ্ধতি', 'Allowed scanning method')),
                h('div', { className: 'g-row g-wrap', role: 'radiogroup', 'aria-label': tx('অনুমোদিত স্ক্যান পদ্ধতি', 'Allowed scanning method') }, Object.keys(G.HOLD_METHODS).map((m) => h('label', { key: m, className: cx('g-check g-hold-opt', f.method === m && 'on') },
                  h('input', { type: 'radio', name: 'hold-method', checked: f.method === m, onChange: () => setF({ ...f, method: m }), 'data-testid': `hold-method-${m}` }), h('span', null, methodLabel(m))))),
                h('div', { className: 'g-small g-hold-warn', 'data-testid': 'hold-no-flatbed' }, tx('ফ্ল্যাটবেড বা শিট-ফিড স্ক্যানার নিষিদ্ধ — দেওয়া হয় না।', 'Flatbed and sheet-fed scanners are not permitted — not offered.')))) : null,
            dec === 'keep' ? h('label', null, h('span', { className: 'g-label' }, tx('পরবর্তী পর্যালোচনার তারিখ', 'Next review date')), h('input', { type: 'date', className: 'g-input', min: today, value: f.reviewBy, onChange: set('reviewBy'), 'data-testid': 'hold-review-by' })) : null))),
      h(ActionBar, { hint: missing.length ? h('span', { 'data-testid': 'hold-blocked-reason' }, tx('বাকি: ', 'Still needed: '), missing.join('; ')) : tx('সিদ্ধান্তটি অডিটে লেখা হবে ও পরবর্তী দায়িত্বপ্রাপ্তকে জানানো হবে।', 'The decision is written to the audit trail and the next responsible person is notified.') },
        h(Btn, { kind: 'primary', size: 'lg', icon: 'shield', disabled: missing.length > 0 || !!busy, 'data-testid': 'hold-submit', onClick: () => setAsk(true) }, submitLabel)),
      h(L.ui.ConfirmDialog, { open: ask, title: submitLabel, tone: dec === 'release' ? 'primary' : 'danger', confirmLabel: submitLabel, loading: !!busy, onClose: () => setAsk(false), onConfirm: () => { void decide(); },
        body: dec === 'release' ? tx(`বালাম বই নং ${num(book.bookNo)} স্ক্যানের জন্য মুক্ত হবে — শুধু ${methodLabel(f.method)}, ফ্ল্যাটবেড নয়। সাইট সমন্বয়কারী ব্যাচ তৈরি করবেন।`, `Register ${book.bookNo} will be released for scanning — ${methodLabel(f.method)} only, no flatbed. The Site Coordinator creates the batch.`)
          : dec === 'keep' ? tx('বইটি স্থগিত থাকবে; স্ক্যান বন্ধ থাকবে।', 'The book stays on hold; scanning stays blocked.') : tx('বইটি স্ক্যান ছাড়া মূল তাকে ফেরত যাবে।', 'The book goes back to its original shelf without scanning.') }));
  }
  function Intake({ user, book, batch }) {
    const { run, busy } = useRun();
    const done = !!batch?.intakeAt;
    const [cond, setCond] = R.useState(book.condition || 'fragile');
    const [notes, setNotes] = R.useState(book.conditionNotes || '');
    const [readability, setReadability] = R.useState(book.readability || 'clear');
    const [photo, setPhoto] = R.useState('');
    const [ask, setAsk] = R.useState(false);
    const ops = G.users.filter((u) => u.role === 'so');
    const [op, setOp] = R.useState(batch?.assigneeId || ops[0]?.id || '');
    if (!book.handover?.authorizedAt) return h('div', { className: 'g-task' }, h(TaskHead, { step: 'intake' }), h(Waiting, { fixStep: 'handover', title: tx('রেকর্ড কিপারের হস্তান্তরের অপেক্ষায়', 'Waiting for the Record Keeper’s handover'), body: tx('হস্তান্তর অনুমোদিত হলে এখানে কাজ আসবে।', 'The task appears here once the handover is authorized.') }));
    if (!done && G.holdOpen(book)) return h(HoldCard, { user, book });
    if (user.role !== 'sc') return h('div', { className: 'g-task' }, h(TaskHead, { step: 'intake' }), h(WrongRole, { role: 'sc' }));
    const released = book.hold?.decision?.type === 'release' ? book.hold.decision : null;
    const holdMode = !done && cond === 'damaged' && !released;
    const rk = userForRole('rk');
    const CONDS = [
      ['good', tx('ভালো · সবুজ', 'Good · Green'), tx('বাঁধাই অক্ষত; ওভারহেড স্ক্যানারে সাধারণ পরিচালনা', 'Binding intact; normal handling on an overhead scanner')],
      ['fragile', tx('ভঙ্গুর · অ্যাম্বার', 'Fragile · Amber'), tx('শক্ত মেরুদণ্ড/আলগা পাতা; ভি-ক্রেডল, সীমিত খোলার কোণ, ধীর গতি — জোর করে সমান করা নয়', 'Tight spine or loose leaves; V-cradle, limited opening angle, slower rate — never forced flat')],
      ['damaged', tx('ক্ষতিগ্রস্ত · লাল', 'Damaged · Red'), released ? tx('রেকর্ড কিপার স্থিতিশীলকরণের পর মুক্ত করেছেন — শুধু অনুমোদিত পদ্ধতিতে স্ক্যান', 'Released by the Record Keeper after stabilization — scan with the authorized method only')
        : tx('ভঙ্গুর/আটকে যাওয়া/ছত্রাক — থামুন; বই স্থগিত হবে, রেকর্ড কিপার ও সংরক্ষণ বিশেষজ্ঞের সিদ্ধান্ত ছাড়া স্ক্যান বা বরাদ্দ নয়', 'Brittle, stuck or mouldy — stop; the book is placed on hold, no capture or assignment without a decision by the Record Keeper and a conservator')],
    ];
    const READ = [
      ['clear', tx('পরিষ্কার', 'Clear'), tx('লেখা পড়া যায়', 'Text is legible')],
      ['faded', tx('বিবর্ণ / অনিশ্চিত', 'Faded / uncertain'), tx('৪০০ ppi ও বিকল্প আলোয় ক্যাপচার বিবেচনা করুন', 'Consider 400 ppi and alternate lighting')],
      ['illegible', tx('অনেকাংশে অপাঠ্য', 'Largely illegible'), tx('অপাঠ্য ঘর অনুমান নয় — [অস্পষ্ট] হিসেবে রিভিউয়ে যাবে', 'Unreadable fields are never guessed — they go to review as [illegible]')],
    ];
    const myQueue = done ? (repo.LS ? repo.LS() : []).filter((b) => b.intakeAt && b.assigneeId === batch.assigneeId) : [];
    const submit = () => run({ type: 'guided.intake', bookId: book.id, condition: cond, readability, notes, operatorId: op, photoRef: holdMode ? photo : undefined },
      holdMode ? tx('বই স্থগিত — রেকর্ড কিপারের সিদ্ধান্তের অপেক্ষায়', 'Book on hold — awaiting the Record Keeper’s decision') : tx('ব্যাচ তৈরি ও বরাদ্দ সম্পন্ন', 'Batch created and assigned'));
    const holdBox = holdMode ? h('div', { className: 'g-hold-box', 'data-testid': 'intake-hold' },
      h('div', { className: 'g-row g-wrap', style: { gap: 8 } }, h(Chip, { tone: 'red' }, tx('স্ক্যান বন্ধ', 'Scanning blocked')), h(Chip, { tone: 'amber' }, tx('সংরক্ষণ বিশেষজ্ঞের পর্যালোচনা প্রয়োজন', 'Conservator review required'))),
      h('label', { style: { display: 'block' } }, h('span', { className: 'g-label' }, tx('অবস্থার ছবি (রেফারেন্স, আবশ্যক)', 'Condition photo (reference, required)')),
        h('select', { className: 'g-select', value: photo, onChange: (e) => setPhoto(e.target.value), 'data-testid': 'intake-hold-photo' }, h('option', { value: '' }, tx('— ছবি বেছে নিন —', '— choose a photo —')), G.CONDITION_PHOTOS.map((x) => h('option', { key: x.src, value: x.src }, tx(x.bn, x.en))))),
      photo ? h('img', { className: 'g-hold-thumb', src: L.files.fileSrc(photo), alt: G.photoLabel(photo), 'data-testid': 'intake-hold-photo-preview' }) : null,
      h('div', { className: 'g-small' }, tx('দায়িত্বপ্রাপ্ত রেকর্ড কিপার: ', 'Responsible Record Keeper: '), h('b', { 'data-testid': 'intake-hold-rk' }, uname(rk)),
        tx(' — তিনি সংরক্ষণ বিশেষজ্ঞের পর্যালোচনাসহ মুক্ত, বহাল বা তাকে ফেরতের সিদ্ধান্ত নেবেন। ওপরের বিবরণটিই স্থগিতের কারণ হিসেবে লেখা হবে।', ' — they decide release, keep or return to shelf with a conservator review. The notes above are recorded as the reason for the hold.'))) : null;
    return h('div', { className: 'g-task' },
      h(TaskHead, { step: 'intake', nextRole: holdMode ? 'rk' : undefined, desc: tx('সাইট সমন্বয়কারী বইটি গ্রহণ করে তালিকাভুক্ত করেন, অবস্থা মূল্যায়ন করেন, ডিজিটাইজেশন ব্যাচ তৈরি করেন এবং একজন স্ক্যানিং অপারেটরকে প্রকৃত কাজ বরাদ্দ করেন।', 'The Site Coordinator receives and inventories the book, assesses its condition, creates the digitization batch and assigns a real task to a Scanning Operator.') }),
      released && !done ? h(Note, { tone: 'green', icon: 'check', 'data-testid': 'intake-released' }, h('b', null, tx(`হোল্ড থেকে মুক্ত — শুধু ${methodLabel(released.method)}, ফ্ল্যাটবেড নয়। `, `Released from hold — ${methodLabel(released.method)} only, no flatbed. `)),
        tx(`${uname(userById(released.by))} (${roleName('rk')}) · ${fmt(released.at)}। ব্যাচটি উচ্চ অগ্রাধিকারে তৈরি হবে।`, `${uname(userById(released.by))} (${roleName('rk')}) · ${fmt(released.at)}. The batch is created with high priority.`)) : null,
      h('div', { className: 'g-grid-2' },
        h('div', { style: { display: 'grid', gap: 20 } },
          h(CatalogueCard, { book, title: tx('গৃহীত রেকর্ড', 'Received record') }),
          h(Panel, { title: tx('হস্তান্তর তথ্য', 'Handover details'), icon: 'handover' }, h('dl', { className: 'g-kv' },
            h('dt', null, tx('অনুমোদন করেছেন', 'Authorized by')), h('dd', null, `${roleName('rk')} · ${uname(userById(book.handover.authorizedBy))}`),
            h('dt', null, tx('সময়', 'Time')), h('dd', null, fmt(book.handover.authorizedAt)),
            h('dt', null, tx('উদ্দেশ্য', 'Purpose')), h('dd', null, book.handover.purpose || '—')))),
        h('div', { style: { display: 'grid', gap: 20 } },
          h(Panel, { title: tx('অবস্থা মূল্যায়ন', 'Condition assessment'), icon: 'eye', 'data-testid': 'intake-condition' },
            h('div', { style: { display: 'grid', gap: 8 } }, CONDS.map(([k, label, d]) => h('label', { key: k, className: cx('g-check g-cond-opt', cond === k && 'on', k === 'damaged' && 'is-red') },
              h('input', { type: 'radio', name: 'cond', checked: cond === k, disabled: done, onChange: () => setCond(k), 'data-testid': `intake-cond-${k}` }), h('span', null, h('b', null, label), h('div', { className: 'g-small g-muted' }, d))))),
            h('label', { style: { display: 'block', marginTop: 12 } }, h('span', { className: 'g-label' }, holdMode ? tx('স্থগিতের কারণ / অবস্থার বিবরণ (আবশ্যক)', 'Reason for the hold / condition notes (required)') : tx('অবস্থার বিবরণ (আবশ্যক)', 'Condition notes (required)')),
              h('textarea', { className: 'g-textarea', value: notes, readOnly: done, placeholder: holdMode ? tx('যেমন: পাতা আটকে গেছে, ছত্রাকের দাগ, ভঙ্গুর প্রান্ত', 'e.g. leaves stuck together, mould spots, brittle edges') : tx('যেমন: বাঁধাই ঢিলা, প্রান্ত ক্ষয়প্রাপ্ত, কালি অক্ষত', 'e.g. loose binding, worn edges, ink intact'), onChange: (e) => setNotes(e.target.value), 'data-testid': 'intake-notes' })),
            holdBox,
            h('div', { style: { marginTop: 14 }, 'data-testid': 'intake-readability' },
              h('span', { className: 'g-label' }, tx('পাঠযোগ্যতা (ভৌত অবস্থা থেকে আলাদা সূচক)', 'Readability (a separate indicator from physical condition)')),
              h('div', { className: 'g-row g-wrap', style: { gap: 6 } }, READ.map(([k, l, d]) => h('label', { key: k, className: 'g-check', title: d, style: { border: '1px solid var(--g-line)', borderRadius: 10, padding: '6px 10px', background: readability === k ? '#f1f9f5' : '#fff' } },
                h('input', { type: 'radio', name: 'readability', checked: readability === k, disabled: done, onChange: () => setReadability(k), 'data-testid': `intake-read-${k}` }), h('span', null, h('b', null, l), h('div', { className: 'g-small g-muted' }, d))))),
              h('div', { className: 'g-small g-muted', style: { marginTop: 6 } }, tx('উদাহরণ: মজবুত বই কিন্তু বিবর্ণ কালি — সংরক্ষণ নয়, উন্নত ইমেজিং দরকার। অবস্থা ও পাঠযোগ্যতা দুটি আলাদা সিদ্ধান্ত।', 'Example: a sturdy book with faded ink needs enhanced imaging, not conservation. Condition and readability are two separate decisions.')))),
          h(Panel, { title: tx('ডিজিটাইজেশন ব্যাচ ও বরাদ্দ', 'Digitization batch and assignment'), icon: 'layers', 'data-testid': 'intake-batch' },
            holdMode ? h(Note, { tone: 'red', icon: 'lock', 'data-testid': 'intake-batch-blocked' }, tx('ক্ষতিগ্রস্ত বই: কোনো ব্যাচ বা অপারেটর বরাদ্দ হবে না। রেকর্ড কিপার মুক্ত করলে এখানে ব্যাচ তৈরি করা যাবে।', 'Damaged book: no batch or operator is assigned. Once the Record Keeper releases it, the batch can be created here.'))
              : h(R.Fragment, null,
                h('dl', { className: 'g-kv' },
                  h('dt', null, tx('ব্যাচ আইডি', 'Batch ID')), h('dd', null, BATCH),
                  h('dt', null, tx('পরিধি', 'Scope')), h('dd', null, tx('বই পৃষ্ঠা ১৪২–১৬৬ (২৫ পৃষ্ঠা) — আংশিক বই', 'Book pages 142–166 (25 pages) — partial book')),
                  h('dt', null, tx('অগ্রাধিকার', 'Priority')), h('dd', null, released ? tx('উচ্চ (হোল্ড থেকে মুক্ত)', 'High (released from hold)') : cond === 'fragile' ? tx('উচ্চ (ভঙ্গুর)', 'High (fragile)') : tx('সাধারণ', 'Normal')),
                  released ? h('dt', null, tx('স্ক্যান পদ্ধতি', 'Scanning method')) : null, released ? h('dd', { 'data-testid': 'intake-method' }, tx(`শুধু ${methodLabel(released.method)} — ফ্ল্যাটবেড নয়`, `${methodLabel(released.method)} only — no flatbed`)) : null),
                h('label', { style: { display: 'block', marginTop: 12 } }, h('span', { className: 'g-label' }, tx('স্ক্যানিং অপারেটর', 'Scanning Operator')),
                  h('select', { className: 'g-select', value: op, disabled: done, onChange: (e) => setOp(e.target.value), 'data-testid': 'intake-operator' }, ops.map((u) => h('option', { key: u.id, value: u.id }, `${uname(u)} — ${roleName('so')}`)))))))),
      done ? h(DoneBanner, { testId: 'intake-done' }, tx(`ব্যাচ ${BATCH} তৈরি — ${uname(userById(batch.assigneeId))}-এর কাজের সারিতে স্ক্যানিংয়ের কাজ পৌঁছেছে।`, `Batch ${BATCH} created — the scanning task is now in ${uname(userById(batch.assigneeId))}'s work queue.`)) : null,
      done ? h(Panel, { title: tx(`গ্রহণকারী অপারেটরের কাজের সারি — ${uname(userById(batch.assigneeId))}`, `Receiving operator’s work queue — ${uname(userById(batch.assigneeId))}`), icon: 'list', bodyClass: '', 'data-testid': 'intake-op-queue' },
        h('table', { className: 'g-table' }, h('thead', null, h('tr', null, h('th', null, tx('ব্যাচ', 'Batch')), h('th', null, tx('পরিধি', 'Scope')), h('th', null, tx('অগ্রাধিকার', 'Priority')), h('th', null, tx('অবস্থা / পাঠযোগ্যতা', 'Condition / readability')), h('th', null, tx('হস্তান্তর', 'Handover')), h('th', null, tx('পরবর্তী কাজ', 'Next task')))),
          h('tbody', null, myQueue.map((b) => h('tr', { key: b.id, 'data-testid': `intake-q-${b.id}` },
            h('td', null, h('b', null, b.id)), h('td', null, `${tx('বই পৃ.', 'book pp.')} ${num(b.pageRange.from)}–${num(b.pageRange.to)} (${num(b.expectedPages)})`),
            h('td', null, h(Chip, { tone: b.priority === 'high' ? 'amber' : 'outline' }, b.priority === 'high' ? tx('উচ্চ', 'High') : tx('সাধারণ', 'Normal')), b.handling ? h('div', { className: 'g-small' }, tx(`শুধু ${methodLabel(b.handling.method)}`, `${methodLabel(b.handling.method)} only`)) : null),
            h('td', null, `${condLabel(book.condition)} · ${(READ.find((r) => r[0] === (book.readability || 'clear')) || READ[0])[1]}`),
            h('td', { className: 'g-small' }, `${uname(userById(b.createdBy))} → ${uname(userById(b.assigneeId))} · ${fmt(b.intakeAt)}`),
            h('td', null, !b.capture?.confirmedAt ? tx('স্ক্যানিং ও আপলোড', 'Scanning and upload') : !b.qualityConfirmedAt ? tx('এনহান্সমেন্ট ও QC', 'Enhancement and QC') : tx('সম্পন্ন', 'Done')))))),
        h('div', { className: 'g-panel-b g-small g-muted' }, tx('সাইট কো-অর্ডিনেটর পরিচালনাগত সহায়তা দেন; বইয়ের হেফাজতের কর্তৃত্ব সরকারি রেকর্ড কিপারের কাছেই থাকে।', 'The Site Coordinator provides operational support; custody authority over the book stays with the government Record Keeper.'))) : null,
      h(ActionBar, { hint: done ? tx('এই ধাপ সম্পন্ন।', 'This step is complete.') : holdMode ? (!notes.trim() || !photo ? tx('স্থগিতের কারণ ও একটি অবস্থার ছবি দিন।', 'Give the reason for the hold and a condition photo.') : tx('বই স্থগিত হবে; সিদ্ধান্ত রেকর্ড কিপারের।', 'The book is placed on hold; the Record Keeper decides.')) : tx('অবস্থা ও বিবরণ দিন, অপারেটর নির্বাচন করুন।', 'Record the condition and notes, then choose the operator.') },
        holdMode
          ? h(Btn, { kind: 'danger', size: 'lg', icon: 'alert', className: 'g-btn-hold', disabled: !notes.trim() || !photo || !!busy, 'data-testid': 'intake-submit', onClick: () => setAsk(true) }, tx('স্থগিত করুন', 'Place on hold'))
          : h(Btn, { kind: 'primary', size: 'lg', icon: 'layers', disabled: done || !notes.trim() || !!busy, 'data-testid': 'intake-submit', onClick: submit }, tx('ব্যাচ তৈরি ও স্ক্যানিংয়ে বরাদ্দ করুন', 'Create Batch & Assign for Scanning'))),
      h(L.ui.ConfirmDialog, { open: ask, title: tx('বই স্থগিত করবেন?', 'Place the book on hold?'), tone: 'danger', confirmLabel: tx('স্থগিত করুন', 'Place on hold'), loading: !!busy, onClose: () => setAsk(false), onConfirm: async () => { setAsk(false); await submit(); },
        body: tx(`বালাম বই নং ${num(book.bookNo)} ক্ষতিগ্রস্ত হিসেবে স্থগিত হবে; স্ক্যান বন্ধ থাকবে। সিদ্ধান্ত নেবেন রেকর্ড কিপার ${uname(rk)}।`, `Register ${book.bookNo} is placed on hold as damaged; scanning stays blocked. Record Keeper ${uname(rk)} decides.`) }));
  }

  // ================================================================== step 3 — scan and capture (Scanning Operator)
  function Thumb({ p, selected, onClick, extra, testId }) {
    const src = L.files.fileSrc(p.derivativeUrl || p.masterUrl);
    return h('button', { type: 'button', className: cx('g-thumb', selected && 'sel'), onClick, 'data-testid': testId },
      h('img', { src, alt: `${tx('পৃষ্ঠা', 'Page')} ${p.seq}`, loading: 'lazy' }),
      h('span', null, h('b', null, `#${num(p.seq)}`), p.bookPage ? ` · ${tx('বই পৃ.', 'book p.')} ${num(p.bookPage)}` : ''),
      extra || null);
  }
  function Capture({ user, batch, book }) {
    const { run, busy } = useRun();
    const toast = L.ui.useToast();
    const fileRef = R.useRef(null);
    const replRef = R.useRef(null);
    const replSeq = R.useRef(null);
    const [uploading, setUploading] = R.useState(false);
    const [exPage, setExPage] = R.useState('');
    const [exReason, setExReason] = R.useState('preexisting');
    const [exNote, setExNote] = R.useState('');
    if (!batch?.intakeAt && book && G.holdOpen(book)) return h('div', { className: 'g-task' }, h(TaskHead, { step: 'capture' }), h(Waiting, { fixStep: 'intake', testId: 'capture-blocked-hold', title: tx('স্ক্যান বন্ধ — বইটি ক্ষতিগ্রস্ত হিসেবে স্থগিত', 'Scanning blocked — the book is on hold as damaged'), body: tx('রেকর্ড কিপার স্থিতিশীলকরণের পর মুক্ত না করা পর্যন্ত কোনো ব্যাচ বা স্ক্যান নেই।', 'No batch or scanning until the Record Keeper releases it after stabilization.') }));
    if (!batch?.intakeAt) return h('div', { className: 'g-task' }, h(TaskHead, { step: 'capture' }), h(Waiting, { fixStep: 'intake', title: tx('ব্যাচ বরাদ্দের অপেক্ষায়', 'Waiting for batch assignment'), body: tx('সাইট কো-অর্ডিনেটর ব্যাচ তৈরি ও বরাদ্দ করলে কাজ আসবে।', 'The task appears once the Site Coordinator creates and assigns the batch.') }));
    const isSo = user.role === 'so';
    const isSc = user.role === 'sc';
    if (!isSo && !isSc) return h('div', { className: 'g-task' }, h(TaskHead, { step: 'capture' }), h(WrongRole, { role: 'so' }));
    const pages = batch.capture.pages;
    const exceptions = batch.capture.exceptions || [];
    const done = !!batch.capture.confirmedAt;
    const v = G.validateCapture(batch);
    const hasDemo = pages.some((p) => p.origin === 'demo');
    const hasUpload = pages.some((p) => p.origin === 'upload');
    const canEdit = isSo && !done;
    // Exception choices: book pages of the batch range without an exception, pages without an image first.
    const missingNow = v.stats.missing || [];
    const missingSet = new Set(missingNow);
    const exChoices = G.bookPagesFor(batch).sort((x, y) => (missingSet.has(y) - missingSet.has(x)) || x - y);
    const exPageSel = exPage && exChoices.includes(Number(exPage)) ? Number(exPage) : (exChoices[0] || '');
    const readImage = async (f) => {
      const bytes = new Uint8Array(await f.arrayBuffer());
      let width = 0; let height = 0; let decoded = true;
      try { const bmp = await createImageBitmap(f); width = bmp.width; height = bmp.height; if (bmp.close) bmp.close(); } catch { decoded = false; }
      return { bytes, width, height, decoded, name: f.name };
    };
    const onFiles = async (files) => {
      setUploading(true);
      try {
        for (const f of Array.from(files || [])) {
          const img = await readImage(f);
          const ok = await run({ type: 'guided.capture.upload', batchId: batch.id, ...img });
          if (!ok) break;
        }
      } finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
    };
    const onReplace = async (files) => {
      const f = files && files[0];
      if (!f || replSeq.current == null) return;
      setUploading(true);
      try { const img = await readImage(f); await run({ type: 'guided.capture.replace', batchId: batch.id, seq: replSeq.current, ...img }, tx('পৃষ্ঠা পুনরায় স্ক্যান করা হয়েছে', 'Page rescanned')); } finally { setUploading(false); if (replRef.current) replRef.current.value = ''; }
    };
    const input = h('input', { ref: fileRef, type: 'file', accept: 'image/jpeg,image/png', multiple: true, style: { display: 'none' }, onChange: (e) => onFiles(e.target.files), 'data-testid': 'capture-upload-input' });
    const replInput = h('input', { ref: replRef, type: 'file', accept: 'image/jpeg,image/png', style: { display: 'none' }, onChange: (e) => onReplace(e.target.files), 'data-testid': 'capture-replace-input' });
    const uploadBtn = h(Btn, { kind: pages.length ? undefined : 'primary', size: pages.length ? undefined : 'lg', icon: 'upload', disabled: !canEdit || hasDemo || uploading || !!busy, 'data-testid': 'capture-upload', onClick: () => fileRef.current && fileRef.current.click() }, tx('স্ক্যান করা পৃষ্ঠা আপলোড করুন', 'Upload scanned pages'));
    const demoMissing = G.SAMPLE_ORDER.length - pages.filter((p) => p.sample).length;
    const demoBtn = h(Btn, { kind: pages.length ? undefined : 'primary', size: pages.length ? undefined : 'lg', icon: 'image', disabled: !canEdit || hasUpload || demoMissing === 0 || !!busy, 'data-testid': 'capture-load-demo', onClick: () => run({ type: 'guided.capture.demo', batchId: batch.id }, tx('প্রদর্শনী স্ক্যান লোড হয়েছে', 'Demonstration scans loaded')) },
      hasDemo && demoMissing ? tx(`বাদ পড়া ${toBn(demoMissing)}টি প্রদর্শনী পৃষ্ঠা পুনরায় স্ক্যান`, `Rescan ${demoMissing} missing demo page(s)`) : tx('প্রদর্শনী স্ক্যান লোড করুন', 'Load demonstration scans'));
    const stat = (l, n, tone, tid) => h('div', { className: cx('g-stat', tone), 'data-testid': tid }, h('div', { className: 'n' }, n), h('div', { className: 'l' }, l));
    const exceptionAuth = exceptions.filter((e) => e.authorizedAt).length;
    const REASON = { preexisting: tx('ভৌতভাবে অনুপস্থিত — স্ক্যানের আগেই (পূর্ব-বিদ্যমান ক্ষতি)', 'Physically missing before capture (pre-existing loss)'), damaged: tx('ক্ষতিগ্রস্ত — নিরাপদে স্ক্যানযোগ্য নয়', 'Damaged — cannot be scanned safely'), unavailable: tx('পাওয়া যায়নি', 'Not located') };
    const uniqueSha = new Set(pages.map((p) => p.masterSha256)).size;
    const rescans = pages.reduce((n, p) => n + (p.replaced || 0), 0);
    const drillSeq = pages.length >= 6 ? 5 : null;
    const drills = canEdit && hasDemo ? h(Panel, { title: tx('ব্যতিক্রম অনুশীলন — এই ব্যাচে প্রকৃত কাজ, সংশোধনযোগ্য', 'Exception drills — real actions on this batch, and fixable'), icon: 'alert', 'data-testid': 'capture-drills' },
      h('div', { className: 'g-drills' },
        h('div', null, h('b', null, tx('১. বাদ পড়া পৃষ্ঠা (ক্যাপচারে ভুল)', '1. Skipped page (capture omission)')),
          h('p', { className: 'g-small g-muted' }, tx('একটি ইমেজ সরান — ইমেজ সংখ্যা প্রত্যাশিত পৃষ্ঠার চেয়ে কমে যায় এবং নিশ্চিতকরণ আটকায়। ইমেজ ক্রমানুসারে বই-পৃষ্ঠায় বসে, তাই ফাঁকটি রেঞ্জের শেষে (বই পৃ. ১৬৬) দেখায় ও পরের পৃষ্ঠাগুলো সরে যায় — কোন পৃষ্ঠা বাদ পড়েছে তা ভৌত বইয়ের পৃষ্ঠা নম্বর মিলিয়ে অপারেটর ঠিক করেন। সমাধান: পুনরায় স্ক্যান করে সঠিক জায়গায় বসান, ব্যতিক্রম নয়।', 'Remove one image — the image count drops below the expected pages and confirmation is blocked. Images map to book pages in scan order, so the gap shows at the end of the range (book p. 166) and later pages shift; the operator identifies the skipped page by checking the physical page numbers. Fix: rescan it and put it back in position; it is not an exception.')),
          h(Btn, { size: 'sm', disabled: !drillSeq || !!busy, 'data-testid': 'capture-drill-skip', onClick: () => run({ type: 'guided.capture.remove', batchId: batch.id, seq: drillSeq }, tx('অনুশীলন: একটি পৃষ্ঠা বাদ দেওয়া হলো — এখন পুনরায় স্ক্যান করুন', 'Drill: one page removed — now rescan it')) }, tx(`পৃষ্ঠা #${toBn(drillSeq || 5)} সরান`, `Remove page #${drillSeq || 5}`))),
        h('div', null, h('b', null, tx('২. ভুল ক্রম', '2. Wrong order')),
          h('p', { className: 'g-small g-muted' }, tx('দুটি পৃষ্ঠা অদলবদল করুন — ক্রম যাচাই ব্যর্থ হয়। সমাধান: তীর বোতাম দিয়ে আগের জায়গায় ফেরান।', 'Swap two pages — the sequence check fails. Fix: move it back with the arrow buttons.')),
          h(Btn, { size: 'sm', disabled: pages.length < 11 || !!busy, 'data-testid': 'capture-drill-swap', onClick: () => run({ type: 'guided.capture.move', batchId: batch.id, seq: 10, dir: 1 }, tx('অনুশীলন: পৃষ্ঠা ১০ ও ১১ অদলবদল', 'Drill: pages 10 and 11 swapped')) }, tx('পৃষ্ঠা #১০ ও #১১ অদলবদল', 'Swap pages #10 and #11'))),
        h('div', null, h('b', null, tx('৩. ডুপ্লিকেট', '3. Duplicate')),
          h('p', { className: 'g-small g-muted' }, tx(`প্রতিটি মাস্টারের SHA-256 তুলনা হয়: ${toBn(pages.length)}টি ইমেজ, ${toBn(uniqueSha)}টি অনন্য হ্যাশ। একই ফাইল দুবার আপলোড করলে প্রত্যাখ্যাত হয়।`, `Every master’s SHA-256 is compared: ${pages.length} images, ${uniqueSha} unique hashes. Uploading the same file twice is refused.`))),
        h('div', null, h('b', null, tx('৪. ঝাপসা পৃষ্ঠা', '4. Blurred page')),
          h('p', { className: 'g-small g-muted' }, tx('এনহান্সমেন্ট/QC ধাপে চেকলিস্টে স্বচ্ছতা নিশ্চিত করতে হয়; ঝাপসা আপলোড "পুনরায় স্ক্যান" দিয়ে প্রতিস্থাপন করুন — আগের মাস্টার অডিটে থাকে। নিচের "ক্ষতিগ্রস্ত" নমুনা কেস দেখুন।', 'Clarity must be confirmed on the QC checklist at enhancement; replace a blurred upload with “Rescan” — the earlier master stays in the audit. See the “damaged” sample case below.'))))) : null;
    const pageActions = (p, i) => (canEdit ? h('div', { className: 'g-pact' },
      h('button', { type: 'button', title: tx('আগে', 'Move earlier'), disabled: i === 0 || !!busy, onClick: () => run({ type: 'guided.capture.move', batchId: batch.id, seq: p.seq, dir: -1 }), 'data-testid': `capture-move-up-${p.seq}` }, h(Icon, { name: 'arrowL', size: 14 })),
      h('button', { type: 'button', title: tx('পরে', 'Move later'), disabled: i === pages.length - 1 || !!busy, onClick: () => run({ type: 'guided.capture.move', batchId: batch.id, seq: p.seq, dir: 1 }), 'data-testid': `capture-move-down-${p.seq}` }, h(Icon, { name: 'arrowR', size: 14 })),
      p.origin === 'upload' ? h('button', { type: 'button', title: tx('পুনরায় স্ক্যান / প্রতিস্থাপন', 'Rescan / replace'), disabled: !!busy, onClick: () => { replSeq.current = p.seq; if (replRef.current) replRef.current.click(); }, 'data-testid': `capture-replace-${p.seq}` }, h(Icon, { name: 'reset', size: 14 })) : null,
      h('button', { type: 'button', title: tx('সরান', 'Remove'), disabled: !!busy, onClick: () => run({ type: 'guided.capture.remove', batchId: batch.id, seq: p.seq }, tx('ইমেজ সরানো হয়েছে', 'Image removed')), 'data-testid': `capture-remove-${p.seq}` }, h(Icon, { name: 'trash', size: 14 }))) : null);
    return h('div', { className: 'g-task' },
      h(TaskHead, { step: 'capture', desc: tx('ব্যাচের প্রতিটি বই-পৃষ্ঠার একটি করে মূল ইমেজ দরকার। মূল ইমেজ অপরিবর্তনীয় মাস্টার ফাইল হিসেবে SHA-256 সহ সংরক্ষিত হয়। স্ক্যানার হার্ডওয়্যার সংযোগ এই প্রোটোটাইপের পরিধির বাইরে — পৃষ্ঠা ফাইল হিসেবে আপলোড হয়, অথবা কাল্পনিক প্রদর্শনী স্ক্যান লোড হয়।', 'Every book page of the batch needs one master image, stored immutably with its SHA-256. Scanner hardware is outside this prototype — pages are uploaded as files, or fictional demonstration scans are loaded.'),
        right: h('div', { className: 'g-row', style: { gap: 6 } }, h(Chip, { tone: book.condition === 'damaged' ? 'red' : book.condition === 'fragile' ? 'amber' : 'green' }, condLabel(book.condition)),
          batch.handling ? h(Chip, { tone: 'amber', 'data-testid': 'capture-handling' }, tx(`হোল্ড থেকে মুক্ত — শুধু ${methodLabel(batch.handling.method)}, ফ্ল্যাটবেড নয়`, `Released from hold — ${methodLabel(batch.handling.method)} only, no flatbed`)) : null) }),
      input, replInput,
      h('div', { className: 'g-stats', 'data-testid': 'capture-scope' },
        stat(tx('প্রত্যাশিত বই-পৃষ্ঠা (১৪২–১৬৬)', 'Expected book pages (142–166)'), num(v.stats.expected), '', 'capture-expected'),
        stat(tx('স্ক্যান করা ইমেজ', 'Scanned images'), num(v.stats.captured), v.stats.captured ? 'ok' : '', 'capture-count'),
        stat(tx('পুনরায় স্ক্যান', 'Rescanned'), num(rescans), '', 'capture-rescans'),
        stat(tx('অনুমোদিত পূর্ব-বিদ্যমান ফাঁক (স্ক্যান নয়)', 'Authorized pre-existing gaps (not scanned)'), `${num(exceptionAuth)}${exceptions.length > exceptionAuth ? ` (+${num(exceptions.length - exceptionAuth)})` : ''}`, exceptions.length > exceptionAuth ? 'warn' : '', 'capture-exceptions'),
        stat(tx('বাকি বই-পৃষ্ঠা', 'Book pages remaining'), num(v.stats.missing.length), v.stats.missing.length ? 'warn' : 'ok', 'capture-missing')),
      pages.length === 0 ? h('div', { className: 'g-dropzone', 'data-testid': 'capture-empty' },
        h(Icon, { name: 'scan', size: 40, className: 'g-muted' }),
        h('h3', { style: { margin: '10px 0 4px', fontSize: 19 } }, tx('এখনো কোনো পৃষ্ঠা স্ক্যান করা হয়নি', 'No pages scanned yet')),
        h('p', { className: 'g-muted', style: { margin: '0 0 18px' } }, tx('প্রত্যাশিত: ২৫টি বই-পৃষ্ঠা (১৪২–১৬৬)। প্রদর্শনী স্ক্যান ও অন্য আপলোড একই ব্যাচে মেশানো যায় না।', 'Expected: 25 book pages (142–166). Demonstration scans and other uploads cannot be mixed in one batch.')),
        canEdit ? h('div', { className: 'g-row', style: { justifyContent: 'center' } }, uploadBtn, demoBtn) : null)
        : h(Panel, { title: tx(`স্ক্যান করা পৃষ্ঠা (${toBn(pages.length)})`, `Scanned pages (${pages.length})`), icon: 'image', right: canEdit ? h('div', { className: 'g-row' }, uploadBtn, demoBtn) : null, 'data-testid': 'capture-gallery' },
          h('div', { className: 'g-gallery' }, pages.map((p, i) => h('div', { key: `${p.seq}-${p.masterSha256}`, className: 'g-thumbwrap' },
            h(Thumb, { p, testId: `capture-page-${p.seq}`, extra: h(Chip, { tone: p.bookPage == null ? 'red' : p.origin === 'demo' ? 'amber' : 'green' }, p.bookPage == null ? tx('পরিসরের বাইরে', 'Out of range') : p.origin === 'demo' ? tx('ডেমো স্ক্যান', 'Demo scan') : tx('আপলোড', 'Uploaded')) }),
            pageActions(p, i))))),
      drills,
      h(G.CaseChooser, { scene: 'capture' }),
      h(Panel, { title: tx('অনুপস্থিত বা ক্ষতিগ্রস্ত পৃষ্ঠা — ব্যতিক্রম', 'Unavailable or damaged pages — exceptions'), icon: 'alert', 'data-testid': 'capture-exc-panel' },
        exceptions.length ? h('table', { className: 'g-table', style: { marginBottom: 12 } }, h('tbody', null, exceptions.map((e) => h('tr', { key: e.bookPage, 'data-testid': `capture-exc-${e.bookPage}` },
          h('td', null, h('b', null, `${tx('বই পৃ.', 'Book p.')} ${num(e.bookPage)}`)), h('td', null, REASON[e.reason] || e.reason), h('td', { className: 'g-small' }, e.note),
          h('td', null, e.authorizedAt ? h(Chip, { tone: 'green' }, tx(`অনুমোদিত · ${uname(userById(e.authorizedBy))}`, `Authorized · ${uname(userById(e.authorizedBy))}`))
            : isSc && !done ? h(Btn, { size: 'sm', kind: 'primary', disabled: !!busy, 'data-testid': `capture-exc-authorize-${e.bookPage}`, onClick: async () => {
              const ok = await run({ type: 'guided.capture.authorize', batchId: batch.id, bookPage: e.bookPage }, tx('ব্যতিক্রম অনুমোদিত', 'Exception authorized'));
              // D7: in the guided demonstration the work returns to the Scanning Operator, visibly, once the gap is authorized.
              if (ok && repo.t0().active && !(repo.fH(batch.id).capture.exceptions || []).some((x) => !x.authorizedAt)) {
                if (G.showReceipt) G.showReceipt({ title: tx('ব্যতিক্রম অনুমোদিত — স্ক্যান নিশ্চিত করা যাবে', 'Exception authorized — the scan can be confirmed'), from: `${roleName('sc')} · ${uname(userForRole('sc'))}`, to: `${roleName('so')} · ${uname(userForRole('so'))}` });
                await L.act.switchRole('so'); L.nav.bumpVersion();
              }
            } }, tx('অনুমোদন করুন', 'Authorize'))
              : h('div', { className: 'g-row g-wrap', style: { gap: 6 } }, h(Chip, { tone: 'amber' }, tx('সাইট সমন্বয়কারীর অনুমোদনের অপেক্ষায়', 'Awaiting Site Coordinator authorization')),
                !done ? h(Btn, { size: 'sm', icon: 'user', 'data-testid': `capture-exc-request-${e.bookPage}`, onClick: async () => { await L.act.switchRole('sc'); L.nav.bumpVersion(); } }, tx('সাইট সমন্বয়কারী হিসেবে অনুমোদন দিন', 'Authorize as the Site Coordinator')) : null)))))) : null,
        h('div', { className: 'g-small g-muted', style: { marginBottom: 10 } }, tx('ব্যতিক্রম পৃষ্ঠা কখনো "স্ক্যান করা" হিসেবে গণ্য হয় না; এটি পরিসর পূরণের জন্য একটি নথিভুক্ত, অনুমোদিত কারণ। ক্যাপচারে বাদ পড়া পৃষ্ঠা ব্যতিক্রম নয় — সেটি পুনরায় স্ক্যান করতে হয়। পূর্ব-বিদ্যমান ক্ষতি সাইট কো-অর্ডিনেটর অনুমোদন করেন এবং বই ফেরতের সময় সরকারি রেকর্ড কিপার স্বীকার করেন।', 'An exception page is never counted as scanned; it is a recorded, authorized reason that completes the range. A page missed during capture is not an exception — it must be rescanned. A pre-existing loss is authorized by the Site Coordinator and acknowledged by the government Record Keeper when the book returns.')),
        canEdit ? h('div', { className: 'g-row g-wrap', style: { alignItems: 'flex-end' } },
          h('label', null, h('span', { className: 'g-label' }, tx(`বই-পৃষ্ঠা (${toBn(batch.pageRange.from)}–${toBn(batch.pageRange.to)})`, `Book page (${batch.pageRange.from}–${batch.pageRange.to})`)),
            h('select', { className: 'g-select', style: { minWidth: 170 }, value: String(exPageSel), onChange: (e) => setExPage(e.target.value), 'data-testid': 'capture-exc-page' },
              exChoices.map((bp) => h('option', { key: bp, value: String(bp) }, `${num(bp)}${missingSet.has(bp) ? tx(' — ছবি নেই', ' — no image') : ''}`)))),
          h('label', null, h('span', { className: 'g-label' }, tx('কারণ', 'Reason')), h('select', { className: 'g-select', value: exReason, onChange: (e) => setExReason(e.target.value), 'data-testid': 'capture-exc-reason' }, h('option', { value: 'preexisting' }, REASON.preexisting), h('option', { value: 'damaged' }, REASON.damaged))),
          h('label', { className: 'g-grow' }, h('span', { className: 'g-label' }, tx('বিবরণ', 'Description')), h('input', { className: 'g-input', value: exNote, onChange: (e) => setExNote(e.target.value), 'data-testid': 'capture-exc-note' })),
          h(Btn, { disabled: !exPageSel || !exNote.trim() || !!busy, 'data-testid': 'capture-exc-add', onClick: async () => { if (await run({ type: 'guided.capture.exception', batchId: batch.id, bookPage: Number(exPageSel), reason: exReason, note: exNote }, tx('ব্যতিক্রম নথিভুক্ত — অনুমোদনের অপেক্ষায়', 'Exception recorded — awaiting authorization'))) { setExPage(''); setExNote(''); } } }, tx('ব্যতিক্রম নথিভুক্ত করুন', 'Record exception')),
          missingNow.length > 1 ? h(Btn, { kind: 'primary', disabled: !exNote.trim() || !!busy, title: exNote.trim() ? '' : tx('আগে বিবরণ লিখুন', 'Write a description first'), 'data-testid': 'capture-exc-add-all', onClick: async () => {
            for (const bp of missingNow) { if (!(await run({ type: 'guided.capture.exception', batchId: batch.id, bookPage: bp, reason: exReason, note: exNote }, null))) return; }
            toast('success', tx(`${toBn(missingNow.length)}টি ব্যতিক্রম নথিভুক্ত — সাইট কো-অর্ডিনেটরের অনুমোদনের অপেক্ষায়`, `${missingNow.length} exceptions recorded — awaiting Site Coordinator authorization`)); setExPage(''); setExNote('');
          } }, tx(`ছবি নেই এমন সব (${toBn(missingNow.length)}টি) নথিভুক্ত করুন`, `Record all ${missingNow.length} pages without an image`)) : null) : null),
      !done ? (v.ok ? h(Note, { tone: 'green', icon: 'check', 'data-testid': 'capture-valid' }, tx('সব বই-পৃষ্ঠা কভার হয়েছে; ডুপ্লিকেট, ক্রম ও ফরম্যাট যাচাই উত্তীর্ণ।', 'Every book page is covered; duplicate, sequence and format checks pass.'))
        : h(Note, { tone: 'red', icon: 'alert', 'data-testid': 'capture-issues' }, h('b', null, tx('নিশ্চিত করার আগে ঠিক করুন: ', 'Fix before confirming: ')), h('ul', { style: { margin: '4px 0 0', paddingLeft: 18 } }, v.issues.map((i) => h('li', { key: i.code, 'data-testid': `capture-issue-${i.code}` }, tx(i.bn, i.en)))),
          // B-18: the fix sits next to the error — rescan the omitted demo page(s) here instead of scrolling to the gallery.
          canEdit && hasDemo && demoMissing && !hasUpload && v.issues.some((i) => i.code === 'missing') ? h('div', { className: 'g-row', style: { marginTop: 8 } }, h(Btn, { size: 'sm', kind: 'primary', icon: 'image', disabled: !!busy, 'data-testid': 'capture-issue-rescan',
            onClick: () => run({ type: 'guided.capture.demo', batchId: batch.id }, tx('বাদ পড়া পৃষ্ঠা পুনরায় স্ক্যান করা হয়েছে', 'Missing page rescanned')) }, tx(`বাদ পড়া ${toBn(demoMissing)}টি পৃষ্ঠা পুনরায় স্ক্যান`, `Rescan ${demoMissing} missing page(s)`))) : null)) : null,
      done ? h(DoneBanner, { testId: 'capture-done' }, tx(`স্ক্যান নিশ্চিত — ${toBn(pages.length)}টি ইমেজ${exceptions.length ? ` + ${toBn(exceptions.length)}টি অনুমোদিত ব্যতিক্রম` : ''} = ${toBn(batch.expectedPages)}টি বই-পৃষ্ঠা · ${fmt(batch.capture.confirmedAt)}। বই ফেরত QC-এর পরে।`, `Capture confirmed — ${pages.length} images${exceptions.length ? ` + ${exceptions.length} authorized exception(s)` : ''} = ${batch.expectedPages} book pages · ${fmt(batch.capture.confirmedAt)}. The book returns after QC.`)) : null,
      isSo ? h(ActionBar, { hint: done ? tx('এই ধাপ সম্পন্ন।', 'This step is complete.') : tx(`${toBn(v.stats.captured)}/${toBn(v.stats.expected)} বই-পৃষ্ঠার ইমেজ।`, `${v.stats.captured}/${v.stats.expected} book pages imaged.`) },
        h(Btn, { kind: 'primary', size: 'lg', icon: 'check', disabled: done || !!busy || uploading || !v.ok, 'data-testid': 'capture-confirm', onClick: () => run({ type: 'guided.capture.confirm', batchId: batch.id }, tx('স্ক্যান নিশ্চিত হয়েছে', 'Capture confirmed')) }, tx('স্ক্যান করা পৃষ্ঠা নিশ্চিত করুন', 'Confirm scanned pages'))) : null);
  }

  // ================================================================== step 4 — image enhancement (Scanning Operator)
  const TRIM = { x: 0.035, y: 0.025, w: 0.93, h: 0.95 };
  function Enhance({ user, batch }) {
    const { run, busy } = useRun();
    const IO = L.image;
    const pages = batch?.capture?.pages || [];
    const [sel, setSel] = R.useState(pages[0]?.seq || 1);
    const [p, setP] = R.useState({ ...IO.DEFAULT_PARAMS });
    const [adv, setAdv] = R.useState(false);
    const [rendering, setRendering] = R.useState(false);
    const [qc, setQc] = R.useState(batch?.qc || { completeness: false, sequence: false, clarity: false, orientation: false });
    const previewRef = R.useRef(null);
    const page = pages.find((x) => x.seq === sel) || pages[0];
    const isDefault = p.rotation === 0 && !p.crop && !p.brightness && !p.contrast && !p.grayscale && !p.denoise;
    R.useEffect(() => {
      let cancelled = false;
      const el = previewRef.current;
      if (!el || !page) return undefined;
      if (isDefault) { el.replaceChildren(); return undefined; }
      setRendering(true);
      const timer = setTimeout(() => {
        IO.loadImage(page.masterUrl).then((img) => {
          if (cancelled) return;
          const c = IO.renderEnhanced(img, p, 760);
          el.replaceChildren(c);
        }).catch(() => {}).finally(() => { if (!cancelled) setRendering(false); });
      }, 120);
      return () => { cancelled = true; clearTimeout(timer); };
    }, [page && page.seq, page && page.masterUrl, p.rotation, p.crop, p.brightness, p.contrast, p.grayscale, p.denoise]);
    if (!batch?.capture?.confirmedAt) return h('div', { className: 'g-task' }, h(TaskHead, { step: 'enhance' }), h(Waiting, { fixStep: 'capture', title: tx('ধারণ নিশ্চিত হওয়ার অপেক্ষায়', 'Waiting for capture confirmation'), body: '' }));
    if (user.role !== 'so') return h('div', { className: 'g-task' }, h(TaskHead, { step: 'enhance' }), h(WrongRole, { role: 'so' }));
    const done = !!batch.qualityConfirmedAt;
    const locked = done || !!batch.separatedAt;
    const set = (patch) => setP((cur) => ({ ...cur, ...patch }));
    const save = async () => {
      const img = await IO.loadImage(page.masterUrl);
      const c = IO.renderEnhanced(img, p);
      const blob = await IO.canvasToBlob(c, 'image/jpeg');
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const ok = await run({ type: 'guided.enhance.save', batchId: batch.id, seq: page.seq, bytes, operations: IO.describeOps(p), params: p }, tx('উন্নত সংস্করণ সংরক্ষিত — মূল ফাইল অপরিবর্তিত', 'Enhanced version saved — original unchanged'));
      if (ok) setP({ ...IO.DEFAULT_PARAMS });
    };
    const enhancedSaved = page && page.derivativeUrl;
    const QCI = [['completeness', tx('সম্পূর্ণতা — সব প্রত্যাশিত পৃষ্ঠা আছে', 'Completeness — all expected pages present')], ['sequence', tx('ক্রম — পৃষ্ঠাগুলো সঠিক ক্রমে', 'Sequence — pages in the right order')], ['clarity', tx('স্পষ্টতা — লেখা পাঠযোগ্য', 'Clarity — text is legible')], ['orientation', tx('দিক — কোনো পৃষ্ঠা উল্টো/কাত নয়', 'Orientation — no page upside down or skewed')]];
    const slider = (key, label) => h('label', { className: 'g-slider' }, h('span', { className: 'g-row' }, label, h('span', { className: 'g-sp' }), h('b', null, num(p[key]))),
      h('input', { type: 'range', min: -50, max: 50, step: 5, value: p[key], disabled: locked, onChange: (e) => set({ [key]: Number(e.target.value) }), 'data-testid': `enhance-${key}` }));
    return h('div', { className: 'g-task' },
      h(TaskHead, { step: 'enhance', desc: tx('প্রয়োজন অনুযায়ী পৃষ্ঠা ঘোরানো, ক্রপ, উজ্জ্বলতা, কনট্রাস্ট ও নয়েজ হ্রাস করুন। উন্নত সংস্করণ আলাদা ফাইল হিসেবে সংরক্ষিত হয়; মূল মাস্টার ফাইল কখনো পরিবর্তিত হয় না।', 'Rotate, crop, adjust brightness and contrast or reduce noise where needed. The enhanced version is saved as a separate file; the original master is never modified.') }),
      h('details', { className: 'g-std', 'data-testid': 'enhance-standards' },
        h('summary', null, h(Icon, { name: 'shield', size: 16 }), tx('ইমেজ মানদণ্ড ও QC — খুলুন', 'Image standards and QC — open')),
        h('div', { className: 'g-std-grid' },
          h('div', null, h('b', null, tx('প্রোডাকশন লক্ষ্য', 'Production target')), h('ul', null,
            h('li', null, tx('ন্যূনতম ৩০০ ppi; ছোট/বিবর্ণ/ক্ষতিগ্রস্ত পৃষ্ঠায় প্রয়োজন হলে ৪০০ ppi', 'Minimum 300 ppi; 400 ppi for small, faded or damaged pages where appropriate')),
            h('li', null, tx('২৪-বিট রঙিন মাস্টার; TIFF বা লসলেস JPEG 2000', '24-bit colour master; TIFF or lossless JPEG 2000')),
            h('li', null, tx('পূর্ণ মার্জিন ও সিলমোহর সহ; মাস্টার অপরিবর্তনীয়', 'Full margins and stamps; the master is never changed')),
            h('li', null, tx('ভৌত ফেরতের আগে দুই কপি যাচাই (প্রোডাকশন সুপারিশ)', 'Two verified copies before physical return (production recommendation)')))),
          h('div', null, h('b', null, tx('QC যাচাই', 'QC checks')), h('ul', null,
            h('li', null, tx('ফোকাস/ঝাপসা, বাঁকা, এক্সপোজার, ক্রপ/মার্জিন', 'Focus/blur, skew, exposure, crop/margins')),
            h('li', null, tx('ক্রম, ডুপ্লিকেট, পাঠযোগ্যতা', 'Sequence, duplicates, readability')),
            h('li', null, tx('মানুষের চেকলিস্ট (নিচে) — কোনো পরিমাপকৃত স্কোর দেখানো হয় না', 'Human checklist (below) — no measured scores are shown')))),
          h('div', null, h('b', null, tx('ভঙ্গুর বই', 'Fragile books')), h('ul', null,
            h('li', null, tx('V-ক্রেডল / ওভারহেড স্ক্যানার; জোর করে সমান করা নয়', 'V-cradle / overhead scanner; never force flat')),
            h('li', null, tx('গুরুতর ক্ষতি দেখলে থামুন — বিশেষজ্ঞ সিদ্ধান্ত', 'Stop on severe damage — specialist decision')))),
          h('div', null, h('b', null, tx('এই প্রোটোটাইপে', 'In this prototype')), h('ul', null,
            h('li', null, tx('JPEG/PNG নমুনা — আর্কাইভ মানদণ্ড পূরণ বোঝায় না', 'JPEG/PNG specimens — not archival-standard compliance')),
            h('li', null, tx('পিক্সেল মাপ থেকে প্রকৃত ppi নির্ণয় করা হয় না', 'True ppi is not inferred from pixel dimensions')),
            h('li', null, tx('SHA-256 চেকসাম ব্রাউজারে গণনা করা হয় (প্রকৃত)', 'SHA-256 checksums are computed in the browser (real)')))))),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 340px', gap: 20, alignItems: 'start' } },
        h('div', { style: { display: 'grid', gap: 14 } },
          h('div', { className: 'g-compare', 'data-testid': 'enhance-compare' },
            h('figure', null, h('figcaption', null, h(Icon, { name: 'lock', size: 14 }), tx(`মূল (মাস্টার) — পৃষ্ঠা ${toBn(page.seq)}`, `Original (master) — page ${page.seq}`)), h('div', { className: 'cv' }, h('img', { src: L.files.fileSrc(page.masterUrl), alt: '', 'data-testid': 'enhance-original' }))),
            h('figure', null, h('figcaption', null, h(Icon, { name: 'sliders', size: 14 }), isDefault ? (enhancedSaved ? tx('সংরক্ষিত উন্নত সংস্করণ', 'Saved enhanced version') : tx('উন্নত প্রিভিউ — সরঞ্জাম নির্বাচন করুন', 'Enhanced preview — choose a tool')) : tx('উন্নত প্রিভিউ (সংরক্ষিত নয়)', 'Enhanced preview (not saved)'), rendering ? h('span', { style: { opacity: 0.7 } }, '…') : null),
              h('div', { className: 'cv' }, isDefault && enhancedSaved ? h('img', { src: L.files.fileSrc(page.derivativeUrl), alt: '', 'data-testid': 'enhance-saved' }) : null,
                h('div', { ref: previewRef, 'data-testid': 'enhance-preview', style: { display: isDefault ? 'none' : 'flex', justifyContent: 'center' } }),
                isDefault && !enhancedSaved ? h('span', { style: { color: '#a9bbb1', fontSize: 13 } }, tx('কোনো পরিবর্তন নেই', 'No changes')) : null))),
          h('div', { className: 'g-strip', 'data-testid': 'enhance-strip' }, pages.map((x) => h(Thumb, { key: x.seq, p: x, selected: x.seq === page.seq, testId: `enhance-page-${x.seq}`, onClick: () => { setSel(x.seq); setP({ ...IO.DEFAULT_PARAMS }); }, extra: x.derivativeUrl ? h(Chip, { tone: 'green' }, tx('উন্নত', 'Enhanced')) : null })))),
        h('div', { style: { display: 'grid', gap: 16 } },
          h(Panel, { title: tx('সরঞ্জাম', 'Tools'), icon: 'sliders', 'data-testid': 'enhance-tools' },
            h('div', { className: 'g-tools' },
              h('div', { className: 'g-row' }, h(Btn, { size: 'sm', icon: 'rotL', disabled: locked, 'data-testid': 'enhance-rotate-left', onClick: () => set({ rotation: (p.rotation + 270) % 360 }) }, tx('বামে', 'Left')),
                h(Btn, { size: 'sm', icon: 'rotR', disabled: locked, 'data-testid': 'enhance-rotate-right', onClick: () => set({ rotation: (p.rotation + 90) % 360 }) }, tx('ডানে', 'Right')),
                h(Btn, { size: 'sm', icon: 'crop', disabled: locked, kind: p.crop ? 'primary' : undefined, 'data-testid': 'enhance-crop', onClick: () => set({ crop: p.crop ? null : TRIM }) }, tx('মার্জিন ক্রপ', 'Crop margins'))),
              slider('brightness', tx('উজ্জ্বলতা', 'Brightness')),
              slider('contrast', tx('কনট্রাস্ট', 'Contrast')),
              h('label', { className: 'g-check' }, h('input', { type: 'checkbox', checked: p.denoise, disabled: locked, onChange: (e) => set({ denoise: e.target.checked }), 'data-testid': 'enhance-denoise' }), tx('নয়েজ হ্রাস (৩×৩ মিডিয়ান)', 'Noise reduction (3×3 median)')),
              h('button', { type: 'button', className: 'g-btn g-btn-ghost g-btn-sm', style: { justifyContent: 'flex-start' }, onClick: () => setAdv((v) => !v), 'aria-expanded': adv, 'data-testid': 'enhance-advanced-toggle' }, adv ? '▾ ' : '▸ ', tx('উন্নত নিয়ন্ত্রণ', 'Advanced controls')),
              adv ? h('label', { className: 'g-check', 'data-testid': 'enhance-advanced' }, h('input', { type: 'checkbox', checked: p.grayscale, disabled: locked, onChange: (e) => set({ grayscale: e.target.checked }), 'data-testid': 'enhance-grayscale' }), tx('গ্রেস্কেল', 'Grayscale')) : null,
              h('div', { className: 'g-row' }, h(Btn, { kind: 'primary', icon: 'check', disabled: locked || isDefault || !!busy, 'data-testid': 'enhance-save', onClick: save }, tx('উন্নত সংস্করণ সংরক্ষণ', 'Save enhanced version')),
                h(Btn, { kind: 'ghost', disabled: isDefault, 'data-testid': 'enhance-reset', onClick: () => setP({ ...IO.DEFAULT_PARAMS }) }, tx('রিসেট', 'Reset'))),
              page.enhancements.length ? h('div', { className: 'g-small g-muted' }, tx('প্রয়োগকৃত: ', 'Applied: '), tx(enhBn(page.enhancements.join(' | ')), page.enhancements.join(' | '))) : null)),
          h(Panel, { title: tx('চিত্র মান যাচাই', 'Image quality check'), icon: 'shield', 'data-testid': 'enhance-qc' },
            QCI.map(([k, label]) => h('label', { key: k, className: 'g-check' }, h('input', { type: 'checkbox', checked: !!qc[k], disabled: done, onChange: (e) => setQc({ ...qc, [k]: e.target.checked }), 'data-testid': `enhance-qc-${k}` }), label))))),
      done ? h(DoneBanner, { testId: 'enhance-done' }, tx(`চিত্রের মান নিশ্চিত — ${fmt(batch.qualityConfirmedAt)}। ${toBn(pages.filter((x) => x.derivativeUrl).length)}টি পৃষ্ঠায় উন্নত সংস্করণ; সব মূল ফাইল সংরক্ষিত।`, `Image quality confirmed — ${fmt(batch.qualityConfirmedAt)}. ${pages.filter((x) => x.derivativeUrl).length} page(s) enhanced; all originals preserved.`)) : null,
      h(ActionBar, { hint: done ? tx('এই ধাপ সম্পন্ন।', 'This step is complete.') : tx('উন্নয়ন ঐচ্ছিক; মান যাচাইয়ের চারটি শর্ত নিশ্চিত করুন।', 'Enhancement is optional; confirm the four quality checks.') },
        h(Btn, { kind: 'primary', size: 'lg', icon: 'shield', disabled: done || !(qc.completeness && qc.sequence && qc.clarity && qc.orientation) || !!busy, 'data-testid': 'enhance-confirm', onClick: () => run({ type: 'guided.enhance.confirm', batchId: batch.id, qc }, tx('চিত্রের মান নিশ্চিত', 'Image quality confirmed')) }, tx('চিত্রের মান নিশ্চিত করুন', 'Confirm Image Quality'))));
  }

  // ================================================================== step 5 — document separation (Scanning Operator)
  function defaultGroups(batch) {
    const out = [];
    for (const set of DEMO_SETS) {
      const seqs = batch.capture.pages.filter((p) => p.sample && p.sample.key === set.key).map((p) => p.seq);
      if (seqs.length) out.push({ kind: 'deed', deedNo: set.deedNo, start: Math.min(...seqs), end: Math.max(...seqs) });
    }
    if (!out.length && batch.capture.pages.length) out.push({ kind: 'deed', deedNo: '', start: 1, end: batch.capture.pages.length });
    return out;
  }
  const KIND = { deed: ['দলিল', 'Deed'], supporting: ['সহায়ক নথি', 'Supporting record'], exception: ['ব্যতিক্রম', 'Exception'] };
  function Separate({ user, batch, book }) {
    const { run, busy } = useRun();
    const [groups, setGroups] = R.useState(() => (batch?.separation || (batch ? defaultGroups(batch) : [])));
    if (!batch?.qualityConfirmedAt) return h('div', { className: 'g-task' }, h(TaskHead, { step: 'separate' }), h(Waiting, { fixStep: 'enhance', title: tx('ইমেজ QC-এর অপেক্ষায়', 'Waiting for image QC'), body: '' }));
    if (user.role !== 'so') return h('div', { className: 'g-task' }, h(TaskHead, { step: 'separate' }), h(WrongRole, { role: 'so' }));
    const done = !!batch.separatedAt;
    const pages = batch.capture.pages;
    const norm = groups.map((g) => ({ kind: g.kind || 'deed', deedNo: String(g.deedNo || '').trim(), label: String(g.label || '').trim(), reason: g.reason || null, start: Number(g.start), end: Number(g.end) }));
    const v = done ? { ok: true, issues: [] } : G.validateSeparation(batch, norm);
    const groupOf = (seq) => norm.findIndex((g) => seq >= g.start && seq <= g.end);
    const blocks = [];
    for (const pg of pages) {
      const gi = groupOf(pg.seq);
      const last = blocks[blocks.length - 1];
      if (last && last.gi === gi) last.pages.push(pg); else blocks.push({ gi, pages: [pg] });
    }
    const upd = (i, k, val) => setGroups(groups.map((g, j) => (j === i ? { ...g, [k]: val } : g)));
    const bookRange = (g) => { const bp = pages.filter((x) => x.seq >= g.start && x.seq <= g.end && x.bookPage != null).map((x) => x.bookPage); return bp.length ? `${num(Math.min(...bp))}–${num(Math.max(...bp))}` : '—'; };
    const label = (g) => (g.kind === 'deed' ? `${tx('দলিল', 'Deed')} ${g.deedNo ? num(g.deedNo) : '?'}/${num(book.yearFrom)}` : tx(KIND[g.kind][0], KIND[g.kind][1]) + (g.label ? ` — ${g.label}` : ''));
    const lastEnd = norm.reduce((m, g) => Math.max(m, Number.isFinite(g.end) ? g.end : 0), 0);
    const deedCount = (batch.separation || []).filter((g) => (g.kind || 'deed') === 'deed').length;
    return h('div', { className: 'g-task' },
      h(TaskHead, { step: 'separate', desc: tx('একটি বালাম বইয়ে অনেক দলিল থাকে। ব্যাচের প্রতিটি পৃষ্ঠা ঠিক একটি দলিল, অনুমোদিত সহায়ক নথি বা নথিভুক্ত ব্যতিক্রমে রাখুন। পরিসর পরস্পরের উপর পড়তে পারবে না এবং কোনো পৃষ্ঠা বাদ থাকতে পারবে না।', 'A register book holds many deeds. Put every page of the batch into exactly one deed, authorized supporting record or recorded exception. Ranges may not overlap and no page may be left out.') }),
      h(Panel, { title: tx('পৃষ্ঠা বিন্যাস (ব্যাচ-পৃষ্ঠা · বই-পৃষ্ঠা)', 'Page grouping (batch page · book page)'), icon: 'scissors', 'data-testid': 'separate-strip' },
        h('div', { className: 'g-sepstrip' }, blocks.map((b, bi) => h('div', { key: bi, className: cx('g-sepgroup', b.gi >= 0 ? `g-sep-c${b.gi % 3}` : 'g-sep-none') },
          h('div', { className: 'g-small', style: { fontWeight: 700 } }, b.gi >= 0 ? label(norm[b.gi]) : tx('কোনো অংশে নেই', 'Not assigned')),
          h('div', { className: 'pages' }, b.pages.map((pg) => h('div', { key: pg.seq }, h('img', { src: L.files.fileSrc(pg.derivativeUrl || pg.masterUrl), alt: '' }), h('div', { className: 'pn' }, `${num(pg.seq)} · ${pg.bookPage ? num(pg.bookPage) : '—'}`)))))))),
      h('details', { className: 'g-std', 'data-testid': 'separate-shared-page' },
        h('summary', null, h(Icon, { name: 'scissors', size: 16 }), tx('দৃষ্টান্ত: একই পৃষ্ঠায় এক দলিলের শেষ ও অন্যটির শুরু — খুলুন', 'Illustration: one page holding the end of one deed and the start of the next — open')),
        h('div', { className: 'g-shared', style: { marginTop: 10 } },
          h('div', { className: 'g-shared-page' }, h('img', { src: L.files.fileSrc('/demo-assets/cases/shared-page-p141.jpg'), alt: tx('সিমুলেটেড ভাগাভাগি পৃষ্ঠার নমুনা', 'Simulated shared-page specimen') }),
            h('span', { className: 'rg a' }, tx('অঞ্চল ১ — দলিল ক-এর শেষ অংশ', 'Region 1 — end of deed A')),
            h('span', { className: 'rg b' }, tx('অঞ্চল ২ — দলিল খ-এর শুরু', 'Region 2 — start of deed B'))),
          h('div', { style: { display: 'grid', gap: 8, fontSize: 15 } },
            h('div', null, tx('একটি ভৌত পৃষ্ঠা, একটি মাস্টার ইমেজ — দুটি আলাদা উৎস-আয়তক্ষেত্র ও ক্রম। প্রতিটি দলিল নিজের অংশটুকু উল্লেখ করে; মাস্টার ফাইলের কোনো ডুপ্লিকেট তৈরি হয় না।', 'One physical page, one master image — two separate source rectangles with their own order. Each deed references only its own region; the master file is never duplicated.')),
            h('div', null, tx('তাই “এক পৃষ্ঠা = এক দলিল” সর্বজনীন নিয়ম নয়।', 'So “one page = one deed” is not a universal rule.')),
            h(Note, { tone: 'amber' }, tx('সিমুলেটেড নমুনা পৃষ্ঠা — অঞ্চলগুলো এই নমুনা ইমেজে পরিমাপ করা। মূল ২৫ পৃষ্ঠার ব্যাচে দলিলগুলো পৃষ্ঠা ভাগাভাগি করে না।', 'Simulated specimen page — the regions are measured on this sample image. In the main 25-page batch the deeds do not share pages.'))))),
      h(Panel, { title: tx('দলিল ও অংশ', 'Deeds and groups'), icon: 'file', 'data-testid': 'separate-groups', bodyClass: '' },
        h('table', { className: 'g-table g-septable' },
          h('thead', null, h('tr', null, h('th', null, tx('ধরন', 'Type')), h('th', null, tx('দলিল নং / বিবরণ', 'Deed no. / description')), h('th', null, tx('শুরু', 'Start')), h('th', null, tx('শেষ', 'End')), h('th', null, tx('বই-পৃষ্ঠা', 'Book pages')), h('th', null, tx('রেকর্ড', 'Record')), h('th', null, ''))),
          h('tbody', null, groups.map((g0, i) => {
            const g = norm[i];
            const existing = g.kind === 'deed' && g.deedNo ? repo.bT(`deed-${book.officeId}-${book.yearFrom}-${g.deedNo}`) : null;
            const isCatalogue = existing ? existing.catalogueEntry !== false : false;
            return h('tr', { key: i, 'data-testid': g.kind === 'deed' && g.deedNo ? `separate-deed-${g.deedNo}` : `separate-row-${i}` },
              h('td', null, h('select', { className: 'g-select', value: g.kind, disabled: done, onChange: (e) => upd(i, 'kind', e.target.value), 'data-testid': `separate-row-${i}-kind` }, Object.keys(KIND).map((k) => h('option', { key: k, value: k }, tx(KIND[k][0], KIND[k][1]))))),
              h('td', null, g.kind === 'deed' ? h('input', { className: 'g-input', value: g0.deedNo || '', readOnly: done, inputMode: 'numeric', placeholder: tx('যেমন ১২৫৪', 'e.g. 1254'), onChange: (e) => upd(i, 'deedNo', e.target.value.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))), 'data-testid': `separate-row-${i}-no` })
                : g.kind === 'supporting' ? h('input', { className: 'g-input', value: g0.label || '', readOnly: done, placeholder: tx('যেমন: নকশা, হলফনামা', 'e.g. sketch map, affidavit'), onChange: (e) => upd(i, 'label', e.target.value), 'data-testid': `separate-row-${i}-label` })
                  : h('select', { className: 'g-select', value: g0.reason || '', disabled: done, onChange: (e) => upd(i, 'reason', e.target.value || null), 'data-testid': `separate-row-${i}-reason` }, h('option', { value: '' }, tx('কারণ নির্বাচন', 'Select reason')), h('option', { value: 'blank' }, tx('খালি পৃষ্ঠা', 'Blank page')), h('option', { value: 'unrelated' }, tx('অসম্পর্কিত পৃষ্ঠা', 'Unrelated page')), h('option', { value: 'illegible' }, tx('অপাঠ্য — বিশেষজ্ঞ পর্যালোচনা', 'Illegible — specialist review')))),
              h('td', null, h('input', { className: 'g-input', type: 'number', min: 1, max: pages.length, style: { width: 86 }, value: g0.start, readOnly: done, onChange: (e) => upd(i, 'start', Number(e.target.value)), 'data-testid': `separate-row-${i}-start` })),
              h('td', null, h('input', { className: 'g-input', type: 'number', min: 1, max: pages.length, style: { width: 86 }, value: g0.end, readOnly: done, onChange: (e) => upd(i, 'end', Number(e.target.value)), 'data-testid': `separate-row-${i}-end` })),
              h('td', { className: 'g-small' }, bookRange(g)),
              h('td', null, g.kind === 'deed' ? h(Chip, { tone: isCatalogue ? 'gov' : 'green' }, isCatalogue ? tx('ক্যাটালগ রেকর্ড সক্রিয় হবে', 'Catalogue record activated') : tx('নতুন ডিজিটাল রেকর্ড', 'New digital record')) : h(Chip, null, g.kind === 'supporting' ? tx('ব্যাচের সাথে সংরক্ষিত', 'Kept with the batch') : tx('দলিল নয়', 'Not a deed'))),
              h('td', null, done && existing ? h(L.ui.Link, { href: `/w/read/${existing.id}`, className: 'g-btn g-btn-sm', 'data-testid': `separate-open-${g.deedNo}` }, tx('OCR-এ খুলুন', 'Open at OCR'))
                : !done ? h('button', { type: 'button', className: 'g-iconbtn', title: tx('সারি সরান', 'Remove row'), onClick: () => setGroups(groups.filter((_, j) => j !== i)), 'data-testid': `separate-row-${i}-remove` }, h(Icon, { name: 'trash', size: 16 })) : null));
          }))),
        !done ? h('div', { className: 'g-panel-b', style: { paddingTop: 12 } }, h(Btn, { size: 'sm', icon: 'file', 'data-testid': 'separate-add', onClick: () => setGroups([...groups, { kind: 'deed', deedNo: '', start: Math.min(lastEnd + 1, pages.length), end: pages.length }]) }, tx('সারি যোগ করুন', 'Add row'))) : null),
      !done ? (v.ok ? h(Note, { tone: 'green', icon: 'check', 'data-testid': 'separate-valid' }, tx(`সব ${toBn(pages.length)}টি পৃষ্ঠা নির্ধারিত; কোনো ওভারল্যাপ বা ডুপ্লিকেট দলিল নেই।`, `All ${pages.length} pages assigned; no overlaps or duplicate deeds.`))
        : h(Note, { tone: 'red', icon: 'alert', 'data-testid': 'separate-issues' }, h('b', null, tx('ঠিক করুন: ', 'Fix: ')), h('ul', { style: { margin: '4px 0 0', paddingLeft: 18 } }, v.issues.map((i, k) => h('li', { key: k, 'data-testid': `separate-issue-${i.code}` }, tx(i.bn, i.en)))))) : null,
      done ? h(DoneBanner, { testId: 'separate-done' }, tx(`${toBn(deedCount)}টি ডিজিটাল দলিল খসড়া তৈরি — ${fmt(batch.separatedAt)}।`, `${deedCount} digital deed drafts created — ${fmt(batch.separatedAt)}.`)) : null,
      h(ActionBar, { hint: done ? tx('এই ধাপ সম্পন্ন।', 'This step is complete.') : tx('প্রতিটি পৃষ্ঠা ঠিক একটি অংশে থাকতে হবে।', 'Every page must be in exactly one group.') },
        h(Btn, { kind: 'primary', size: 'lg', icon: 'scissors', disabled: done || !!busy || !v.ok, 'data-testid': 'separate-submit', onClick: () => run({ type: 'guided.separate', batchId: batch.id, groups: norm }, tx('ডিজিটাল দলিল খসড়া তৈরি হয়েছে', 'Digital deed drafts created')) }, tx('দলিল খসড়া তৈরি করুন', 'Create deed drafts'))));
  }

  // ================================================================== step 6 — post-scan check and hand-back (Site Coordinator)
  function Release({ user, book, batch }) {
    const { run, busy } = useRun();
    const [checked, setChecked] = R.useState(false);
    const [cond, setCond] = R.useState(book.postScanCondition || book.condition || 'fragile');
    const [notes, setNotes] = R.useState('');
    if (user.role !== 'sc') return h('div', { className: 'g-task' }, h(TaskHead, { step: 'release' }), h(WrongRole, { role: 'sc' }));
    const done = !!book.handover?.releasedAt;
    const cap = batch?.capture;
    const ex = cap?.exceptions || [];
    const checks = [
      ['scope', tx(`ব্যাচের পরিসর সম্পূর্ণ: ${toBn(cap?.pages?.length || 0)}টি ইমেজ + ${toBn(ex.length)}টি ব্যতিক্রম = ${toBn(batch?.expectedPages || 25)}টি বই-পৃষ্ঠা`, `Batch scope complete: ${cap?.pages?.length || 0} images + ${ex.length} exceptions = ${batch?.expectedPages || 25} book pages`), !!cap?.confirmedAt],
      ['qc', tx('ইমেজ QC সম্পন্ন', 'Image QC complete'), !!batch?.qualityConfirmedAt],
      ['exceptions', tx('অনুপস্থিত/ক্ষতিগ্রস্ত পৃষ্ঠার ব্যতিক্রম মিলিয়ে অনুমোদিত', 'Missing/damaged page exceptions reconciled and authorized'), !!cap?.confirmedAt && !ex.some((e) => !e.authorizedAt)],
    ];
    const inRange = cap ? cap.pages.filter((p) => p.bookPage != null) : [];
    const uniq = new Set(inRange.map((p) => p.masterSha256)).size;
    const gapsAuth = ex.filter((e) => e.authorizedAt).length;
    const expected = batch?.expectedPages || 25;
    const unexplained = Math.max(0, expected - uniq - gapsAuth);
    checks.push(['reconcile', tx(`মিলানো: প্রত্যাশিত ${toBn(expected)} = ${toBn(uniq)}টি গৃহীত অনন্য পৃষ্ঠা + ${toBn(gapsAuth)}টি অনুমোদিত পূর্ব-বিদ্যমান ফাঁক · ব্যাখ্যাহীন ${toBn(unexplained)}`, `Reconciled: expected ${expected} = ${uniq} accepted unique sides + ${gapsAuth} authorized pre-existing gaps · unexplained ${unexplained}`), !!cap?.confirmedAt && unexplained === 0 && uniq === inRange.length]);
    const ready = checks.every((c) => c[2]);
    const captured = inRange.length;
    const CONDS = [['good', tx('ভালো', 'Good')], ['fragile', tx('ভঙ্গুর', 'Fragile')], ['damaged', tx('ক্ষতিগ্রস্ত', 'Damaged')]];
    return h('div', { className: 'g-task' },
      h(TaskHead, { step: 'release', desc: tx('ব্যাচ স্ক্যান ও QC শেষ হলে বইটি রেকর্ড রুমে ফেরত যেতে পারে — OCR ও যাচাই ডিজিটাল কপিতে চলতে থাকে। ফেরতের আগে সাইট কো-অর্ডিনেটর বইয়ের স্ক্যান-পরবর্তী অবস্থা নথিভুক্ত করেন।', 'Once the batch is scanned and QC-checked the book can go back to the record room — OCR and verification continue on the digital copy. Before that, the Site Coordinator records the book’s condition after scanning.') }),
      h('div', { className: 'g-grid-2' },
        h(Panel, { title: tx('ফেরতের প্রস্তুতি', 'Return readiness'), icon: 'shield', 'data-testid': 'release-ready' },
          h('ul', { className: 'g-checks' }, checks.map(([k, l, ok]) => h('li', { key: k, className: ok ? 'ok' : 'no', 'data-testid': `release-check-${k}` }, h(Icon, { name: ok ? 'check' : 'x', size: 16 }), l))),
          h('dl', { className: 'g-kv', style: { marginTop: 14 } },
            h('dt', null, tx('বইয়ের আনুমানিক পৃষ্ঠা', 'Estimated book pages')), h('dd', null, num(book.estPages)),
            h('dt', null, tx('এই ব্যাচ', 'This batch')), h('dd', null, `${tx('বই পৃ.', 'book pp.')} ${num(batch?.pageRange?.from ?? 142)}–${num(batch?.pageRange?.to ?? 166)}`),
            h('dt', null, tx('স্ক্যান ও QC করা', 'Scanned and QC-checked')), h('dd', { 'data-testid': 'release-pages' }, `${num(batch?.qualityConfirmedAt ? captured : 0)} ${tx('পৃষ্ঠা', 'pages')}`),
            h('dt', null, tx('বইয়ের বাকি পৃষ্ঠা', 'Book pages not yet digitized')), h('dd', null, `${num(Math.max(0, book.estPages - captured))} — ${tx('ভবিষ্যৎ ব্যাচ', 'future batches')}`)),
          h('div', { style: { marginTop: 12 } }, h(Note, { tone: 'amber' }, tx('এটি বইয়ের একটি অংশ মাত্র — পুরো বালাম বই ডিজিটাইজড নয়।', 'This is one part of the book only — the register as a whole is not digitized.'))),
          h('details', { className: 'g-std', style: { marginTop: 12 }, 'data-testid': 'release-manifest' },
            h('summary', null, tx(`পৃষ্ঠা ম্যানিফেস্ট — ${toBn(inRange.length)}টি মাস্টার, ${toBn(uniq)}টি অনন্য SHA-256`, `Page manifest — ${inRange.length} masters, ${uniq} unique SHA-256`)),
            h('table', { className: 'g-table', style: { marginTop: 8 } }, h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, tx('বই পৃ.', 'Book p.')), h('th', null, 'SHA-256'))),
              h('tbody', null, [...inRange.map((p) => ({ k: `p${p.seq}`, bp: p.bookPage, a: `#${num(p.seq)}`, b: `${p.masterSha256.slice(0, 16)}…` })), ...ex.map((e) => ({ k: `e${e.bookPage}`, bp: e.bookPage, a: '—', b: tx('ফাঁক — স্ক্যান নয়', 'gap — not scanned') }))].sort((x, y) => x.bp - y.bp)
                .map((r) => h('tr', { key: r.k }, h('td', null, r.a), h('td', { className: 'num' }, num(r.bp)), h('td', { className: 'g-small', style: { fontFamily: 'monospace' } }, r.b))))),
            h('div', { className: 'g-small g-muted', style: { marginTop: 8 } }, tx('ব্রাউজারে রাখা ম্যানিফেস্ট মাত্র — দ্বিতীয় সংরক্ষণ কপি নয়। প্রোডাকশনে বই ফেরতের আগে দুটি স্বাধীনভাবে পুনরুদ্ধারযোগ্য কপি ও ম্যানিফেস্ট রিড-ব্যাক যাচাই প্রস্তাবিত; এখানে তা দেখানো হয়নি।', 'A manifest held in the browser only — not a second storage copy. In production two independently recoverable copies and a manifest read-back are recommended before the book returns; that is not demonstrated here.')))),
        h(Panel, { title: tx('স্ক্যান-পরবর্তী অবস্থা ও ফেরত হস্তান্তর', 'Post-scan condition and hand-back'), icon: 'eye', 'data-testid': 'release-form' },
          !ready && !done ? h(Note, { tone: 'red', icon: 'alert' }, tx('উপরের সব শর্ত পূরণ না হলে বই ফেরত পাঠানো যাবে না।', 'The book cannot be sent back until every condition above is met.')) : null,
          h('div', { style: { display: 'grid', gap: 4, marginTop: 8 } }, CONDS.map(([k, l]) => h('label', { key: k, className: 'g-check' }, h('input', { type: 'radio', name: 'pcond', checked: cond === k, disabled: done || !ready, onChange: () => setCond(k), 'data-testid': `release-cond-${k}` }), l))),
          h('label', { className: 'g-check' }, h('input', { type: 'checkbox', checked: done || checked, disabled: done || !ready, onChange: (e) => setChecked(e.target.checked), 'data-testid': 'release-pages-checked' }), tx('ভৌত বইয়ে বই পৃ. ১৪২–১৬৬ মিলিয়ে দেখেছি — কোনো পাতা খোয়া যায়নি বা স্থানচ্যুত হয়নি', 'I checked book pp. 142–166 in the physical book — no leaf is lost or out of place')),
          h('label', { style: { display: 'block', marginTop: 8 } }, h('span', { className: 'g-label' }, tx('নোট (ঐচ্ছিক)', 'Notes (optional)')), h('textarea', { className: 'g-textarea', value: notes, disabled: done || !ready, onChange: (e) => setNotes(e.target.value), 'data-testid': 'release-notes' })))),
      done ? h(DoneBanner, { testId: 'release-done' }, tx(`ফেরত হস্তান্তর — ${fmt(book.handover.releasedAt)} · স্ক্যান-পরবর্তী অবস্থা: ${condLabel(book.postScanCondition)}।`, `Sent back — ${fmt(book.handover.releasedAt)} · post-scan condition: ${condLabel(book.postScanCondition)}.`)) : null,
      h(ActionBar, { hint: done ? tx('এই ধাপ সম্পন্ন।', 'This step is complete.') : tx('অবস্থা নির্বাচন ও পৃষ্ঠা মিলিয়ে দেখা নিশ্চিত করুন।', 'Select the condition and confirm the page check.') },
        h(Btn, { kind: 'primary', size: 'lg', icon: 'handover', disabled: done || !ready || !checked || !!busy, 'data-testid': 'release-submit', onClick: () => run({ type: 'guided.release', bookId: book.id, pagesChecked: checked, condition: cond, notes }, tx('বই ফেরত পাঠানো হয়েছে', 'Book sent back')) }, tx('বই রেকর্ড রুমে ফেরত পাঠান', 'Send the book back to the record room'))));
  }

  // ================================================================== routes
  async function bookPage(params, Comp) {
    const user = await requireUser();
    const { bookId } = await params;
    if (bookId !== BOOK) L.session.redirect(`/w/inventory/${bookId}`);
    const book = repo.QY(bookId);
    return h(Comp, { user, book, batch: repo.fH(BATCH) });
  }
  async function batchPage(params, Comp) {
    const user = await requireUser();
    const { batchId } = await params;
    if (batchId !== BATCH) L.session.redirect('/w/batches');
    const batch = repo.fH(batchId);
    return h(Comp, { user, batch: batch && batch.intakeAt ? batch : null, book: repo.QY(BOOK) });
  }
  route('/w/records/:bookId/register', async ({ params }) => bookPage(params, Register));
  route('/w/records/:bookId/handover', async ({ params }) => bookPage(params, Handover));
  route('/w/records/:bookId/intake', async ({ params }) => bookPage(params, Intake));
  route('/w/batch/:batchId/capture', async ({ params }) => batchPage(params, Capture));
  route('/w/batch/:batchId/enhance', async ({ params }) => batchPage(params, Enhance));
  route('/w/batch/:batchId/separate', async ({ params }) => batchPage(params, Separate));
  route('/w/records/:bookId/release', async ({ params }) => bookPage(params, Release));
  Object.assign(G, { CatalogueCard, Thumb, officeName, condLabel });
})();
