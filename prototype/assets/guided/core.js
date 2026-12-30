/*
 * LRMAP guided workflow layer — core.
 * Plain JavaScript (no build step). Runs on top of the prototype bundle (assets/app.js) through window.LRMAP:
 *  - central Bangla terminology (applied to the bundle dictionary and to every guided string)
 *  - batch-level workflow actions on the shared IndexedDB-backed store (same audit trail, custody log, notifications)
 *  - capture / separation / custody validation, text ↔ metadata consistency guard
 *  - the 18-step guided sequence (derived from stored state, never from a script)
 *  - the guided shell: compact header, single workflow tracker, task workspace, bottom action bar,
 *    presenter menu and the automatic hand-over to the next role.
 */
(function () {
  'use strict';
  const L = window.LRMAP;
  if (!L) return;
  const R = L.React;
  const h = R.createElement;
  const { repo, reference, db } = L;
  const BOOK = reference.vh;
  const DEED = reference.U5;
  const BATCH = reference.kW;
  const G = (L.guided = {});

  // ------------------------------------------------------------------ terminology (single source for Bangla wording)
  /** Ordered replacements: longer phrases first. Applied to the bundle dictionary and to all guided strings. */
  const TERMS = [
    ['ভৌত রেকর্ড ব্যবস্থাপনা', 'রেকর্ড ম্যানেজমেন্ট'],
    ['তথ্য সংগঠন', 'মেটাডেটা ইনডেক্সিং'],
    ['ধারণকৃত চিত্র', 'স্ক্যান করা ইমেজ'],
    ['ধারণকৃত পৃষ্ঠা', 'স্ক্যান করা পৃষ্ঠা'],
    ['নিম্ন-আস্থার শব্দ', 'অনিশ্চিত শব্দ'],
    ['নিম্ন-আস্থার', 'অনিশ্চিত'],
    ['চিত্রের মান যাচাই', 'ইমেজ QC'],
    ['চিত্র মান যাচাই', 'ইমেজ QC'],
    ['চিত্র উন্নয়ন', 'ইমেজ এনহান্সমেন্ট'],
    ['কাঁচা ওসিআর লেখা', 'কাঁচা OCR টেক্সট'],
    ['কাঁচা ওসিআর পাঠ্য', 'কাঁচা OCR টেক্সট'],
    ['ওসিআর লেখা', 'OCR টেক্সট'],
    ['ওসিআর পাঠ্য', 'OCR টেক্সট'],
    ['শনাক্তকৃত লেখা', 'OCR টেক্সট'],
    ['পর্যালোচিত লেখা', 'রিভিউ করা টেক্সট'],
    ['লেখা পর্যালোচনা', 'টেক্সট রিভিউ'],
    ['লেখা শনাক্তকরণ', 'টেক্সট শনাক্তকরণ'],
    ['ওসিআর', 'OCR'],
    ['পুনঃসংশোধনের', 'রিওয়ার্কের'],
    ['পুনঃসংশোধনে', 'রিওয়ার্কে'],
    ['পুনঃসংশোধন', 'রিওয়ার্ক'],
    ['সংশোধন সারি', 'রিওয়ার্ক সারি'],
    ['পূর্ববর্তী দলিল', 'বায়া দলিল'],
    ['অনুমোদনকারীর', 'অ্যাপ্রুভারের'],
    ['অনুমোদনকারী', 'অ্যাপ্রুভার'],
    ['অডিট ট্রেইল', 'অডিট লগ'],
    ['নিরীক্ষা লগ', 'অডিট লগ'],
    ['স্ক্যানকৃত', 'স্ক্যান করা'],
    ['অনুসন্ধানযোগ্য', 'সার্চযোগ্য'],
    ['অনুসন্ধানের', 'সার্চের'],
    ['অনুসন্ধানে', 'সার্চে'],
    ['অনুসন্ধান', 'সার্চ'],
  ];
  const termCache = new Map();
  function term(s) {
    if (typeof s !== 'string' || !/[ঀ-৿]/.test(s)) return s;
    let v = termCache.get(s);
    if (v === undefined) {
      v = s;
      for (const [a, b] of TERMS) if (v.includes(a)) v = v.split(a).join(b);
      termCache.set(s, v);
    }
    return v;
  }

  // ------------------------------------------------------------------ language and formatting
  const lang = () => L.session.getLangSync();
  const tx = (bn, en) => (lang() === 'bn' ? term(bn) : en);
  const BN = '০১২৩৪৫৬৭৮৯';
  const num = (n) => (lang() === 'bn' ? String(n).replace(/[0-9]/g, (d) => BN[Number(d)]) : String(n));
  const toBn = (n) => String(n).replace(/[0-9]/g, (d) => BN[Number(d)]);
  const toAscii = (s) => String(s ?? '').replace(/[০-৯]/g, (d) => String(BN.indexOf(d)));
  const t = (key, vars) => L.session.makeT(lang())(key, vars);
  const fmt = (iso) => (iso ? L.ui.fmtDateTime(iso, lang()) : '—');
  const cx = (...a) => a.filter(Boolean).join(' ');
  const users = reference.HZ;
  const userById = (id) => users.find((u) => u.id === id) || null;
  const userForRole = (role) => users.find((u) => u.role === role) || null;
  const uname = (u) => (u ? (lang() === 'bn' ? u.nameBn : u.nameEn) : '—');
  const roleName = (role) => t(`roles.${role}`);
  const isGov = (role) => ['rk', 'approver', 'pd', 'dr', 'search'].includes(role);
  const orgLabel = (role) => (isGov(role) ? tx('সরকারি দায়িত্ব', 'Government') : tx('Riseup Labs (প্রস্তাবিত)', 'Riseup Labs (proposed)'));

  // ------------------------------------------------------------------ icons (inline SVG, lucide-style strokes)
  const ICONS = {
    book: 'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20',
    handover: 'M7 11l5-5 5 5M12 6v12M5 21h14',
    layers: 'M12 2 2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
    scan: 'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10',
    sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
    scissors: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12',
    text: 'M17 6.1H3M21 12.1H3M15.1 18H3',
    cpu: 'M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 9h6v6H9z',
    edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
    list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
    shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',
    stamp: 'M5 22h14M19 15H5l1-4h12zM12 11V4a2 2 0 0 0-2-2h4a2 2 0 0 0-2 2',
    archive: 'M21 8v13H3V8M1 3h22v5H1zM10 12h4',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
    chart: 'M3 3v18h18M7 16l4-4 4 4 5-6',
    check: 'M20 6 9 17l-5-5',
    arrowR: 'M5 12h14M12 5l7 7-7 7',
    arrowL: 'M19 12H5M12 19l-7-7 7-7',
    arrowU: 'M12 19V5M5 12l7-7 7 7',
    arrowD: 'M12 5v14M19 12l-7 7-7-7',
    play: 'M6 3l14 9-14 9z',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
    info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
    reset: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
    upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
    image: 'M3 3h18v18H3zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 15l-5-5L5 21',
    rotL: 'M2.5 2v6h6M2.66 15.57a10 10 0 1 0 .57-8.38',
    rotR: 'M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38',
    crop: 'M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2',
    lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
    branch: 'M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9',
    file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
    download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
    users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
    user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    alert: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01',
    eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    power: 'M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10',
    menu: 'M3 6h18M3 12h18M3 18h18',
    x: 'M18 6 6 18M6 6l12 12',
    clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
    pin: 'M12 17v5M9 3h6l-1 6 3 4H7l3-4z',
    trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6',
    loop: 'M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3',
    folder: 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z',
  };
  function Icon({ name, size = 18, className, strokeWidth = 1.9 }) {
    return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', className, 'aria-hidden': true },
      h('path', { d: ICONS[name] || ICONS.info }));
  }

  // ------------------------------------------------------------------ guided meta, focus record, snapshot
  function gmeta() {
    try { return JSON.parse(db.db().getMeta('guided') || '{}'); } catch { return {}; }
  }
  function setGmeta(patch) { db.db().setMeta('guided', JSON.stringify({ ...gmeta(), ...patch })); }
  function markVisited(id) {
    const m = gmeta();
    if (!(m.visited || {})[id]) setGmeta({ visited: { ...(m.visited || {}), [id]: new Date().toISOString() } });
  }
  /** The deed the guided sequence follows after separation (1254 when it was defined, otherwise the first deed). */
  function focusDeedId() { const b = repo.fH(BATCH); return (b && b.focusDeedId) || DEED; }
  function snap() {
    return { book: repo.QY(BOOK), batch: repo.fH(BATCH), deed: repo.bT(focusDeedId()), visited: gmeta().visited || {} };
  }
  const STAGE_ORDER = ['not_captured', 'capturing', 'ocr_pending', 'maker_draft', 'submitted', 'rework', 'resubmitted', 'checker_cleared', 'published'];
  const stageAtLeast = (d, st) => !!d && STAGE_ORDER.indexOf(d.stage) >= STAGE_ORDER.indexOf(st);
  const cleared = (d) => !!d && ['checker_cleared', 'published'].includes(d.stage);
  function focusDoc() {
    const d = repo.bT(focusDeedId());
    const no = d ? d.deedNo : '1254';
    const yr = d ? d.year : 1985;
    return [`দলিল ${toBn(no)}/${toBn(yr)}`, `Deed ${no}/${yr}`];
  }

  // ------------------------------------------------------------------ the guided sequence
  const SEARCH_Q = 'চরপাড়া মৌজার ৩৪৮ দাগের সকল দলিল দেখাও।';
  const CHECKER_COMMENT = 'মূল দলিলের পৃষ্ঠা ৩-এ আর.এস. দাগ নং ৩৪৮ স্পষ্টভাবে লেখা আছে, কিন্তু জমা দেওয়া মান ৩৪৩। মূল স্ক্যান দেখে দাগ নং ৩৪৮ সংশোধন করুন।';
  /** High-level tracker stages (one row) with their compact sub-steps. */
  const STAGES = [
    { key: 'intake', bn: 'রেকর্ড গ্রহণ', en: 'Record Intake', icon: 'book' },
    { key: 'scan', bn: 'স্ক্যান ও QC', en: 'Scan & QC', icon: 'scan' },
    { key: 'ocr', bn: 'OCR', en: 'OCR', icon: 'cpu' },
    { key: 'maker', bn: 'মেকার', en: 'Maker', icon: 'edit' },
    { key: 'checker', bn: 'চেকার', en: 'Checker', icon: 'shield' },
    { key: 'approval', bn: 'অনুমোদন', en: 'Approval', icon: 'stamp' },
    { key: 'archive', bn: 'আর্কাইভ', en: 'Archive', icon: 'archive' },
  ];
  // Overview phases (kept for the overview page; the tracker above is the single in-workspace progress display).
  const PHASES = [
    { n: 1, bn: 'রেকর্ড ম্যানেজমেন্ট', en: 'Record management', icon: 'book' },
    { n: 2, bn: 'স্ক্যানিং ও ইমেজ QC', en: 'Scanning and image QC', icon: 'scan' },
    { n: 3, bn: 'OCR ও টেক্সট রিভিউ', en: 'OCR and text review', icon: 'cpu' },
    { n: 4, bn: 'যাচাই ও অনুমোদন', en: 'Verification and approval', icon: 'shield' },
    { n: 5, bn: 'আর্কাইভ, সার্চ ও রিপোর্ট', en: 'Archive, search and reporting', icon: 'archive' },
  ];
  const S = (o) => o;
  const STEPS = [
    S({ id: 'register', phase: 1, stage: 'intake', role: 'rk', href: '/w/stage/register-assign', match: '/w/stage/register-assign',
      title: ['বালাম বই নিবন্ধন', 'Register the physical book'], action: ['বইটি ইনভেন্টরিতে নিবন্ধন করুন', 'Register the book in the inventory'],
      doc: ['বালাম বই নং ০৭ (১৯৮৫)', 'Register book 07 (1985)'],
      input: ['রেকর্ড রুমের তাকে থাকা ভৌত বালাম বই (পুরনো ক্যাটালগ এন্ট্রি আছে)', 'The physical register on the record-room shelf (an older catalogue entry exists)'],
      output: ['স্থায়ী প্রদর্শনী আইডিসহ অনুসন্ধানযোগ্য ইনভেন্টরি রেকর্ড', 'A searchable inventory record with a permanent demo ID'],
      ok: ['বই নিবন্ধিত', 'Book registered'], next: 'rk',
      done: (s) => !!s.book?.physicalRegistration?.at }),
    S({ id: 'handover', phase: 1, stage: 'intake', role: 'rk', href: '/w/stage/register-assign', match: '/w/stage/register-assign',
      title: ['রেকর্ড হস্তান্তর', 'Record handover'], action: ['হস্তান্তর অনুমোদন করুন', 'Authorize handover'],
      doc: ['বালাম বই নং ০৭ (১৯৮৫)', 'Register book 07 (1985)'],
      input: ['রেকর্ড রুমের ক্যাটালগে থাকা বালাম বই', 'Register book catalogued in the record room'],
      output: ['অনুমোদিত হস্তান্তর — বইটি সাইট কো-অর্ডিনেটরের হেফাজতে', 'Authorized handover — book in the Site Coordinator’s custody'],
      ok: ['হস্তান্তর অনুমোদিত', 'Handover authorized'], next: 'sc',
      done: (s) => !!s.book?.handover?.authorizedAt }),
    S({ id: 'intake', phase: 1, stage: 'intake', role: 'sc', href: '/w/stage/register-assign', match: '/w/stage/register-assign',
      title: ['গ্রহণ, ইনভেন্টরি ও ব্যাচ', 'Intake, inventory and batch'], action: ['ব্যাচ তৈরি করে স্ক্যানিংয়ে পাঠান', 'Create batch and send to scanning'],
      doc: ['বালাম বই নং ০৭ · ব্যাচ MYM-BATCH-001', 'Register 07 · batch MYM-BATCH-001'],
      input: ['রেকর্ড কিপার থেকে হস্তান্তরিত বালাম বই', 'Register handed over by the Record Keeper'],
      output: ['অবস্থা মূল্যায়ন, ২৫ পৃষ্ঠার ব্যাচ (বই পৃ. ১৪২–১৬৬) ও স্ক্যানিং অপারেটরের কাজ', 'Condition assessment, a 25-page batch (book pp. 142–166) and a Scanning Operator task'],
      ok: ['ব্যাচ তৈরি ও স্ক্যানিংয়ে বরাদ্দ সম্পন্ন', 'Batch created and assigned for scanning'], next: 'so',
      done: (s) => !!s.batch?.intakeAt }),
    S({ id: 'capture', phase: 2, stage: 'scan', role: 'so', href: '/w/stage/scan-organize', match: '/w/stage/scan-organize',
      title: ['স্ক্যানিং ও আপলোড', 'Scanning and upload'], action: ['স্ক্যান করা পৃষ্ঠা নিশ্চিত করুন', 'Confirm scanned pages'],
      doc: ['ব্যাচ MYM-BATCH-001 · বই পৃ. ১৪২–১৬৬', 'Batch MYM-BATCH-001 · book pp. 142–166'],
      input: ['বরাদ্দ করা ব্যাচ ও ভৌত বালাম বই', 'Assigned batch and the physical register'],
      output: ['ব্যাচের প্রতিটি বই-পৃষ্ঠার মূল ইমেজ (মাস্টার, SHA-256 সহ)', 'A master image (with SHA-256) for every book page of the batch'],
      ok: ['সব পৃষ্ঠা স্ক্যান ও যাচাই সম্পন্ন', 'All pages scanned and checked'], next: 'so',
      done: (s) => !!s.batch?.capture?.confirmedAt }),
    S({ id: 'enhance', phase: 2, stage: 'scan', role: 'so', href: '/w/stage/scan-organize', match: '/w/stage/scan-organize',
      title: ['ইমেজ এনহান্সমেন্ট ও QC', 'Image enhancement and QC'], action: ['ইমেজ QC নিশ্চিত করুন', 'Confirm image QC'],
      doc: ['ব্যাচ MYM-BATCH-001', 'Batch MYM-BATCH-001'],
      input: ['স্ক্যান করা মূল পৃষ্ঠা', 'Scanned master pages'],
      output: ['QC-উত্তীর্ণ ইমেজ; মূল ফাইল অপরিবর্তিত', 'QC-passed images; masters unchanged'],
      ok: ['ইমেজ QC সম্পন্ন', 'Image QC passed'], next: 'so',
      done: (s) => !!s.batch?.qualityConfirmedAt }),
    S({ id: 'separate', phase: 2, stage: 'scan', role: 'so', href: '/w/stage/scan-organize', match: '/w/stage/scan-organize',
      title: ['দলিল বিভাজন', 'Deed separation'], action: ['দলিল খসড়া তৈরি করুন', 'Create deed drafts'],
      doc: ['ব্যাচ MYM-BATCH-001', 'Batch MYM-BATCH-001'],
      input: ['QC-উত্তীর্ণ ২৫ পৃষ্ঠার ব্যাচ', 'QC-passed 25-page batch'],
      output: ['প্রতিটি পৃষ্ঠা একটি দলিল, সহায়ক নথি বা নথিভুক্ত ব্যতিক্রমে; পৃথক ডিজিটাল দলিল খসড়া', 'Every page in a deed, supporting record or recorded exception; individual digital deed drafts'],
      ok: ['ডিজিটাল দলিল খসড়া তৈরি হয়েছে', 'Digital deed drafts created'], next: 'sc',
      done: (s) => !!s.batch?.separatedAt }),
    S({ id: 'release', phase: 1, stage: 'scan', role: 'sc', get href() { return `/w/stage/return-read/${focusDeedId()}`; }, get match() { return `/w/stage/return-read/${focusDeedId()}`; }, from: 'so',
      title: ['স্ক্যান-পরবর্তী অবস্থা ও ফেরত হস্তান্তর', 'Post-scan check and hand-back'], action: ['বই রেকর্ড রুমে ফেরত পাঠান', 'Send the book back to the record room'],
      doc: ['বালাম বই নং ০৭', 'Register book 07'],
      input: ['স্ক্যান ও QC সম্পন্ন ব্যাচ', 'Batch with scanning and QC complete'],
      output: ['স্ক্যান-পরবর্তী অবস্থা মূল্যায়ন; বই ফেরতের জন্য প্রস্তুত', 'Post-scan condition assessment; book ready for return'],
      ok: ['বই ফেরতের জন্য রেকর্ড কিপারের কাছে পাঠানো হয়েছে', 'Book sent back to the Record Keeper'], next: 'rk',
      done: (s) => !!s.book?.handover?.releasedAt }),
    S({ id: 'return', phase: 1, stage: 'scan', role: 'rk', get href() { return `/w/stage/return-read/${focusDeedId()}`; }, get match() { return `/w/stage/return-read/${focusDeedId()}`; },
      title: ['বই ফেরত গ্রহণ', 'Book return'], action: ['বই ফেরত স্বীকার করুন', 'Acknowledge the return'],
      doc: ['বালাম বই নং ০৭ · ব্যাচ MYM-BATCH-001', 'Register 07 · batch MYM-BATCH-001'],
      input: ['সাইট কো-অর্ডিনেটরের ফেরত হস্তান্তর', 'Hand-back from the Site Coordinator'],
      output: ['হেফাজত রেকর্ড রুমে ফিরেছে; বইয়ের ডিজিটাইজেশন আংশিক (একটি ব্যাচ)', 'Custody back in the record room; register digitization partial (one batch)'],
      ok: ['বই ফেরত স্বীকৃত — OCR চলমান থাকবে', 'Return acknowledged — OCR continues'], next: 'so',
      done: (s) => !!s.book?.handover?.returnedAt }),
    S({ id: 'ocr', phase: 3, stage: 'ocr', role: 'so', get href() { return `/w/stage/return-read/${focusDeedId()}`; }, get match() { return `/w/stage/return-read/${focusDeedId()}`; }, from: 'so',
      title: ['OCR', 'OCR'], action: ['মেকারের কাছে পাঠান', 'Send to Maker'],
      get doc() { return focusDoc(); },
      input: ['দলিল খসড়ার স্ক্যান করা পৃষ্ঠা', 'Scanned pages of the deed draft'],
      output: ['পৃষ্ঠাভিত্তিক OCR টেক্সট (বা ম্যানুয়াল ট্রান্সক্রিপশনের কাজ)', 'Page-by-page OCR text (or a manual transcription task)'],
      ok: ['OCR টেক্সট মেকারের কাছে পাঠানো হয়েছে', 'OCR text sent to the Maker'], next: 'maker',
      done: (s) => !!s.deed?.textReview?.sentAt }),
    S({ id: 'text', phase: 3, stage: 'maker', role: 'maker', get href() { return `/w/stage/review-index/${focusDeedId()}`; }, get match() { return `/w/stage/review-index/${focusDeedId()}`; },
      title: ['টেক্সট রিভিউ', 'Text review'], action: ['রিভিউ করা টেক্সট নিশ্চিত করুন', 'Confirm reviewed text'],
      get doc() { return focusDoc(); },
      input: ['কাঁচা OCR টেক্সট', 'Raw OCR text'],
      output: ['রিভিউ করা টেক্সট (কাঁচা OCR টেক্সট অপরিবর্তিত থাকে)', 'Reviewed text (the raw OCR text stays unchanged)'],
      ok: ['টেক্সট রিভিউ সম্পন্ন', 'Text review complete'], next: 'maker',
      done: (s) => !!s.deed?.textReview?.reviewedAt }),
    S({ id: 'organize', phase: 3, stage: 'maker', role: 'maker', get href() { return `/w/stage/review-index/${focusDeedId()}`; }, get match() { return `/w/stage/review-index/${focusDeedId()}`; },
      title: ['মেটাডেটা ইনডেক্সিং', 'Metadata indexing'], action: ['চেকারের কাছে পাঠান', 'Send to Checker'],
      get doc() { return focusDoc(); },
      input: ['রিভিউ করা টেক্সট ও OCR খসড়া মান', 'Reviewed text and OCR draft values'],
      output: ['উৎস-পৃষ্ঠাসহ কাঠামোবদ্ধ মেটাডেটা', 'Structured metadata with source pages'],
      ok: ['মেটাডেটা চেকারের কাছে পাঠানো হয়েছে', 'Metadata sent to the Checker'], next: 'checker',
      note: ['প্রদর্শনীর জন্য: OCR খসড়ায় দাগ নং ৩৪৮ ভুলভাবে ৩৪৩ পড়া হয়েছে। চেকার এটি ধরবেন — অথবা টেক্সট রিভিউতেই ৩৪৮ করলে চেকার প্রথমবারেই ক্লিয়ার করতে পারবেন।', 'For the demonstration: the OCR draft misread dag 348 as 343. The checker catches it — or, if it is corrected in text review, the checker can clear the record on the first pass.'],
      done: (s) => (s.deed?.reviewCycle || 0) >= 1 }),
    S({ id: 'check', phase: 4, stage: 'checker', role: 'checker', get href() { return `/w/stage/verify-approve/${focusDeedId()}`; }, get match() { return `/w/stage/verify-approve/${focusDeedId()}`; },
      title: ['চেকার যাচাই', 'Checker verification'], action: ['অ্যাপ্রুভারের কাছে পাঠান বা রিওয়ার্কে পাঠান', 'Send to Approver, or return for rework'],
      get doc() { return focusDoc(); },
      input: ['মেকারের পাঠানো মেটাডেটা', 'Metadata sent by the Maker'],
      output: ['ঘরভিত্তিক যাচাই — সব ঠিক থাকলে অ্যাপ্রুভারের কাছে, ভুল থাকলে মন্তব্যসহ রিওয়ার্কে', 'Field-level verification — to the Approver if all correct, otherwise back for rework with comments'],
      ok: ['চেকার যাচাই সম্পন্ন', 'Checker verification complete'], get next() { const d = repo.bT(focusDeedId()); return d && d.stage === 'rework' ? 'maker' : 'approver'; },
      note: [`সংশোধন দেখাতে: দাগ নং ঘরটি "ভুল" চিহ্নিত করে মন্তব্য দিন — ${CHECKER_COMMENT}`, `To show correction: mark the dag field incorrect with the comment — ${CHECKER_COMMENT}`],
      done: (s) => (s.deed?.reworkCount || 0) >= 1 || cleared(s.deed) }),
    S({ id: 'correct', phase: 4, stage: 'maker', role: 'maker', optional: true, get href() { return `/w/stage/verify-approve/${focusDeedId()}`; }, get match() { return `/w/stage/verify-approve/${focusDeedId()}`; },
      title: ['মেকারের রিওয়ার্ক', 'Maker rework'], action: ['সংশোধন করে চেকারের কাছে পাঠান', 'Correct and send to Checker'],
      get doc() { return focusDoc(); },
      input: ['চেকারের মন্তব্যসহ ফেরত আসা কাজ', 'Returned task with the Checker’s comment'],
      output: ['সংশোধিত মেটাডেটা ও মিল রাখা রিভিউ করা টেক্সট; রিভিশন ইতিহাস সংরক্ষিত', 'Corrected metadata and matching reviewed text; revision history kept'],
      ok: ['সংশোধিত রেকর্ড চেকারের কাছে পাঠানো হয়েছে', 'Corrected record sent to the Checker'], next: 'checker',
      skipped: (s) => cleared(s.deed) && (s.deed?.reworkCount || 0) === 0,
      done: (s) => cleared(s.deed) || ((s.deed?.reworkCount || 0) >= 1 && s.deed?.stage !== 'rework' && (s.deed?.reviewCycle || 0) >= (s.deed?.reworkCount || 0) + 1) }),
    S({ id: 'recheck', phase: 4, stage: 'checker', role: 'checker', optional: true, get href() { return `/w/stage/verify-approve/${focusDeedId()}`; }, get match() { return `/w/stage/verify-approve/${focusDeedId()}`; },
      title: ['চেকার পুনর্যাচাই', 'Checker re-verification'], action: ['অ্যাপ্রুভারের কাছে পাঠান', 'Send to Approver'],
      get doc() { return focusDoc(); },
      input: ['মেকারের সংশোধিত রেকর্ড', 'Record corrected by the Maker'],
      output: ['সব গুরুত্বপূর্ণ ঘর স্বাধীনভাবে যাচাইকৃত', 'All critical fields independently verified'],
      ok: ['যাচাই সম্পন্ন — অ্যাপ্রুভারের কাছে পাঠানো হয়েছে', 'Verified — sent to the Approver'], next: 'approver',
      skipped: (s) => cleared(s.deed) && (s.deed?.reworkCount || 0) === 0,
      done: (s) => cleared(s.deed) }),
    S({ id: 'approve', phase: 4, stage: 'approval', role: 'approver', get href() { return `/w/stage/verify-approve/${focusDeedId()}`; }, get match() { return `/w/stage/verify-approve/${focusDeedId()}`; },
      title: ['চূড়ান্ত অনুমোদন', 'Final approval'], action: ['অনুমোদন করে আর্কাইভে প্রকাশ করুন', 'Approve and publish to the archive'],
      get doc() { return focusDoc(); },
      input: ['চেকার-যাচাইকৃত রেকর্ড', 'Checker-verified record'],
      output: ['অনুমোদিত ডিজিটাল রেকর্ড (আইনগত মালিকানার সনদ নয়)', 'Authorized digital record (not a certification of legal ownership)'],
      ok: ['অনুমোদিত ও আর্কাইভে প্রকাশিত', 'Approved and published to the archive'], next: 'approver',
      done: (s) => s.deed?.stage === 'published' }),
    S({ id: 'archive', phase: 5, stage: 'archive', role: 'search', get href() { return `/w/stage/find-use/${focusDeedId()}`; }, get match() { return `/w/stage/find-use/${focusDeedId()}`; }, visit: true,
      title: ['ডিজিটাল আর্কাইভ', 'Digital archive'], action: ['আর্কাইভ প্যাকেজ দেখুন', 'Review the archive package'],
      get doc() { const d = repo.bT(focusDeedId()); return [d ? d.recordId : '—', d ? d.recordId : '—']; },
      input: ['অনুমোদিত রেকর্ড', 'Approved record'],
      output: ['সম্পূর্ণ রেকর্ড প্যাকেজ — সার্চযোগ্য ও রপ্তানিযোগ্য', 'Complete record package — searchable and exportable'],
      ok: ['ডিজিটাইজড, যাচাইকৃত ও আর্কাইভকৃত', 'Digitized, verified and archived'], next: 'search',
      done: (s) => s.deed?.stage === 'published' && !!s.visited.archive }),
    S({ id: 'search', phase: 5, stage: 'archive', role: 'search', get href() { return `/w/stage/find-use/${focusDeedId()}`; }, get match() { return `/w/stage/find-use/${focusDeedId()}`; }, visit: 'search',
      title: ['সার্চ ও দলিলের পূর্বসূত্র', 'Search and deed lineage'], action: ['সার্চ ফল ও দলিলের পূর্বসূত্র দেখুন', 'Open the results and the deed lineage'],
      doc: ['দাগ ৩৪৮ · মৌজা চরপাড়া', 'Dag 348 · Mouza Charpara'],
      input: ['অনুমোদিত আর্কাইভ', 'Approved archive'],
      output: ['একই তফসিলের দলিল ও নথিভুক্ত হস্তান্তর ১৯৮৫→২০১০→২০২৫', 'Deeds of the same parcel and the documented transfers 1985→2010→2025'],
      ok: ['সার্চ সম্পন্ন', 'Search complete'], next: 'pd',
      done: (s) => s.deed?.stage === 'published' && !!s.visited.search }),
    S({ id: 'dashboard', phase: 5, stage: 'archive', role: 'pd', href: '/w/dashboard', match: '/w/dashboard', exact: true, visit: true,
      title: ['প্রকল্প পরিচালকের ড্যাশবোর্ড', 'Project Director dashboard'], action: ['অগ্রগতি দেখুন', 'Review progress'],
      doc: ['সব লট ও অফিস', 'All lots and offices'],
      input: ['সব ধাপের বর্তমান অবস্থা', 'Current state of every stage'],
      output: ['আজকের কাজ, অনুমোদিত দলিল, QC হার, রিওয়ার্ক ও ব্যাকলগ', 'Today’s work, approved deeds, QC rate, rework and backlog'],
      ok: ['প্রদর্শনী সম্পন্ন', 'Demonstration complete'], next: null,
      done: (s) => !!s.visited.dashboard }),
  ];
  const stepStatus = (s = snap()) => STEPS.map((st) => !!st.done(s));
  const firstOpen = (status) => { const i = status.indexOf(false); return i < 0 ? STEPS.length - 1 : i; };

  // ------------------------------------------------------------------ routing helpers
  function currentPath() {
    const raw = (window.location.hash || '#/').slice(1);
    const [p, q] = raw.split('?');
    return { pathname: p || '/', search: q ? `?${q}` : '' };
  }
  function stepMatches(st, pathname) {
    if (st.exact) return pathname === st.match;
    return pathname === st.match || pathname.startsWith(`${st.match}/`) || (!!st.alsoMatch && pathname.startsWith(st.alsoMatch));
  }
  // Transition watcher: a step that becomes done between two renders of an open workspace was just completed by a click.
  // It starts empty on every page load, so Back, refresh, deep links and language changes can never trigger a hand-over.
  let lastStatus = null;
  const resetWatch = () => { lastStatus = null; };
  function takeTransitions() {
    const now = stepStatus();
    const prev = lastStatus;
    lastStatus = now;
    // PB-01 / DU-15: a prepared sample advances like the live journey (next role, next task) — the actions run in the
    // sample copy, and preparation / exit re-baseline the watch, so nothing flips on entry or return.
    if (!prev || preparing) return [];
    return STEPS.filter((st, k) => now[k] && !prev[k]).map((st) => st.id);
  }
  // ---------------------------------------------------------------- open navigation
  // No step is locked. Opening a later step first completes the earlier steps that are still open, by running
  // each step's own workflow action (as that step's role, with demonstration inputs), so every record stays valid.
  // Every automatic action is written to the audit trail like a manual one.
  const AUTO_NOTE = ['প্রস্তুত নমুনার উদাহরণ — প্রকৃত কাজ নয় (যাত্রায় ফিরলে মুছে যায়)', 'Prepared-sample example — not a real action (discarded on return to the live journey)'];
  const stepIdx = (id) => STEPS.findIndex((x) => x.id === id);
  async function actAs(role, action) {
    const me = await L.session.getCurrentUser();
    if (!me || me.role !== role) await L.act.switchRole(role);
    const res = await L.act.performAction(action);
    if (!res.ok) throw Object.assign(new Error(lang() === 'bn' ? term(res.error.bn) : res.error.en), { step: action.type });
    return res;
  }
  async function syncText(d) {
    for (const i of consistency(repo.bT(d.id))) await actAs('maker', { type: 'guided.text.sync', deedId: d.id, path: i.path });
  }
  // Ground truth for the Checker's independent re-key: what the source page actually says (the specimen's expected values),
  // never the Maker's metadata. Returns null when the page truth for that field is not known.
  function groundTruth(d, path) {
    const SPEC = window.LRMAP_SPECIMENS || [];
    const sp = SPEC.find((x) => x.expected && typeof x.expected.deedNo === 'string'
      && toAscii(x.expected.deedNo).split('/')[0].trim() === String(d.deedNo) && toAscii(x.expected.deedNo).split('/')[1]?.trim() === String(d.year));
    if (!sp) return null;
    const ex = sp.expected;
    if (path === 'registration.deedNumber') return ex.deedNo.split('/')[0].trim();
    const m = /^parcels\.l(\d+)\.(dag|khatian|transferredArea|totalArea)$/.exec(path);
    if (!m) return null;
    const i = Number(m[1]) - 1;
    const pv = Array.isArray(ex.parcels) && ex.parcels[i] ? ex.parcels[i][m[2]] : undefined;
    const v = pv != null ? pv : (i === 0 || m[2] === 'khatian' ? ex[m[2]] : undefined);
    return typeof v === 'string' && v.trim() ? v.trim() : null;
  }
  // Prepared sample only (isolated preview copy): double-entry fields are re-keyed from the page ground truth. If the Maker's
  // value disagrees with the page, the mark is refused (no false verification). A field without known page truth is marked
  // with a visible "prepared, not performed" note instead of copying the Maker's value silently.
  async function markAllCorrect(d0) {
    let d = repo.bT(d0.id);
    for (const p of L.fields.Ku(d.metadata)) {
      if (d.reviews[p]?.mark === 'correct') continue;
      const f = L.fields.VI(d.metadata, p);
      const de = f && f.state === 'value' && L.fields.Z9(p);
      const gt = de ? groundTruth(d, p) : null;
      const action = { type: 'checker.mark', deedId: d.id, path: p, mark: 'correct' };
      if (de && gt) action.doubleEntry = gt;
      else if (de) { action.doubleEntry = String(f.value ?? ''); action.comment = tx(`যাচাই প্রস্তুত, সম্পাদিত নয় — ${AUTO_NOTE[0]}`, `Verification prepared, not performed — ${AUTO_NOTE[1]}`); }
      await actAs('checker', action);
      d = repo.bT(d.id);
    }
  }
  /** True when a double-entry field's value disagrees with the page ground truth (e.g. the misread dag ৩৪৩ vs ৩৪৮). */
  function truthMismatch(d) {
    return L.fields.Ku(d.metadata).filter((p) => L.fields.Z9(p)).some((p) => {
      const f = L.fields.VI(d.metadata, p);
      const gt = groundTruth(d, p);
      return f && f.state === 'value' && gt && toAscii(String(f.value)).replace(/\s+/g, '') !== toAscii(gt).replace(/\s+/g, '') && !(L.wf && L.wf.lrmapSameEntry ? L.wf.lrmapSameEntry(gt, f.value) : false);
    });
  }
  const DAG_PATH = 'parcels.l1.dag';
  const PREP = {
    register: () => actAs('rk', { type: 'guided.register', bookId: BOOK, bookType: 'volume', room: 'রেকর্ড রুম A', shelf: 'তাক ০৩', estPages: 412, label: 'removable' }),
    handover: () => actAs('rk', { type: 'guided.handover', bookId: BOOK, verified: true, purpose: tx(AUTO_NOTE[0], AUTO_NOTE[1]) }),
    intake: async () => {
      // A book on hold is released first by the Record Keeper (prepared copy only, labelled example inputs).
      if (repo.QY(BOOK)?.custody === 'on_hold') {
        await actAs('rk', { type: 'guided.hold.release', bookId: BOOK, reason: tx(AUTO_NOTE[0], AUTO_NOTE[1]), conservatorName: HOLD_CONSERVATOR, conservatorNote: tx(AUTO_NOTE[0], AUTO_NOTE[1]), stabilized: true, stabilizationNote: tx(AUTO_NOTE[0], AUTO_NOTE[1]), evidenceRef: CONDITION_PHOTOS[2].src, method: 'book_cradle' });
      }
      const book = repo.QY(BOOK);
      const cond = ['good', 'fragile'].includes(book?.condition) ? book.condition : 'fragile';
      return actAs('sc', { type: 'guided.intake', bookId: BOOK, condition: cond, notes: tx(AUTO_NOTE[0], AUTO_NOTE[1]), operatorId: userForRole('so').id });
    },
    capture: async () => {
      let b = repo.fH(BATCH);
      const upl = b.capture.pages.some((p) => p.origin === 'upload');
      if (!upl && SAMPLE_ORDER.length - b.capture.pages.filter((p) => p.sample).length > 0) await actAs('so', { type: 'guided.capture.demo', batchId: BATCH });
      // Images that can never be confirmed are taken out of the batch (each removal is audited):
      // demonstration scans mixed into uploads, images beyond the batch range, repeated images and unusable files.
      const removable = (bt) => {
        const ps = bt.capture.pages;
        const hasUp = ps.some((p) => p.origin === 'upload');
        const seen = new Set();
        return ps.filter((p) => {
          if (hasUp && p.origin === 'demo') return true;
          if (p.bookPage == null) return true;
          if (seen.has(p.masterSha256)) return true;
          seen.add(p.masterSha256);
          return p.origin === 'upload' && (!['jpeg', 'png'].includes(p.format) || (p.width || 0) < MIN_SIDE || (p.height || 0) < MIN_SIDE);
        }).map((p) => p.seq);
      };
      for (let guard = 0; guard < 60; guard++) {
        const seq = removable(repo.fH(BATCH))[0];
        if (seq == null) break;
        await actAs('so', { type: 'guided.capture.remove', batchId: BATCH, seq });
      }
      // Book pages that still have no image are recorded as exceptions and authorized by the Site Coordinator.
      b = repo.fH(BATCH);
      const missing = validateCapture(b).stats.missing;
      for (const bp of missing) await actAs('so', { type: 'guided.capture.exception', batchId: BATCH, bookPage: bp, reason: 'preexisting', note: tx(`ছবি নেই — ${AUTO_NOTE[0]}`, `No image — ${AUTO_NOTE[1]}`) });
      for (const e of (repo.fH(BATCH).capture.exceptions || []).filter((x) => !x.authorizedAt)) await actAs('sc', { type: 'guided.capture.authorize', batchId: BATCH, bookPage: e.bookPage });
      await actAs('so', { type: 'guided.capture.confirm', batchId: BATCH });
    },
    enhance: () => actAs('so', { type: 'guided.enhance.confirm', batchId: BATCH, qc: { completeness: true, sequence: true, clarity: true, orientation: true } }),
    separate: () => {
      const b = repo.fH(BATCH);
      const groups = [];
      for (const set of DEMO_SETS) {
        const seqs = b.capture.pages.filter((p) => p.sample && p.sample.key === set.key).map((p) => p.seq);
        if (seqs.length) groups.push({ kind: 'deed', deedNo: set.deedNo, label: '', reason: null, start: Math.min(...seqs), end: Math.max(...seqs) });
      }
      if (!groups.length) {
        // Uploaded images: split by book page along the register's catalogued deeds (1254 pp. 142–149, 1255 pp. 150–156, 1256 pp. 157–166).
        let from = BOOK_FIRST_PAGE;
        const ranges = DEMO_SETS.map((set) => { const r = { deedNo: set.deedNo, a: from, z: from + set.pages - 1 }; from += set.pages; return r; });
        for (const r of ranges) {
          const seqs = b.capture.pages.filter((p) => p.bookPage >= r.a && p.bookPage <= r.z).map((p) => p.seq);
          if (seqs.length) groups.push({ kind: 'deed', deedNo: r.deedNo, label: '', reason: null, start: Math.min(...seqs), end: Math.max(...seqs) });
        }
      }
      return actAs('so', { type: 'guided.separate', batchId: BATCH, groups });
    },
    release: () => actAs('sc', { type: 'guided.release', bookId: BOOK, pagesChecked: true, condition: repo.QY(BOOK)?.condition === 'good' ? 'good' : 'fragile', notes: tx(AUTO_NOTE[0], AUTO_NOTE[1]) }),
    return: () => actAs('rk', { type: 'guided.return', bookId: BOOK, complete: true, shelf: true, returnCondition: repo.QY(BOOK)?.postScanCondition || 'fragile', notes: tx(AUTO_NOTE[0], AUTO_NOTE[1]) }),
    ocr: async () => {
      const d = repo.bT(focusDeedId());
      if (!d.manualTranscription && L.fixtures.sampleBinding(d).primary1254) {
        if (!d.ocrPreview) await actAs('so', { type: 'guided.ocr.run', deedId: d.id });
        await actAs('so', { type: 'guided.ocr.send', deedId: d.id });
      } else await actAs('so', { type: 'guided.ocr.manual', deedId: d.id });
    },
    text: async (target) => {
      const d = repo.bT(focusDeedId());
      const tr = d.textReview;
      const reworkPath = target === stepIdx('correct') || target === stepIdx('recheck');
      const pages = {};
      for (const p of tr.raw) {
        let t = tr.draft?.[p.page] ?? p.text;
        if (!t.trim()) t = tx('[অস্পষ্ট]', '[illegible]');
        // The demonstration story: the reviewed text corrects the misread dag on page 3 (left as read when the rework loop is being shown).
        if (d.id === DEED && !reworkPath) t = t.replace('দাগ নং ৩৪৩', 'দাগ নং ৩৪৮');
        pages[p.page] = t;
      }
      const sugg = suggestFromText(d, pages);
      if (sugg.length) await actAs('maker', { type: 'maker.saveDraft', deedId: d.id, changes: sugg.map((s) => ({ path: s.path, state: 'value', value: s.to, sourcePage: s.page })), reason: tx(AUTO_NOTE[0], AUTO_NOTE[1]) });
      await actAs('maker', { type: 'guided.text.confirm', deedId: d.id, pages });
    },
    organize: async () => {
      const d = repo.bT(focusDeedId());
      await syncText(d);
      await actAs('maker', { type: 'maker.submit', deedId: d.id });
    },
    check: async (target) => {
      const d = repo.bT(focusDeedId());
      // The rework loop is shown only while the submitted value is still the misread one; otherwise the record clears first time.
      // A value that disagrees with the page is never verified, whatever the target: it goes back to the Maker.
      const misread = truthMismatch(d);
      if (misread) {
        await actAs('checker', { type: 'checker.mark', deedId: d.id, path: DAG_PATH, mark: 'incorrect', comment: CHECKER_COMMENT });
        await actAs('checker', { type: 'checker.reject', deedId: d.id, comment: CHECKER_COMMENT });
      } else {
        await markAllCorrect(d);
        await actAs('checker', { type: 'checker.clear', deedId: d.id });
      }
    },
    correct: async () => {
      const d = repo.bT(focusDeedId());
      if (d.stage !== 'rework') return;
      const changes = Object.entries(d.reviews).filter(([, r]) => r.mark === 'incorrect').map(([p]) => {
        const f = L.fields.VI(d.metadata, p);
        const value = p === DAG_PATH && d.id === DEED ? '৩৪৮' : f?.value ?? '';
        return { path: p, state: 'value', value, sourcePage: f?.source?.page };
      });
      if (changes.length) await actAs('maker', { type: 'maker.saveDraft', deedId: d.id, changes, reason: tx(AUTO_NOTE[0], AUTO_NOTE[1]) });
      await syncText(d);
      await actAs('maker', { type: 'maker.submit', deedId: d.id });
    },
    recheck: async () => {
      const d = repo.bT(focusDeedId());
      await markAllCorrect(d);
      await actAs('checker', { type: 'checker.clear', deedId: d.id });
    },
    approve: () => {
      const d = repo.bT(focusDeedId());
      const checklist = Object.fromEntries(W.APPROVAL_CHECKS.map((k) => [k, true]));
      const confirmLinks = W.linkCandidates(d).map((c) => c.key);
      return actAs('approver', { type: 'approver.approve', deedId: d.id, checklist, confirmLinks, comment: '' });
    },
    archive: () => markVisited('archive'),
    search: () => markVisited('search'),
    dashboard: () => markVisited('dashboard'),
  };
  /** Completes, in order, every open step before `target`. Returns the steps it completed, or the step that could not be completed. */
  let preparing = false;
  async function prepareUpTo(target) {
    preparing = true;
    try { return await prepareSteps(target); } finally { preparing = false; resetWatch(); }
  }
  async function prepareSteps(target) {
    const doneIds = [];
    // Safety: example inputs are only ever written inside the isolated preview copy, never on the live journey.
    if (!inPreview()) return { doneIds, failed: 0, error: tx('প্রস্তুত নমুনা শুধু আলাদা কপিতে তৈরি হয়।', 'A prepared sample is only built in a separate copy.') };
    for (let k = 0; k < target; k++) {
      const s = snap();
      const st = STEPS[k];
      if (st.done(s) || (st.skipped && st.skipped(s))) continue;
      try { await PREP[st.id](target); } catch (e) { return { doneIds, failed: k, error: e.message }; }
      doneIds.push(st.id);
    }
    return { doneIds };
  }
  // ---------------------------------------------------------------- live journey vs. isolated preview
  // Live journey: a step opens only when every earlier step is done (or not applicable). Nothing is completed for the presenter.
  // Preview: any step can be opened for discussion. The live state is saved first; earlier steps are prepared with labelled
  // example inputs inside a throw-away copy; "Return to live journey" restores the saved state exactly.
  const PREVIEW_KEY = 'lrmap-guided-preview-snapshot';
  const idbOp = (mode, fn) => new Promise((resolve) => {
    const idb = L.db.y4 && L.db.y4();
    if (!idb) { resolve(null); return; }
    try {
      const t = idb.transaction('kv', mode);
      const req = fn(t.objectStore('kv'));
      t.oncomplete = () => resolve(req && 'result' in req ? req.result : true);
      t.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
  let memSnapshot = null;
  let lostJourney = false; // set when a prepared sample had to be discarded without a saved journey to return to
  const takeLostJourney = () => { const v = lostJourney; lostJourney = false; return v; };
  const inPreview = () => !!gmeta().preview;
  function liveBlocker(i) {
    const s = snap();
    for (let k = 0; k < i; k++) { const st = STEPS[k]; if (!st.done(s) && !(st.skipped && st.skipped(s))) return k; }
    return null;
  }
  async function openStep(idx) {
    const s1 = snap();
    while (idx < STEPS.length - 1 && STEPS[idx].skipped && STEPS[idx].skipped(s1)) idx++;
    const st = STEPS[idx];
    await L.act.setPresenter(true, idx);
    const me = await L.session.getCurrentUser();
    if (!me || me.role !== st.role) await L.act.switchRole(st.role);
    L.nav.navigate(st.href);
    L.nav.bumpVersion();
    return idx;
  }
  /** Live move. Refuses (without changing anything) when an earlier step is still open. */
  async function goStep(i) {
    const idx = Math.max(0, Math.min(i, STEPS.length - 1));
    if (!inPreview()) { const b = liveBlocker(idx); if (b != null) return { blocked: b }; }
    else { const prep = await prepareUpTo(idx); if (prep.failed != null) return { failed: prep.failed, error: prep.error, idx: await openStep(prep.failed) }; return { idx: await openStep(idx), prepared: prep.doneIds }; }
    return { idx: await openStep(idx) };
  }
  /** Explicit preview of any step: saves the live state, prepares earlier steps with example inputs in an isolated copy. */
  async function previewStep(i) {
    const idx = Math.max(0, Math.min(i, STEPS.length - 1));
    if (!inPreview()) {
      await L.db.fl();
      const snapJson = JSON.stringify(L.db.db().state);
      memSnapshot = snapJson;
      await idbOp('readwrite', (os) => os.put(snapJson, PREVIEW_KEY));
      setGmeta({ preview: { at: new Date().toISOString(), liveStep: repo.t0().step } });
    }
    const prep = await prepareUpTo(idx);
    const at = await openStep(prep.failed != null ? prep.failed : idx);
    return { idx: at, prepared: prep.doneIds, failed: prep.failed, error: prep.error, preview: true };
  }
  /** Leaves the preview: the saved live state is restored exactly and the live step reopens. */
  async function exitPreview() {
    resetWatch();
    const saved = memSnapshot || (await idbOp('readonly', (os) => os.get(PREVIEW_KEY)));
    if (saved) {
      const m = L.db.db();
      m.state = JSON.parse(saved);
      m.snapshots = [];
      await L.db.fl();
    } else {
      // The saved journey is missing (e.g. storage cleared): never adopt the prepared example data as the real journey.
      // Fall back to a clean start and say so.
      memSnapshot = null;
      await idbOp('readwrite', (os) => os.delete(PREVIEW_KEY));
      await resetAll();
      lostJourney = true;
      resetWatch();
      return openStep(0);
    }
    memSnapshot = null;
    await idbOp('readwrite', (os) => os.delete(PREVIEW_KEY));
    resetWatch();
    const live = Math.max(0, Math.min(repo.t0().step, STEPS.length - 1));
    return openStep(live);
  }
  /** Navigation used by every control: live when allowed, otherwise explains; preview moves stay inside the preview. */
  function useJump() {
    const toast = L.ui.useToast();
    return R.useCallback(async (i, opts = {}) => {
      const r = opts.preview ? await previewStep(i) : await goStep(i);
      if (r.blocked != null) {
        const b = STEPS[r.blocked];
        toast('info', tx(`আগে এই কাজটি সম্পন্ন করুন: ${b.action[0]} (${roleName(b.role)})। অথবা “প্রস্তুত নমুনায় খুলুন” ব্যবহার করুন।`, `First complete: ${b.action[1]} (${roleName(b.role)}). Or use “Open in a prepared sample”.`));
      } else if (r.failed != null) toast('error', tx(`প্রস্তুত নমুনা: “${STEPS[r.failed].action[0]}” প্রস্তুত করা যায়নি — ${r.error}`, `Prepared sample: “${STEPS[r.failed].action[1]}” could not be prepared — ${r.error}`));
      // DU-14: the persistent sample band is the one announcement; no extra toast over the task.
      return r;
    }, [toast]);
  }
  // ---------------------------------------------------------------- Assisted Presentation (2026-12-29)
  // A clearly labelled fictional session. It runs in the same isolated copy as a prepared sample, but the copy starts from
  // the fictional seed state, so the presenter's guided journey and the role workspaces are saved and restored untouched.
  // Captured files of the live journey are kept (only the record state is reseeded). Progress survives back/refresh
  // because the copy is the persisted demo state until "Exit presentation" restores the saved journey.
  const presentMeta = () => (gmeta().preview || {}).present || null;
  const isPresenting = () => !!presentMeta();
  function setPresentMeta(patch) { const p = gmeta().preview || {}; setGmeta({ preview: { ...p, present: { ...(p.present || {}), ...patch } } }); }
  async function startPresentation(scenario, startStep) {
    const at = new Date().toISOString();
    let liveStep;
    if (inPreview()) liveStep = (gmeta().preview || {}).liveStep ?? 0; // the live journey is already saved — rebuild only the copy
    else {
      await L.db.fl();
      const snapJson = JSON.stringify(L.db.db().state);
      memSnapshot = snapJson;
      await idbOp('readwrite', (os) => os.put(snapJson, PREVIEW_KEY));
      liveStep = repo.t0().step;
    }
    resetWatch();
    const m = L.db.db();
    m.reset();
    L.db.db(); // reseeds the fictional seed state
    setGmeta({ preview: { at, liveStep, present: { scenario: scenario || 'handwritten', startedAt: at, seen: {} } } });
    await L.db.fl();
    await L.act.setPresenter(true, 0);
    const target = Math.max(0, Math.min(startStep || 0, STEPS.length - 1));
    const prep = await prepareUpTo(target);
    return openStep(prep.failed != null ? prep.failed : target);
  }
  /** Ends the presentation: the saved journey is restored exactly; Home opens. */
  async function exitPresentation() {
    resetWatch();
    const saved = memSnapshot || (await idbOp('readonly', (os) => os.get(PREVIEW_KEY)));
    if (saved) {
      const m = L.db.db();
      m.state = JSON.parse(saved);
      m.snapshots = [];
      await L.db.fl();
    } else {
      const m = L.db.db();
      m.reset();
      L.db.db();
      await L.db.fl();
    }
    memSnapshot = null;
    await idbOp('readwrite', (os) => os.delete(PREVIEW_KEY));
    resetWatch();
    if (G.showReceipt) G.showReceipt(null);
    L.nav.navigate('/');
    L.nav.bumpVersion();
  }
  async function startGuided() { await goStep(firstOpen(stepStatus())); }
  async function exitGuided() {
    await L.act.setPresenter(false);
    const me = await L.session.getCurrentUser();
    L.nav.navigate(me ? L.ROLE_HOME[me.role] : '/select-role');
    L.nav.bumpVersion();
  }
  async function resetAll() {
    resetWatch();
    if (G.showReceipt) G.showReceipt(null); // A-04: no hand-over receipt survives a restart
    try { sessionStorage.removeItem('lrmap-guided-drafts'); sessionStorage.removeItem('lrmap-guided-drafts-sample'); } catch (e) { /* storage unavailable */ }
    memSnapshot = null;
    await idbOp('readwrite', (os) => os.delete(PREVIEW_KEY));
    const res = await L.act.resetDemonstration();
    if (!res.ok) return res;
    await L.act.setPresenter(true, 0);
    await L.act.switchRole(STEPS[0].role);
    L.nav.navigate(STEPS[0].href);
    L.nav.bumpVersion();
    return res;
  }
  // ------------------------------------------------------------------ dictionary: terminology and label alignment
  function localizeDictionary(node) {
    for (const k of Object.keys(node)) {
      const v = node[k];
      if (Array.isArray(v) && typeof v[0] === 'string') v[0] = term(v[0]);
      else if (v && typeof v === 'object') localizeDictionary(v);
    }
  }
  function extendDictionary() {
    const D = L.DICTIONARY;
    Object.assign(D.stages, {
      custody_handed_over: ['সাইট কো-অর্ডিনেটরের কাছে হস্তান্তরিত', 'Handed over to the Site Coordinator'],
      custody_scan_complete: ['স্ক্যান ও QC সম্পন্ন — ফেরতের অপেক্ষায়', 'Scanned and QC-checked — awaiting return'],
    });
    Object.assign(D.inventory, {
      ev_handover: ['হস্তান্তর অনুমোদিত', 'Handover authorized'],
      ev_received: ['সাইট কো-অর্ডিনেটর গ্রহণ করেছেন', 'Received by the Site Coordinator'],
      ev_released: ['স্ক্যান-পরবর্তী অবস্থা যাচাই; ফেরত পাঠানো', 'Post-scan check; sent back'],
    });
    Object.assign(D.checker, {
      return_to_maker: ['রিওয়ার্কে পাঠান', 'Return for rework'],
      clear: ['অ্যাপ্রুভারের কাছে পাঠান', 'Send to Approver'],
    });
    Object.assign(D.maker, {
      submit: ['চেকারের কাছে পাঠান', 'Send to Checker'],
      resubmit: ['সংশোধন করে চেকারের কাছে পাঠান', 'Correct and send to Checker'],
    });
    Object.assign(D.approver, {
      approve: ['অনুমোদন করে আর্কাইভে প্রকাশ করুন', 'Approve and publish to the archive'],
      confirm_body: [
        'রেকর্ডটি অনুমোদিত হয়ে ডিজিটাল আর্কাইভে প্রকাশিত হবে এবং অনুমোদিত সার্চে দেখা যাবে। এই অনুমোদন ডিজিটাইজড রেকর্ডের অনুমোদন — জমির আইনগত মালিকানার সনদ নয়।',
        'The record will be approved, published to the digital archive and become visible to authorised search. This approval authorizes the digitized record; it is not a certification of legal land ownership.',
      ],
    });
    Object.assign(D.fields, {
      g_registration: ['১. নিবন্ধনের বিবরণ', '1. Registration details'],
      g_parties: ['২. পক্ষগণ', '2. Parties'],
      g_parcels: ['৩. তফসিল (জমির বিবরণ)', '3. Schedule (land details)'],
      g_previous: ['৪. বায়া দলিল', '4. Previous deeds (title chain)'],
      g_transaction: ['৫. লেনদেন', '5. Transaction'],
      g_supporting: ['৬. সাক্ষী ও মন্তব্য', '6. Witnesses and remarks'],
    });
    if (!D.search) D.search = {};
    Object.assign(D.search, { reason_text_page: ['রিভিউ করা টেক্সট, পৃষ্ঠা', 'Reviewed text, page'] });
    localizeDictionary(D);
  }

  // ------------------------------------------------------------------ batch model: book-page coverage and validation
  const W = L.wf;
  const ensure = (c, bn, en) => W.ensure(c, bn, en);
  const nowIso = () => new Date().toISOString();
  const DEMO_SETS = [
    { key: '1254-1985', deedNo: '1254', pages: 8 },
    { key: '1255-1985', deedNo: '1255', pages: 7 },
    { key: '1256-1985', deedNo: '1256', pages: 10 },
  ];
  const SAMPLE_ORDER = DEMO_SETS.flatMap((s) => Array.from({ length: s.pages }, (_, i) => ({ key: s.key, page: i + 1, url: `/demo-assets/deeds/${s.key}/page-${String(i + 1).padStart(2, '0')}.jpg` })));
  const sampleIndex = (p) => (p.sample ? SAMPLE_ORDER.findIndex((x) => x.key === p.sample.key && x.page === p.sample.page) : -1);
  const BOOK_FIRST_PAGE = 142;
  const MIN_SIDE = 600;
  function mustBook() { const b = repo.QY(BOOK); ensure(b, 'বালাম বই পাওয়া যায়নি।', 'Register book not found.'); return b; }
  function mustBatch(id) { const b = repo.fH(id); ensure(b && b.intakeAt, 'ব্যাচ পাওয়া যায়নি বা এখনো তৈরি হয়নি।', 'Batch not found or not created yet.'); return b; }
  function mustOperator(actor, batch) {
    ensure(batch.assigneeId === actor.id, 'এই ব্যাচ আপনাকে বরাদ্দ করা হয়নি।', 'This batch is not assigned to you.');
  }
  /** A register released from hold may only be scanned with the method the Record Keeper authorized. */
  function mustHandling(batch) {
    const b = repo.QY(batch.bookId || BOOK);
    if (b && b.hold && b.hold.decision && b.hold.decision.type === 'release') ensure(batch.handling && batch.handling.method, 'হোল্ড থেকে মুক্ত বই — অনুমোদিত স্ক্যান পদ্ধতি ছাড়া স্ক্যান করা যাবে না।', 'Released from hold — this register cannot be scanned without the authorized method.');
  }
  function mustOpenCapture(batch) { ensure(!batch.capture.confirmedAt, 'স্ক্যান ইতিমধ্যে নিশ্চিত — আর পরিবর্তন করা যাবে না।', 'Capture is already confirmed — it can no longer be changed.'); }
  function insertDeed(d) {
    db.db().insert('deeds', { id: d.id, record_id: d.recordId, office_id: d.officeId, lot_id: d.lotId, stage: d.stage, year: d.year, deed_no: d.deedNo, is_primary: d.isPrimary ? 1 : 0, published_at: d.publishedAt, updated_at: d.updatedAt, data: JSON.stringify(d) });
  }
  const audit = (actor, action, type, id, extra) => {
    // The audit store keeps one comment; bilingual entries (hold decisions) are stored as 'Bangla ‖ English' (the history drawer shows one half).
    const x = { ...(extra || {}) };
    if (x.commentEn) { x.comment = x.comment ? `${x.comment} ‖ ${x.commentEn}` : x.commentEn; delete x.commentEn; }
    return W.audit(actor, action, type, id, x);
  };
  /** Book pages the batch must cover: the assigned range minus authorized/pending exceptions. */
  function bookPagesFor(batch, exceptions) {
    const ex = new Set((exceptions || batch.capture.exceptions || []).map((e) => e.bookPage));
    const out = [];
    for (let p = batch.pageRange.from; p <= batch.pageRange.to; p++) if (!ex.has(p)) out.push(p);
    return out;
  }
  /** Re-sequences pages and assigns book pages by position (the operator verifies each against the physical page). */
  function renumber(batch, pages, exceptions) {
    const avail = bookPagesFor(batch, exceptions);
    return pages.map((p, i) => ({ ...p, seq: i + 1, bookPage: avail[i] ?? null }));
  }
  function sniff(b) {
    if (!b || b.length < 8) return null;
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
    return null;
  }
  const rangeTxt = (arr) => {
    if (!arr.length) return '';
    const parts = [];
    let a = arr[0]; let b = arr[0];
    for (const x of arr.slice(1).concat([null])) {
      if (x === b + 1) { b = x; continue; }
      parts.push(a === b ? `${a}` : `${a}–${b}`);
      a = x; b = x;
    }
    return parts.join(', ');
  };
  /** Full capture validation: coverage, duplicates, sequence, format/readability, mixing and exceptions. */
  function validateCapture(batch) {
    const pages = batch.capture.pages;
    const exceptions = batch.capture.exceptions || [];
    const avail = bookPagesFor(batch);
    const issues = [];
    const add = (code, bn, en) => issues.push({ code, bn, en });
    if (!pages.length) add('empty', 'কোনো পৃষ্ঠা স্ক্যান করা হয়নি।', 'No pages have been scanned.');
    // Demonstration scans carry their sample identity, so a skipped or removed image is named by its real book page
    // (e.g. removing image 5 leaves book p.146 uncovered — not the last page). Uploads are matched by position.
    const idBook = (p) => BOOK_FIRST_PAGE + sampleIndex(p);
    const demoOnly = pages.length > 0 && batch.pageRange.from === BOOK_FIRST_PAGE && pages.every((p) => p.origin === 'demo' && sampleIndex(p) >= 0);
    const have = demoOnly ? new Set(pages.map(idBook)) : null;
    const missing = demoOnly ? avail.filter((bp) => !have.has(bp)) : avail.slice(pages.length);
    const srcOf = (bp) => { const x = SAMPLE_ORDER[bp - BOOK_FIRST_PAGE]; return x ? { bn: `দলিল ${toBn(x.key.split('-')[0])}, পৃষ্ঠা ${toBn(x.page)}`, en: `deed ${x.key.split('-')[0]}, page ${x.page}` } : null; };
    const srcTxt = (arr, l) => (demoOnly && arr.length <= 3 ? ` — ${arr.map((bp) => srcOf(bp)).filter(Boolean).map((x) => x[l]).join('; ')}` : '');
    if (pages.length && missing.length) add('missing', `${toBn(missing.length)}টি বই-পৃষ্ঠার ইমেজ নেই (বই পৃ. ${toBn(rangeTxt(missing))}${srcTxt(missing, 'bn')})। স্ক্যান করুন, অথবা পৃষ্ঠাটি অনুপস্থিত/ক্ষতিগ্রস্ত হলে অনুমোদিত ব্যতিক্রম নথিভুক্ত করুন।`, `${missing.length} book page(s) have no image (book p. ${rangeTxt(missing)}${srcTxt(missing, 'en')}). Scan them, or record an authorized exception if a page is unavailable or damaged.`);
    const overflow = pages.filter((p) => p.bookPage == null);
    if (overflow.length) {
      const exP = exceptions.map((e) => e.bookPage);
      const exBn = exP.length ? ` বই পৃ. ${exP.map(toBn).join(', ')} ব্যতিক্রম হিসেবে নথিভুক্ত, তাই ওই পৃষ্ঠার জন্য কোনো ইমেজ থাকার কথা নয় — সেই ইমেজটি সরান, অথবা পৃষ্ঠাটি আসলে থাকলে ব্যতিক্রম ভুল ছিল।` : ' অতিরিক্ত ইমেজ সরান।';
      const exEn = exP.length ? ` Book p. ${exP.join(', ')} is recorded as an exception, so no image should exist for it — remove that image, or the exception was wrong if the page is present.` : ' Remove the extra images.';
      add('overflow', `${toBn(overflow.length)}টি ইমেজ ব্যাচের পরিসরের (বই পৃ. ${toBn(batch.pageRange.from)}–${toBn(batch.pageRange.to)}) বাইরে।${exBn}`, `${overflow.length} image(s) fall outside the batch range (book pp. ${batch.pageRange.from}–${batch.pageRange.to}).${exEn}`);
    }
    const bySha = new Map();
    for (const p of pages) { const l = bySha.get(p.masterSha256) || []; l.push(p.seq); bySha.set(p.masterSha256, l); }
    const dups = [...bySha.values()].filter((l) => l.length > 1);
    if (dups.length) {
      const bySeq = new Map(pages.map((p) => [p.seq, p]));
      const bpOf = (seq) => { const p = bySeq.get(seq); return p ? (demoOnly ? idBook(p) : p.bookPage) : null; };
      const dBn = dups.map((l) => `ছবি ${l.map(toBn).join(' = ')}${bpOf(l[0]) != null ? ` (বই পৃ. ${toBn(bpOf(l[0]))}-এর একই ইমেজ)` : ''}`).join('; ');
      const dEn = dups.map((l) => `images ${l.join(' = ')}${bpOf(l[0]) != null ? ` (the same image of book p. ${bpOf(l[0])})` : ''}`).join('; ');
      add('duplicate', `একই ইমেজ একাধিকবার: ${dBn}। অতিরিক্ত কপিটি সরান।`, `The same image appears more than once: ${dEn}. Remove the extra copy.`);
    }
    const hasDemo = pages.some((p) => p.origin === 'demo');
    const hasUpload = pages.some((p) => p.origin === 'upload');
    if (hasDemo && hasUpload) add('mixed', 'প্রদর্শনী স্ক্যান ও আপলোড করা অন্য ইমেজ একই ব্যাচে মেশানো যাবে না।', 'Demonstration scans and other uploaded images cannot be mixed in one batch.');
    const demoIdx = pages.filter((p) => p.origin === 'demo').map(sampleIndex);
    for (let i = 1; i < demoIdx.length; i++) {
      if (demoIdx[i] <= demoIdx[i - 1]) {
        const dp = pages.filter((p) => p.origin === 'demo');
        const a = dp[i - 1]; const c = dp[i]; const ba = BOOK_FIRST_PAGE + demoIdx[i - 1]; const bc = BOOK_FIRST_PAGE + demoIdx[i];
        add('sequence', `পৃষ্ঠার ক্রম ভুল — ছবি ${toBn(a.seq)} (বই পৃ. ${toBn(ba)})-এর পরে ছবি ${toBn(c.seq)} (বই পৃ. ${toBn(bc)})। তীর দিয়ে ছবি ${toBn(c.seq)}-কে আগে নিন।`,
          `Page order is wrong — image ${c.seq} (book p. ${bc}) comes after image ${a.seq} (book p. ${ba}). Move image ${c.seq} earlier with the arrows.`);
        break;
      }
    }
    const bad = pages.filter((p) => p.origin === 'upload' && (!['jpeg', 'png'].includes(p.format) || (p.width || 0) < MIN_SIDE || (p.height || 0) < MIN_SIDE));
    if (bad.length) add('quality', `পৃষ্ঠা ${bad.map((p) => toBn(p.seq)).join(', ')}: অসমর্থিত ফরম্যাট বা কম রেজোলিউশন (ন্যূনতম ${toBn(MIN_SIDE)} পিক্সেল)।`, `Page ${bad.map((p) => p.seq).join(', ')}: unsupported format or low resolution (minimum ${MIN_SIDE} px).`);
    const pend = exceptions.filter((e) => !e.authorizedAt);
    if (pend.length) add('exception', `ব্যতিক্রম অনুমোদনের অপেক্ষায় (বই পৃ. ${pend.map((e) => toBn(e.bookPage)).join(', ')}) — সাইট কো-অর্ডিনেটরের অনুমোদন প্রয়োজন।`, `Exception awaiting authorization (book p. ${pend.map((e) => e.bookPage).join(', ')}) — the Site Coordinator must authorize it.`);
    return {
      ok: issues.length === 0, issues,
      stats: { expected: batch.expectedPages, captured: pages.length, exceptions: exceptions.length, missing, covered: pages.length - overflow.length + exceptions.filter((e) => e.authorizedAt).length },
    };
  }
  function issueText(v) { return v.issues.map((i) => (lang() === 'bn' ? i.bn : i.en)).join(' '); }

  // ------------------------------------------------------------------ text ↔ metadata consistency (dag and khatian numbers)
  const LABEL_RX = {
    dag: /দাগ\s*(?:নং|নম্বর)?\s*[:：]?\s*([০-৯0-9]+)/g,
    khatian: /খতিয়ান\s*(?:নং|নম্বর)?\s*[:：]?\s*([০-৯0-9]+)/g,
  };
  const reviewedPage = (d, pg) => (Array.isArray(d.textReview?.reviewed) ? d.textReview.reviewed.find((x) => x.page === pg)?.text ?? null : null);
  /** Pairs of reviewed text and metadata that contradict each other (same labelled number, same source page). */
  function consistency(d) {
    if (!d || !Array.isArray(d.textReview?.reviewed)) return [];
    const out = [];
    for (const p of d.metadata.parcels) {
      for (const k of ['dag', 'khatian']) {
        const f = p[k];
        if (!f || f.state !== 'value' || !f.value || !f.source?.page) continue;
        const txt = reviewedPage(d, f.source.page);
        if (!txt) continue;
        const inText = [...txt.matchAll(LABEL_RX[k])].map((m) => toAscii(m[1]));
        if (!inText.length) continue;
        const inField = (toAscii(f.value).match(/[0-9]+/g) || []);
        if (inField.some((n) => inText.includes(n))) continue;
        out.push({ path: `parcels.${p.id}.${k}`, field: k, page: f.source.page, fieldValue: f.value, textValue: inText[0] });
      }
    }
    return out;
  }
  /** Suggested metadata updates after a text edit: labelled numbers in the reviewed text that differ from the field. */
  function suggestFromText(d, reviewedPages) {
    const out = [];
    for (const p of d.metadata.parcels) {
      for (const k of ['dag', 'khatian']) {
        const f = p[k];
        if (!f || f.state !== 'value' || !f.value || !f.source?.page) continue;
        const txt = reviewedPages[f.source.page];
        const raw = d.textReview?.raw?.find((x) => x.page === f.source.page)?.text || '';
        if (!txt || txt === raw) continue;
        const now = [...txt.matchAll(LABEL_RX[k])].map((m) => toAscii(m[1]));
        const before = [...raw.matchAll(LABEL_RX[k])].map((m) => toAscii(m[1]));
        const fieldNums = toAscii(f.value).match(/[0-9]+/g) || [];
        const added = now.filter((n) => !before.includes(n));
        if (!added.length || fieldNums.some((n) => now.includes(n))) continue;
        out.push({ path: `parcels.${p.id}.${k}`, field: k, page: f.source.page, from: f.value, to: toBn(added[0]) });
      }
    }
    return out;
  }
  const GUARDED = ['maker.submit', 'checker.clear', 'approver.approve'];
  L.beforeAction = (actor, action) => {
    if (!GUARDED.includes(action.type) || !action.deedId) return;
    const d = repo.bT(action.deedId);
    const issues = consistency(d);
    if (!issues.length) return;
    const i = issues[0];
    const fieldBn = i.field === 'dag' ? 'দাগ নং' : 'খতিয়ান নং';
    const fieldEn = i.field === 'dag' ? 'dag' : 'khatian';
    throw new W.WorkflowError(
      `রিভিউ করা টেক্সট ও মেটাডেটা মিলছে না: পৃষ্ঠা ${toBn(i.page)}-এর টেক্সটে ${fieldBn} ${toBn(i.textValue)}, কিন্তু মেটাডেটায় ${i.fieldValue}। মেকারকে টেক্সট বা মেটাডেটা মিলিয়ে নিতে হবে।`,
      `Reviewed text and metadata disagree: page ${i.page} text says ${fieldEn} ${i.textValue}, but the metadata says ${toAscii(i.fieldValue)}. The Maker must reconcile the text or the metadata.`);
  };
  L.afterAction = (actor, action) => { G.lastAction = { type: action.type, at: Date.now(), role: actor.role }; };

  // ------------------------------------------------------------------ workflow actions
  function demoPage(sample) {
    const sha = L.files.publicSha[sample.url];
    ensure(sha, `ডেমো ফাইল পাওয়া যায়নি: ${sample.url}`, `Demo file missing: ${sample.url}`);
    return { masterUrl: sample.url, masterSha256: sha, derivativeUrl: null, derivativeSha256: null, enhancements: [], width: 1240, height: 1754, origin: 'demo', format: 'jpeg', sample: { key: sample.key, page: sample.page } };
  }
  // ---------------------------------------------------------------- damaged-book hold (proposed SOP; demo rules, disclosed)
  /** Bundled, illustrated condition photos of book 07 (fictional; same files as the bundle's condition gallery). */
  const CONDITION_PHOTOS = [
    { src: '/demo-assets/condition/book-07-cover.png', bn: 'প্রচ্ছদ — কোণ ক্ষয়, জলছাপ (চিত্রিত নমুনা)', en: 'Cover — worn corners, water stain (illustrated sample)' },
    { src: '/demo-assets/condition/book-07-spine.png', bn: 'বাঁধাই ও পিঠ — আলগা বাঁধাই, ফাটল (চিত্রিত নমুনা)', en: 'Binding and spine — loose binding, cracks (illustrated sample)' },
    { src: '/demo-assets/condition/book-07-edge-damage.png', bn: 'পৃষ্ঠার প্রান্ত — ভঙ্গুর, ছেঁড়া অংশ (চিত্রিত নমুনা)', en: 'Page edge — brittle, torn (illustrated sample)' },
  ];
  const photoLabel = (src) => { const ph = CONDITION_PHOTOS.find((x) => x.src === src); return ph ? tx(ph.bn, ph.en) : '—'; };
  /** Only cradle-supported methods; flatbed and sheet-fed scanning are never offered for a released register. */
  const HOLD_METHODS = { overhead: ['ওভারহেড স্ক্যানার (সমর্থিত খোলার কোণ)', 'Overhead scanner (supported opening angle)'], book_cradle: ['বুক-ক্রেডল / ভি-ক্রেডল', 'Book cradle / V-cradle'] };
  const HOLD_CONSERVATOR = 'সেলিনা পারভীন (কাল্পনিক সংরক্ষণ বিশেষজ্ঞ)';
  const holdBook = (a) => { const b = repo.QY(a.bookId || BOOK); ensure(b, 'বালাম বই পাওয়া যায়নি।', 'Register book not found.'); return b; };
  function mustHoldDecider(actor, book) {
    ensure(actor.role === 'rk', 'শুধু রেকর্ড কিপার স্থগিত বই মুক্ত, বহাল বা তাকে ফেরত দেওয়ার সিদ্ধান্ত নিতে পারেন।', 'Only the Record Keeper can release, keep or return a book on hold.');
    ensure(!actor.officeId || actor.officeId === book.officeId, 'শুধু এই অফিসের রেকর্ড কিপার সিদ্ধান্ত নিতে পারেন।', 'Only this office’s Record Keeper can decide.');
  }
  const holdOpen = (b) => !!b && (b.custody === 'on_hold' || (b.hold && b.hold.status === 'returned' && b.custody === 'assessed'));
  const ALL_ROLES = ['rk', 'sc', 'so', 'maker', 'checker', 'approver', 'dr', 'pd', 'search', 'admin'];
  function holdReview(actor, book, a, at) {
    const name = (a.conservatorName || '').trim(); const note = (a.conservatorNote || '').trim();
    if (!name || !note) return null;
    return { at, by: actor.id, conservatorName: name, note };
  }
  const ACTIONS = {
    'guided.register': { roles: ['rk'], run(actor, a) {
      const book = mustBook();
      ensure(!book.physicalRegistration, `এই বইটি ইতিমধ্যে নিবন্ধিত (আইডি ${book.physicalRegistration?.demoId || ''}) — দ্বিতীয়বার নিবন্ধন করা যাবে না।`, `This book is already registered (ID ${book.physicalRegistration?.demoId || ''}) — it cannot be registered twice.`);
      const est = Number(a.estPages);
      ensure(Number.isInteger(est) && est >= 25 && est <= 2000, 'আনুমানিক পৃষ্ঠাসংখ্যা লিখুন (২৫–২০০০)।', 'Enter the estimated page count (25–2000).');
      ensure((a.shelf || '').trim() && (a.room || '').trim(), 'কক্ষ ও তাকের অবস্থান লিখুন।', 'Enter the room and shelf location.');
      ensure(['volume', 'index', 'other'].includes(a.bookType), 'বইয়ের ধরন নির্বাচন করুন।', 'Select the book type.');
      const demoId = `LRMAP-DEMO-${book.officeId.toUpperCase()}-B${book.bookNo}-${book.yearFrom}`;
      const at = nowIso();
      const reg = { at, by: actor.id, demoId, bookType: a.bookType, room: a.room.trim(), shelf: a.shelf.trim(), estPages: est, label: a.label || 'removable', condition: 'unknown' };
      L.db.tx(() => {
        repo.Zg({ ...book, physicalRegistration: reg, room: reg.room, shelf: reg.shelf, estPages: est });
        repo.xv({ bookId: book.id, event: 'registered', actorId: actor.id, fromUser: null, toUser: null, location: `${reg.room}, ${reg.shelf}`, condition: book.condition, notes: `ভৌত বই নিবন্ধিত · ${demoId}` });
        audit(actor, 'inventory.registered', 'book', book.id, { after: demoId, comment: `${reg.room}, ${reg.shelf} · আনুমানিক ${toBn(est)} পৃষ্ঠা · অবস্থা: অজানা` });
      });
    } },
    'guided.handover': { roles: ['rk'], run(actor, a) {
      const book = mustBook();
      ensure(book.physicalRegistration, 'আগে বইটি ইনভেন্টরিতে নিবন্ধন করুন।', 'Register the book in the inventory first.');
      ensure(['inventoried', 'assessed'].includes(book.custody), 'বইটি এখন রেকর্ড রুমে নেই — হস্তান্তর প্রযোজ্য নয়।', 'The register is not in the record room — handover does not apply.');
      ensure(a.verified, 'ক্যাটালগের সাথে বইটি মিলিয়ে শনাক্তকরণ নিশ্চিত করুন।', 'Confirm the register was identified against the catalogue.');
      ensure(!a.scannedId || a.scannedId === book.physicalRegistration.demoId, 'স্ক্যান করা আইডি এই বইয়ের নিবন্ধিত আইডির সাথে মেলে না।', 'The scanned ID does not match this book’s registered ID.');
      const sc = userForRole('sc');
      const at = nowIso();
      const next = { ...book, custody: 'handed_over', handover: { authorizedAt: at, authorizedBy: actor.id, toUser: sc.id, purpose: (a.purpose || '').trim() || null, scope: { from: BOOK_FIRST_PAGE, to: 166 } } };
      L.db.tx(() => {
        repo.Zg(next);
        repo.xv({ bookId: book.id, event: 'handover', actorId: actor.id, fromUser: actor.id, toUser: sc.id, location: `${book.room}, ${book.shelf}`, condition: book.condition, notes: `ডিজিটাইজেশনের জন্য হস্তান্তর অনুমোদিত (বই পৃ. ১৪২–১৬৬)${a.purpose ? ` · ${a.purpose.trim()}` : ''}` });
        audit(actor, 'custody.handover_authorized', 'book', book.id, { before: book.custody, after: 'handed_over', comment: `→ ${sc.nameBn} (Riseup Labs)${a.scannedId ? ` · ID ${a.scannedId} (${a.idMethod === 'qr' ? 'QR, simulated' : 'typed'})` : ''}` });
        repo.me('sc', `বালাম বই নং ${book.bookNo} ডিজিটাইজেশনের জন্য আপনার কাছে হস্তান্তর অনুমোদিত — গ্রহণ ও ইনভেন্টরি করুন`, `Register ${book.bookNo} handover authorized to you — receive and inventory it`, `/w/records/${book.id}/intake`);
      });
    } },
    'guided.intake': { roles: ['sc'], run(actor, a) {
      const book = mustBook();
      ensure(book.custody === 'handed_over', 'রেকর্ড কিপারের হস্তান্তর অনুমোদন প্রয়োজন।', 'The Record Keeper must authorize the handover first.');
      ensure(['good', 'fragile', 'damaged'].includes(a.condition), 'অবস্থা নির্বাচন করুন।', 'Select the condition.');
      ensure((a.notes || '').trim(), 'অবস্থার বিবরণ লিখুন।', 'Describe the condition.');
      const readability = ['clear', 'faded', 'illegible'].includes(a.readability) ? a.readability : 'clear';
      const at = nowIso();
      // A book the Record Keeper released from hold is not held again: it is scanned with the authorized method only.
      const released = book.hold && book.hold.decision && book.hold.decision.type === 'release' ? book.hold.decision : null;
      if (a.condition === 'damaged' && !released) {
        ensure(CONDITION_PHOTOS.some((x) => x.src === a.photoRef), 'ক্ষতির একটি ছবি (রেফারেন্স) যুক্ত করুন।', 'Attach a condition photo reference.');
        const rk = userForRole('rk');
        const reason = a.notes.trim();
        const hold = { status: 'on_hold', placedAt: at, placedBy: actor.id, reason, photoRef: a.photoRef, responsibleRk: rk ? rk.id : null, conservatorRequired: true, review: null, decision: null, history: (book.hold && book.hold.history) || [] };
        L.db.tx(() => {
          repo.Zg({ ...book, condition: 'damaged', readability, conditionNotes: reason, custody: 'on_hold', hold, handover: { ...book.handover, receivedAt: at, receivedBy: actor.id } });
          repo.xv({ bookId: book.id, event: 'hold', actorId: actor.id, fromUser: null, toUser: null, location: 'গ্রহণ ডেস্ক', condition: 'damaged', notes: `${reason} · ছবি: ${photoLabel(a.photoRef)}` });
          audit(actor, 'condition.assessed', 'book', book.id, { before: book.condition, after: `damaged · readability: ${readability}`, comment: reason });
          audit(actor, 'custody.hold_placed', 'book', book.id, { before: book.custody, after: 'on_hold',
            comment: `বই স্থগিত — লাল অবস্থা; কারণ: ${reason}; ছবি: ${CONDITION_PHOTOS.find((x) => x.src === a.photoRef).bn}; সংরক্ষণ বিশেষজ্ঞের পর্যালোচনা প্রয়োজন`,
            commentEn: `Book placed on hold — red condition; reason: ${reason}; photo: ${CONDITION_PHOTOS.find((x) => x.src === a.photoRef).en}; conservator review required` });
          repo.me('rk', `বালাম বই নং ${book.bookNo} ক্ষতিগ্রস্ত — স্থগিত; সংরক্ষণ বিশেষজ্ঞের পর্যালোচনাসহ আপনার সিদ্ধান্ত প্রয়োজন`, `Register ${book.bookNo} is damaged and on hold — your decision with a conservator review is required`, '/w/stage/register-assign');
          repo.me('dr', `বালাম বই নং ${book.bookNo} ক্ষতিগ্রস্ত — বিশেষজ্ঞ মূল্যায়ন ছাড়া স্ক্যান স্থগিত`, `Register ${book.bookNo} is damaged — scanning on hold pending specialist assessment`, '/w/exceptions');
        });
        return;
      }
      const op = userById(a.operatorId);
      ensure(op && op.role === 'so', 'একজন স্ক্যানিং অপারেটর নির্বাচন করুন।', 'Select a Scanning Operator.');
      const expected = new Date(Date.now() + 2 * 86400000).toISOString();
      const existing = repo.fH(BATCH);
      const batch = {
        ...(existing || {}), id: BATCH, lotId: book.lotId, bookId: book.id, assigneeId: op.id, status: 'assigned',
        priority: a.condition === 'fragile' || released ? 'high' : 'normal', createdAt: existing?.createdAt ?? at, isPrimary: true,
        handling: released ? { method: released.method, releasedBy: released.by, releasedAt: released.at } : null,
        createdBy: actor.id, intakeAt: at, pageRange: { from: BOOK_FIRST_PAGE, to: 166 }, expectedPages: 25,
        capture: { pages: [], exceptions: [], confirmedAt: null }, qualityConfirmedAt: null, separation: null, separatedAt: null, focusDeedId: null,
      };
      const next = { ...book, condition: a.condition, readability, conditionNotes: a.notes.trim(), custody: 'checked_out', assignedTo: op.id, checkoutAt: at, expectedReturn: expected, handover: { ...book.handover, receivedAt: at, receivedBy: actor.id }, ...(released ? { hold: { ...book.hold, status: 'released_batched' } } : {}) };
      const mName = released ? HOLD_METHODS[released.method] : null;
      L.db.tx(() => {
        repo.yJ(batch);
        repo.Zg(next);
        repo.xv({ bookId: book.id, event: 'received', actorId: actor.id, fromUser: book.handover?.authorizedBy ?? null, toUser: actor.id, location: 'গ্রহণ ডেস্ক', condition: a.condition, notes: a.notes.trim() });
        repo.xv({ bookId: book.id, event: 'checkout', actorId: actor.id, fromUser: actor.id, toUser: op.id, location: 'স্ক্যানিং স্টেশন ০২', condition: a.condition, notes: `ব্যাচ ${BATCH} · বই পৃ. ১৪২–১৬৬ (বইয়ের একটি অংশ)${mName ? ` · হোল্ড থেকে মুক্ত — শুধু ${mName[0]}, ফ্ল্যাটবেড নয়` : ''}` });
        audit(actor, 'condition.assessed', 'book', book.id, { before: book.condition, after: `${a.condition} · readability: ${readability}`, comment: a.notes.trim() });
        audit(actor, 'batch.created', 'batch', BATCH, { after: 'pp. 142–166 (25)', comment: `বইয়ের একটি অংশ — প্রদর্শনী ব্যাচ${mName ? ` · অগ্রাধিকার উচ্চ; হোল্ড থেকে মুক্ত — শুধু ${mName[0]}, ফ্ল্যাটবেড নয়` : ''}` });
        audit(actor, 'batch.assigned', 'batch', BATCH, { after: op.id });
        repo.me('so', `নতুন কাজ: ব্যাচ ${BATCH} (বালাম বই নং ${book.bookNo}, বই পৃ. ১৪২–১৬৬) স্ক্যানিংয়ের জন্য বরাদ্দ`, `New task: batch ${BATCH} (register ${book.bookNo}, book pp. 142–166) assigned for scanning`, `/w/batch/${BATCH}/capture`);
      });
    } },
    'guided.capture.demo': { roles: ['so'], run(actor, a) {
      const batch = mustBatch(a.batchId);
      mustOperator(actor, batch);
      mustOpenCapture(batch);
      mustHandling(batch);
      ensure(!batch.capture.pages.some((p) => p.origin === 'upload'), 'এই ব্যাচে আপলোড করা ইমেজ আছে — প্রদর্শনী স্ক্যান মেশানো যাবে না। আগে আপলোড সরান।', 'This batch has uploaded images — demonstration scans cannot be mixed in. Remove the uploads first.');
      const have = new Map(batch.capture.pages.filter((p) => p.sample).map((p) => [`${p.sample.key}#${p.sample.page}`, p]));
      const missing = SAMPLE_ORDER.filter((s) => !have.has(`${s.key}#${s.page}`));
      ensure(missing.length, 'সব প্রদর্শনী স্ক্যান ইতিমধ্যে লোড করা আছে।', 'All demonstration scans are already loaded.');
      // Rebuild in book order: existing pages keep their derivatives; missing sample pages are (re)scanned in place.
      const ordered = SAMPLE_ORDER.map((s) => have.get(`${s.key}#${s.page}`) || demoPage(s));
      const pages = renumber(batch, ordered);
      L.db.tx(() => {
        repo.yJ({ ...batch, status: 'in_progress', capture: { ...batch.capture, pages } });
        audit(actor, 'page.captured', 'batch', batch.id, { after: `${toBn(missing.length)} পৃষ্ঠা — প্রদর্শনী স্ক্যান`, comment: 'আগে থেকে সংযুক্ত কাল্পনিক স্ক্যান ফাইল (স্ক্যানার হার্ডওয়্যার সংযোগ নয়)' });
      });
    } },
    'guided.capture.upload': { roles: ['so'], run(actor, a) {
      const batch = mustBatch(a.batchId);
      mustOperator(actor, batch);
      mustOpenCapture(batch);
      mustHandling(batch);
      ensure(!batch.capture.pages.some((p) => p.origin === 'demo'), 'এই ব্যাচে প্রদর্শনী স্ক্যান আছে — অন্য ইমেজ মেশানো যাবে না।', 'This batch holds demonstration scans — other images cannot be mixed in.');
      ensure(a.bytes && a.bytes.length > 0 && a.bytes.length < 25 * 1024 * 1024, 'ফাইলটি খালি বা খুব বড় (সর্বোচ্চ ২৫ MB)।', 'File is empty or too large (max 25 MB).');
      const format = sniff(a.bytes);
      ensure(format, `${a.name || ''}: শুধু JPEG বা PNG ইমেজ গ্রহণযোগ্য।`, `${a.name || ''}: only JPEG or PNG images are accepted.`);
      ensure(a.decoded !== false && (a.width || 0) >= MIN_SIDE && (a.height || 0) >= MIN_SIDE, `${a.name || ''}: ইমেজটি পড়া যায়নি বা রেজোলিউশন কম (ন্যূনতম ${toBn(MIN_SIDE)}×${toBn(MIN_SIDE)} পিক্সেল)।`, `${a.name || ''}: the image could not be read or is too small (minimum ${MIN_SIDE}×${MIN_SIDE} px).`);
      const seq = batch.capture.pages.length + 1;
      ensure(seq <= bookPagesFor(batch).length, 'ব্যাচের সব বই-পৃষ্ঠার ইমেজ ইতিমধ্যে আছে।', 'Every book page of the batch already has an image.');
      const sha = L.files.sha256 ? L.files.sha256(a.bytes) : null;
      const dup = sha ? batch.capture.pages.find((p) => p.masterSha256 === sha) : null;
      ensure(!dup, `ডুপ্লিকেট: এই ইমেজ ইতিমধ্যে ছবি ${dup ? toBn(dup.seq) : ''}${dup && dup.bookPage != null ? ` (বই পৃ. ${toBn(dup.bookPage)})` : ''}-এ আছে — একই পৃষ্ঠা দুবার যোগ করা হয়নি।`, `Duplicate: this image is already image ${dup ? dup.seq : ''}${dup && dup.bookPage != null ? ` (book p. ${dup.bookPage})` : ''} — the same page was not added twice.`);
      const ext = format === 'png' ? 'png' : 'jpg';
      const { url, sha256 } = L.files.storeBuffer(batch.id, 'master', `page-${String(seq).padStart(2, '0')}-${Date.now()}.${ext}`, a.bytes);
      const dup2 = batch.capture.pages.find((p) => p.masterSha256 === sha256);
      ensure(!dup2, `ডুপ্লিকেট: এই ইমেজ ইতিমধ্যে ছবি ${dup2 ? toBn(dup2.seq) : ''}${dup2 && dup2.bookPage != null ? ` (বই পৃ. ${toBn(dup2.bookPage)})` : ''}-এ আছে — একই পৃষ্ঠা দুবার যোগ করা হয়নি।`, `Duplicate: this image is already image ${dup2 ? dup2.seq : ''}${dup2 && dup2.bookPage != null ? ` (book p. ${dup2.bookPage})` : ''} — the same page was not added twice.`);
      const pages = renumber(batch, [...batch.capture.pages, { masterUrl: url, masterSha256: sha256, derivativeUrl: null, derivativeSha256: null, enhancements: [], width: a.width, height: a.height, origin: 'upload', format, fileName: a.name || null }]);
      L.db.tx(() => {
        repo.yJ({ ...batch, status: 'in_progress', capture: { ...batch.capture, pages } });
        audit(actor, 'page.uploaded', 'batch', batch.id, { after: `পৃষ্ঠা ${toBn(seq)} → বই পৃ. ${toBn(pages[seq - 1].bookPage)}`, comment: `SHA-256 ${sha256.slice(0, 12)}… · ${format.toUpperCase()} ${a.width}×${a.height} · ${a.name || ''}` });
      });
    } },
    'guided.capture.replace': { roles: ['so'], run(actor, a) {
      const batch = mustBatch(a.batchId);
      mustOperator(actor, batch);
      mustOpenCapture(batch);
      const old = batch.capture.pages.find((p) => p.seq === a.seq);
      ensure(old, 'পৃষ্ঠা পাওয়া যায়নি।', 'Page not found.');
      ensure(old.origin === 'upload', 'প্রদর্শনী স্ক্যান পুনরায় স্ক্যান করতে পৃষ্ঠাটি সরিয়ে "প্রদর্শনী স্ক্যান লোড করুন" চাপুন।', 'To rescan a demonstration page, remove it and press “Load demonstration scans”.');
      const format = sniff(a.bytes);
      ensure(format, 'শুধু JPEG বা PNG ইমেজ গ্রহণযোগ্য।', 'Only JPEG or PNG images are accepted.');
      ensure((a.width || 0) >= MIN_SIDE && (a.height || 0) >= MIN_SIDE, `ইমেজটি পড়া যায়নি বা রেজোলিউশন কম (ন্যূনতম ${toBn(MIN_SIDE)} পিক্সেল)।`, `The image could not be read or is too small (minimum ${MIN_SIDE} px).`);
      const { url, sha256 } = L.files.storeBuffer(batch.id, 'master', `page-${String(a.seq).padStart(2, '0')}-r${Date.now()}.${format === 'png' ? 'png' : 'jpg'}`, a.bytes);
      ensure(!batch.capture.pages.some((p) => p.seq !== a.seq && p.masterSha256 === sha256), 'ডুপ্লিকেট: এই ইমেজ ব্যাচে অন্য পৃষ্ঠায় আছে।', 'Duplicate: this image is already another page of the batch.');
      const pages = batch.capture.pages.map((p) => (p.seq === a.seq ? { ...p, masterUrl: url, masterSha256: sha256, derivativeUrl: null, derivativeSha256: null, enhancements: [], width: a.width, height: a.height, format, fileName: a.name || null, replaced: (p.replaced || 0) + 1 } : p));
      L.db.tx(() => {
        repo.yJ({ ...batch, capture: { ...batch.capture, pages } });
        audit(actor, 'page.rescanned', 'batch', batch.id, { field: `page ${a.seq}`, before: old.masterSha256.slice(0, 12), after: sha256.slice(0, 12), comment: 'পুনরায় স্ক্যান — আগের মাস্টার অডিটে নথিভুক্ত' });
      });
    } },
    'guided.capture.remove': { roles: ['so'], run(actor, a) {
      const batch = mustBatch(a.batchId);
      mustOperator(actor, batch);
      mustOpenCapture(batch);
      const old = batch.capture.pages.find((p) => p.seq === a.seq);
      ensure(old, 'পৃষ্ঠা পাওয়া যায়নি।', 'Page not found.');
      const pages = renumber(batch, batch.capture.pages.filter((p) => p.seq !== a.seq));
      L.db.tx(() => {
        repo.yJ({ ...batch, capture: { ...batch.capture, pages } });
        audit(actor, 'page.removed', 'batch', batch.id, { field: `page ${a.seq}`, before: old.masterSha256.slice(0, 12), comment: 'ব্যাচ থেকে ইমেজ সরানো হয়েছে' });
      });
    } },
    'guided.capture.move': { roles: ['so'], run(actor, a) {
      const batch = mustBatch(a.batchId);
      mustOperator(actor, batch);
      mustOpenCapture(batch);
      const list = [...batch.capture.pages];
      const i = list.findIndex((p) => p.seq === a.seq);
      const j = i + (a.dir < 0 ? -1 : 1);
      ensure(i >= 0 && j >= 0 && j < list.length, 'এই দিকে সরানো যায় না।', 'Cannot move in that direction.');
      [list[i], list[j]] = [list[j], list[i]];
      const pages = renumber(batch, list);
      L.db.tx(() => {
        repo.yJ({ ...batch, capture: { ...batch.capture, pages } });
        audit(actor, 'page.reordered', 'batch', batch.id, { field: `page ${a.seq}`, after: `→ ${j + 1}` });
      });
    } },
    'guided.capture.exception': { roles: ['so'], run(actor, a) {
      const batch = mustBatch(a.batchId);
      mustOperator(actor, batch);
      mustOpenCapture(batch);
      const bp = Number(a.bookPage);
      ensure(bp >= batch.pageRange.from && bp <= batch.pageRange.to, 'বই-পৃষ্ঠা ব্যাচের পরিসরের বাইরে।', 'Book page is outside the batch range.');
      ensure(['preexisting', 'damaged', 'unavailable'].includes(a.reason), 'কারণ নির্বাচন করুন।', 'Select a reason.');
      ensure((a.note || '').trim(), 'ব্যতিক্রমের বিবরণ লিখুন।', 'Describe the exception.');
      const exceptions = batch.capture.exceptions || [];
      ensure(!exceptions.some((e) => e.bookPage === bp), 'এই বই-পৃষ্ঠার ব্যতিক্রম ইতিমধ্যে নথিভুক্ত।', 'An exception is already recorded for this book page.');
      const nextEx = [...exceptions, { bookPage: bp, reason: a.reason, note: a.note.trim(), recordedBy: actor.id, recordedAt: nowIso(), authorizedBy: null, authorizedAt: null }].sort((x, y) => x.bookPage - y.bookPage);
      const pages = renumber(batch, batch.capture.pages, nextEx);
      L.db.tx(() => {
        repo.yJ({ ...batch, capture: { ...batch.capture, pages, exceptions: nextEx } });
        audit(actor, 'capture.exception_recorded', 'batch', batch.id, { field: `book p. ${bp}`, after: a.reason, comment: a.note.trim() });
        repo.me('sc', `ব্যাচ ${batch.id}: বই পৃ. ${toBn(bp)}-এর ব্যতিক্রম অনুমোদনের অপেক্ষায়`, `Batch ${batch.id}: exception for book p. ${bp} awaits your authorization`, `/w/batch/${batch.id}/capture`);
      });
    } },
    'guided.capture.authorize': { roles: ['sc'], run(actor, a) {
      const batch = mustBatch(a.batchId);
      mustOpenCapture(batch);
      const bp = Number(a.bookPage);
      const ex = (batch.capture.exceptions || []).find((e) => e.bookPage === bp);
      ensure(ex && !ex.authorizedAt, 'অনুমোদনের অপেক্ষায় এমন ব্যতিক্রম নেই।', 'No pending exception for this page.');
      const exceptions = batch.capture.exceptions.map((e) => (e.bookPage === bp ? { ...e, authorizedBy: actor.id, authorizedAt: nowIso() } : e));
      L.db.tx(() => {
        repo.yJ({ ...batch, capture: { ...batch.capture, exceptions } });
        audit(actor, 'capture.exception_authorized', 'batch', batch.id, { field: `book p. ${bp}`, after: ex.reason, comment: 'পৃষ্ঠাটি স্ক্যান করা হয়নি — অনুমোদিত ব্যতিক্রম (স্ক্যান করা হিসেবে গণ্য নয়)' });
      });
    } },
    'guided.capture.confirm': { roles: ['so'], run(actor, a) {
      const batch = mustBatch(a.batchId);
      mustOperator(actor, batch);
      mustOpenCapture(batch);
      const v = validateCapture(batch);
      ensure(v.ok, `স্ক্যান নিশ্চিত করা যাবে না — ${v.issues.map((i) => i.bn).join(' ')}`, `Capture cannot be confirmed — ${v.issues.map((i) => i.en).join(' ')}`);
      const at = nowIso();
      L.db.tx(() => {
        repo.yJ({ ...batch, capture: { ...batch.capture, confirmedAt: at, confirmedBy: actor.id, validation: { at, expected: v.stats.expected, captured: v.stats.captured, exceptions: v.stats.exceptions } } });
        audit(actor, 'capture.confirmed', 'batch', batch.id, { after: `${toBn(v.stats.captured)} ইমেজ + ${toBn(v.stats.exceptions)} ব্যতিক্রম = ${toBn(v.stats.expected)} বই-পৃষ্ঠা`, comment: 'পূর্ণ পরিসর, ডুপ্লিকেট, ক্রম ও ফরম্যাট যাচাই উত্তীর্ণ' });
      });
    } },
    'guided.enhance.save': { roles: ['so'], run(actor, a) {
      const batch = mustBatch(a.batchId);
      mustOperator(actor, batch);
      ensure(batch.capture.confirmedAt && !batch.qualityConfirmedAt, 'এই ধাপে ইমেজ এনহান্সমেন্ট প্রযোজ্য নয়।', 'Enhancement does not apply at this stage.');
      const page = batch.capture.pages.find((p) => p.seq === a.seq);
      ensure(page, 'পৃষ্ঠা পাওয়া যায়নি।', 'Page not found.');
      ensure(a.operations && a.operations.length, 'কোনো এনহান্সমেন্ট প্রয়োগ করা হয়নি।', 'No enhancement was applied.');
      const v = page.enhancements.length + 1;
      const { url, sha256 } = L.files.storeBuffer(batch.id, 'derivative', `page-${String(a.seq).padStart(2, '0')}-v${v}-${Date.now()}.jpg`, a.bytes);
      const pages = batch.capture.pages.map((p) => (p.seq === a.seq ? { ...p, derivativeUrl: url, derivativeSha256: sha256, enhancements: [...p.enhancements, a.operations.join(', ')], params: a.params || null } : p));
      L.db.tx(() => {
        repo.yJ({ ...batch, capture: { ...batch.capture, pages } });
        audit(actor, 'image.enhanced', 'batch', batch.id, { field: `page ${a.seq}`, after: a.operations.join(', '), comment: 'মূল (মাস্টার) ফাইল অপরিবর্তিত — নতুন ডেরিভেটিভ সংরক্ষিত' });
      });
    } },
    'guided.enhance.confirm': { roles: ['so'], run(actor, a) {
      const batch = mustBatch(a.batchId);
      mustOperator(actor, batch);
      ensure(batch.capture.confirmedAt, 'আগে স্ক্যান করা পৃষ্ঠা নিশ্চিত করুন।', 'Confirm the scanned pages first.');
      ensure(!batch.qualityConfirmedAt, 'ইমেজ QC ইতিমধ্যে সম্পন্ন।', 'Image QC is already complete.');
      const qc = a.qc || {};
      ensure(qc.completeness && qc.sequence && qc.clarity && qc.orientation, 'QC চেকলিস্টের সব শর্ত নিশ্চিত করুন।', 'Confirm every item on the QC checklist.');
      const book = mustBook();
      L.db.tx(() => {
        repo.yJ({ ...batch, qc, qualityConfirmedAt: nowIso(), qualityConfirmedBy: actor.id });
        audit(actor, 'imageqc.passed', 'batch', batch.id, { after: 'completeness, sequence, clarity, orientation', comment: `${toBn(batch.capture.pages.filter((p) => p.derivativeUrl).length)} পৃষ্ঠায় এনহান্সড সংস্করণ; সব মাস্টার ফাইল সংরক্ষিত` });
        repo.me('sc', `ব্যাচ ${batch.id} স্ক্যান ও QC সম্পন্ন — বালাম বই নং ${book.bookNo}-এর স্ক্যান-পরবর্তী অবস্থা যাচাই করে ফেরত পাঠান`, `Batch ${batch.id} scanned and QC-checked — check register ${book.bookNo} after scanning and send it back`, `/w/records/${book.id}/release`);
      });
    } },
    'guided.separate': { roles: ['so'], run(actor, a) {
      const batch = mustBatch(a.batchId);
      mustOperator(actor, batch);
      ensure(batch.qualityConfirmedAt, 'আগে ইমেজ QC সম্পন্ন করুন।', 'Complete image QC first.');
      ensure(!batch.separatedAt, 'বিভাজন ইতিমধ্যে সম্পন্ন।', 'Separation is already done.');
      const n = batch.capture.pages.length;
      const groups = (a.groups || []).map((g) => ({ kind: g.kind || 'deed', deedNo: String(g.deedNo || '').trim(), label: String(g.label || '').trim(), reason: g.reason || null, start: Number(g.start), end: Number(g.end) }));
      const v = validateSeparation(batch, groups);
      ensure(v.ok, `বিভাজন গ্রহণযোগ্য নয় — ${v.issues.map((i) => i.bn).join(' ')}`, `Separation is not valid — ${v.issues.map((i) => i.en).join(' ')}`);
      const book = mustBook();
      const primary = repo.bT(DEED);
      const at = nowIso();
      const deeds = groups.filter((g) => g.kind === 'deed');
      const focus = deeds.find((g) => g.deedNo === '1254') || deeds[0];
      L.db.tx(() => {
        for (const g of deeds) {
          const slice = batch.capture.pages.filter((p) => p.seq >= g.start && p.seq <= g.end);
          const pages = slice.map((p, i) => ({ seq: i + 1, masterUrl: p.masterUrl, masterSha256: p.masterSha256, derivativeUrl: p.derivativeUrl, derivativeSha256: p.derivativeSha256, enhancements: p.enhancements, missing: false, width: p.width, height: p.height, bookPage: p.bookPage, sample: p.sample || null, batchSeq: p.seq }));
          const bookPages = slice.map((p) => p.bookPage).filter((x) => x != null);
          const capture = { pages, expectedPages: pages.length, qc: { completeness: true, sequence: true, clarity: true, orientation: true }, qcPassedAt: batch.qualityConfirmedAt, segmented: { startPage: 1, endPage: pages.length } };
          const digitizedFrom = { batchId: batch.id, batchPages: { from: g.start, to: g.end }, bookPages: bookPages.length ? { from: Math.min(...bookPages), to: Math.max(...bookPages) } : null, separatedAt: at, separatedBy: actor.id };
          // Image identity decides the sample binding; a deed number alone never does.
          const set = DEMO_SETS.find((s) => pages.length === s.pages && pages.every((p, i) => p.sample && p.sample.key === s.key && p.sample.page === i + 1));
          const id = `deed-${book.officeId}-${book.yearFrom}-${g.deedNo}`;
          const existing = repo.bT(id);
          if (existing) {
            repo.S3({ ...existing, stage: 'ocr_pending', batchId: batch.id, bookId: book.id, pageCount: pages.length, capture, digitizedFrom, catalogueEntry: true, assetKey: set ? set.key : 'upload', updatedAt: at });
            audit(actor, 'deed.segmented', 'deed', id, { recordId: existing.recordId, after: `ব্যাচ-পৃ. ${toBn(g.start)}–${toBn(g.end)} · বই পৃ. ${digitizedFrom.bookPages ? `${toBn(digitizedFrom.bookPages.from)}–${toBn(digitizedFrom.bookPages.to)}` : '—'}`, comment: 'বিদ্যমান ক্যাটালগ রেকর্ড সক্রিয় — ডিজিটাল দলিল খসড়া তৈরি' });
          } else {
            const recordId = primary.recordId.replace(/-\d+$/, `-${g.deedNo.padStart(6, '0')}`);
            insertDeed({
              ...primary, id, recordId, deedNo: g.deedNo, year: book.yearFrom, stage: 'ocr_pending', batchId: batch.id, bookId: book.id,
              deedType: 'নির্ধারিত হয়নি', condition: book.condition || 'good', pageCount: pages.length, assetKey: set ? set.key : 'upload',
              isPrimary: false, metadata: L.metadata.fs(), capture, ocr: null, ocrQuality: null, reviews: {}, reviewHistory: [], reworkCount: 0, reviewCycle: 0,
              makerId: null, checkerId: null, approverId: null, publishedAt: null, approval: null, returnNote: null, version: 1, digitizedFrom, catalogueEntry: false,
              textReview: null, ocrPreview: null, manualTranscription: false, updatedAt: at,
            });
            audit(actor, 'deed.created', 'deed', id, { recordId, after: `ব্যাচ-পৃ. ${toBn(g.start)}–${toBn(g.end)}`, comment: 'বিভাজন থেকে নতুন ডিজিটাল দলিল খসড়া (ক্যাটালগে আগে ছিল না)' });
          }
        }
        const supporting = groups.filter((g) => g.kind === 'supporting');
        const pageExceptions = groups.filter((g) => g.kind === 'exception');
        repo.yJ({ ...batch, status: 'completed', separation: groups, supporting, pageExceptions, separatedAt: at, focusDeedId: focus ? `deed-${book.officeId}-${book.yearFrom}-${focus.deedNo}` : null });
        audit(actor, 'batch.separated', 'batch', batch.id, { after: groups.map((g) => `${g.kind === 'deed' ? g.deedNo : g.kind}: ${g.start}–${g.end}`).join(' · '), comment: `${toBn(n)} পৃষ্ঠার প্রতিটি একটি দলিল, সহায়ক নথি বা ব্যতিক্রমে` });
      });
    } },
    'guided.release': { roles: ['sc'], run(actor, a) {
      const book = mustBook();
      const batch = mustBatch(BATCH);
      ensure(book.custody === 'checked_out', 'বইটি এখন স্ক্যানিং দলের হেফাজতে নেই।', 'The register is not with the scanning team.');
      ensure(batch.capture.confirmedAt, 'ব্যাচের সব পৃষ্ঠা স্ক্যান ও যাচাই হয়নি — বই ফেরত দেওয়া যাবে না।', 'Not every page of the batch is scanned and checked — the book cannot go back yet.');
      ensure(batch.qualityConfirmedAt, 'ইমেজ QC সম্পন্ন হয়নি — বই ফেরত দেওয়া যাবে না।', 'Image QC is not complete — the book cannot go back yet.');
      ensure(!(batch.capture.exceptions || []).some((e) => !e.authorizedAt), 'অনুপস্থিত/ক্ষতিগ্রস্ত পৃষ্ঠার ব্যতিক্রম অনুমোদিত হয়নি।', 'Missing or damaged page exceptions are not authorized.');
      ensure(a.pagesChecked, 'ভৌত বইয়ে ব্যাচের পৃষ্ঠাগুলো মিলিয়ে দেখা নিশ্চিত করুন।', 'Confirm the batch pages were checked in the physical book.');
      ensure(['good', 'fragile', 'damaged'].includes(a.condition), 'স্ক্যান-পরবর্তী অবস্থা নির্বাচন করুন।', 'Select the post-scan condition.');
      const at = nowIso();
      const rk = userForRole('rk');
      L.db.tx(() => {
        repo.Zg({ ...book, custody: 'scan_complete', postScanCondition: a.condition, postScanNotes: (a.notes || '').trim() || null, handover: { ...book.handover, releasedAt: at, releasedBy: actor.id } });
        repo.xv({ bookId: book.id, event: 'released', actorId: actor.id, fromUser: batch.assigneeId, toUser: actor.id, location: 'স্ক্যানিং স্টেশন ০২', condition: a.condition, notes: `ব্যাচ ${batch.id}: ${toBn(batch.capture.pages.length)} ইমেজ + ${toBn((batch.capture.exceptions || []).length)} ব্যতিক্রম; QC সম্পন্ন। রেকর্ড কিপারের কাছে ফেরতের জন্য প্রস্তুত${(a.notes || '').trim() ? ` · ${a.notes.trim()}` : ''}` });
        audit(actor, 'custody.release_for_return', 'book', book.id, { before: 'checked_out', after: 'scan_complete', comment: `স্ক্যান-পরবর্তী অবস্থা: ${a.condition}` });
        repo.me('rk', `বালাম বই নং ${book.bookNo} (ব্যাচ ${batch.id}) ফেরত আসছে — গ্রহণ স্বীকার করুন`, `Register ${book.bookNo} (batch ${batch.id}) is coming back — acknowledge the return`, `/w/records/${book.id}/return`);
      });
      void rk;
    } },
    'guided.return': { roles: ['rk'], run(actor, a) {
      const book = mustBook();
      ensure(book.custody === 'scan_complete' && book.handover?.releasedAt, 'সাইট কো-অর্ডিনেটর স্ক্যান-পরবর্তী যাচাই করে বই ফেরত পাঠাননি।', 'The Site Coordinator has not checked and sent the book back yet.');
      ensure(a.complete && a.shelf, 'পৃষ্ঠা মিলিয়ে দেখা ও মূল তাকে রাখা নিশ্চিত করুন।', 'Confirm the pages were checked and the book is back on its shelf.');
      ensure(['good', 'fragile', 'damaged'].includes(a.returnCondition), 'ফেরতকালীন অবস্থা নির্বাচন করুন।', 'Select the condition on return.');
      const batch = repo.fH(BATCH);
      const at = nowIso();
      const captured = batch ? batch.capture.pages.filter((p) => p.bookPage != null).length : 0;
      const prog = book.digitization || { batches: [] };
      const next = {
        ...book, custody: 'returned', returnedAt: at, returnCondition: a.returnCondition, assignedTo: null,
        handover: { ...book.handover, returnedAt: at, returnAckBy: actor.id },
        digitization: { estPages: book.estPages, pagesCaptured: captured, pagesDigitized: captured, exceptions: (batch?.capture?.exceptions || []).length, batches: [...prog.batches.filter((b) => b.id !== BATCH), { id: BATCH, from: BOOK_FIRST_PAGE, to: 166, returnedAt: at }], complete: false },
      };
      const rank = { good: 0, fragile: 1, damaged: 2 };
      L.db.tx(() => {
        repo.Zg(next);
        repo.xv({ bookId: book.id, event: 'returned', actorId: actor.id, fromUser: book.handover?.releasedBy || userForRole('sc').id, toUser: actor.id, location: `${book.room}, ${book.shelf}`, condition: a.returnCondition, notes: `ব্যাচ ${BATCH} (বই পৃ. ১৪২–১৬৬) স্ক্যান ও QC সম্পন্ন; বইয়ের বাকি অংশ ডিজিটাইজ হয়নি — ${toBn(captured)}/${toBn(book.estPages)} পৃষ্ঠা${(a.notes || '').trim() ? ` · ${a.notes.trim()}` : ''}` });
        audit(actor, 'custody.returned', 'book', book.id, { before: 'scan_complete', after: 'returned', comment: `একটি ব্যাচ ফেরত স্বীকৃত · ${toBn(captured)}/${toBn(book.estPages)} পৃষ্ঠা স্ক্যান করা; পুরো বই ডিজিটাইজড নয়` });
        if (rank[a.returnCondition] > rank[book.postScanCondition || book.condition || 'good']) {
          repo.me('dr', `বালাম বই নং ${book.bookNo}-এর ফেরতকালীন অবস্থা খারাপ হয়েছে — ঘটনা পর্যালোচনা করুন`, `Register ${book.bookNo} returned in worse condition — review the incident`, `/w/records/${book.id}/return`);
        }
        repo.me('pd', `বালাম বই নং ${book.bookNo} (ব্যাচ ${BATCH}) রেকর্ড রুমে ফেরত — OCR ও যাচাই চলমান`, `Register ${book.bookNo} (batch ${BATCH}) back in the record room — OCR and verification continue`, '/w/dashboard');
      });
    } },
    // Damaged-book hold decisions: the Record Keeper of the book's office decides after a conservator review (proposed SOP).
    'guided.hold.release': { roles: ALL_ROLES, run(actor, a) {
      const book = holdBook(a);
      mustHoldDecider(actor, book);
      ensure(holdOpen(book), 'বইটি স্থগিত অবস্থায় নেই — মুক্ত করার কিছু নেই।', 'The book is not on hold — there is nothing to release.');
      const reason = (a.reason || '').trim();
      ensure(reason.length >= 10, 'সিদ্ধান্তের কারণ লিখুন (অন্তত ১০ অক্ষর)।', 'Write the reason for the decision (at least 10 characters).');
      ensure((a.conservatorName || '').trim() && (a.conservatorNote || '').trim(), 'সংরক্ষণ বিশেষজ্ঞের নাম ও পর্যালোচনা লিখুন।', 'Enter the conservator’s name and review note.');
      ensure(a.stabilized === true && (a.stabilizationNote || '').trim(), 'স্থিতিশীলকরণ সম্পন্ন নিশ্চিত করুন ও কী করা হয়েছে লিখুন।', 'Confirm stabilization is done and describe what was done.');
      ensure(CONDITION_PHOTOS.some((x) => x.src === a.evidenceRef), 'স্থিতিশীলকরণের পরের অবস্থার ছবি (প্রমাণ) নির্বাচন করুন।', 'Select the condition evidence photo after stabilization.');
      ensure(Object.prototype.hasOwnProperty.call(HOLD_METHODS, a.method), 'অনুমোদিত স্ক্যান পদ্ধতি নির্বাচন করুন — শুধু ওভারহেড বা বুক-ক্রেডল; ফ্ল্যাটবেড/শিট-ফিড নিষিদ্ধ।', 'Select the allowed scanning method — overhead or book cradle only; flatbed and sheet-fed are not permitted.');
      const at = nowIso();
      const review = holdReview(actor, book, a, at);
      const decision = { type: 'release', at, by: actor.id, reason, stabilization: a.stabilizationNote.trim(), evidenceRef: a.evidenceRef, method: a.method };
      const prev = book.hold || {};
      const hold = { ...prev, status: 'released', review, decision, history: [...(prev.history || []), { ...decision }] };
      const sc = userForRole('sc');
      const m = HOLD_METHODS[a.method];
      L.db.tx(() => {
        repo.Zg({ ...book, custody: 'handed_over', hold, handover: { ...book.handover, outcome: null } });
        repo.xv({ bookId: book.id, event: 'hold_reviewed', actorId: actor.id, fromUser: null, toUser: null, location: 'সংরক্ষণ কক্ষ', condition: book.condition, notes: `${review.conservatorName}: ${review.note}` });
        repo.xv({ bookId: book.id, event: 'hold_released', actorId: actor.id, fromUser: actor.id, toUser: sc ? sc.id : null, location: 'সংরক্ষণ কক্ষ', condition: book.condition, notes: `স্থিতিশীলকরণ: ${decision.stabilization} · পদ্ধতি: ${m[0]}, ফ্ল্যাটবেড নয়` });
        audit(actor, 'custody.hold_reviewed', 'book', book.id, { comment: `সংরক্ষণ বিশেষজ্ঞের পর্যালোচনা লিপিবদ্ধ — ${review.conservatorName}: ${review.note}`, commentEn: `Conservator review recorded — ${review.conservatorName}: ${review.note}` });
        audit(actor, 'custody.hold_released', 'book', book.id, { before: book.custody, after: 'handed_over',
          comment: `স্থিতিশীলকরণের পর স্ক্যানের জন্য মুক্ত — পদ্ধতি: ${m[0]}, ফ্ল্যাটবেড নয়; কারণ: ${reason}; প্রমাণ: ${CONDITION_PHOTOS.find((x) => x.src === a.evidenceRef).bn}`,
          commentEn: `Released for scanning after stabilization — method: ${m[1]}, no flatbed; reason: ${reason}` });
        repo.me('sc', `বালাম বই নং ${book.bookNo} হোল্ড থেকে মুক্ত — ${m[0]} পদ্ধতিতে ব্যাচ তৈরি করুন`, `Register ${book.bookNo} released from hold — create the batch for ${m[1]} scanning`, '/w/stage/register-assign');
      });
    } },
    'guided.hold.keep': { roles: ALL_ROLES, run(actor, a) {
      const book = holdBook(a);
      mustHoldDecider(actor, book);
      ensure(book.custody === 'on_hold', 'বইটি স্থগিত অবস্থায় নেই।', 'The book is not on hold.');
      const reason = (a.reason || '').trim();
      ensure(reason.length >= 10, 'সিদ্ধান্তের কারণ লিখুন (অন্তত ১০ অক্ষর)।', 'Write the reason for the decision (at least 10 characters).');
      const today = new Date().toISOString().slice(0, 10);
      ensure(/^\d{4}-\d{2}-\d{2}$/.test(a.reviewBy || '') && a.reviewBy >= today, 'পরবর্তী পর্যালোচনার তারিখ দিন (আজ বা পরে)।', 'Enter the next review date (today or later).');
      const at = nowIso();
      const review = holdReview(actor, book, a, at) || (book.hold && book.hold.review) || null;
      const entry = { type: 'keep', at, by: actor.id, reason, reviewBy: a.reviewBy };
      const prev = book.hold || {};
      L.db.tx(() => {
        repo.Zg({ ...book, hold: { ...prev, status: 'on_hold', review, decision: null, nextReview: a.reviewBy, history: [...(prev.history || []), entry] } });
        if (review && review !== prev.review) audit(actor, 'custody.hold_reviewed', 'book', book.id, { comment: `সংরক্ষণ বিশেষজ্ঞের পর্যালোচনা লিপিবদ্ধ — ${review.conservatorName}: ${review.note}`, commentEn: `Conservator review recorded — ${review.conservatorName}: ${review.note}` });
        repo.xv({ bookId: book.id, event: 'hold_kept', actorId: actor.id, fromUser: null, toUser: null, location: 'সংরক্ষণ কক্ষ', condition: book.condition, notes: `${reason} · পরবর্তী পর্যালোচনা ${toBn(a.reviewBy)}` });
        audit(actor, 'custody.hold_kept', 'book', book.id, { after: 'on_hold', comment: `স্থগিত বহাল — কারণ: ${reason}; পরবর্তী পর্যালোচনা: ${toBn(a.reviewBy)}`, commentEn: `Hold kept — reason: ${reason}; next review: ${a.reviewBy}` });
        repo.me('dr', `বালাম বই নং ${book.bookNo}: স্থগিত বহাল — পরবর্তী পর্যালোচনা ${toBn(a.reviewBy)}`, `Register ${book.bookNo}: hold kept — next review ${a.reviewBy}`, '/w/exceptions');
      });
    } },
    'guided.hold.return': { roles: ALL_ROLES, run(actor, a) {
      const book = holdBook(a);
      mustHoldDecider(actor, book);
      ensure(book.custody === 'on_hold', 'বইটি স্থগিত অবস্থায় নেই।', 'The book is not on hold.');
      const reason = (a.reason || '').trim();
      ensure(reason.length >= 10, 'সিদ্ধান্তের কারণ লিখুন (অন্তত ১০ অক্ষর)।', 'Write the reason for the decision (at least 10 characters).');
      const at = nowIso();
      const review = holdReview(actor, book, a, at) || (book.hold && book.hold.review) || null;
      const decision = { type: 'return_shelf', at, by: actor.id, reason };
      const prev = book.hold || {};
      L.db.tx(() => {
        repo.Zg({ ...book, custody: 'assessed', assignedTo: null, hold: { ...prev, status: 'returned', review, decision, history: [...(prev.history || []), { ...decision }] }, handover: { ...book.handover, returnedAt: at, returnAckBy: actor.id, outcome: 'not_scanned' } });
        if (review && review !== prev.review) audit(actor, 'custody.hold_reviewed', 'book', book.id, { comment: `সংরক্ষণ বিশেষজ্ঞের পর্যালোচনা লিপিবদ্ধ — ${review.conservatorName}: ${review.note}`, commentEn: `Conservator review recorded — ${review.conservatorName}: ${review.note}` });
        repo.xv({ bookId: book.id, event: 'returned_unscanned', actorId: actor.id, fromUser: book.handover?.receivedBy ?? null, toUser: actor.id, location: `${book.room}, ${book.shelf}`, condition: book.condition, notes: `স্ক্যান ছাড়া মূল তাকে ফেরত — ${reason}` });
        audit(actor, 'custody.returned_unscanned', 'book', book.id, { before: 'on_hold', after: 'assessed', comment: `স্ক্যান ছাড়া মূল তাকে ফেরত — কারণ: ${reason}`, commentEn: `Returned to the original shelf without scanning — reason: ${reason}` });
        repo.me('dr', `বালাম বই নং ${book.bookNo}: স্ক্যান ছাড়া তাকে ফেরত`, `Register ${book.bookNo}: returned to the shelf without scanning`, '/w/exceptions');
      });
    } },
    'guided.ocr.run': { roles: ['so', 'maker'], run(actor, a) {
      const d = repo.bT(a.deedId);
      ensure(d, 'দলিল পাওয়া যায়নি।', 'Deed not found.');
      ensure(d.stage === 'ocr_pending', 'রেকর্ডটি OCR ধাপে নেই।', 'The record is not at the OCR stage.');
      const bind = L.fixtures.sampleBinding(d);
      ensure(bind.primary1254, 'এই ইমেজগুলোর জন্য অফলাইন OCR ফলাফল নেই (ইমেজের চেকসাম কোনো অনুমোদিত নমুনার সাথে মেলেনি)। ম্যানুয়াল ট্রান্সক্রিপশন ব্যবহার করুন।', 'No offline OCR result exists for these images (their checksums match no approved sample). Use manual transcription.');
      L.db.tx(() => {
        repo.S3({ ...d, ocrPreview: { at: nowIso(), by: actor.id, mode: 'SIMULATED' }, manualTranscription: false, updatedAt: nowIso() });
        audit(actor, 'ocr.recognition_run', 'deed', d.id, { recordId: d.recordId, after: 'SIMULATED', comment: 'সব পৃষ্ঠার SHA-256 নমুনা ম্যানিফেস্টের সাথে মিলেছে — সিমুলেটেড OCR ফিক্সচার (প্রকৃত ইঞ্জিন নয়)' });
      });
    } },
    'guided.ocr.manual': { roles: ['so', 'maker'], run(actor, a) {
      const d0 = repo.bT(a.deedId);
      ensure(d0, 'দলিল পাওয়া যায়নি।', 'Deed not found.');
      ensure(d0.stage === 'ocr_pending', 'রেকর্ডটি OCR ধাপে নেই।', 'The record is not at the OCR stage.');
      repo.S3({ ...d0, manualTranscription: true, ocrPreview: null });
      W.runOcr(actor, { deedId: d0.id });
      const d = repo.bT(d0.id);
      const pages = d.capture.pages.filter((p) => !p.missing).map((p, i) => ({ page: i + 1, text: '' }));
      L.db.tx(() => {
        repo.S3({ ...d, textReview: { source: 'MANUAL', raw: pages, sentAt: nowIso(), sentBy: actor.id, draft: {}, reviewed: null, reviewedAt: null, revisions: [] } });
        audit(actor, 'ocr.manual_transcription', 'deed', d.id, { recordId: d.recordId, after: 'MANUAL', comment: `${toBn(pages.length)} পৃষ্ঠা — অফলাইন OCR প্রযোজ্য নয়; মেকার স্ক্যান দেখে টেক্সট লিখবেন` });
        repo.me('maker', `দলিল ${toBn(d.deedNo)}/${toBn(d.year)} — ম্যানুয়াল ট্রান্সক্রিপশন প্রয়োজন`, `Deed ${d.deedNo}/${d.year} — manual transcription needed`, `/w/text/${d.id}`);
      });
    } },
    'guided.ocr.send': { roles: ['so', 'maker'], run(actor, a) {
      const d0 = repo.bT(a.deedId);
      ensure(d0 && d0.ocrPreview, 'আগে টেক্সট শনাক্তকরণ চালান।', 'Run text recognition first.');
      W.runOcr(actor, { deedId: d0.id });
      const d = repo.bT(d0.id);
      ensure(d.ocr && d.ocr.mode === 'SIMULATED', 'OCR ফলাফল এই ইমেজের সাথে মেলেনি।', 'The OCR result does not belong to these images.');
      const raw = d.ocr.pages.map((p) => ({ page: p.page, text: p.text }));
      L.db.tx(() => {
        repo.S3({ ...d, textReview: { source: 'SIMULATED', raw, sentAt: nowIso(), sentBy: actor.id, draft: {}, reviewed: null, reviewedAt: null, revisions: [] } });
        audit(actor, 'ocr.text_sent', 'deed', d.id, { recordId: d.recordId, after: `${toBn(raw.length)} পৃষ্ঠার টেক্সট`, comment: 'মেকারের টেক্সট রিভিউয়ের জন্য' });
        repo.me('maker', `দলিল ${toBn(d.deedNo)}/${toBn(d.year)}-এর OCR টেক্সট রিভিউয়ের জন্য প্রস্তুত`, `Deed ${d.deedNo}/${d.year} — OCR text ready for review`, `/w/text/${d.id}`);
      });
    } },
    'guided.text.save': { roles: ['maker'], run(actor, a) {
      const d = repo.bT(a.deedId);
      ensure(d && d.textReview && !d.textReview.reviewedAt, 'টেক্সট রিভিউ এই ধাপে প্রযোজ্য নয়।', 'Text review does not apply at this stage.');
      repo.S3({ ...d, textReview: { ...d.textReview, draft: { ...(d.textReview.draft || {}), [a.page]: String(a.text) } }, updatedAt: nowIso() });
    } },
    'guided.text.confirm': { roles: ['maker'], run(actor, a) {
      const d = repo.bT(a.deedId);
      ensure(d && d.textReview && !d.textReview.reviewedAt, 'টেক্সট রিভিউ এই ধাপে প্রযোজ্য নয়।', 'Text review does not apply at this stage.');
      ensure(['maker_draft'].includes(d.stage), 'রেকর্ডটি মেকারের খসড়া ধাপে নেই।', 'The record is not at the maker draft stage.');
      const tr = d.textReview;
      const reviewed = tr.raw.map((p) => ({ page: p.page, text: a.pages && a.pages[p.page] != null ? String(a.pages[p.page]) : (tr.draft?.[p.page] ?? p.text) }));
      if (tr.source === 'MANUAL') {
        const empty = reviewed.filter((p) => !p.text.trim()).map((p) => p.page);
        ensure(!empty.length, `ম্যানুয়াল ট্রান্সক্রিপশন অসম্পূর্ণ — পৃষ্ঠা ${empty.map(toBn).join(', ')} খালি। অপাঠ্য অংশে [অস্পষ্ট] লিখুন।`, `Manual transcription is incomplete — page ${empty.join(', ')} is empty. Write [illegible] for unreadable parts.`);
      }
      const at = nowIso();
      const changed = reviewed.filter((p, i) => p.text !== tr.raw[i].text).map((p) => p.page);
      const revisions = [...(tr.revisions || []), ...changed.map((pg) => ({ at, by: actor.id, page: pg, before: tr.raw.find((x) => x.page === pg).text, after: reviewed.find((x) => x.page === pg).text, reason: tr.source === 'MANUAL' ? 'manual transcription' : 'text review' }))];
      L.db.tx(() => {
        repo.S3({ ...d, textReview: { ...tr, reviewed, reviewedAt: at, reviewedBy: actor.id, changedPages: changed, revisions }, makerId: actor.id, updatedAt: at });
        audit(actor, 'text.reviewed', 'deed', d.id, { recordId: d.recordId, after: `${toBn(reviewed.length)} পৃষ্ঠা রিভিউ করা`, comment: changed.length ? `সংশোধিত পৃষ্ঠা: ${changed.map(toBn).join(', ')} · কাঁচা OCR টেক্সট অপরিবর্তিত` : 'কোনো পরিবর্তন নেই · কাঁচা OCR টেক্সট অপরিবর্তিত' });
      });
    } },
    'guided.text.sync': { roles: ['maker'], run(actor, a) {
      const d = repo.bT(a.deedId);
      ensure(d && Array.isArray(d.textReview?.reviewed), 'রিভিউ করা টেক্সট নেই।', 'There is no reviewed text.');
      ensure(['maker_draft', 'rework'].includes(d.stage), 'এই ধাপে টেক্সট পরিবর্তন করা যায় না।', 'The text cannot be changed at this stage.');
      const issue = consistency(d).find((i) => i.path === a.path);
      ensure(issue, 'এই ঘরের জন্য কোনো অমিল নেই।', 'There is no mismatch for this field.');
      const before = reviewedPage(d, issue.page);
      const label = issue.field === 'dag' ? LABEL_RX.dag : LABEL_RX.khatian;
      const want = toBn(toAscii(issue.fieldValue).match(/[0-9]+/)[0]);
      let replaced = false;
      const after = before.replace(label, (m, n) => { if (replaced || toAscii(n) !== issue.textValue) return m; replaced = true; return m.replace(n, want); });
      ensure(replaced, 'টেক্সটে সংখ্যাটি খুঁজে পাওয়া যায়নি।', 'The number was not found in the text.');
      const at = nowIso();
      const reviewed = d.textReview.reviewed.map((p) => (p.page === issue.page ? { ...p, text: after } : p));
      const revisions = [...(d.textReview.revisions || []), { at, by: actor.id, page: issue.page, before, after, reason: `metadata ${issue.path} = ${issue.fieldValue}` }];
      L.db.tx(() => {
        repo.S3({ ...d, textReview: { ...d.textReview, reviewed, revisions, changedPages: [...new Set([...(d.textReview.changedPages || []), issue.page])] }, updatedAt: at });
        audit(actor, 'text.revised', 'deed', d.id, { recordId: d.recordId, field: `page ${issue.page}`, before: toBn(issue.textValue), after: want, comment: 'মেকারের সম্মতিতে রিভিউ করা টেক্সট মেটাডেটার সাথে মেলানো হয়েছে (কাঁচা OCR টেক্সট অপরিবর্তিত)' });
      });
    } },
  };
  /** Every page of the batch must belong to exactly one deed, supporting record or recorded exception. */
  function validateSeparation(batch, groups) {
    const n = batch.capture.pages.length;
    const issues = [];
    const add = (code, bn, en) => issues.push({ code, bn, en });
    if (!groups.length) add('empty', 'অন্তত একটি দলিল নির্ধারণ করুন।', 'Define at least one deed.');
    const owner = new Array(n + 1).fill(-1);
    const overlaps = new Set();
    groups.forEach((g, gi) => {
      const name = g.kind === 'deed' ? (lang() === 'bn' ? `দলিল ${toBn(g.deedNo || '?')}` : `Deed ${g.deedNo || '?'}`) : g.kind === 'supporting' ? (lang() === 'bn' ? 'সহায়ক নথি' : 'Supporting record') : (lang() === 'bn' ? 'ব্যতিক্রম' : 'Exception');
      if (!(Number.isInteger(g.start) && Number.isInteger(g.end) && g.start >= 1 && g.end >= g.start && g.end <= n)) { add('bounds', `${name}: পৃষ্ঠা পরিসর ভুল (১–${toBn(n)} এর মধ্যে, শুরু ≤ শেষ)।`, `${name}: invalid page range (within 1–${n}, start ≤ end).`); return; }
      for (let p = g.start; p <= g.end; p++) { if (owner[p] >= 0) overlaps.add(p); else owner[p] = gi; }
      if (g.kind === 'deed' && !/^\d{1,6}$/.test(g.deedNo)) add('deedno', `${name}: দলিল নম্বর সঠিক নয়।`, `${name}: invalid deed number.`);
      if (g.kind === 'supporting' && !g.label) add('label', 'সহায়ক নথির বিবরণ লিখুন (যেমন: নকশা, হলফনামা)।', 'Describe the supporting record (e.g. sketch map, affidavit).');
      if (g.kind === 'exception' && !g.reason) add('reason', 'ব্যতিক্রমের কারণ নির্বাচন করুন।', 'Select the exception reason.');
    });
    if (overlaps.size) add('overlap', `পৃষ্ঠা ${toBn(rangeTxt([...overlaps].sort((a, b) => a - b)))} একাধিক অংশে পড়েছে।`, `Page ${rangeTxt([...overlaps].sort((a, b) => a - b))} is in more than one group.`);
    const unassigned = [];
    for (let p = 1; p <= n; p++) if (owner[p] < 0) unassigned.push(p);
    if (unassigned.length) add('unassigned', `পৃষ্ঠা ${toBn(rangeTxt(unassigned))} কোনো দলিল, সহায়ক নথি বা ব্যতিক্রমে নেই।`, `Page ${rangeTxt(unassigned)} is not in any deed, supporting record or exception.`);
    const deeds = groups.filter((g) => g.kind === 'deed');
    const nos = deeds.map((g) => g.deedNo);
    const dupNos = nos.filter((x, i) => x && nos.indexOf(x) !== i);
    if (dupNos.length) add('duplicate', `একই দলিল নম্বর একাধিকবার: ${[...new Set(dupNos)].map(toBn).join(', ')}।`, `Duplicate deed number: ${[...new Set(dupNos)].join(', ')}.`);
    if (!deeds.length && groups.length) add('nodeed', 'অন্তত একটি দলিল থাকতে হবে।', 'At least one deed is required.');
    const book = repo.QY(BOOK);
    for (const g of deeds) {
      const ex = book ? repo.bT(`deed-${book.officeId}-${book.yearFrom}-${g.deedNo}`) : null;
      if (ex && ex.stage !== 'not_captured') add('exists', `দলিল ${toBn(g.deedNo)} ইতিমধ্যে ডিজিটাইজেশনে আছে — একই দলিলের দ্বিতীয় রেকর্ড তৈরি করা যাবে না।`, `Deed ${g.deedNo} is already being digitized — a second record for the same deed cannot be created.`);
    }
    return { ok: issues.length === 0, issues, unassigned, overlaps: [...overlaps] };
  }
  const ACTION_STEP = { 'guided.register': 'register', 'guided.handover': 'handover', 'guided.intake': 'intake', 'guided.capture.confirm': 'capture', 'guided.enhance.confirm': 'enhance', 'guided.separate': 'separate', 'guided.release': 'release', 'guided.return': 'return', 'guided.ocr.send': 'ocr', 'guided.ocr.manual': 'ocr', 'guided.text.confirm': 'text' };
  for (const [type, def] of Object.entries(ACTIONS)) {
    L.ACTION_ROLES[type] = def.roles;
    L.actions[type] = (actor, a) => def.run(actor, a);
  }

  // ------------------------------------------------------------------ small shared UI pieces
  function useRun() {
    const toast = L.ui.useToast();
    const [busy, setBusy] = R.useState(null);
    const run = R.useCallback(async (action, okMsg) => {
      setBusy(action.type);
      try {
        const res = await L.act.performAction(action);
        if (!res.ok) { toast('error', lang() === 'bn' ? term(res.error.bn) : res.error.en); return false; }
        const stepId = ACTION_STEP[action.type];
        // Guided mode: a step-completing action is announced once, by the hand-over receipt — no second toast.
        if (okMsg && !(stepId && repo.t0().active)) toast('success', okMsg);
        // Role mode: never act as the next role — show who receives the work and return to the own queue.
        if (stepId && !repo.t0().active) {
          const st = STEPS.find((s) => s.id === stepId);
          const me = await L.session.getCurrentUser();
          if (st && st.next && me && st.next !== me.role) toast('success', tx(`হস্তান্তর: ${roleName(st.next)}-এর কাজের সারিতে পাঠানো হয়েছে`, `Handed over: sent to the ${roleName(st.next)}'s work queue`));
        }
        return true;
      } finally { setBusy(null); }
    }, [toast]);
    return { run, busy };
  }
  function Btn({ kind, size, icon, children, className, ...rest }) {
    return h('button', { type: 'button', className: cx('g-btn', kind && `g-btn-${kind}`, size && `g-btn-${size}`, className), ...rest }, icon ? h(Icon, { name: icon, size: size === 'lg' ? 20 : 17 }) : null, children);
  }
  function Chip({ tone, children, ...rest }) { return h('span', { className: cx('g-chip', tone && `g-chip-${tone}`), ...rest }, children); }
  function Panel({ title, icon, right, children, bodyClass, ...rest }) {
    return h('section', { className: 'g-panel', ...rest },
      title ? h('div', { className: 'g-panel-h' }, icon ? h(Icon, { name: icon, className: 'g-muted' }) : null, h('h3', null, title), h('span', { className: 'g-sp' }), right || null) : null,
      h('div', { className: bodyClass === undefined ? 'g-panel-b' : bodyClass }, children));
  }
  function Note({ tone, icon = 'info', children, ...rest }) {
    return h('div', { className: cx('g-note', tone && `g-note-${tone}`), ...rest }, h(Icon, { name: icon, size: 17, className: 'shrink-0' }), h('div', null, children));
  }
  /** Rendering context of a six-stage workspace: shared task pieces draw as compact cards inside it. */
  const StageCtx = R.createContext(null);
  /** Task header. Stand-alone: title and ONE context line. Inside a stage: a compact card title (role and record live in the stage header). */
  function TaskHead({ step, title, desc, right, received, output, nextRole, actorRole, testId }) {
    const ctx = R.useContext(StageCtx);
    const st = STEPS.find((s) => s.id === step);
    const [open, setOpen] = R.useState(false);
    const role = actorRole || (st ? st.role : null);
    const u = role ? userForRole(role) : null;
    const nr = nextRole !== undefined ? nextRole : st?.next;
    const details = open && st ? h('div', { className: 'g-ctx-details', 'data-testid': 'task-details' },
      desc ? h('p', null, desc) : null,
      h('dl', { className: 'g-kv' },
        h('dt', null, tx('প্রাপ্ত', 'Received')), h('dd', null, received || tx(st.input[0], st.input[1])),
        h('dt', null, tx('প্রত্যাশিত ফলাফল', 'Expected output')), h('dd', null, output || tx(st.output[0], st.output[1])),
        h('dt', null, tx('এরপর কে পাবেন', 'Received next by')), h('dd', null, nr ? `${roleName(nr)} · ${uname(userForRole(nr))}` : tx('প্রদর্শনী সমাপ্ত', 'End of the demonstration')))) : null;
    const more = st ? h('button', { type: 'button', className: 'g-ctx-more', 'aria-expanded': open, onClick: () => setOpen((v) => !v), 'data-testid': 'task-details-toggle' }, open ? tx('বিস্তারিত ▴', 'Details ▴') : tx('বিস্তারিত ▾', 'Details ▾')) : null;
    if (ctx) {
      return h('div', { className: 'g-task-head-wrap g-card-head', 'data-testid': testId || `task-${step}` },
        h('div', { className: 'g-task-head' },
          h('div', { className: 'g-grow' },
            h('h2', { tabIndex: -1, className: 'g-card-title', 'data-stage-title': '' }, title || (st ? tx(st.action[0], st.action[1]) : '')),
            st ? h('div', { className: 'g-ctx', 'data-testid': 'task-context' },
              h('span', { className: 'g-ctx-i' }, h(Icon, { name: 'user', size: 15 }), h('b', null, roleName(role)), h('span', null, uname(u))),
              nr && nr !== role ? h('span', { className: 'g-ctx-i' }, h(Icon, { name: 'arrowR', size: 15 }), tx('পরবর্তী: ', 'Next: '), h('b', null, roleName(nr))) : null,
              more) : desc ? h('p', { className: 'g-task-desc' }, desc) : null,
            details),
          right || (G.AssistBar && repo.t0().active) ? h('div', { className: 'g-task-head-r' }, right || null, G.AssistBar && repo.t0().active ? h(G.AssistBar, { stepId: step }) : null) : null));
    }
    return h('div', { className: 'g-task-head-wrap', 'data-testid': testId || `task-${step}` },
      h('div', { className: 'g-task-head' },
        h('div', { className: 'g-grow' },
          h('h1', null, title || (st ? tx(st.title[0], st.title[1]) : '')),
          st ? h('div', { className: 'g-ctx', 'data-testid': 'task-context' },
            h('span', { className: 'g-ctx-i' }, h(Icon, { name: 'user', size: 15 }), h('b', null, roleName(role)), h('span', null, uname(u))),
            h(Chip, { tone: isGov(role) ? 'gov' : 'rul' }, orgLabel(role)),
            h('span', { className: 'g-ctx-i' }, h(Icon, { name: 'file', size: 15 }), h('b', null, tx(st.doc[0], st.doc[1]))),
            nr && nr !== role ? h('span', { className: 'g-ctx-i' }, h(Icon, { name: 'arrowR', size: 15 }), tx('পরবর্তী: ', 'Next: '), h('b', null, roleName(nr))) : null,
            more)
            : desc ? h('p', { className: 'g-task-desc' }, desc) : null,
          details),
        right || null));
  }
  function ActionBar({ hint, children, testId }) {
    return h('div', { className: 'g-actionbar', 'data-testid': testId || 'task-actionbar' }, h('div', { className: 'g-hint g-grow' }, hint), children);
  }
  function DoneBanner({ children, testId }) {
    return h('div', { className: 'g-done', 'data-testid': testId || 'task-done' }, h(Icon, { name: 'check', size: 20 }), h('div', { className: 'g-grow' }, children));
  }
  /** Shown on a task screen when the active role is not the one that performs the task. Role mode never switches silently. */
  function WrongRole({ role, testId }) {
    const [busy, setBusy] = R.useState(false);
    return h(Panel, { 'data-testid': testId || 'task-wrong-role' },
      h('div', { className: 'g-row g-wrap' },
        h(Icon, { name: 'lock', size: 22, className: 'g-muted' }),
        h('div', { className: 'g-grow' }, h('b', null, tx('এই কাজটি অন্য ভূমিকার জন্য', 'This task belongs to another role')), h('div', { className: 'g-muted g-small' }, tx(`এটি সম্পন্ন করবেন: ${roleName(role)}। প্রদর্শনী পরিবেশে ভূমিকা পরিবর্তন করা যায়।`, `It is performed by: ${roleName(role)}. In the demonstration environment you can switch role.`))),
        h(Btn, { kind: 'primary', disabled: busy, 'data-testid': 'task-switch-role', onClick: async () => { setBusy(true); await L.act.switchRole(role); L.nav.bumpVersion(); setBusy(false); } }, tx(`${roleName(role)} হিসেবে খুলুন`, `Open as ${roleName(role)}`))));
  }
  /** A blocked task: names the missing task, its role and stage, and offers the direct fix (open that task). */
  function Waiting({ title, body, testId, fixStep }) {
    const jump = useJump();
    const [busy, setBusy] = R.useState(false);
    const fi = fixStep ? STEPS.findIndex((x) => x.id === fixStep) : -1;
    const fx = fi >= 0 ? STEPS[fi] : null;
    const sn = fx && G.stageNumberOf ? G.stageNumberOf(fx.id) : null;
    return h(Panel, { 'data-testid': testId || 'task-waiting' }, h('div', { className: 'g-row g-wrap' }, h(Icon, { name: 'info', size: 22, className: 'g-muted' }),
      h('div', { className: 'g-grow' }, h('b', null, title), h('div', { className: 'g-muted g-small' }, body),
        fx ? h('div', { className: 'g-small', style: { marginTop: 4 } }, tx(`যা বাকি: ${fx.action[0]} — ${roleName(fx.role)}${sn ? ` (পর্যায় ${toBn(sn)})` : ''}`, `Missing: ${fx.action[1]} — ${roleName(fx.role)}${sn ? ` (stage ${sn})` : ''}`)) : null),
      fx ? h(Btn, { kind: 'primary', icon: 'arrowR', disabled: busy, 'data-testid': 'task-waiting-fix', onClick: async () => { setBusy(true); try { await jump(fi); } finally { setBusy(false); } } }, tx('কাজটি খুলুন', 'Open that task')) : null));
  }
  // ---------------------------------------------------------------- CR-03: three-case comparison (read-only, separate from the main batch)
  const CASE_IMG = {
    A: '/demo-assets/ocr-sample/printed-test.png',
    B: '/demo-assets/deeds/1254-1985/page-03.jpg',
    C: '/demo-assets/cases/damaged-torn-p1.jpg',
  };
  /** Compact chooser shown in the capture/QC and OCR/text scenes. It keeps its own state and never changes the journey's records. */
  function CaseChooser({ scene }) {
    const [open, setOpen] = R.useState(false);
    const [sel, setSel] = R.useState('B');
    const rec = L.fixtures.OCR_RECORDED[CASE_IMG.A];
    const fx = L.fixtures.SIMULATED_OCR_1254;
    const b3 = (fx.pageTranscripts || []).find((p) => p.page === 3);
    const CASES = {
      A: { title: ['ক — ছাপা বিক্রয় দলিল (কাল্পনিক নমুনা)', 'A — Printed sale deed (fictional specimen)'], tone: 'green',
        flags: [['স্পষ্ট টাইপ করা বাংলা', 'Clear typed Bangla'], ['সোজা, পূর্ণ মার্জিন', 'Straight, full margins']],
        path: ['রেকর্ড করা ফলাফল — আগে চালানো tesseract.js (ben), লাইভ নয়', 'RECORDED — an earlier tesseract.js (ben) run, not live'],
        text: rec ? rec.text.split('\n').filter(Boolean).slice(0, 5).join('\n') : '',
        action: ['মেকার কম-নিশ্চিত শব্দগুলো যাচাই করেন', 'The Maker checks the uncertain words'] },
      B: { title: ['খ — হাতের লেখা ঐতিহাসিক দলিল ১২৫৪/১৯৮৫ (মূল কেস)', 'B — Handwritten historical deed 1254/1985 (main case)'], tone: 'amber',
        flags: [['হাতের লেখা-ধাঁচ', 'Handwriting style'], ['ভঙ্গুর কাগজ', 'Fragile paper'], ['কিছু অংশ অস্পষ্ট', 'Some regions unclear']],
        path: ['সিমুলেটেড — চেকসাম-বদ্ধ প্রস্তুত ফলাফল; আস্থা স্কোর নেই', 'SIMULATED — prepared checksum-bound result; no confidence score'],
        text: b3 ? String(b3.text || '').split('\n').filter(Boolean).slice(0, 6).join('\n') : '',
        action: ['মেকার টেক্সট রিভিউ করেন; দাগ ৩৪৩ বনাম ৩৪৮ চেকারের পরীক্ষা', 'The Maker reviews the text; dag 343 vs 348 is the Checker\u2019s test'] },
      C: { title: ['গ — ক্ষতিগ্রস্ত / বিবর্ণ রেকর্ড (কাল্পনিক, কৃত্রিমভাবে বিবর্ণ দেখানো)', 'C — Damaged / faded record (fictional, synthetically faded)'], tone: 'red',
        flags: [['বিবর্ণ কালি', 'Faded ink'], ['কিনারা ছেঁড়া', 'Torn edges'], ['লাল অবস্থা: বিশেষজ্ঞ সিদ্ধান্ত ছাড়া স্ক্যান নয়', 'Red condition: no scanning without a specialist decision']],
        path: ['প্রযোজ্য নয় — OCR ফলাফল নেই; ম্যানুয়াল ট্রান্সক্রিপশন', 'NOT AVAILABLE — no OCR result; manual transcription'],
        text: '',
        action: ['লাল বই: বিশেষজ্ঞ পর্যালোচনায় আটকে থাকে। আগে অনুমোদিত বিবর্ণ ইমেজ হলে মেকার হাতে লেখেন ও অপাঠ্য অংশ “অস্পষ্ট” চিহ্নিত করেন', 'Red book: held for specialist review. For an already-authorized faded image the Maker transcribes by hand and marks unreadable parts “illegible”'] },
    };
    const c = CASES[sel];
    // B-25: closed, it is one small control (not an empty panel bar) in the main workspace.
    if (!open) return h('div', { className: 'g-cases-closed', 'data-testid': `cases-${scene}` }, h(Btn, { size: 'sm', icon: 'folder', 'aria-expanded': false, 'data-testid': `cases-${scene}-toggle`, onClick: () => setOpen(true) }, tx('তিনটি কেস তুলনা (ছাপা · হাতের লেখা · ক্ষতিগ্রস্ত)', 'Compare three cases (printed · handwritten · damaged)')));
    return h(Panel, { title: tx('তিনটি কেস তুলনা (শুধু দেখার জন্য — মূল ব্যাচ অপরিবর্তিত)', 'Compare three cases (view only — the main batch is unchanged)'), icon: 'folder', 'data-testid': `cases-${scene}`,
      right: h(Btn, { size: 'sm', 'aria-expanded': open, 'data-testid': `cases-${scene}-toggle`, onClick: () => setOpen((v) => !v) }, open ? tx('লুকান', 'Hide') : tx('দেখান', 'Show')) },
      open ? h('div', null,
        h('div', { className: 'g-row g-wrap', role: 'tablist', style: { marginBottom: 12 } }, ['A', 'B', 'C'].map((k) => h(Btn, { key: k, size: 'sm', kind: sel === k ? 'primary' : undefined, role: 'tab', 'aria-selected': sel === k, 'data-testid': `cases-${scene}-${k.toLowerCase()}`, onClick: () => setSel(k) }, tx(CASES[k].title[0], CASES[k].title[1]).split(' — ')[0] + ' — ' + tx(['ছাপা', 'হাতের লেখা', 'ক্ষতিগ্রস্ত'][k.charCodeAt(0) - 65], ['Printed', 'Handwritten', 'Damaged'][k.charCodeAt(0) - 65])))),
        h('div', { className: 'g-case-cmp', 'data-testid': `cases-${scene}-detail` },
          h('figure', { className: 'g-case-img' }, h('img', { src: L.files.fileSrc(CASE_IMG[sel]), alt: ''}), h('span', { className: 'wm' }, tx('নমুনা · DEMO', 'DEMO · নমুনা'))),
          h('div', { style: { display: 'grid', gap: 10, alignContent: 'start' } },
            h('b', { style: { fontSize: 17 } }, tx(c.title[0], c.title[1])),
            h('div', { className: 'g-row g-wrap' }, c.flags.map((f, i) => h(Chip, { key: i, tone: c.tone }, tx(f[0], f[1])))),
            h('div', null, h('span', { className: 'g-label' }, tx('শনাক্তকরণ পথ', 'Recognition path')), h('div', null, tx(c.path[0], c.path[1]))),
            c.text ? h('pre', { className: 'g-pre', style: { maxHeight: 150, overflow: 'auto', fontSize: 14 } }, c.text) : h(Note, { tone: 'red' }, tx('কোনো স্বয়ংক্রিয় টেক্সট দেখানো হয় না — ফিক্সচার ছাড়া ফলাফল তৈরি করা হয় না।', 'No automatic text is shown — results are never generated without a fixture.')),
            h('div', null, h('span', { className: 'g-label' }, tx('পরবর্তী রিভিউ', 'Resulting review action')), h('div', null, tx(c.action[0], c.action[1]))),
            sel === 'C' ? h('div', { className: 'g-small g-muted' }, tx('ছবিটি কাল্পনিক নমুনা পৃষ্ঠার কৃত্রিমভাবে বিবর্ণ উপস্থাপনা (ব্রাউজার ফিল্টার) — প্রকৃত ক্ষতিগ্রস্ত দলিল নয়।', 'The image is a synthetically faded rendering (browser filter) of a fictional specimen page — not a real damaged deed.')) : null))) : null);
  }
  function ConsistencyPanel({ deed, canFix }) {
    const { run, busy } = useRun();
    const issues = consistency(deed);
    if (!deed || !Array.isArray(deed.textReview?.reviewed)) return null;
    if (!issues.length) return h('div', { className: 'g-consist ok', 'data-testid': 'consistency-ok' }, h(Icon, { name: 'check', size: 16 }), tx('রিভিউ করা টেক্সট ও মেটাডেটা মিলছে (দাগ ও খতিয়ান নম্বর যাচাই)', 'Reviewed text and metadata agree (dag and khatian numbers checked)'));
    return h('div', { className: 'g-consist bad', 'data-testid': 'consistency-issues' },
      issues.map((i) => h('div', { key: i.path, className: 'g-row g-wrap' },
        h(Icon, { name: 'alert', size: 17 }),
        h('span', { className: 'g-grow' }, tx(`পৃষ্ঠা ${toBn(i.page)}-এর রিভিউ করা টেক্সটে ${i.field === 'dag' ? 'দাগ নং' : 'খতিয়ান নং'} ${toBn(i.textValue)}, মেটাডেটায় ${i.fieldValue} — জমা, ক্লিয়ার ও অনুমোদন আটকে থাকবে।`, `Page ${i.page} reviewed text says ${i.field} ${i.textValue}, metadata says ${toAscii(i.fieldValue)} — submit, clear and approval are blocked.`)),
        canFix ? h(Btn, { size: 'sm', kind: 'primary', disabled: !!busy, 'data-testid': `consistency-fix-${i.field}`, onClick: () => run({ type: 'guided.text.sync', deedId: deed.id, path: i.path }, tx('রিভিউ করা টেক্সট হালনাগাদ — রিভিশন ইতিহাসে সংরক্ষিত', 'Reviewed text updated — kept in the revision history')) },
          tx(`টেক্সটে ${i.fieldValue} লিখুন (পৃ. ${toBn(i.page)})`, `Use ${toAscii(i.fieldValue)} in the text (p. ${i.page})`)) : null)));
  }

  // ------------------------------------------------------------------ route registration helper
  /** Registers a route; `workspace` pages render inside the shell above. Extension routes are matched before the bundle's. */
  function route(pattern, page, workspace = true) { L.routes.push({ pattern, page, workspace }); }
  /** For async pages: the signed-in demo user, or a redirect to role selection. */
  async function requireUser() {
    const u = await L.session.getCurrentUser();
    if (!u) L.session.redirect('/select-role');
    return u;
  }

  // Human-readable audit labels for the hold decisions (the activity drawer looks them up as audit.a_<action>).
  if (L.DICTIONARY && L.DICTIONARY.audit) Object.assign(L.DICTIONARY.audit, {
    a_custody_hold_placed: ['বই স্থগিত (লাল অবস্থা)', 'Book placed on hold (red condition)'],
    a_custody_hold_reviewed: ['সংরক্ষণ বিশেষজ্ঞের পর্যালোচনা', 'Conservator review recorded'],
    a_custody_hold_released: ['স্থিতিশীলকরণের পর স্ক্যানের জন্য মুক্ত', 'Released for scanning after stabilization'],
    a_custody_hold_kept: ['স্থগিত বহাল', 'Hold kept'],
    a_custody_returned_unscanned: ['স্ক্যান ছাড়া তাকে ফেরত', 'Returned to shelf without scanning'],
  });
  extendDictionary();
  Object.assign(G, {
    CONDITION_PHOTOS, HOLD_METHODS, HOLD_CONSERVATOR, holdOpen, photoLabel, groundTruth,
    h, R, L, Icon, tx, term, TERMS, num, toBn, toAscii, t, fmt, cx, BOOK, DEED, BATCH, STEPS, STAGES, PHASES, SEARCH_Q, CHECKER_COMMENT, DEMO_SETS, SAMPLE_ORDER, BOOK_FIRST_PAGE, MIN_SIDE,
    users, userById, userForRole, uname, roleName, isGov, orgLabel, snap, gmeta, stepStatus, firstOpen, goStep, previewStep, exitPreview, inPreview, liveBlocker, useJump, prepareUpTo, startGuided, exitGuided, resetAll, stageAtLeast, focusDeedId,
    useRun, Btn, Chip, Panel, Note, TaskHead, ActionBar, DoneBanner, WrongRole, Waiting, ConsistencyPanel, CaseChooser, route, requireUser, currentPath,
    StageCtx, takeTransitions, takeLostJourney, resetWatch, markVisited, setGmeta, presentMeta, isPresenting, setPresentMeta, startPresentation, exitPresentation, stepMatches, cleared, openStep, ICONS, lang, PREVIEW_KEY, CASE_IMG,
    validateCapture, validateSeparation, issueText, consistency, suggestFromText, bookPagesFor, rangeTxt, sniff,
  });
})();
