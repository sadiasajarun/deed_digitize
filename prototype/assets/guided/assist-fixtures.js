/*
 * LRMAP guided layer — Demo Assist fixtures (all 18 internal steps of core.js STEPS).
 *
 * Deterministic, fictional sample values. "Fill sample" puts them into EMPTY fields only; "Walk me through" uses the hints
 * in order. Rules (BA §4):
 *  - Record data values are single Bangla strings (the same value in both UI languages). Only hints are bilingual.
 *  - Decisions (submit, authorize, approve, reject, apply, correct/incorrect marks, attestations) are never filled.
 *  - Checker re-key values come from the page ground truth (window.LRMAP_SPECIMENS → sp-handwritten-1254.expected via
 *    G.groundTruth), never from the Maker's metadata.
 *  - 'optional' lists explanation and practice panels that "Skip scene" may hide on that screen (no status change).
 * Handover: the ID match only enables the identity attestation; Assist never ticks it (B-20).
 * Text fields whose testid looks like a decision word (release-notes, return-notes) carry allowAction: they are data, not decisions.
 * Steps that appear later on a screen (e.g. the suggestion panel) are listed before a decision that stays visible.
 */
(function () {
  'use strict';
  const G = window.LRMAP && window.LRMAP.guided;
  if (!G || !G.registerAssist) return;
  const L = window.LRMAP;
  const A = G.registerAssist;
  const q = (tid) => document.querySelector(`[data-testid="${tid}"]`);
  const vis = (tid) => { const e = q(tid); return !!e && e.getClientRects().length > 0; };

  // Elements the presenter has actually clicked or focused (trusted events only). Used to advance pure hints.
  const seen = new Set();
  const note = (ev) => { if (!ev.isTrusted) return; const t = ev.target && ev.target.closest && ev.target.closest('[data-testid]'); if (t) seen.add(t.dataset.testid); };
  document.addEventListener('click', note, true);
  document.addEventListener('focusin', note, true);

  const deed = () => { try { return L.repo.bT(G.DEED); } catch (e) { return null; } };
  /** Page ground truth for a double-entry field of the focus deed (null when the page truth is not known). */
  const gt = (path) => { const d = deed(); return d && G.groundTruth ? G.groundTruth(d, path) : null; };
  const anyIncorrect = () => { const d = deed(); return !!d && Object.values(d.reviews || {}).some((r) => r && r.mark === 'incorrect'); };
  const photoSrc = (i) => () => ((G.CONDITION_PHOTOS || [])[i] || {}).src;
  const isoIn = (days) => { const t = new Date(Date.now() + days * 864e5); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  const holdChoice = () => { const e = document.querySelector('[data-testid^="hold-decision-"]:checked'); return e ? e.dataset.testid.replace('hold-decision-', '') : null; };
  const CASES = ['[data-testid="cases-capture"]', '[data-testid="cases-ocr"]'];

  // ------------------------------------------------------------------ stage 1 — register and assign
  A('register', {
    steps: [
      { tid: 'register-type', kind: 'select', value: 'volume', hint: ['বইয়ের ধরন বেছে নিন — এখানে দলিল নকলের বালাম বই।', 'Choose the book type — here a volume of deed copies.'] },
      { tid: 'register-room', value: 'রেকর্ড রুম A', hint: ['বইটি কোন কক্ষে থাকে।', 'The room where the book is kept.'] },
      { tid: 'register-shelf', value: 'তাক ০৩', hint: ['তাক নম্বর।', 'The shelf number.'] },
      { tid: 'register-est', value: '412', hint: ['আনুমানিক পৃষ্ঠাসংখ্যা — পরে স্ক্যানের সাথে মেলানো হবে।', 'Estimated page count — reconciled with the scan later.'] },
      { tid: 'register-label', kind: 'select', value: 'removable', hint: ['বইয়ে আঠা নয় — অপসারণযোগ্য QR জ্যাকেট।', 'No glue on the book — a removable QR jacket.'] },
      { tid: 'register-submit', kind: 'decision', hint: ['নিবন্ধন করুন — বইয়ের আইডি ও QR তৈরি হবে।', 'Register — the book ID and QR are created.'] },
    ],
  });

  A('handover', {
    steps: [
      // Reading the (simulated) QR is an explicit action; the existing ID-match handler ticks the attestation, never Assist.
      { tid: 'handover-qr', kind: 'click', allowAction: true, doneWhen: () => !!q('handover-id-match') || !q('handover-qr'), hint: ['বইয়ের QR পড়ুন (সিমুলেটেড) — আইডি মিললে শনাক্তকরণ টিক দেওয়া যায়।', 'Read the book QR (simulated) — a matching ID lets you tick the identity check.'] },
      { tid: 'handover-purpose', value: 'ডিজিটাইজেশন — প্রদর্শনী ব্যাচ (বই পৃষ্ঠা ১৪২–১৬৬)', hint: ['হস্তান্তরের উদ্দেশ্য।', 'The purpose of the handover.'] },
      { tid: 'handover-verified', kind: 'check', fill: false, when: () => !!q('handover-id-match'), hint: ['আইডি মিলেছে — বইটি মিলিয়ে দেখে নিজে টিক দিন (আপনার প্রত্যয়ন)।', 'ID matched — check the book and tick it yourself (your attestation).'] },
      { tid: 'handover-authorize', kind: 'decision', hint: ['হস্তান্তর অনুমোদন আপনার সিদ্ধান্ত।', 'Authorizing the handover is your decision.'] },
    ],
  });

  A('intake', {
    steps: [
      // Site Coordinator — normal route (Amber)
      { tid: 'intake-cond-fragile', kind: 'choice', group: '[data-testid^="intake-cond-"]', when: () => !!q('intake-cond-fragile'), hint: ['বইয়ের অবস্থা বেছে নিন। লাল বেছে নিলে বই স্থগিত হয় ও স্ক্যান বন্ধ থাকে।', 'Choose the condition. Red puts the book on hold and blocks scanning.'] },
      { tid: 'intake-read-faded', kind: 'choice', done: () => !q('intake-read-clear') || !q('intake-read-clear').checked, when: () => !!q('intake-read-faded'), hint: ['পাঠযোগ্যতা আলাদা সিদ্ধান্ত — কালি কিছুটা বিবর্ণ।', 'Readability is a separate decision — the ink is somewhat faded.'] },
      { tid: 'intake-notes', /* PB-08: a damaged (hold) choice gets a hold reason, never a handling note that reads like permission to scan */ value: () => (q('intake-cond-damaged') && q('intake-cond-damaged').checked ? 'পাতা ভঙ্গুর ও ছিঁড়ে যাচ্ছে, ছত্রাকের দাগ — স্থিতিশীলকরণ ছাড়া স্ক্যান করা যাবে না' : 'বাঁধাই ঢিলা, প্রান্ত ক্ষয়প্রাপ্ত; কালি কিছুটা বিবর্ণ — ভি-ক্রেডলে সাবধানে খুলতে হবে'), hint: ['সংক্ষিপ্ত পরিদর্শন নোট (লাল হলে এটিই স্থগিতের কারণ)।', 'A short inspection note (for Red, this is the hold reason).'] },
      { tid: 'intake-hold-photo', kind: 'select', value: photoSrc(2), when: () => !!q('intake-hold-photo'), hint: ['ক্ষতির ছবির রেফারেন্স যুক্ত করুন।', 'Attach the damage photo reference.'] },
      { tid: 'intake-operator', kind: 'select', value: () => (G.userForRole('so') || {}).id, when: () => !!q('intake-operator'), hint: ['স্ক্যানিং অপারেটর — কাজটি তাঁর সারিতে যাবে।', 'The scanning operator — the job goes to their queue.'] },
      // Record Keeper — damaged-book hold decision (same task card while the book is on hold)
      { tid: 'hold-request-rk', kind: 'click', fill: false, when: () => !!q('hold-request-rk'), doneWhen: () => !q('hold-request-rk'), hint: ['সিদ্ধান্ত শুধু রেকর্ড কিপারের — তাঁর ভূমিকায় যান।', 'Only the Record Keeper decides — switch to that role.'] },
      { tid: 'hold-conservator', value: 'সেলিনা পারভীন (কাল্পনিক সংরক্ষণ বিশেষজ্ঞ)', when: () => !!q('hold-conservator'), hint: ['সংরক্ষণ বিশেষজ্ঞের নাম (কাল্পনিক)।', 'The conservator’s name (fictional).'] },
      { tid: 'hold-conservator-note', value: 'আলগা পাতা আর্কাইভাল ফোল্ডারে রাখা হয়েছে; ছত্রাক নেই', when: () => !!q('hold-conservator-note'), hint: ['বিশেষজ্ঞের পর্যালোচনা লিখুন।', 'Record the conservator’s review.'] },
      { tid: 'hold-decision-release', kind: 'choice', fill: false, group: '[data-testid^="hold-decision-"]', when: () => !!q('hold-form'), hint: ['মুক্ত, বহাল বা তাকে ফেরত — রেকর্ড কিপারের সিদ্ধান্ত।', 'Release, keep or return — the Record Keeper decides.'] },
      { tid: 'hold-reason', when: () => !!q('hold-reason') && !!holdChoice(),
        value: () => ({ release: 'স্থিতিশীলকরণ সম্পন্ন — বুক-ক্রেডলে সাবধানে স্ক্যান করা যাবে', keep: 'স্থিতিশীলকরণ চলছে — দুই সপ্তাহ পর আবার পর্যালোচনা', return: 'এখন স্ক্যান নিরাপদ নয় — মূল তাকে ফেরত' })[holdChoice()] || '',
        hint: ['সিদ্ধান্তের কারণ লিখুন (অন্তত ১০ অক্ষর)।', 'Write the reason for the decision (at least 10 characters).'] },
      { tid: 'hold-stabilized', kind: 'check', fill: false, when: () => !!q('hold-stabilized'), hint: ['স্থিতিশীলকরণ সম্পন্ন হলে নিজে টিক দিন — এটি আপনার প্রত্যয়ন।', 'Tick only if stabilization is done — this is your attestation.'] },
      { tid: 'hold-stabilized-note', value: 'আলগা পাতা আর্কাইভাল ফোল্ডারে; মেরুদণ্ডে সাময়িক সাপোর্ট', when: () => !!q('hold-stabilized-note'), hint: ['কী করা হয়েছে লিখুন।', 'Write what was done.'] },
      { tid: 'hold-evidence', kind: 'select', value: photoSrc(2), when: () => !!q('hold-evidence'), hint: ['অবস্থার প্রমাণ হিসেবে ছবি বেছে নিন।', 'Choose a photo as condition evidence.'] },
      { tid: 'hold-method-book_cradle', kind: 'choice', group: '[data-testid^="hold-method-"]', when: () => !!q('hold-method-book_cradle'), hint: ['অনুমোদিত পদ্ধতি — ফ্ল্যাটবেড দেওয়া হয় না।', 'The allowed method — flatbed is not offered.'] },
      { tid: 'hold-review-by', value: () => isoIn(14), when: () => !!q('hold-review-by'), hint: ['পরবর্তী পর্যালোচনার তারিখ।', 'The next review date.'] },
      { tid: 'hold-submit', kind: 'decision', when: () => !!q('hold-form'), hint: ['সিদ্ধান্তটি নিশ্চিত করুন — অডিটে লেখা হবে।', 'Confirm the decision — it is written to the audit trail.'] },
      { tid: 'intake-submit', kind: 'decision', when: () => !!q('intake-submit'), hint: ['ব্যাচ তৈরি / স্থগিত — আপনার সিদ্ধান্ত।', 'Create the batch or place on hold — your decision.'] },
    ],
  });

  // ------------------------------------------------------------------ stage 2 — scan and arrange
  A('capture', {
    optional: CASES.concat(['[data-testid="capture-drills"]']),
    steps: [
      { tid: 'capture-load-demo', kind: 'click', fill: false, doneWhen: () => !!q('capture-page-1'), hint: ['নমুনা স্ক্যান লোড করুন — স্ক্যানার সংযোগ নয়, বান্ডেল করা ২৫টি ইমেজ।', 'Load the sample scans — no scanner connection; 25 bundled images.'] },
      { tid: 'capture-drills', kind: 'click', fill: false, when: () => vis('capture-drills'), doneWhen: () => seen.has('capture-drill-skip') || seen.has('capture-drill-swap') || seen.has('assist-skip-explain'), hint: ['ঐচ্ছিক অনুশীলন: একটি পৃষ্ঠা বাদ বা অদলবদল করে দেখুন সিস্টেম কী ধরে। বাদ দিতে "এই অংশ বাদ দিন" থেকে লুকান।', 'Optional practice: drop or swap a page to see what the system catches. Hide it from "Skip scene".'] },
      { tid: 'capture-confirm', kind: 'decision', hint: ['ইমেজ + ব্যতিক্রম = প্রত্যাশিত পৃষ্ঠা — মিললে নিশ্চিত করুন।', 'Images + exceptions = expected pages — confirm when it balances.'] },
    ],
  });

  A('enhance', {
    steps: [
      { tid: 'enhance-qc-completeness', kind: 'check', fill: false, hint: ['সিস্টেম গণনা মিলেছে কি না দেখে টিক দিন।', 'Tick after checking the system count matches.'] },
      { tid: 'enhance-qc-sequence', kind: 'check', fill: false, hint: ['পৃষ্ঠার ক্রম ঠিক আছে কি না দেখুন।', 'Check that the page order is right.'] },
      { tid: 'enhance-qc-clarity', kind: 'check', fill: false, hint: ['প্রতিটি পৃষ্ঠা দেখে স্পষ্টতা নিশ্চিত করুন — আপনার প্রত্যয়ন।', 'Look at each page and confirm clarity — your attestation.'] },
      { tid: 'enhance-qc-orientation', kind: 'check', fill: false, hint: ['দিক ঠিক আছে কি না দেখুন।', 'Check the orientation.'] },
      { tid: 'enhance-confirm', kind: 'decision', hint: ['QC নিশ্চিত করুন।', 'Confirm QC.'] },
    ],
  });

  A('separate', {
    steps: [
      { tid: 'separate-row-0-no', value: '1254', hint: ['ক্যাটালগ অনুযায়ী দলিল ১২৫৪ = পৃষ্ঠা ১–৮।', 'Per the catalogue, deed 1254 = pages 1–8.'] },
      { tid: 'separate-row-0-start', value: '1', hint: ['শুরুর পৃষ্ঠা।', 'First page.'] },
      { tid: 'separate-row-0-end', value: '8', hint: ['শেষ পৃষ্ঠা।', 'Last page.'] },
      { tid: 'separate-row-1-no', value: '1255', hint: ['দলিল ১২৫৫ = পৃষ্ঠা ৯–১৫।', 'Deed 1255 = pages 9–15.'] },
      { tid: 'separate-row-1-start', value: '9', hint: ['শুরুর পৃষ্ঠা।', 'First page.'] },
      { tid: 'separate-row-1-end', value: '15', hint: ['শেষ পৃষ্ঠা।', 'Last page.'] },
      { tid: 'separate-row-2-no', value: '1256', hint: ['দলিল ১২৫৬ = পৃষ্ঠা ১৬–২৫।', 'Deed 1256 = pages 16–25.'] },
      { tid: 'separate-row-2-start', value: '16', hint: ['শুরুর পৃষ্ঠা।', 'First page.'] },
      { tid: 'separate-row-2-end', value: '25', hint: ['শেষ পৃষ্ঠা।', 'Last page.'] },
      { tid: 'separate-submit', kind: 'decision', hint: ['দলিল খসড়া তৈরি করুন।', 'Create the deed drafts.'] },
    ],
  });

  // ------------------------------------------------------------------ stage 3 — return the book and read the text
  A('release', {
    steps: [
      { tid: 'release-cond-fragile', kind: 'choice', allowAction: true, group: '[data-testid^="release-cond-"]', hint: ['স্ক্যান-পরবর্তী অবস্থা — খারাপ হলে বদলান।', 'Condition after scanning — change it if it got worse.'] },
      { tid: 'release-notes', allowAction: true, value: 'স্ক্যানের পর বাঁধাই অপরিবর্তিত; সব পাতা যথাস্থানে', hint: ['ফেরতের নোট।', 'A release note.'] },
      { tid: 'release-pages-checked', kind: 'check', fill: false, hint: ['বইয়ে পৃষ্ঠা মিলিয়ে নিজে টিক দিন (২৫ = ২৫ + ০)।', 'Tick after checking the pages in the book (25 = 25 + 0).'] },
      { tid: 'release-submit', kind: 'decision', hint: ['রেকর্ড রুমে ফেরত পাঠান।', 'Send back to the record room.'] },
    ],
  });

  A('return', {
    steps: [
      { tid: 'return-condition', kind: 'select', allowAction: true, value: 'fragile', hint: ['ফেরতকালীন অবস্থা।', 'Condition on return.'] },
      { tid: 'return-notes', allowAction: true, value: 'মূল তাকে রাখা হলো — রেকর্ড রুম A, তাক ০৩', hint: ['ফেরতের নোট।', 'A return note.'] },
      { tid: 'return-complete', kind: 'check', fill: false, hint: ['অক্ষত ফেরত — রেকর্ড কিপারের নিশ্চিতকরণ।', 'Returned intact — the Record Keeper confirms.'] },
      { tid: 'return-shelf', kind: 'check', fill: false, hint: ['মূল তাকে রাখা হয়েছে — আপনার নিশ্চিতকরণ।', 'Placed on the original shelf — your confirmation.'] },
      { tid: 'return-submit', kind: 'decision', hint: ['হেফাজত গ্রহণ নিশ্চিত করুন।', 'Confirm custody is taken back.'] },
    ],
  });

  A('ocr', {
    optional: CASES.concat(['[data-testid="ocr-pipeline"]']),
    steps: [
      { tid: 'ocr2-run', kind: 'click', fill: false, doneWhen: () => !!q('ocr2-results'), hint: ['রেকর্ড করা OCR চালান — লাইভ AI নয়।', 'Run the recorded OCR — not live AI.'] },
      { tid: 'ocr2-send', kind: 'decision', hint: ['টেক্সট মেকারের কাছে পাঠান।', 'Send the text to the Maker.'] },
    ],
  });

  // Text review walkthrough: OCR read ৩৪৩ on page 3; the image shows ৩৪৮. Changing the text and applying the suggestion are
  // the presenter's decisions (PM §2.1). Leaving ৩৪৩ is the mismatch route — the Checker then catches it.
  const misreadOpen = () => { const t = q('text-edit'); return !!t && /দাগ নং ৩৪৩/.test(t.value || ''); };
  A('text', {
    steps: [
      { tid: 'text-page-3', kind: 'click', allowAction: true, doneWhen: () => q('text-page-3')?.getAttribute('aria-selected') === 'true' || !!q('text-suggest'), hint: ['দলিলের পৃষ্ঠা ৩ খুলুন (বই পৃষ্ঠা ১৪৪) — এখানে দাগ নম্বর আছে।', 'Open deed page 3 (book p.144) — the dag number is here.'] },
      { tid: 'text-word-lw5', kind: 'click', fill: false, when: () => !!q('text-word-lw5'), doneWhen: () => seen.has('text-word-lw5') || !misreadOpen(), hint: ['OCR এখানে দাগ নং "৩৪৩" পড়েছে — অনিশ্চিত শব্দ। ক্লিক করে টেক্সটে খুঁজে নিন।', 'OCR read dag "343" here — an uncertain word. Click it to find it in the text.'] },
      { tid: 'text-viewer-image', kind: 'click', fill: false, when: () => !!q('text-viewer-image') && !q('text-suggest'), doneWhen: () => !misreadOpen() || seen.has('text-viewer-image') || seen.has('text-confirm'),
        hint: ['মূল ছবিতে লেখা "৩৪৮"। টেক্সটে ৩৪৮ লিখুন (আপনার সিদ্ধান্ত) — অথবা চেকারকে ভুল ধরতে দেখাতে ৩৪৩ রেখে দিন।', 'The source image says "348". Type 348 in the text (your decision) — or leave 343 to show the Checker catching it.'] },
      { tid: 'text-suggest-accept-dag', kind: 'check', fill: false, when: () => !!q('text-suggest'), hint: ['টেক্সট থেকে প্রস্তাবিত পরিবর্তন: দাগ নং ৩৪৮। মেটাডেটায় নেবেন কি না বেছে নিন।', 'Suggested update from the text: dag 348. Choose whether to take it into the metadata.'] },
      { tid: 'text-suggest-apply', kind: 'decision', when: () => !!q('text-suggest'), hint: ['মেটাডেটায় প্রয়োগ আপনার সিদ্ধান্ত।', 'Applying to the metadata is your decision.'] },
      { tid: 'text-confirm', kind: 'decision', when: () => !q('text-suggest'), hint: ['টেক্সট নিশ্চিত করুন।', 'Confirm the text.'] },
    ],
  });

  // ------------------------------------------------------------------ stage 4 — review and index (Maker)
  A('organize', {
    steps: [
      { tid: 'indexing-field-registration.volume-state', kind: 'select', fill: false, done: () => seen.has('indexing-field-registration.volume-state'), hint: ['খণ্ড নম্বর পৃষ্ঠায় লেখা নেই — "অজ্ঞাত" থাকবে; অনুমান নয়।', 'The volume is not written on the page — it stays "Unknown"; never guess.'] },
      { tid: 'indexing-field-parcels.l1.dag-input', fill: false, done: () => seen.has('indexing-field-parcels.l1.dag-input') || seen.has('indexing-field-parcels.l1.dag-source'), hint: ['দাগ নম্বর উৎস পৃষ্ঠা ৩-এর সাথে মিলিয়ে দেখুন।', 'Check the dag number against source page 3.'] },
      { tid: 'consistency-fix-dag', kind: 'decision', when: () => vis('consistency-fix-dag'), hint: ['টেক্সট ও মেটাডেটা মেলাতে চাইলে নিজে সিদ্ধান্ত নিন।', 'Decide yourself whether to bring text and metadata in line.'] },
      { tid: 'indexing-warn-submit', kind: 'decision', when: () => vis('indexing-warn-submit'), hint: ['সতর্কতা দেখে তবুও পাঠাবেন কি না — আপনার সিদ্ধান্ত।', 'Read the warning, then decide whether to send anyway.'] },
      { tid: 'indexing-submit', kind: 'decision', hint: ['চেকারের কাছে পাঠান।', 'Send to the Checker.'] },
    ],
  });

  // ------------------------------------------------------------------ stage 5 — verify and approve
  const DE_PATHS = [
    ['registration.deedNumber', ['মূল পৃষ্ঠা ১ দেখে দলিল নম্বর নিজে লিখুন — মেকারের মান লুকানো।', 'Key the deed number from page 1 yourself — the Maker’s value is hidden.']],
    ['parcels.l1.dag', ['পৃষ্ঠা ৩-এ দাগ নম্বর দেখে লিখুন।', 'Key the dag number from page 3.']],
    ['parcels.l1.khatian', ['পৃষ্ঠা ৩-এ খতিয়ান নম্বর।', 'The khatian number on page 3.']],
    ['parcels.l1.transferredArea', ['হস্তান্তরিত জমির পরিমাণ (একক সহ)।', 'The transferred area (with unit).']],
  ];
  const groupTid = (g) => (q(`review-wb-confirm-${g}`) ? `review-wb-confirm-${g}` : `review-group-correct-${g}`);
  function checkSteps() {
    const steps = [{ tid: 'review-recheck-panel', kind: 'click', fill: false, when: () => vis('review-recheck-panel'), doneWhen: () => seen.has('review-recheck-panel') || seen.has('review-field-parcels.l1.dag-de') || !!(q('review-field-parcels.l1.dag-de') || {}).value || !!q('review-field-parcels.l1.dag-de-result') || !!q('review-field-parcels.l1.dag-mark'), hint: ['মেকার যা বদলেছেন তা এখানে — আগের ও নতুন মান।', 'What the Maker changed is here — the old and new values.'] }];
    for (const [p, hint] of DE_PATHS) {
      const F = `review-field-${p}`;
      steps.push(
        { tid: `${F}-de`, value: () => gt(p), when: () => !!q(`${F}-de`) && gt(p) != null, hint },
        { tid: `${F}-compare`, kind: 'click', allowAction: true, when: () => !!q(`${F}-compare`), doneWhen: () => !!q(`${F}-de-result`) || !!q(`${F}-mark`), hint: ['এবার মেকারের মান দেখুন ও তুলনা করুন।', 'Now reveal the Maker’s value and compare.'] },
        { get tid() { return q(`${F}-de-result`)?.classList.contains('bad') ? `${F}-incorrect` : `${F}-correct`; },
          kind: 'choice', fill: false, when: () => !!q(`${F}-de-result`), done: () => !!q(`${F}-mark`) || !!q(`${F}-reject-box`),
          hint: ['মিললে "সঠিক"; না মিললে "ভুল" ও কারণ — আপনার সিদ্ধান্ত।', 'If it matches, "correct"; if not, "incorrect" with a reason — your decision.'] });
    }
    steps.push(
      { tid: 'review-field-parcels.l1.dag-comment', value: () => G.CHECKER_COMMENT, when: () => !!q('review-field-parcels.l1.dag-comment'), hint: ['মেকারকে কী ঠিক করতে হবে লিখুন।', 'Write what the Maker must fix.'] },
      { tid: 'review-field-parcels.l1.dag-reject-submit', kind: 'decision', when: () => !!q('review-field-parcels.l1.dag-reject-submit'), hint: ['ঘরটি ফেরতের জন্য চিহ্নিত করুন।', 'Mark the field for return.'] });
    for (const g of ['registration', 'parties', 'parcels', 'transaction', 'supporting']) {
      steps.push({ get tid() { return groupTid(g); }, kind: 'click', fill: false, when: () => !!q(groupTid(g)), doneWhen: () => !q(groupTid(g)) || q(groupTid(g)).disabled,
        hint: ['বাকি ঘরগুলো দেখে দলগতভাবে নিশ্চিত করুন — আপনার সিদ্ধান্ত।', 'Look over the remaining fields and confirm the group — your decision.'] });
    }
    steps.push(
      { tid: 'review-reject', kind: 'decision', when: () => anyIncorrect(), hint: ['চিহ্নিত ঘরসহ মেকারের কাছে ফেরত পাঠান।', 'Return to the Maker with the marked field.'] },
      { tid: 'review-clear', kind: 'decision', when: () => !anyIncorrect(), hint: ['সব ঘর যাচাই হলে অনুমোদকের কাছে পাঠান।', 'When every field is verified, send to the Approver.'] });
    return steps;
  }
  A('check', { steps: checkSteps() });
  A('recheck', { steps: checkSteps() });

  A('correct', {
    steps: [
      { tid: 'indexing-field-parcels.l1.dag-input', value: () => gt('parcels.l1.dag') || '৩৪৮', done: (e) => !!e && String(e.value || '').trim() === (gt('parcels.l1.dag') || '৩৪৮'),
        hint: ['চেকার যা ফেরত দিয়েছেন শুধু তা ঠিক করুন — উৎস পৃষ্ঠা ৩: ৩৪৮।', 'Fix only what the Checker returned — source page 3: 348.'] },
      { tid: 'indexing-save', kind: 'click', fill: false, when: () => !!q('indexing-save'), doneWhen: () => vis('consistency-fix-dag') || vis('consistency-ok') || seen.has('indexing-save'), hint: ['সংরক্ষণ করুন — টেক্সটের সাথে মিল যাচাই হবে।', 'Save — consistency with the text is checked.'] },
      { tid: 'consistency-fix-dag', kind: 'decision', when: () => vis('consistency-fix-dag'), hint: ['টেক্সটেও একই সংশোধন — আপনার সিদ্ধান্ত।', 'Apply the same fix to the text — your decision.'] },
      { tid: 'indexing-warn-submit', kind: 'decision', when: () => vis('indexing-warn-submit'), hint: ['সতর্কতা দেখে সিদ্ধান্ত নিন।', 'Read the warning, then decide.'] },
      { tid: 'indexing-submit', kind: 'decision', hint: ['আবার চেকারের কাছে পাঠান।', 'Send back to the Checker.'] },
    ],
  });

  A('approve', {
    steps: [
      { tid: 'approval-check-pages', kind: 'check', fill: false, when: () => !!q('approval-check-pages'), hint: ['প্রতিটি শর্ত দেখে নিজে টিক দিন — আগে থেকে টিক নয়।', 'Tick each condition after checking it — nothing is pre-ticked.'] },
      { tid: 'approval-check-metadata', kind: 'check', fill: false, when: () => !!q('approval-check-metadata'), hint: ['মেটাডেটা যাচাই সম্পন্ন কি না।', 'Is the metadata verification complete?'] },
      { tid: 'approval-check-checksums', kind: 'check', fill: false, when: () => !!q('approval-check-checksums'), hint: ['ফাইলের চেকসাম মিলেছে কি না।', 'Do the file checksums match?'] },
      { tid: 'approval-check-noOpenRejections', kind: 'check', fill: false, when: () => !!q('approval-check-noOpenRejections'), hint: ['কোনো খোলা আপত্তি নেই।', 'No open rejections.'] },
      { tid: 'approval-check-links', kind: 'check', fill: false, when: () => !!q('approval-check-links'), hint: ['সংযোগগুলো দেখা হয়েছে।', 'The links have been reviewed.'] },
      { tid: '[data-testid^="approval-link-"][type="checkbox"]', kind: 'check', fill: false, when: () => !!document.querySelector('[data-testid^="approval-link-"][type="checkbox"]'), hint: ['পূর্ববর্তী দলিলের সংযোগ নিশ্চিত করুন — এটি মালিকানার সনদ নয়।', 'Confirm the link to the earlier deed — this is not a title certificate.'] },
      { tid: 'approval-comment', value: 'যাচাই সম্পন্ন; আইনগত মালিকানার সনদ নয়', when: () => !!q('approval-comment'), hint: ['ঐচ্ছিক মন্তব্য।', 'Optional comment.'] },
      { tid: 'approval-approve', kind: 'decision', hint: ['অনুমোদন ও প্রকাশ — আপনার সিদ্ধান্ত।', 'Approve and publish — your decision.'] },
    ],
  });

  // ------------------------------------------------------------------ stage 6 — find and use
  A('archive', {
    steps: [
      { tid: 'mock-rrp-select', kind: 'select', value: () => G.DEED, when: () => !!q('mock-rrp-select'), hint: ['মক RRP অনুরোধের জন্য দলিল বেছে নিন।', 'Choose the deed for the mock RRP request.'] },
      { tid: 'mock-rrp-request', kind: 'click', fill: false, when: () => !!q('mock-rrp-request'), doneWhen: () => !!q('mock-rrp-response'), hint: ['মক অনুরোধ পাঠান — প্রকৃত RRP সংযোগ নয়।', 'Send the mock request — not a real RRP connection.'] },
    ],
  });

  A('search', {
    steps: [
      { tid: 'search-input', value: () => G.SEARCH_Q, hint: ['বাংলায় প্রশ্ন লিখুন; সংখ্যা বাংলা বা ইংরেজি।', 'Type a question in Bangla; Bangla or Latin digits.'] },
      { tid: 'search-submit', kind: 'click', fill: false, doneWhen: () => !!q('search-results') || !!q('search-no-results'), hint: ['খুঁজুন — ফলাফলে কেন মিলেছে তা দেখানো হয়।', 'Search — the results show why each one matched.'] },
    ],
  });

  const optionWith = (tid, rx) => () => { const s = q(tid); const o = s && [...s.options].find((x) => rx.test(x.textContent) || rx.test(x.value)); return o ? o.value : ''; };
  A('dashboard', {
    steps: [
      { tid: 'pd-filter-office', kind: 'select', value: optionWith('pd-filter-office', /ময়মনসিংহ সদর|Mymensingh Sadar/), hint: ['অফিস বেছে নিন — মেট্রিক ও সারি দুটোই বদলায়।', 'Choose an office — both the metrics and the rows change.'] },
      { tid: 'pd-filter-lot', kind: 'select', value: optionWith('pd-filter-lot', /DEMO-MYM-01/), hint: ['লট বেছে নিন।', 'Choose a lot.'] },
    ],
  });
})();
