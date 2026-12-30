/*
 * LRMAP guided workflow layer — Sample Cases (/cases).
 * Six fictional demonstration cases. Every case points at real records and screens of this prototype; its status is
 * read from the demo database, never hard-coded. All names, numbers and documents are fictional.
 */
(function () {
  'use strict';
  const G = window.LRMAP && window.LRMAP.guided;
  if (!G) return;
  const { h, R, L, Icon, tx, num, toBn, fmt, BOOK, DEED, BATCH, Btn, Chip, Panel, Note, route, requireUser } = G;
  const { repo } = L;
  const D1255 = 'deed-mym-sadar-1985-1255';
  const D1256 = 'deed-mym-sadar-1985-1256';
  const D2010 = 'deed-mym-sadar-2010-3201';
  const D2025 = 'deed-mym-sadar-2025-5420';
  const OCR_SAMPLE = '/demo-assets/ocr-sample/printed-test.png';

  const stageText = (d) => { if (!d) return tx('এখনো তৈরি হয়নি', 'Not created yet'); const k = `stages.${d.stage}`; const v = G.t(k); return v === k ? d.stage : v; };

  /** Live status of each case, derived from the demo database. */
  function caseStatus(id) {
    const batch = repo.fH(BATCH);
    const book = repo.QY(BOOK);
    const d = (x) => repo.bT(x);
    switch (id) {
      case 'A': return { tone: 'green', text: tx('প্রস্তুত — রেকর্ড করা প্রকৃত OCR', 'Ready — recorded real OCR') };
      case 'B': { const x = d(DEED); return { tone: x?.stage === 'published' ? 'green' : 'outline', text: stageText(x) }; }
      case 'C': { const ex = batch?.capture?.exceptions || []; const dmg = ex.filter((e) => e.reason === 'damaged'); return { tone: dmg.length ? 'amber' : 'outline', text: dmg.length ? tx(`${toBn(dmg.length)}টি ক্ষতিগ্রস্ত পৃষ্ঠা ব্যতিক্রম`, `${dmg.length} damaged-page exception(s)`) : tx(`বইয়ের অবস্থা: ${G.condLabel(book?.condition)}`, `Book condition: ${G.condLabel(book?.condition)}`) }; }
      case 'D': { const n = batch?.capture?.pages?.length || 0; return { tone: batch?.separatedAt ? 'green' : 'outline', text: batch?.separatedAt ? tx('বিভাজিত — ৩টি দলিল', 'Separated — 3 deeds') : batch?.capture?.confirmedAt ? tx(`${toBn(n)} পৃষ্ঠা নিশ্চিত`, `${n} pages confirmed`) : tx(`${toBn(n)}/২৫ পৃষ্ঠা`, `${n}/25 pages`) }; }
      case 'E': { const x = d(D1256); return { tone: x ? 'outline' : 'outline', text: stageText(x) }; }
      case 'F': { const a = d(D2010); const b = d(D2025); return { tone: 'green', text: tx(`২০১০: ${stageText(a)} · ২০২৫: ${stageText(b)}`, `2010: ${stageText(a)} · 2025: ${stageText(b)}`) }; }
      default: return { tone: 'outline', text: '' };
    }
  }

  const CASES = [
    { id: 'A', icon: 'cpu', title: ['মুদ্রিত বিক্রয় দলিলের পৃষ্ঠা — প্রকৃত OCR', 'Printed sale deed page — real OCR'],
      kind: ['মুদ্রিত · কাল্পনিক', 'Printed · fictional'],
      what: ['পরিষ্কার মুদ্রিত বাংলা তফসিল পৃষ্ঠায় স্থানীয় OCR ইঞ্জিন (tesseract.js, বাংলা মডেল) কেমন কাজ করে। ফলাফল প্রোটোটাইপ প্যাকেজ করার সময় অফলাইনে চালিয়ে রেকর্ড করা হয়েছে; আস্থা স্কোর ইঞ্জিনের নিজস্ব।', 'How a local OCR engine (tesseract.js, Bangla model) performs on a clean printed Bangla schedule page. The result was run offline and recorded when the prototype was packaged; the confidence is the engine’s own.'],
      real: ['প্রকৃত: ইঞ্জিন আউটপুট ও আস্থা। সিমুলেটেড নয়।', 'Real: engine output and confidence. Not simulated.'] },
    { id: 'B', icon: 'edit', title: ['হাতের লেখা-ধাঁচের বিক্রয় দলিল ১২৫৪/১৯৮৫', 'Handwriting-style sale deed 1254/1985'],
      kind: ['হাতের লেখা-ধাঁচ (মুদ্রিত ফন্টে আঁকা) · কাল্পনিক', 'Handwriting-style (drawn with a font) · fictional'],
      what: ['মূল কর্মপ্রবাহ: OCR টেক্সটে অনিশ্চিত শব্দ ও অস্পষ্ট অংশ, মেকারের সংশোধন (দাগ ৩৪৩ → ৩৪৮), টেক্সট ও মেটাডেটা মিলিয়ে রাখা, চেকার ও অ্যাপ্রুভার।', 'The main workflow: uncertain words and unreadable sections in the OCR text, the Maker’s correction (dag 343 → 348), text and metadata kept in step, Checker and Approver.'],
      real: ['সিমুলেটেড: OCR টেক্সট প্রস্তুত ফিক্সচার, শুধু এই ৮টি ইমেজের চেকসামে বাঁধা; কোনো আস্থা স্কোর নেই।', 'Simulated: the OCR text is a prepared fixture bound to the checksums of these 8 images only; no confidence score.'] },
    { id: 'C', icon: 'alert', title: ['ক্ষতিগ্রস্ত নথি', 'Damaged record'],
      kind: ['অবস্থা মূল্যায়ন · চিত্রিত নমুনা', 'Condition assessment · illustrated sample'],
      what: ['ক্ষতিগ্রস্ত পৃষ্ঠা স্ক্যান না করে বিশেষজ্ঞ সংরক্ষণের জন্য ব্যতিক্রম হিসেবে রাখা হয় (স্ক্যান হিসেবে গণনা হয় না), সাইট কো-অর্ডিনেটর অনুমোদন দেন; অনুমোদন না হওয়া পর্যন্ত বই ফেরত ও দলিল বিভাজন আটকে থাকে। অপাঠ্য পৃষ্ঠা ম্যানুয়াল ট্রান্সক্রিপশনে যায়; অসঙ্গত টেক্সট/মেটাডেটা থাকলে অনুমোদন আটকে যায়।', 'A damaged page is not scanned but held for specialist conservation as an exception (never counted as scanned) and authorized by the Site Coordinator; until then the book return and deed separation stay blocked. Unreadable pages go to manual transcription; approval is blocked while text and metadata disagree.'],
      real: ['প্রকৃত নিয়ম: যাচাই ও আটকানোর শর্তগুলো কোডে প্রয়োগ হয়। অবস্থার ছবি চিত্রিত, বাস্তব ছবি নয়।', 'Real rules: the checks and blocks are enforced in code. Condition pictures are illustrations, not photographs.'] },
    { id: 'D', icon: 'layers', title: ['২৫ পৃষ্ঠার স্ক্যানিং ব্যাচ', '25-page scanning batch'],
      kind: ['বালাম বই ০৭ · পৃ. ১৪২–১৬৬', 'Register 07 · pp. 142–166'],
      what: ['ব্যাচের পূর্ণতা যাচাই (পৃষ্ঠা সংখ্যা, অনুপস্থিত, ডুপ্লিকেট, ক্রম, বই-পৃষ্ঠা, ফরম্যাট, পাঠযোগ্যতা), পুনরায় স্ক্যান/সরানো/বদলানো/ক্রম পরিবর্তন, ইমেজ QC, তারপর ৩টি দলিলে বিভাজন: ১২৫৪ (৮), ১২৫৫ (৭), ১২৫৬ (১০)।', 'Batch completeness checks (page count, missing, duplicates, order, book page, format, readability), rescan/remove/replace/reorder, image QC, then separation into 3 deeds: 1254 (8), 1255 (7), 1256 (10).'],
      real: ['প্রকৃত: চেকসাম, ইমেজ ডিকোড ও যাচাই ব্রাউজারে চলে। নমুনা ইমেজ কাল্পনিক।', 'Real: checksums, image decoding and validation run in the browser. Sample images are fictional.'] },
    { id: 'E', icon: 'branch', title: ['জটিল হস্তান্তর — বণ্টননামা ১২৫৬/১৯৮৫', 'Complex transaction — partition deed 1256/1985'],
      kind: ['বণ্টননামা · হেবা ১২৫৫ · কাল্পনিক', 'Partition · Heba 1255 · fictional'],
      what: ['সব দলিল ক্রেতা/বিক্রেতা নয়। ১২৫৬ তিন সহোদরের মধ্যে বণ্টন — দাগ ৭০১ (৯০ শতাংশ) ও ৭০২ (১৫ শতাংশ), প্রত্যেক পক্ষ “পক্ষ” হিসেবে; ১২৫৫ হেবা (দাতা → গ্রহীতা)। একাধিক তফসিল আলাদা থাকে, সার্চে মেশে না।', 'Not every deed has a buyer and a seller. 1256 is a partition among three siblings — dag 701 (90 decimals) and 702 (15 decimals), each a “party”; 1255 is a Heba (donor → recipient). Multiple schedule parcels stay separate and are never mixed in search.'],
      real: ['এই দলিলের ইমেজ নমুনা ম্যানিফেস্টে নেই, তাই প্রস্তুত OCR নেই — ম্যানুয়াল ট্রান্সক্রিপশন।', 'These images are not in the sample manifest, so there is no prepared OCR — manual transcription.'] },
    { id: 'F', icon: 'archive', title: ['নথিভুক্ত হস্তান্তর ইতিহাস ১৯৮৫ → ২০১০ → ২০২৫', 'Documented transfer history 1985 → 2010 → 2025'],
      kind: ['মৌজা চরপাড়া · দাগ ৩৪৮', 'Mouza Charpara · dag 348'],
      what: ['অনুমোদিত দলিলের বায়া দলিল উল্লেখ থেকে একই দাগের দলিলগুলো সাজানো: ১২৫৪/১৯৮৫ → ৩২০১/২০১০ → ৫৪২০/২০২৫। এটি নথিভুক্ত সম্পর্ক — আইনগতভাবে প্রত্যয়িত মালিকানা নির্ধারণ নয়।', 'Deeds of the same dag arranged from the previous-deed references of approved deeds: 1254/1985 → 3201/2010 → 5420/2025. These are documented relationships — not a legally certified ownership determination.'],
      real: ['নিয়মভিত্তিক (AI নয়)। ১২৫৪ অনুমোদিত না হলে শৃঙ্খলে তা “অনুমোদন বাকি” দেখায়।', 'Rule-based (not AI). Until 1254 is approved the chain shows it as pending.'] },
  ];

  function Links({ id, user }) {
    const L2 = (href, label, tid, primary) => h(L.ui.Link, { key: tid, href, className: `g-btn${primary ? ' g-btn-primary' : ''}`, 'data-testid': tid }, label);
    const goGuided = (stepId, label, tid) => h(Btn, { key: tid, kind: 'primary', icon: 'arrowR', 'data-testid': tid, onClick: () => { const i = G.STEPS.findIndex((s) => s.id === stepId); return G.liveBlocker(i) != null && !G.inPreview() ? G.previewStep(i) : G.goStep(i); } }, label);
    const d1256 = repo.bT(D1256);
    switch (id) {
      case 'A': return [];
      case 'B': return [goGuided('ocr', tx('গাইডেড: OCR থেকে শুরু', 'Guided: start at OCR'), 'case-b-guided'), L2(`/w/read/${DEED}`, tx('OCR স্ক্রিন', 'OCR screen'), 'case-b-ocr'), L2(`/w/text/${DEED}`, tx('টেক্সট রিভিউ', 'Text review'), 'case-b-text')];
      case 'C': return [goGuided('capture', tx('গাইডেড: স্ক্যানিং ও ব্যতিক্রম', 'Guided: scanning and exceptions'), 'case-c-guided'), L2(`/w/records/${BOOK}/intake`, tx('বইয়ের অবস্থা মূল্যায়ন', 'Book condition assessment'), 'case-c-intake'), L2(`/w/records/${BOOK}/release`, tx('ফেরতের পূর্বশর্ত', 'Return prerequisites'), 'case-c-release')];
      case 'D': return [goGuided('capture', tx('গাইডেড: ব্যাচ স্ক্যানিং', 'Guided: batch scanning'), 'case-d-guided'), L2(`/w/batch/${BATCH}/separate`, tx('দলিল বিভাজন', 'Deed separation'), 'case-d-separate')];
      case 'E': return d1256 ? [L2(`/w/read/${D1256}`, tx('১২৫৬ — OCR / ম্যানুয়াল', '1256 — OCR / manual'), 'case-e-ocr', true), L2(`/w/text/${D1256}`, tx('১২৫৬ — ট্রান্সক্রিপশন', '1256 — transcription'), 'case-e-text')] : [goGuided('separate', tx('আগে ব্যাচ বিভাজন করুন', 'Separate the batch first'), 'case-e-guided')];
      case 'F': return [L2('/w/lineage?dag=348&mouza=' + encodeURIComponent('চরপাড়া'), tx('হস্তান্তর ইতিহাস দেখুন', 'View the transfer history'), 'case-f-lineage', true), L2(`/w/search?q=${encodeURIComponent('চরপাড়া ৩৪৮ দাগ')}`, tx('সার্চ: চরপাড়া ৩৪৮ দাগ', 'Search: Charpara dag 348'), 'case-f-search')];
      default: return [];
    }
  }

  function CaseA() {
    const rec = L.fixtures.OCR_RECORDED[OCR_SAMPLE];
    if (!rec) return null;
    return h('div', { className: 'g-split', 'data-testid': 'case-a-detail' },
      h('figure', { className: 'g-case-fig' }, h('img', { src: L.files.fileSrc(OCR_SAMPLE), alt: tx('মুদ্রিত নমুনা তফসিল পৃষ্ঠা (কাল্পনিক)', 'Printed sample schedule page (fictional)') }), h('figcaption', null, tx('মুদ্রিত নমুনা তফসিল পৃষ্ঠা — কাল্পনিক, শুধু প্রদর্শনের জন্য', 'Printed sample schedule page — fictional, for demonstration only'))),
      h('div', { style: { display: 'grid', gap: 10, alignContent: 'start' } },
        h('div', { className: 'g-row g-wrap' }, h(Chip, { tone: 'dark' }, tx('প্রকৃত ইঞ্জিন আউটপুট — রেকর্ড করা', 'Real engine output — recorded')), h('span', { className: 'g-small' }, tx('ইঞ্জিনের গড় আস্থা: ', 'Engine mean confidence: '), h('b', { 'data-testid': 'case-a-confidence' }, num(Math.round(rec.confidence)))), h('span', { className: 'g-small g-muted' }, rec.engine)),
        h('pre', { className: 'g-pre', style: { maxHeight: 380, overflow: 'auto', background: '#fafbfa', padding: 14, borderRadius: 8 }, 'data-testid': 'case-a-text' }, rec.text),
        h('div', { className: 'g-small' }, h('b', null, tx('কম আস্থার টোকেন: ', 'Low-confidence tokens: ')), rec.lowConfidenceWords.map((w, i) => h('span', { key: i, className: 'g-mark', style: { marginRight: 6 } }, `${w.text} (${num(Math.round(w.confidence))})`))),
        h(Note, { tone: 'blue' }, tx('পর্যবেক্ষণ: মুদ্রিত বাংলায় মূল তথ্য (মৌজা, খতিয়ান ২১০, দাগ ৩৪৮, পরিমাণ) সঠিক এসেছে; “পূর্বে” সারি বাদ পড়েছে ও “পশ্চিমে” ভুল বানানে এসেছে — তাই মানুষের রিভিউ বাধ্যতামূলক। নিজের ইমেজে লাইভ OCR এই অফলাইন HTML-এ চলে না (সার্ভার/লোকাল ইঞ্জিন প্রয়োজন)।', 'Observation: on printed Bangla the key facts (mouza, khatian 210, dag 348, area) came out correctly; the “east” line was dropped and “west” was misspelt — which is why human review is mandatory. Live OCR on your own image does not run in this offline HTML (it needs a server or local engine).'))));
  }

  function Cases({ user }) {
    const [sel, setSel] = R.useState('A');
    const c = CASES.find((x) => x.id === sel);
    const st = caseStatus(sel);
    return h('div', { className: 'g-task', 'data-testid': 'cases-page' },
      h('div', null, h('div', { className: 'g-eyebrow' }, tx('নমুনা কেস', 'Sample cases')), h('h1', { style: { fontSize: 26, margin: '4px 0 6px' } }, tx('ছয়টি কাল্পনিক কেস — কী দেখানো হয় ও কী সিমুলেটেড', 'Six fictional cases — what each shows and what is simulated')),
        h('p', { className: 'g-muted', style: { margin: 0 } }, tx('সব নাম, দলিল ও সংখ্যা কাল্পনিক। প্রতিটি কেসের অবস্থা ডেমো ডাটাবেস থেকে নেওয়া; গাইডেড ডেমো এগোলে অবস্থা বদলায়।', 'All names, deeds and numbers are fictional. Each case’s status is read from the demo database and changes as the guided demo progresses.'))),
      h('div', { className: 'g-cases', role: 'tablist' }, CASES.map((x) => { const s = caseStatus(x.id); return h('button', { key: x.id, type: 'button', role: 'tab', 'aria-selected': x.id === sel, className: 'g-case', onClick: () => setSel(x.id), 'data-testid': `case-${x.id.toLowerCase()}` },
        h('span', { className: 'id' }, x.id), h('span', { className: 'body' }, h('b', null, tx(x.title[0], x.title[1])), h('span', { className: 'g-small g-muted' }, s.text))); })),
      h(Panel, { title: `${tx('কেস', 'Case')} ${c.id} — ${tx(c.title[0], c.title[1])}`, icon: c.icon, 'data-testid': `case-detail-${c.id.toLowerCase()}`, right: h(Chip, { tone: st.tone, 'data-testid': 'case-status' }, st.text) },
        h('div', { style: { display: 'grid', gap: 14 } },
          h('div', { className: 'g-row g-wrap' }, h(Chip, { tone: 'outline' }, tx(c.kind[0], c.kind[1])), h(Chip, { tone: 'amber' }, tx('কাল্পনিক তথ্য', 'Fictional data'))),
          h('p', { style: { margin: 0, fontSize: 16, lineHeight: 1.7 } }, tx(c.what[0], c.what[1])),
          h(Note, { tone: 'amber' }, h('b', null, tx('প্রকৃত বনাম সিমুলেটেড: ', 'Actual vs simulated: ')), tx(c.real[0], c.real[1])),
          c.id === 'A' ? h(CaseA) : null,
          c.id === 'C' ? h('div', { className: 'g-row g-wrap', 'data-testid': 'case-c-photos' }, ['book-07-edge-damage.png', 'book-07-spine.png'].map((f) => h('img', { key: f, src: L.files.fileSrc(`/demo-assets/condition/${f}`), alt: tx('চিত্রিত অবস্থার নমুনা', 'Illustrated condition sample'), style: { height: 180, borderRadius: 8, border: '1px solid #dfe5e2' } }))) : null,
          h('div', { className: 'g-row g-wrap' }, Links({ id: c.id, user })))),
      h(Note, null, tx('কেসগুলো একই ডেমো ডাটাবেস ব্যবহার করে কিন্তু আলাদা রেকর্ডে কাজ করে: B (১২৫৪), E (১২৫৫/১২৫৬), F (৩২০১/৫৪২০)। পুনরায় শুরু করতে উপস্থাপক মেনু → রিসেট।', 'The cases share one demo database but work on separate records: B (1254), E (1255/1256), F (3201/5420). To start again use the presenter menu → Reset.')));
  }

  route('/cases', async () => { const user = await requireUser(); return h(Cases, { user }); });
})();
