/*
 * LRMAP guided workflow layer — OCR, text review, archive, custody return and monitoring, plus routing glue to the
 * existing maker / checker / approver / search screens of the bundle:
 *   /w/read/:deedId                     OCR (checksum-bound sample result, or manual transcription)
 *   /w/text/:deedId                     Maker text review (raw OCR text immutable; suggested metadata updates)
 *   /w/indexing/:deedId                 bundle MakerWorkspace + text ↔ metadata consistency panel
 *   /w/review/:deedId, /w/approval/:deedId   bundle Checker / Approver workspaces + consistency status
 *   /w/archived/:deedId                 archive package
 *   /w/search, /w/lineage               bundle search (same-parcel + reviewed-text) and lineage
 *   /w/records/:bookId/return           book return (Record Keeper)
 *   /w/dashboard                        Project Director dashboard
 */
(function () {
  'use strict';
  const G = window.LRMAP && window.LRMAP.guided;
  if (!G) return;
  const { h, R, L, Icon, tx, num, toBn, toAscii, t, fmt, cx, BOOK, DEED, BATCH, STEPS, userById, userForRole, uname, roleName,
    useRun, Btn, Chip, Panel, Note, TaskHead, ActionBar, DoneBanner, WrongRole, Waiting, ConsistencyPanel, route, requireUser } = G;
  const { repo, reference } = L;
  const FX = () => L.fixtures.SIMULATED_OCR_1254;
  const fv = (f) => (f && f.state === 'value' && f.value ? f.value : f && f.state && f.state !== 'value' ? `[${t(`common.${f.state === 'illegible' ? 'illegible' : f.state === 'not_applicable' ? 'not_applicable' : 'unknown'}`)}]` : '—');
  const deedLabel = (d) => `${num(d.deedNo)}/${num(d.year)}`;
  const viewerPages = (d) => d.capture.pages.filter((p) => !p.missing).map((p) => ({ seq: p.seq, src: p.masterUrl, enhancedSrc: p.derivativeUrl || null, width: p.width, height: p.height }));
  const watermarkFor = (user) => ({ name: uname(user), role: roleName(user.role) });
  const isFocus = (d) => !!d && d.id === G.focusDeedId();
  /** Prepared OCR highlights exist only for the exact sample images (SHA-256 manifest), never for other uploads. */
  const bound = (d) => !!d && !d.manualTranscription && L.fixtures.sampleBinding(d).primary1254;
  function ocrHighlights(d) {
    if (!bound(d) || d.textReview?.source === 'MANUAL') return [];
    const fx = FX();
    return [
      ...fx.lowConfidenceWords.map((w, i) => ({ id: `lw${i}`, page: w.page, region: w.region, tone: 'amber', label: tx('অনিশ্চিত', 'Uncertain') })),
      ...fx.unreadableRegions.map((u, i) => ({ id: `ur${i}`, page: u.page, region: u.region, tone: 'red', label: tx('অস্পষ্ট', 'Unreadable') })),
    ];
  }
  function Marked({ text, words }) {
    if (!words.length) return h('span', null, text);
    const esc = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length);
    const parts = text.split(new RegExp(`(${esc.join('|')})`, 'g'));
    return h(R.Fragment, null, parts.map((p, i) => (words.includes(p) ? h('mark', { key: i, className: 'g-mark', title: tx('অনিশ্চিত শব্দ — মূল স্ক্যানের সাথে মিলিয়ে দেখুন', 'Uncertain word — check against the scan') }, p) : h(R.Fragment, { key: i }, p))));
  }
  function PageTabs({ pages, page, setPage, edited, testId }) {
    return h('div', { className: 'g-pagetabs', role: 'tablist', 'data-testid': testId }, pages.map((p) => h('button', { key: p, type: 'button', role: 'tab', 'aria-selected': p === page, className: edited && edited.includes(p) ? 'edited' : '', onClick: () => setPage(p), 'data-testid': `${testId}-${p}` }, num(p))));
  }

  // ================================================================== OCR
  function Read({ user, deed }) {
    const { run, busy } = useRun();
    const [page, setPage] = R.useState(1);
    const [tab, setTab] = R.useState('text');
    const [active, setActive] = R.useState(null);
    const spot = (id) => { setActive(null); requestAnimationFrame(() => setActive(id)); };
    const step = isFocus(deed) ? 'ocr' : null;
    if (!deed || !G.stageAtLeast(deed, 'ocr_pending')) return h('div', { className: 'g-task' }, h(TaskHead, { step: 'ocr' }), h(Waiting, { title: tx('দলিল বিভাজনের অপেক্ষায়', 'Waiting for deed separation'), body: tx('বিভাজনের পর দলিল খসড়া এখানে আসবে।', 'The deed draft arrives here after separation.') }));
    if (!['so', 'maker'].includes(user.role)) return h('div', { className: 'g-task' }, h(TaskHead, { step: 'ocr' }), h(WrongRole, { role: 'so' }));
    const supported = bound(deed);
    const manual = deed.textReview?.source === 'MANUAL' || deed.manualTranscription;
    const ran = !!deed.ocrPreview || (!!deed.textReview && !manual);
    const sent = !!deed.textReview?.sentAt;
    const fx = supported && !manual ? FX() : null;
    const pages = viewerPages(deed);
    const transcript = fx ? fx.pageTranscripts.find((p) => p.page === page) : null;
    const words = fx ? fx.lowConfidenceWords.filter((w) => w.page === page).map((w) => w.word) : [];
    const unread = fx ? fx.unreadableRegions.map((u, i) => ({ ...u, id: `ur${i}` })).filter((u) => u.page === page) : [];
    const wordObjs = fx ? fx.lowConfidenceWords.map((w, i) => ({ ...w, id: `lw${i}` })).filter((w) => w.page === page) : [];
    const regionN = fx ? fx.lowConfidenceWords.length + fx.unreadableRegions.length : 0;
    const pg = deed.capture.pages.find((p) => p.seq === page);
    const rec = pg ? L.fixtures.OCR_RECORDED[pg.masterUrl] : null;
    const recorded = rec && pg && L.files.publicSha[pg.masterUrl] === pg.masterSha256 ? rec : null;
    const tile = (on, icon, title, sub) => h('div', { className: cx('st', on && 'on'), title: typeof sub === 'string' ? `${title} — ${sub}` : title }, h('span', { className: 'ic' }, h(Icon, { name: icon })), h('div', null, h('b', null, title), h('div', { className: 'g-small g-muted' }, sub)));
    const manualBtn = h(Btn, { size: supported ? undefined : 'lg', kind: supported ? undefined : 'primary', icon: 'edit', disabled: !!busy || sent, 'data-testid': 'ocr2-manual', onClick: () => run({ type: 'guided.ocr.manual', deedId: deed.id }, tx('ম্যানুয়াল ট্রান্সক্রিপশনের জন্য মেকারের কাছে পাঠানো হয়েছে', 'Sent to the Maker for manual transcription')) }, tx('ম্যানুয়াল ট্রান্সক্রিপশনে পাঠান', 'Send for manual transcription'));
    return h('div', { className: 'g-task' },
      h(TaskHead, { step, title: step ? undefined : `${tx('OCR — দলিল', 'OCR — deed')} ${deedLabel(deed)}`, desc: tx('স্ক্যান করা ইমেজ থেকে বাংলা টেক্সট শনাক্ত করা হয়। প্রস্তুত (সিমুলেটেড) ফলাফল শুধু সেই নমুনা ইমেজের জন্য দেখানো হয় যার SHA-256 নমুনা ম্যানিফেস্টের সাথে হুবহু মেলে। অন্য যেকোনো ইমেজের জন্য ম্যানুয়াল ট্রান্সক্রিপশন।', 'Bangla text is recognized from the scanned images. A prepared (simulated) result is shown only for sample images whose SHA-256 exactly matches the sample manifest. Any other image goes to manual transcription.') }),
      h('div', { className: 'g-pipe', 'data-testid': 'ocr-pipeline' },
        tile(true, 'image', tx('স্ক্যান করা ইমেজ', 'Scanned image'), `${num(pages.length)} ${tx('পৃষ্ঠা', 'pages')}`), h('span', { className: 'arr' }, '→'),
        tile(ran && !manual, 'layers', tx('টেক্সট অঞ্চল', 'Text regions'), ran && !manual ? tx(`${toBn(regionN)}টি চিহ্নিত অঞ্চল (প্রস্তুত ফিক্সচার)`, `${regionN} marked regions (prepared fixture)`) : manual ? tx('প্রযোজ্য নয়', 'Not applicable') : '—'), h('span', { className: 'arr' }, '→'),
        tile(ran || manual, manual ? 'edit' : 'cpu', manual ? tx('ম্যানুয়াল ট্রান্সক্রিপশন', 'Manual transcription') : tx('টেক্সট শনাক্তকরণ', 'Text recognition'), manual ? tx('মেকার স্ক্যান দেখে টেক্সট লিখবেন', 'The Maker types the text from the scan') : ran ? tx('সিমুলেটেড ফলাফল (নমুনা চেকসাম মিলেছে)', 'Simulated result (sample checksum matched)') : tx('চালানো হয়নি', 'Not run yet')), h('span', { className: 'arr' }, '→'),
        tile(ran || manual, 'text', tx('OCR টেক্সট', 'OCR text'), ran ? `${num(fx ? fx.pageTranscripts.length : pages.length)} ${tx('পৃষ্ঠা', 'pages')}` : manual ? tx('মেকারের কাজের সারিতে', 'In the Maker’s queue') : '—'), h('span', { className: 'arr' }, '→'),
        tile(!!sent, 'list', tx('মেটাডেটা প্রস্তাব', 'Metadata suggestions'), tx('মেকারের রিভিউয়ের পরে, সম্মতিসহ', 'After the Maker’s review, with consent'))),
      !supported && !manual ? h(Note, { tone: 'amber', 'data-testid': 'ocr-unsupported' }, h('b', null, tx('এই ইমেজের জন্য অফলাইন OCR ফলাফল নেই। ', 'No offline OCR result for these images. ')), tx('ইমেজের চেকসাম কোনো অনুমোদিত নমুনার সাথে মেলেনি, তাই কোনো প্রস্তুত টেক্সট দেখানো হবে না; এই অফলাইন প্রোটোটাইপ ব্রাউজারে OCR ইঞ্জিন চালায় না। দলিলটি ম্যানুয়াল ট্রান্সক্রিপশনে পাঠান।', 'The image checksums match no approved sample, so no prepared text is shown; this offline prototype does not run an OCR engine in the browser. Send the deed for manual transcription.')) : null,
      h(G.CaseChooser, { scene: 'ocr' }),
      h('div', { className: 'g-split' },
        h(L.ui.DocumentViewer, { pages, page, onPageChange: setPage, highlights: ran ? ocrHighlights(deed) : [], activeHighlightId: active, watermark: watermarkFor(user), badge: ran ? tx('সিমুলেটেড OCR', 'Simulated OCR') : null, className: 'g-viewer-h', testId: 'ocr2-viewer' }),
        manual ? h(Panel, { title: tx('ম্যানুয়াল ট্রান্সক্রিপশন', 'Manual transcription'), icon: 'edit', 'data-testid': 'ocr2-manual-panel' }, h('p', { className: 'g-muted', style: { margin: 0 } }, tx('মেকার প্রতিটি পৃষ্ঠার টেক্সট স্ক্যান দেখে লিখবেন; অপাঠ্য অংশে [অস্পষ্ট] চিহ্ন দেবেন। কোনো আস্থা স্কোর নেই।', 'The Maker types each page from the scan and marks unreadable parts [illegible]. There is no confidence score.')))
          : !supported ? h(Panel, { title: tx('পরবর্তী কাজ', 'Next action'), icon: 'edit', 'data-testid': 'ocr2-no-result' }, h('div', { style: { display: 'grid', gap: 14 } }, h('p', { className: 'g-muted', style: { margin: 0 } }, tx('হাতের লেখা, ক্ষতিগ্রস্ত বা অসমর্থিত নথির জন্য এটিই নির্ধারিত পথ।', 'This is the defined path for handwritten, damaged or unsupported records.')), manualBtn))
            : !ran ? h(Panel, { title: tx('টেক্সট শনাক্তকরণ', 'Text recognition'), icon: 'cpu', 'data-testid': 'ocr2-run-panel' },
              h('div', { style: { display: 'grid', gap: 14 } },
                h(Note, { tone: 'amber' }, h('b', null, tx('স্বচ্ছতা: ', 'Transparency: ')), tx('এটি হাতের লেখা-ধাঁচের কাল্পনিক নমুনা দলিল। সব ৮ পৃষ্ঠার SHA-256 নমুনা ম্যানিফেস্টের সাথে মিলেছে, তাই প্রস্তুত সিমুলেটেড OCR ফলাফল দেখানো যাবে — এটি প্রকৃত ইঞ্জিনের আউটপুট নয় এবং এর কোনো আস্থা স্কোর নেই।', 'This is a fictional handwriting-style sample deed. All 8 page checksums match the sample manifest, so the prepared simulated OCR result can be shown — it is not engine output and has no confidence score.')),
                h(Btn, { kind: 'primary', size: 'lg', icon: 'cpu', disabled: !!busy, 'data-testid': 'ocr2-run', onClick: () => run({ type: 'guided.ocr.run', deedId: deed.id }, tx('টেক্সট শনাক্তকরণ সম্পন্ন (সিমুলেটেড)', 'Text recognition complete (simulated)')) }, tx('টেক্সট শনাক্তকরণ চালান', 'Run text recognition')),
                h('div', { className: 'g-small g-muted' }, tx('অথবা: ', 'Or: '), manualBtn)))
              : h(Panel, { title: tx('OCR টেক্সট', 'OCR text'), icon: 'text', 'data-testid': 'ocr2-results', right: h(Chip, { tone: 'amber' }, tx('সিমুলেটেড', 'Simulated')) },
                h('div', { className: 'g-tabs', style: { marginTop: -8 } }, [['text', tx('পৃষ্ঠার টেক্সট', 'Page text')], ['summary', tx('সারসংক্ষেপ', 'Summary')], ['engine', tx('রেকর্ড করা ইঞ্জিন আউটপুট', 'Recorded engine output')]].map(([k, l]) =>
                  h('button', { key: k, type: 'button', role: 'tab', 'aria-selected': tab === k, onClick: () => setTab(k), 'data-testid': `ocr2-tab-${k}` }, l))),
                tab === 'text' ? h('div', { style: { display: 'grid', gap: 12 } },
                  h(PageTabs, { pages: fx.pageTranscripts.map((p) => p.page), page, setPage, testId: 'ocr2-page' }),
                  h('pre', { className: 'g-pre', 'data-testid': 'ocr2-transcript' }, transcript ? h(Marked, { text: transcript.text, words }) : '—'),
                  wordObjs.length ? h('div', { className: 'g-small', 'data-testid': 'ocr2-uncertain' }, h('b', null, tx('অনিশ্চিত শব্দ (ক্লিক করলে স্ক্যানে অঞ্চল দেখাবে): ', 'Uncertain words (click to show the region on the scan): ')), wordObjs.map((w) => h('button', { key: w.id, type: 'button', className: 'g-mark', style: { border: 0, marginRight: 6, cursor: 'pointer', font: 'inherit' }, onClick: () => spot(w.id), 'data-testid': `ocr2-word-${w.id}` }, w.word))) : null,
                  unread.length ? h('div', { style: { display: 'grid', gap: 6 } }, unread.map((u) => h('div', { key: u.id, className: 'g-row g-small' }, h('span', { className: 'g-unread' }, tx('অস্পষ্ট অংশ', 'Unreadable section')), h('span', { className: 'g-grow' }, tx(u.note_bn, u.note_en)), h(Btn, { size: 'sm', kind: 'ghost', onClick: () => spot(u.id), 'data-testid': `ocr2-region-${u.id}` }, tx('স্ক্যানে দেখুন', 'Show on scan'))))) : null,
                  h('div', { className: 'g-small g-muted' }, tx('প্রোডাকশন লক্ষ্য (বাস্তবায়িত নয়): অনুমোদিত প্রি-ট্রেইনড বাংলা HTR মডেল সরকারি অনুমতিতে স্থানীয়ভাবে ফাইন-টিউন; স্থানীয় LLM শুধু কাঠামোবদ্ধ খসড়া দেয়, সিদ্ধান্ত নয়।', 'Production target (not implemented): approved pretrained Bangla HTR models fine-tuned locally with government permission; a local LLM drafts structured fields only and never decides.')))
                  : tab === 'summary' ? h('dl', { className: 'g-kv', 'data-testid': 'ocr2-summary' },
                    h('dt', null, tx('ধরন', 'Mode')), h('dd', null, tx('সিমুলেটেড OCR (প্রস্তুত ফিক্সচার)', 'Simulated OCR (prepared fixture)')),
                    h('dt', null, tx('বাঁধাই', 'Binding')), h('dd', null, tx('৮টি পৃষ্ঠার SHA-256 নমুনা ম্যানিফেস্টের সাথে মিলেছে', 'SHA-256 of all 8 pages matches the sample manifest')),
                    h('dt', null, tx('অনিশ্চিত শব্দ', 'Uncertain words')), h('dd', null, num(fx.lowConfidenceWords.length)),
                    h('dt', null, tx('অস্পষ্ট অংশ', 'Unreadable sections')), h('dd', null, num(fx.unreadableRegions.length)),
                    h('dt', null, tx('আস্থা স্কোর', 'Confidence')), h('dd', { style: { fontWeight: 400 } }, tx('দেখানো হয় না — সিমুলেটেড ফলাফল কোনো ইঞ্জিন পরিমাপ করেনি।', 'Not shown — no engine measured the simulated result.')))
                    : h('div', { style: { display: 'grid', gap: 10 }, 'data-testid': 'ocr2-engine' },
                      h(Note, { tone: 'green' }, tx('প্রকৃত ফলাফল: প্রোটোটাইপ প্যাকেজ করার সময় tesseract.js (বাংলা মডেল) দিয়ে এই একই ইমেজে চালানো হয়েছিল এবং রেকর্ড করা হয়েছে। আস্থা স্কোর ইঞ্জিনের নিজস্ব পরিমাপ। হাতের লেখা-ধাঁচের পৃষ্ঠায় ফলাফল দুর্বল — এ কারণেই মানুষের রিভিউ বাধ্যতামূলক।', 'Real result: tesseract.js (Bangla model) was run on this same image when the prototype was packaged, and the output recorded. The confidence is the engine’s own measurement. Results on handwriting-style pages are poor — which is why human review is mandatory.')),
                      h(PageTabs, { pages: pages.map((p) => p.seq), page, setPage, testId: 'ocr2-engine-page' }),
                      recorded ? h('div', { className: 'g-small' }, h('b', null, recorded.engine), ` · ${tx('ইঞ্জিনের গড় আস্থা', 'engine mean confidence')} ${num(Math.round(recorded.confidence))}`) : null,
                      h('pre', { className: 'g-pre', style: { fontSize: 13.5, maxHeight: 360, overflow: 'auto', background: '#fafbfa', padding: 12, borderRadius: 8 } }, recorded ? recorded.text : tx('এই পৃষ্ঠার রেকর্ড করা ফলাফল নেই।', 'No recorded result for this page.'))))),
      sent ? h(DoneBanner, { testId: 'ocr2-done' }, manual ? tx(`ম্যানুয়াল ট্রান্সক্রিপশনের জন্য মেকারের কাছে পাঠানো হয়েছে — ${fmt(deed.textReview.sentAt)}।`, `Sent to the Maker for manual transcription — ${fmt(deed.textReview.sentAt)}.`) : tx(`OCR টেক্সট মেকারের কাছে পাঠানো হয়েছে — ${fmt(deed.textReview.sentAt)}।`, `OCR text sent to the Maker — ${fmt(deed.textReview.sentAt)}.`)) : null,
      supported && !manual ? h(ActionBar, { hint: sent ? tx('এই ধাপ সম্পন্ন।', 'This step is complete.') : ran ? tx('ফলাফল দেখে মেকারের কাছে পাঠান।', 'Review the result, then send it to the Maker.') : tx('আগে টেক্সট শনাক্তকরণ চালান।', 'Run text recognition first.') },
        h(Btn, { kind: 'primary', size: 'lg', icon: 'arrowR', disabled: sent || !ran || !!busy, 'data-testid': 'ocr2-send', onClick: () => run({ type: 'guided.ocr.send', deedId: deed.id }, tx('OCR টেক্সট মেকারের কাছে পাঠানো হয়েছে', 'OCR text sent to the Maker')) }, tx('মেকারের কাছে পাঠান', 'Send to Maker'))) : null);
  }

  // ================================================================== maker text review
  const FIELD_LABEL = { dag: ['দাগ নং', 'Dag no.'], khatian: ['খতিয়ান নং', 'Khatian no.'] };
  function TextReview({ user, deed }) {
    const { run, busy } = useRun();
    const toast = L.ui.useToast();
    const tr = deed && deed.textReview;
    const [page, setPage] = R.useState(1);
    const [mode, setMode] = R.useState('edit');
    const [texts, setTexts] = R.useState(() => {
      if (!tr) return {};
      const src = tr.reviewed ? Object.fromEntries(tr.reviewed.map((p) => [p.page, p.text])) : {};
      return Object.fromEntries(tr.raw.map((p) => [p.page, src[p.page] ?? tr.draft?.[p.page] ?? p.text]));
    });
    const [active, setActive] = R.useState(null);
    const [sugg, setSugg] = R.useState(null);
    const suggRef = R.useRef(null);
    // I-07: the suggested-update card opens in view with focus on its first choice, never silently below the fold.
    R.useEffect(() => { if (!sugg || !suggRef.current) return; suggRef.current.scrollIntoView({ block: 'center' }); const f = suggRef.current.querySelector('input, button'); if (f) f.focus({ preventScroll: true }); }, [!!sugg]);
    const [accept, setAccept] = R.useState({});
    const [markKind, setMarkKind] = R.useState('illegible');
    const [markReason, setMarkReason] = R.useState('');
    const areaRef = R.useRef(null);
    const step = isFocus(deed) ? 'text' : null;
    if (!tr) return h('div', { className: 'g-task' }, h(TaskHead, { step: 'text' }), h(Waiting, { title: tx('OCR টেক্সটের অপেক্ষায়', 'Waiting for OCR text'), body: tx('স্ক্যানিং অপারেটর টেক্সট পাঠালে এখানে আসবে।', 'It arrives once the Scanning Operator sends the text.') }));
    if (user.role !== 'maker') return h('div', { className: 'g-task' }, h(TaskHead, { step: 'text' }), h(WrongRole, { role: 'maker' }));
    const done = !!tr.reviewedAt;
    const manual = tr.source === 'MANUAL';
    const fx = !manual && bound(deed) ? FX() : null;
    const raw = tr.raw.find((p) => p.page === page)?.text || '';
    const words = fx ? fx.lowConfidenceWords.map((w, i) => ({ ...w, id: `lw${i}` })).filter((w) => w.page === page) : [];
    const unread = fx ? fx.unreadableRegions.map((u, i) => ({ ...u, id: `ur${i}` })).filter((u) => u.page === page) : [];
    const edited = tr.raw.filter((p) => texts[p.page] !== p.text).map((p) => p.page);
    const empty = tr.raw.filter((p) => !(texts[p.page] || '').trim()).map((p) => p.page);
    const persist = (pg) => { if (!done && texts[pg] !== (tr.draft?.[pg] ?? tr.raw.find((x) => x.page === pg)?.text)) void L.act.performAction({ type: 'guided.text.save', deedId: deed.id, page: pg, text: texts[pg] }); };
    const focus = (id) => { setActive(null); requestAnimationFrame(() => setActive(id)); };
    const MARKS = { illegible: ['অস্পষ্ট', 'ILLEGIBLE'], unknown: ['অজানা', 'UNKNOWN'], not_applicable: ['প্রযোজ্য নয়', 'NOT_APPLICABLE'] };
    const prepMarker = (id, note) => { setMarkKind('illegible'); setMarkReason(note || ''); if (id) focus(id); };
    const insertMarker = () => {
      const reason = markReason.trim();
      if (!reason) return;
      const el = areaRef.current;
      const marker = `[${MARKS[markKind][0]} (${MARKS[markKind][1]}): ${reason}]`;
      const cur = texts[page] || '';
      const pos = el ? el.selectionStart : cur.length;
      setTexts({ ...texts, [page]: cur.slice(0, pos) + marker + cur.slice(pos) });
      setMarkReason('');
    };
    const markBar = h('div', { className: 'g-row g-wrap g-small', style: { alignItems: 'flex-end', gap: 8 }, 'data-testid': 'text-markbar' },
      h('label', null, h('span', { className: 'g-label' }, tx('চিহ্ন', 'Mark')), h('select', { className: 'g-select', value: markKind, disabled: done || mode !== 'edit', onChange: (e) => setMarkKind(e.target.value), 'data-testid': 'text-mark-kind' },
        Object.entries(MARKS).map(([k, [bn, en]]) => h('option', { key: k, value: k }, `${bn} · ${en}`)))),
      h('label', { className: 'g-grow' }, h('span', { className: 'g-label' }, tx('কারণ (আবশ্যক)', 'Reason (required)')), h('input', { className: 'g-input', value: markReason, disabled: done || mode !== 'edit', placeholder: tx('যেমন: কালি মুছে গেছে, ভাঁজে ঢাকা', 'e.g. ink worn away, hidden in the fold'), onChange: (e) => setMarkReason(e.target.value), 'data-testid': 'text-mark-reason' })),
      h(Btn, { size: 'sm', disabled: done || mode !== 'edit' || !markReason.trim(), onClick: insertMarker, 'data-testid': 'text-mark-insert' }, tx('কার্সরের জায়গায় যোগ করুন', 'Insert at the cursor')));
    const rawLines = (raw || '').split('\n');
    const revLines = (texts[page] || '').split('\n');
    const finish = async () => {
      const chosen = (sugg || []).filter((s) => accept[s.path]);
      if (chosen.length) {
        const ok = await run({ type: 'maker.saveDraft', deedId: deed.id, changes: chosen.map((s) => ({ path: s.path, state: 'value', value: s.to, sourcePage: s.page })), reason: tx('রিভিউ করা টেক্সট অনুযায়ী (মেকারের সম্মতিতে)', 'From the reviewed text (agreed by the Maker)') });
        if (!ok) return;
      }
      const ok2 = await run({ type: 'guided.text.confirm', deedId: deed.id, pages: texts }, tx('রিভিউ করা টেক্সট নিশ্চিত হয়েছে', 'Reviewed text confirmed'));
      if (ok2) { setSugg(null); if (chosen.length) toast('success', tx(`${toBn(chosen.length)}টি মেটাডেটা ঘর হালনাগাদ — রিভিশন ইতিহাসে সংরক্ষিত`, `${chosen.length} metadata field(s) updated — kept in the revision history`)); }
    };
    const onConfirm = () => {
      persist(page);
      const s = G.suggestFromText(deed, texts);
      if (s.length && !sugg) { setSugg(s); setAccept({}); return; }
      void finish();
    };
    return h('div', { className: 'g-task' },
      h(TaskHead, { step, title: step ? undefined : `${tx('টেক্সট রিভিউ — দলিল', 'Text review — deed')} ${deedLabel(deed)}`, desc: manual ? tx('এই দলিলের জন্য OCR ফলাফল নেই। বাঁ দিকের স্ক্যান দেখে প্রতিটি পৃষ্ঠার টেক্সট লিখুন; অপাঠ্য অংশে [অস্পষ্ট] লিখুন।', 'There is no OCR result for this deed. Type each page from the scan on the left; write [illegible] for unreadable parts.') : tx('বাঁ দিকে মূল নথি, ডান দিকে সম্পাদনযোগ্য টেক্সট। অনিশ্চিত শব্দ ও অস্পষ্ট অংশ স্ক্যানের সাথে মিলিয়ে ঠিক করুন। কাঁচা OCR টেক্সট অপরিবর্তিত থাকে; প্রতিটি পরিবর্তন রিভিশন ইতিহাসে যায়।', 'The original is on the left and the editable text on the right. Correct uncertain words and unreadable sections against the scan. The raw OCR text stays unchanged; every change goes to the revision history.') }),
      manual ? h(Note, { tone: 'blue', 'data-testid': 'text-manual' }, h('b', null, tx('ম্যানুয়াল ট্রান্সক্রিপশন। ', 'Manual transcription. ')), tx('কোনো প্রস্তুত টেক্সট বা আস্থা স্কোর নেই। সব পৃষ্ঠা পূরণ না হলে নিশ্চিত করা যাবে না।', 'No prepared text or confidence score. It cannot be confirmed until every page is filled in.')) : null,
      h('div', { className: 'g-split' },
        h(L.ui.DocumentViewer, { pages: viewerPages(deed), page, onPageChange: setPage, highlights: ocrHighlights(deed), activeHighlightId: active, watermark: watermarkFor(user), badge: null, className: 'g-viewer-h', testId: 'text-viewer' }),
        h(Panel, { title: manual ? tx('ট্রান্সক্রিপশন', 'Transcription') : tx('টেক্সট রিভিউ', 'Text review'), icon: 'edit', 'data-testid': 'text-panel', right: manual ? null : h('div', { className: 'g-row', style: { gap: 4 } },
          h(Btn, { size: 'sm', kind: mode === 'edit' ? 'primary' : undefined, 'data-testid': 'text-mode-edit', onClick: () => setMode('edit') }, tx('রিভিউ করা টেক্সট', 'Reviewed text')),
          h(Btn, { size: 'sm', kind: mode === 'raw' ? 'primary' : undefined, 'data-testid': 'text-mode-raw', onClick: () => setMode('raw') }, tx('কাঁচা OCR টেক্সট', 'Raw OCR text')),
          h(Btn, { size: 'sm', kind: mode === 'compare' ? 'primary' : undefined, 'data-testid': 'text-mode-compare', onClick: () => { persist(page); setMode('compare'); } }, tx('তুলনা', 'Compare'))) },
          h('div', { style: { display: 'grid', gap: 12 } },
            h(PageTabs, { pages: tr.raw.map((p) => p.page), page, setPage: (p) => { persist(page); setPage(p); }, edited, testId: 'text-page' }),
            mode === 'compare' && !manual ? h('div', { 'data-testid': 'text-compare' }, h(Note, null, tx('বাঁয়ে কাঁচা OCR (সংস্করণ ১), ডানে আপনার রিভিউ করা টেক্সট। বদলানো লাইন চিহ্নিত।', 'Raw OCR (version 1) on the left, your reviewed text on the right. Changed lines are marked.')),
              h('div', { className: 'g-cmp' }, Array.from({ length: Math.max(rawLines.length, revLines.length) }, (_, i) => {
                const a = rawLines[i] ?? ''; const b = revLines[i] ?? ''; const ch = a !== b;
                return h(R.Fragment, { key: i }, h('div', { className: cx('a', ch && 'ch') }, a || ' '), h('div', { className: cx('b', ch && 'ch'), 'data-testid': ch ? `text-compare-changed-${i}` : undefined }, b || ' '));
              })))
            : mode === 'raw' && !manual ? h('div', null, h(Note, null, tx('সংস্করণ ১ — কাঁচা OCR টেক্সট (শুধু পড়া যায়, অপরিবর্তিত)', 'Version 1 — raw OCR text (read-only, unchanged)')), h('pre', { className: 'g-pre', style: { marginTop: 10 }, 'data-testid': 'text-raw' }, h(Marked, { text: raw, words: words.map((w) => w.word) })))
              : h('textarea', { ref: areaRef, className: 'g-textedit', value: texts[page] || '', readOnly: done, placeholder: manual ? tx('স্ক্যান দেখে এই পৃষ্ঠার টেক্সট লিখুন…', 'Type the text of this page from the scan…') : '', onChange: (e) => setTexts({ ...texts, [page]: e.target.value }), onBlur: () => persist(page), 'data-testid': 'text-edit', 'aria-label': tx('রিভিউ করা টেক্সট', 'Reviewed text') }),
            h('div', { style: { display: 'grid', gap: 6 } },
              markBar,
              manual ? h('div', { className: 'g-row g-small' }, h('span', { className: 'g-grow g-muted' }, empty.length ? tx(`খালি পৃষ্ঠা: ${empty.map(toBn).join(', ')}`, `Empty pages: ${empty.join(', ')}`) : tx('সব পৃষ্ঠা পূরণ হয়েছে।', 'All pages filled in.')))
                : words.length ? h('div', { className: 'g-small', 'data-testid': 'text-uncertain' }, h('b', null, tx('অনিশ্চিত শব্দ (স্ক্যানে দেখুন): ', 'Uncertain words (check on the scan): ')),
                  words.map((w) => { const fixed = !(texts[page] || '').includes(w.word); return h('button', { key: w.id, type: 'button', className: cx('g-mark', fixed && 'is-fixed'), style: { border: 0, marginRight: 6, cursor: 'pointer', font: 'inherit' }, onClick: () => focus(w.id), 'data-testid': `text-word-${w.id}`, title: fixed ? tx('রিভিউ করা টেক্সটে সংশোধিত — কাঁচা OCR অপরিবর্তিত', 'Corrected in the reviewed text — raw OCR unchanged') : undefined }, fixed ? `${w.word} → ${tx('সংশোধিত', 'corrected')}` : w.word); })) : h('div', { className: 'g-small g-muted' }, tx('এই পৃষ্ঠায় অনিশ্চিত শব্দ নেই।', 'No uncertain words on this page.')),
              unread.map((u) => h('div', { key: u.id, className: 'g-row g-small', 'data-testid': `text-unreadable-${u.id}` }, h('span', { className: 'g-unread' }, tx('অস্পষ্ট', 'Illegible')), h('span', { className: 'g-grow' }, tx(u.note_bn, u.note_en)),
                h(Btn, { size: 'sm', kind: 'ghost', disabled: done || mode !== 'edit', onClick: () => prepMarker(u.id, tx(u.note_bn, u.note_en)), 'data-testid': `text-insert-${u.id}` }, tx('স্ক্যানে দেখুন ও চিহ্ন প্রস্তুত করুন', 'Show on scan and prepare a mark')))))))),
      sugg && !done ? h('div', { ref: suggRef }, h(Panel, { title: tx('মেটাডেটা হালনাগাদের প্রস্তাব', 'Suggested metadata updates'), icon: 'list', 'data-testid': 'text-suggest' },
        h('p', { className: 'g-muted', style: { marginTop: 0 } }, tx('আপনার টেক্সট সংশোধন নিচের মেটাডেটা ঘরকে প্রভাবিত করে। আপনি সম্মতি না দিলে কোনো ঘর বদলাবে না; উৎস পৃষ্ঠা একই থাকবে।', 'Your text correction affects the metadata fields below. Nothing changes unless you agree; the source page stays the same.')),
        sugg.map((s) => h('label', { key: s.path, className: 'g-check', 'data-testid': `text-suggest-${s.field}` }, h('input', { type: 'checkbox', checked: !!accept[s.path], onChange: (e) => setAccept({ ...accept, [s.path]: e.target.checked }), 'data-testid': `text-suggest-accept-${s.field}` }),
          h('span', null, h('b', null, tx(FIELD_LABEL[s.field][0], FIELD_LABEL[s.field][1])), ` (${tx('পৃ.', 'p.')} ${num(s.page)}): `, h('s', null, s.from), ' → ', h('b', null, s.to)))),
        h('div', { className: 'g-row', style: { marginTop: 10 } }, h(Btn, { kind: 'primary', icon: 'check', disabled: !!busy, 'data-testid': 'text-suggest-apply', onClick: () => void finish() }, tx('নিশ্চিত করুন (চিহ্নিত ঘর হালনাগাদ হবে)', 'Confirm (ticked fields are updated)')), h(Btn, { kind: 'ghost', onClick: () => setSugg(null), 'data-testid': 'text-suggest-cancel' }, tx('ফিরে যান', 'Back'))))) : null,
      done ? h(DoneBanner, { testId: 'text-done' }, tx(`রিভিউ করা টেক্সট নিশ্চিত — ${fmt(tr.reviewedAt)} · সংশোধিত পৃষ্ঠা: ${tr.changedPages?.length ? tr.changedPages.map(toBn).join(', ') : 'নেই'}।`, `Reviewed text confirmed — ${fmt(tr.reviewedAt)} · pages changed: ${tr.changedPages?.length ? tr.changedPages.join(', ') : 'none'}.`)) : null,
      h(ActionBar, { hint: done ? tx('পরবর্তী: মেটাডেটা ইনডেক্সিং।', 'Next: metadata indexing.') : manual ? tx(`${toBn(tr.raw.length - empty.length)}/${toBn(tr.raw.length)} পৃষ্ঠা লেখা হয়েছে।`, `${tr.raw.length - empty.length}/${tr.raw.length} pages typed.`) : tx(`${toBn(edited.length)}টি পৃষ্ঠা সম্পাদিত · কাঁচা টেক্সট অপরিবর্তিত থাকবে।`, `${edited.length} page(s) edited · the raw text stays unchanged.`) },
        done ? h(L.ui.Link, { href: `/w/indexing/${deed.id}`, className: 'g-btn g-btn-lg', 'data-testid': 'text-open-indexing' }, tx('মেটাডেটা ইনডেক্সিং খুলুন', 'Open metadata indexing')) : null,
        h(Btn, { kind: 'primary', size: 'lg', icon: 'check', disabled: done || !!busy || !!sugg || (manual && empty.length > 0), 'data-testid': 'text-confirm', onClick: onConfirm }, tx('রিভিউ করা টেক্সট নিশ্চিত করুন', 'Confirm reviewed text'))));
  }

  // ================================================================== CR-12: lineage evidence, built from the stored deed references
  const normNo = (v) => toAscii(String(v || '')).replace(/[^0-9]/g, '');
  const normName = (v) => String(v || '').replace(/\s+/g, '').replace(/^(মোঃ|মোছাঃ|মো\.)/, '');
  const namesOf = (d, roles) => d.metadata.parties.filter((p) => roles.includes(p.role)).map((p) => normName(p.name?.value)).filter(Boolean);
  const FROM = ['transferor', 'donor'];
  const TO = ['transferee', 'donee'];
  function evidence(later, earlier) {
    const pl = later.metadata.parcels; const pe = earlier.metadata.parcels;
    const mouza = pl.some((a) => a.mouza?.value && pe.some((b) => b.mouza?.value === a.mouza.value));
    const dag = pl.some((a) => normNo(a.dag?.value) && pe.some((b) => normNo(b.dag?.value) === normNo(a.dag.value)));
    const sellers = namesOf(later, FROM); const buyers = namesOf(earlier, TO);
    const party = sellers.some((n) => buyers.some((m) => n === m || n.includes(m) || m.includes(n)));
    return [['mouza', tx('একই মৌজা', 'Same mouza'), mouza], ['dag', tx('একই দাগ', 'Same dag'), dag], ['party', tx('আগের গ্রহীতা = পরের দাতা', 'Earlier recipient = later transferor'), party]];
  }
  function LineageEvidence({ deed }) {
    if (!deed || !deed.metadata) return null;
    const all = repo.Qd();
    const label = (d) => deedLabel(d);
    const out = deed.metadata.previousDeeds.map((ref) => {
      const no = normNo(ref.deedNumber?.value); const yr = normNo(ref.year?.value);
      const target = ref.linkedDeedId ? repo.bT(ref.linkedDeedId) : all.find((x) => x.id !== deed.id && String(x.deedNo) === no && String(x.year) === yr);
      const state = ref.linkedDeedId ? 'confirmed' : !target ? 'gap' : target.stage === 'published' ? 'candidate' : 'unapproved';
      return { key: ref.id, text: `${fv(ref.deedNumber)}/${fv(ref.year)}`, office: fv(ref.office), page: ref.deedNumber?.source?.page, target, state };
    });
    const inc = all.filter((x) => x.id !== deed.id && x.stage === 'published').flatMap((x) => x.metadata.previousDeeds
      .filter((ref) => ref.linkedDeedId === deed.id || (!ref.linkedDeedId && normNo(ref.deedNumber?.value) === String(deed.deedNo) && normNo(ref.year?.value) === String(deed.year)))
      .map((ref) => ({ key: `${x.id}:${ref.id}`, later: x, state: ref.linkedDeedId === deed.id ? 'confirmed' : deed.stage === 'published' ? 'candidate' : 'pending' })));
    const ST = {
      confirmed: ['green', tx('নিশ্চিত — অনুমোদনকারী মিলিয়েছেন', 'Confirmed — matched by the Approver')],
      candidate: ['amber', tx('সম্ভাব্য মিল — প্রমাণ দেখে অনুমোদনকারী নিশ্চিত করবেন', 'Possible match — the Approver confirms after checking the evidence')],
      unapproved: ['outline', tx('রেকর্ড আছে কিন্তু অনুমোদিত নয় — লিংক হবে না', 'Record exists but is not approved — no link yet')],
      pending: ['outline', tx('এই দলিল অনুমোদিত হলে লিংক প্রস্তাব হবে', 'A link is proposed once this deed is approved')],
      gap: ['red', tx('ডিজিটাল আর্কাইভে নেই — ফাঁক হিসেবে দেখানো হয়', 'Not in the digital archive — shown as a gap')],
    };
    const chips = (ev) => h('div', { className: 'g-row g-wrap', style: { gap: 4 } }, ev.map(([k, l, ok]) => h(Chip, { key: k, tone: ok ? 'green' : 'outline' }, `${ok ? '✓' : '✗'} ${l}`)));
    return h(Panel, { title: tx('বায়া দলিল ও লিংকের প্রমাণ', 'Previous deeds and link evidence'), icon: 'branch', 'data-testid': 'lineage-evidence' },
      h('div', { style: { display: 'grid', gap: 12 } },
        h('div', null, h('b', { className: 'g-small' }, tx('এই দলিলে উল্লিখিত বায়া দলিল', 'Previous deeds cited in this deed')),
          out.length ? h('table', { className: 'g-table', style: { marginTop: 6 } }, h('tbody', null, out.map((r) => h('tr', { key: r.key, 'data-testid': `lineage-out-${r.state}` },
            h('td', null, h('b', null, r.text), h('div', { className: 'g-small g-muted' }, `${r.office}${r.page ? ` · ${tx('উৎস পৃ.', 'source p.')} ${num(r.page)}` : ''}`)),
            h('td', null, h(Chip, { tone: ST[r.state][0] }, ST[r.state][1])),
            h('td', null, r.target ? chips(evidence(deed, r.target)) : h('span', { className: 'g-small g-muted' }, tx('তুলনার জন্য রেকর্ড নেই', 'No record to compare')))))))
            : h('div', { className: 'g-small g-muted', 'data-testid': 'lineage-out-none' }, tx('কোনো বায়া দলিল নথিভুক্ত নেই — উত্তরাধিকার বা অনিবন্ধিত উৎস হতে পারে; মালিকানা অনুমান করা হয় না।', 'No previous deed recorded — it may be inheritance or an unregistered source; no title is inferred.'))),
        h('div', null, h('b', { className: 'g-small' }, tx('পরের যে দলিল এই দলিলকে উল্লেখ করে (প্রকাশিত)', 'Later deeds that cite this deed (published)')),
          inc.length ? h('table', { className: 'g-table', style: { marginTop: 6 } }, h('tbody', null, inc.map((r) => h('tr', { key: r.key, 'data-testid': `lineage-in-${r.state}` },
            h('td', null, h('b', null, label(r.later))), h('td', null, h(Chip, { tone: ST[r.state][0] }, ST[r.state][1])), h('td', null, chips(evidence(r.later, deed)))))))
            : h('div', { className: 'g-small g-muted' }, tx('কোনো প্রকাশিত দলিল এটি উল্লেখ করে না।', 'No published deed cites it.'))),
        h('div', { className: 'g-small g-muted' }, tx('নিয়ম: শুধু নাম বা শুধু দাগ মিললে লিংক হয় না — উল্লিখিত দলিল নং/সাল/অফিস, একই তফসিল ও পক্ষের ধারাবাহিকতা দেখে মানুষ সিদ্ধান্ত নেন। চেকার প্রমাণ যাচাই করেন; অনুমোদনকারী স্পষ্টভাবে নিশ্চিত করেন, নয়তো অমীমাংসিত থাকে।', 'Rule: a name or a dag alone never creates a link — a person decides from the cited deed no./year/office, the same schedule parcel and party continuity. The Checker verifies the evidence; the Approver confirms explicitly, otherwise it stays unresolved.')),
        h(Note, { tone: 'amber' }, tx('এই তালিকা আর্কাইভে পাওয়া নিবন্ধিত দলিল দেখায়। এটি মালিকানার প্রমাণ নয়। উত্তরাধিকার, আদালতের আদেশ ও অন্যত্র নিবন্ধিত দলিল বাদ থাকতে পারে।', 'This view lists registered deeds found in the archive. It is not proof of ownership. Inheritance, court orders and deeds registered elsewhere may be missing.'))));
  }

  // ================================================================== archive package
  function Archived({ user, deed, citedBy, auditCount, book }) {
    const step = isFocus(deed) ? 'archive' : null;
    if (!deed || deed.stage !== 'published') return h('div', { className: 'g-task' }, h(TaskHead, { step: 'archive' }), h(Waiting, { title: tx('চূড়ান্ত অনুমোদনের অপেক্ষায়', 'Waiting for final approval'), body: tx('অ্যাপ্রুভার প্রকাশ করলে আর্কাইভ প্যাকেজ এখানে দেখা যাবে।', 'The archive package appears here once the Approver publishes the record.') }));
    const m = deed.metadata;
    const r = m.registration;
    const parcel = m.parcels[0] || {};
    const parties = m.parties.map((p) => `${fv(p.name)} (${t(`fields.role_${p.role}`)})`);
    const office = reference.RA(deed.officeId);
    const first = deed.capture.pages[0];
    const derivN = deed.capture.pages.filter((p) => p.derivativeUrl).length;
    const canExport = L.wf.canDo(user.role, 'archive.export');
    const ex = (f) => `/api/export?ids=${encodeURIComponent(deed.id)}&format=${f}`;
    const tr = deed.textReview;
    const revN = tr?.revisions?.length || 0;
    const flow = [
      ['book', tx('ভৌত রেকর্ড', 'Physical record'), `${tx('বালাম বই', 'Register')} ${book ? book.bookNo : '—'} · ${tx('বই পৃ.', 'book pp.')} ${deed.digitizedFrom?.bookPages ? `${num(deed.digitizedFrom.bookPages.from)}–${num(deed.digitizedFrom.bookPages.to)}` : '—'}`, null],
      ['image', tx('স্ক্যান করা ইমেজ', 'Scanned images'), `${num(deed.capture.pages.length)} ${tx('মাস্টার', 'masters')} · ${num(derivN)} ${tx('এনহান্সড', 'enhanced')}`, first ? L.files.fileSrc(first.derivativeUrl || first.masterUrl) : null],
      ['text', tx('রিভিউ করা টেক্সট', 'Reviewed text'), tr ? tx(`কাঁচা + রিভিউ করা · ${toBn(revN)}টি রিভিশন`, `Raw + reviewed · ${revN} revision(s)`) : tx('OCR তথ্য', 'OCR data'), null, tr ? ((tr.reviewed || tr.raw)[0]?.text || '').slice(0, 90) : ''],
      ['list', tx('মেটাডেটা', 'Metadata'), `${tx('দাগ', 'Dag')} ${fv(parcel.dag)} · ${tx('খতিয়ান', 'Khatian')} ${fv(parcel.khatian)}`, null],
      ['shield', tx('যাচাইকৃত', 'Verified'), `${roleName('checker')}: ${uname(userById(deed.checkerId))} · ${tx('চক্র', 'cycles')} ${num(deed.reviewCycle)}`, null],
      ['archive', tx('অনুমোদিত আর্কাইভ', 'Approved archive'), deed.recordId, null],
    ];
    const pkg = [
      ['image', tx(`মূল স্ক্যান — ${toBn(deed.capture.pages.length)}টি (SHA-256 ও বই-পৃষ্ঠাসহ)`, `Original scans — ${deed.capture.pages.length} (with SHA-256 and book page)`)],
      ['sliders', tx(`এনহান্সড সংস্করণ — ${toBn(derivN)}টি`, `Enhanced versions — ${derivN}`)],
      ['cpu', tx('কাঁচা OCR টেক্সট (অপরিবর্তিত)', 'Raw OCR text (unchanged)')],
      ['edit', tx(`রিভিউ করা টেক্সট ও ${toBn(revN)}টি রিভিশন`, `Reviewed text and ${revN} revision(s)`)],
      ['list', tx('যাচাইকৃত মেটাডেটা', 'Verified metadata')],
      ['stamp', tx(`অনুমোদন ইতিহাস — ${uname(userById(deed.approverId))}, ${fmt(deed.publishedAt)}`, `Approval history — ${uname(userById(deed.approverId))}, ${fmt(deed.publishedAt)}`)],
      ['branch', tx(`সম্পর্কিত দলিল — বায়া ${toBn(m.previousDeeds.length)}, পরবর্তী উল্লেখ ${toBn(citedBy.length)}`, `Related deeds — ${m.previousDeeds.length} previous, cited by ${citedBy.length}`)],
      ['shield', tx(`অডিট লগ — ${toBn(auditCount)}টি এন্ট্রি (হ্যাশ-শৃঙ্খলিত)`, `Audit log — ${auditCount} entries (hash-chained)`)],
    ];
    return h('div', { className: 'g-task' },
      h(TaskHead, { step, title: step ? undefined : `${tx('আর্কাইভ — দলিল', 'Archive — deed')} ${deedLabel(deed)}`, desc: tx('অনুমোদিত রেকর্ড এখন ডিজিটাল আর্কাইভে সংগঠিত, সূচিবদ্ধ ও সার্চযোগ্য।', 'The approved record is now organized, indexed and searchable in the digital archive.') }),
      h('div', { className: 'g-success', 'data-testid': 'archive-success' }, h(Icon, { name: 'check', size: 34, strokeWidth: 2.6 }),
        h('div', { className: 'g-grow' }, h('div', { className: 'big' }, tx('ডিজিটাইজড, যাচাইকৃত ও আর্কাইভকৃত', 'Digitized, verified and archived')), h('div', { style: { opacity: 0.85 } }, `${tx('দলিল', 'Deed')} ${deedLabel(deed)} · ${deed.recordId} · ${fmt(deed.publishedAt)}`)),
        h(L.ui.Link, { href: `/w/archive/${deed.id}`, className: 'g-btn g-btn-on-dark', 'data-testid': 'archive-open-full' }, tx('সম্পূর্ণ আর্কাইভ রেকর্ড', 'Full archive record'))),
      h('div', { className: 'g-flow', 'data-testid': 'archive-flow' }, flow.map(([ic, ti, d, img, snippet], i) => h('div', { key: i, className: 'c' },
        h('div', { className: 'vis' }, img ? h('img', { src: img, alt: '' }) : snippet ? h('div', { className: 'g-bn', style: { fontSize: 11.5, padding: 8, color: '#4b5752', lineHeight: 1.6 } }, `${snippet}…`) : h(Icon, { name: ic, size: 34, className: 'g-muted' })),
        h('div', { className: 't' }, `${num(i + 1)}. ${ti}`), h('div', { className: 'd' }, d)))),
      h(ConsistencyPanel, { deed, canFix: false }),
      h('div', { className: 'g-grid-2e' },
        h(Panel, { title: tx('আর্কাইভে সংগঠন ও সূচি', 'Archive organization and index'), icon: 'archive', 'data-testid': 'archive-index' },
          h('div', { className: 'g-path', style: { marginBottom: 14 } }, [office ? tx(office.districtBn, office.district.charAt(0).toUpperCase() + office.district.slice(1)) : '—', office ? tx(office.nameBn, office.nameEn) : '—', num(deed.year), fv(r.deedType), `${tx('দলিল', 'Deed')} ${num(deed.deedNo)}`]
            .map((x, i) => h(R.Fragment, { key: i }, i ? h('span', { className: 'sep' }, '›') : null, h(Chip, { tone: i === 4 ? 'dark' : 'outline' }, x)))),
          h('dl', { className: 'g-kv' },
            h('dt', null, tx('পক্ষগণ', 'Parties')), h('dd', null, parties.join('; ')),
            h('dt', null, tx('মৌজা', 'Mouza')), h('dd', null, `${fv(parcel.mouza)} · ${tx('জে.এল.', 'J.L.')} ${fv(parcel.jlNumber)}`),
            h('dt', null, tx('দাগ / খতিয়ান', 'Dag / khatian')), h('dd', { 'data-testid': 'archive-dag' }, `${fv(parcel.dag)} / ${fv(parcel.khatian)}`),
            h('dt', null, tx('বায়া দলিল', 'Previous deeds')), h('dd', null, m.previousDeeds.length ? m.previousDeeds.map((p) => `${fv(p.deedNumber)}/${fv(p.year)}`).join(', ') : tx('উল্লেখ নেই', 'None recorded')),
            h('dt', null, tx('পরবর্তী উল্লেখকারী', 'Cited by')), h('dd', null, citedBy.length ? citedBy.map((d) => deedLabel(d)).join(', ') : '—'))),
        h(Panel, { title: tx('রেকর্ড প্যাকেজ', 'Record package'), icon: 'layers', 'data-testid': 'archive-package' },
          h('ul', { className: 'g-pkg' }, pkg.map(([ic, l], i) => h('li', { key: i }, h('span', { className: 'ic' }, h(Icon, { name: ic })), l))),
          h('div', { className: 'g-row g-wrap', style: { marginTop: 14 } },
            canExport ? [['json', 'JSON'], ['csv', 'CSV'], ['manifest', tx('ম্যানিফেস্ট', 'Manifest')]].map(([f, l]) => h('a', { key: f, href: ex(f), className: 'g-btn g-btn-sm', 'data-testid': `archive2-export-${f}` }, h(Icon, { name: 'download', size: 15 }), l)) : h('span', { className: 'g-small g-muted' }, tx('এই ভূমিকার জন্য রপ্তানি অনুমোদিত নয়।', 'Export is not permitted for this role.')),
            h(Chip, { tone: 'outline', 'data-testid': 'archive-rrp' }, tx('RRP সংযোগ — প্রস্তাবিত, বাস্তবায়িত নয়', 'RRP integration — proposed, not implemented'))))),
      h(MockRrp, { focusId: deed.id, user }),
      h(Note, { tone: 'amber' }, t('archive.not_legal')));
  }

  // ================================================================== CR-14: illustrative mock RRP receiver (client-side only)
  function MockRrp({ focusId, user }) {
    // One contract (app.js L.rrp, Maker-B): approved records in the requester's scope only, area with its unit, no share or
    // current owner (PRD 9.6), every request written to the audit log. Nothing leaves the browser.
    const rrp = L.rrp;
    const published = rrp ? rrp.list(user) : repo.Qd({ stages: ['published'] });
    const [sel, setSel] = R.useState(published.some((d) => d.id === focusId) ? focusId : published[0]?.id || '');
    const [resp, setResp] = R.useState(null);
    const [busy, setBusy] = R.useState(false);
    const request = async () => {
      if (!rrp) { setResp({ status: 501, error: 'MOCK_CONTRACT_UNAVAILABLE' }); return; }
      setBusy(true);
      try { setResp(await rrp.request(sel)); } finally { setBusy(false); }
    };
    return h(Panel, { title: tx('মক RRP রিসিভার — দৃষ্টান্তমূলক চুক্তি, কোনো সরকারি API নয়', 'Mock RRP receiver — illustrative contract, no government API'), icon: 'branch', 'data-testid': 'mock-rrp' },
      h('div', { className: 'g-grid-2' },
        h('div', { style: { display: 'grid', gap: 10, alignContent: 'start' } },
          h('label', null, h('span', { className: 'g-label' }, tx('অনুমোদিত দলিল নির্বাচন', 'Select an approved deed')),
            h('select', { className: 'g-select', value: sel, onChange: (e) => { setSel(e.target.value); setResp(null); }, 'data-testid': 'mock-rrp-select' }, published.map((d) => h('option', { key: d.id, value: d.id }, deedLabel(d))))),
          h(Btn, { kind: 'primary', icon: 'arrowR', disabled: !sel || busy, 'aria-busy': busy || undefined, 'data-testid': 'mock-rrp-request', onClick: () => { void request(); } }, tx('RRP থেকে অনুরোধ (মক)', 'Request from RRP (mock)')),
          h('div', { className: 'g-small g-muted' }, tx('ব্রাউজারে সংরক্ষিত অনুমোদিত তথ্যই ফেরত আসে; খসড়া কখনো নয়। কোনো সার্ভার বা নেটওয়ার্ক কল নেই।', 'Only approved data stored in this browser is returned; never drafts. No server or network call.')), h('div', { className: 'g-small g-muted' }, tx('এলাকা দলিলে যেমন লেখা (মান ও একক); অংশ, অবশিষ্ট জমি বা বর্তমান মালিক হিসাব করা হয় না। প্রতিটি অনুরোধ অডিটে লেখা হয়।', 'Area as written in the deed (value and unit); no share, remaining land or current owner is calculated. Every request is written to the audit log.')),
          h('div', { className: 'g-rrp-time', 'data-testid': 'mock-rrp-timeline' },
            h('div', null, h('b', null, tx('২০২৭ (ধারণা)', '2027 (concept)')), h('span', null, tx('আর্কাইভ: সম্মত কাট-অফ পর্যন্ত পুরনো দলিল', 'Archive: legacy deeds up to an agreed cut-off'))),
            h('div', null, h('b', null, tx('২০২৮ (ধারণা)', '2028 (concept)')), h('span', null, tx('RRP: নতুন নিবন্ধন; একীভূত আইডি দিয়ে দুই উৎস থেকেই খোঁজা', 'RRP: new registrations; one unified ID finds records in both sources'))),
            h('div', null, h('b', null, tx('ঝুঁকি', 'Gap')), h('span', null, tx('কাট-অফ ফাঁক ও সংশোধিত সংস্করণ — প্রকৃত RRP স্পেসিফিকেশনের অপেক্ষায়', 'Cut-off gap and corrected versions — pending the actual RRP specification'))))),
        h('pre', { className: 'g-pre', style: { maxHeight: 340, overflow: 'auto', fontSize: 13, background: '#fafbfa', padding: 12, borderRadius: 8 }, 'data-testid': 'mock-rrp-response' },
          resp ? JSON.stringify(resp, null, 2) : tx('— অনুরোধের অপেক্ষায় —', '— waiting for a request —'))));
  }

  // ================================================================== book return (Record Keeper)
  function Return({ user, book, batch, custody }) {
    const { run, busy } = useRun();
    const [complete, setComplete] = R.useState(false);
    const [shelf, setShelf] = R.useState(false);
    const [cond, setCond] = R.useState(book.returnCondition || book.postScanCondition || book.condition || 'good');
    const [notes, setNotes] = R.useState('');
    const done = !!book.handover?.returnedAt;
    if (user.role !== 'rk') return h('div', { className: 'g-task' }, h(TaskHead, { step: 'return' }), h(WrongRole, { role: 'rk' }));
    const captured = batch ? batch.capture.pages.filter((p) => p.bookPage != null).length : 0;
    const qcd = batch?.qualityConfirmedAt ? captured : 0;
    const exN = (batch?.capture?.exceptions || []).length;
    const digital = repo.Qd().filter((d) => d.batchId === BATCH);
    const pct = Math.round((captured / book.estPages) * 1000) / 10;
    const ready = book.custody === 'scan_complete' && !!book.handover?.releasedAt;
    const evLabel = (e) => { const k = `inventory.ev_${e}`; const v = t(k); return v === k ? e : v; };
    return h('div', { className: 'g-task' },
      h(TaskHead, { step: 'return', desc: tx('হেফাজত ডিজিটাল কর্মপ্রবাহ থেকে আলাদাভাবে অনুসরণ করা হয়। সাইট কো-অর্ডিনেটর স্ক্যান-পরবর্তী অবস্থা যাচাই করে বই ফেরত পাঠালে রেকর্ড কিপার গ্রহণ স্বীকার করেন। একটি ব্যাচ ফেরত মানে পুরো বই ডিজিটাইজড নয়।', 'Custody is tracked separately from the digital workflow. After the Site Coordinator checks the book and sends it back, the Record Keeper acknowledges the return. Returning one batch does not mean the whole book is digitized.') }),
      h('div', { className: 'g-stats', 'data-testid': 'return-scope' },
        h('div', { className: 'g-stat' }, h('div', { className: 'n' }, num(book.estPages)), h('div', { className: 'l' }, tx('বইয়ের আনুমানিক পৃষ্ঠা', 'Estimated book pages'))),
        h('div', { className: 'g-stat' }, h('div', { className: 'n' }, `${num(batch?.pageRange?.from ?? 142)}–${num(batch?.pageRange?.to ?? 166)}`), h('div', { className: 'l' }, tx('এই ব্যাচের বই-পৃষ্ঠা', 'Book pages of this batch'))),
        h('div', { className: 'g-stat ok' }, h('div', { className: 'n', 'data-testid': 'return-qcd' }, num(qcd)), h('div', { className: 'l' }, tx(`স্ক্যান ও QC করা${exN ? ` (+${toBn(exN)} ব্যতিক্রম)` : ''}`, `Scanned and QC-checked${exN ? ` (+${exN} exceptions)` : ''}`))),
        h('div', { className: 'g-stat warn' }, h('div', { className: 'n', 'data-testid': 'return-remaining' }, num(Math.max(0, book.estPages - captured))), h('div', { className: 'l' }, tx('বাকি পৃষ্ঠা — ভবিষ্যৎ ব্যাচ', 'Pages remaining — future batches')))),
      h('div', { className: 'g-grid-2' },
        h('div', { style: { display: 'grid', gap: 20 } },
          h(Panel, { title: tx('বালাম বই ও অবস্থা', 'Register and condition'), icon: 'book', 'data-testid': 'return-register' },
            h('dl', { className: 'g-kv' },
              h('dt', null, tx('মূল অবস্থান', 'Original location')), h('dd', null, `${book.room}, ${book.shelf}`),
              h('dt', null, tx('বর্তমান হেফাজত', 'Current custody')), h('dd', { 'data-testid': 'return-custody' }, t(`stages.custody_${book.custody}`)),
              h('dt', null, tx('স্ক্যানের আগে অবস্থা', 'Condition before scanning')), h('dd', null, G.condLabel(book.condition)),
              h('dt', null, tx('স্ক্যানের পরে অবস্থা', 'Condition after scanning')), h('dd', null, book.postScanCondition ? `${G.condLabel(book.postScanCondition)} · ${uname(userById(book.handover?.releasedBy))}` : '—'),
              done ? h(R.Fragment, null, h('dt', null, tx('ফেরতকালীন অবস্থা', 'Condition on return')), h('dd', null, G.condLabel(book.returnCondition))) : null),
            h('div', { style: { marginTop: 16 } },
              h('div', { className: 'g-row g-small' }, h('b', null, tx('বালাম বইয়ের ডিজিটাইজেশন', 'Register digitization')), h('span', { className: 'g-sp' }), h('span', { 'data-testid': 'return-progress' }, `${num(captured)} / ${num(book.estPages)} ${tx('পৃষ্ঠা', 'pages')} (${num(pct)}%)`)),
              h('div', { className: 'g-prog', style: { marginTop: 6 } }, h('span', { style: { width: `${Math.max(pct, 1)}%` } })),
              h('div', { className: 'g-small g-muted', style: { marginTop: 6 } }, tx('আংশিক — শুধু এই ব্যাচ স্ক্যান হয়েছে; OCR ও যাচাই ডিজিটাল কপিতে চলমান। পুরো বই ডিজিটাইজড নয়।', 'Partial — only this batch is scanned; OCR and verification continue on the digital copy. The whole book is not digitized.'))),
            h('div', { style: { marginTop: 14 }, 'data-testid': 'return-digital' }, h('b', { className: 'g-small' }, tx('ডিজিটাল অবস্থা (ভৌত হেফাজত থেকে আলাদা)', 'Digital status (separate from physical custody)')),
              h('div', { className: 'g-row g-wrap', style: { gap: 6, marginTop: 6 } }, digital.length ? digital.map((d) => h(Chip, { key: d.id, tone: d.stage === 'published' ? 'green' : 'outline' }, `${deedLabel(d)} · ${t(`stages.${d.stage}`)}`)) : h('span', { className: 'g-small g-muted' }, tx('দলিল বিভাজন এখনো হয়নি', 'Deed separation not yet done'))))),
          h(Panel, { title: tx('হেফাজত ও হস্তান্তর ইতিহাস', 'Custody and handover history'), icon: 'handover', 'data-testid': 'return-history' },
            h('table', { className: 'g-table' }, h('thead', null, h('tr', null, h('th', null, tx('সময়', 'Time')), h('th', null, tx('ঘটনা', 'Event')), h('th', null, tx('কার কাছ থেকে → কাকে', 'From → to')), h('th', null, tx('নোট', 'Notes')))),
              h('tbody', null, custody.map((c) => h('tr', { key: c.id }, h('td', { style: { whiteSpace: 'nowrap' } }, fmt(c.at)), h('td', null, h('b', null, evLabel(c.event))),
                h('td', null, `${c.fromUser ? uname(userById(c.fromUser)) : '—'} → ${c.toUser ? uname(userById(c.toUser)) : '—'}`), h('td', { className: 'g-bn g-small' }, c.notes || c.location || '—'))))))),
        h(Panel, { title: tx('ফেরত স্বীকৃতি', 'Return acknowledgment'), icon: 'check', 'data-testid': 'return-form' },
          !ready && !done ? h(Note, { tone: 'amber', 'data-testid': 'return-not-ready' }, tx('সাইট কো-অর্ডিনেটর স্ক্যান-পরবর্তী অবস্থা যাচাই করে ফেরত না পাঠানো পর্যন্ত বই গ্রহণ করা যাবে না (পূর্বশর্ত: পূর্ণ পরিসর স্ক্যান, ইমেজ QC, ব্যতিক্রম অনুমোদন)।', 'The book cannot be received until the Site Coordinator checks it and sends it back (prerequisites: full range scanned, image QC, exceptions authorized).')) : null,
          h('label', { className: 'g-check' }, h('input', { type: 'checkbox', checked: done || complete, disabled: done || !ready, onChange: (e) => setComplete(e.target.checked), 'data-testid': 'return-complete' }), exN ? tx(`বই পৃ. ১৪২–১৬৬ অক্ষত অবস্থায় ফেরত এসেছে; ${toBn(exN)}টি অনুমোদিত পূর্ব-বিদ্যমান ফাঁক (স্ক্যান নয়) স্বীকার করছি`, `Book pp. 142–166 returned intact; I acknowledge ${exN} authorized pre-existing gap(s) (not scanned)`) : tx('বই পৃ. ১৪২–১৬৬ অক্ষত অবস্থায় ফেরত এসেছে', 'Book pp. 142–166 returned intact')),
          h('label', { className: 'g-check' }, h('input', { type: 'checkbox', checked: done || shelf, disabled: done || !ready, onChange: (e) => setShelf(e.target.checked), 'data-testid': 'return-shelf' }), tx(`মূল তাকে রাখা হয়েছে: ${book.room}, ${book.shelf}`, `Placed back on the original shelf: ${book.room}, ${book.shelf}`)),
          h('label', { style: { display: 'block', marginTop: 10 } }, h('span', { className: 'g-label' }, tx('ফেরতকালীন অবস্থা', 'Condition on return')),
            h('select', { className: 'g-select', value: cond, disabled: done || !ready, onChange: (e) => setCond(e.target.value), 'data-testid': 'return-condition' }, ['good', 'fragile', 'damaged'].map((c) => h('option', { key: c, value: c }, G.condLabel(c))))),
          h('label', { style: { display: 'block', marginTop: 10 } }, h('span', { className: 'g-label' }, tx('নোট (ঐচ্ছিক)', 'Notes (optional)')), h('textarea', { className: 'g-textarea', value: notes, disabled: done || !ready, onChange: (e) => setNotes(e.target.value), 'data-testid': 'return-notes' })))),
      done ? h(DoneBanner, { testId: 'return-done' }, tx(`ফেরত স্বীকৃত — ${fmt(book.handover.returnedAt)} · ${uname(userById(book.handover.returnAckBy))}। বইয়ের ডিজিটাইজেশন আংশিক।`, `Return acknowledged — ${fmt(book.handover.returnedAt)} · ${uname(userById(book.handover.returnAckBy))}. Register digitization is partial.`)) : null,
      h(ActionBar, { hint: done ? tx('এই ধাপ সম্পন্ন।', 'This step is complete.') : tx('দুটি নিশ্চিতকরণ দিন, তারপর স্বীকার করুন।', 'Give both confirmations, then acknowledge.') },
        h(Btn, { kind: 'primary', size: 'lg', icon: 'check', disabled: done || !ready || !complete || !shelf || !!busy, 'data-testid': 'return-submit', onClick: () => run({ type: 'guided.return', bookId: book.id, complete, shelf, returnCondition: cond, notes }, tx('ফেরত স্বীকৃত', 'Return acknowledged')) }, tx('বই ফেরত স্বীকার করুন', 'Acknowledge the return'))));
  }

  // ================================================================== Project Director dashboard
  const PENDING = [['ocr_pending', ['OCR-এর অপেক্ষায়', 'Awaiting OCR']], ['maker_draft', ['মেকারের কাছে', 'With Maker']], ['submitted', ['চেকারের কাছে', 'With Checker']], ['resubmitted', ['পুনঃযাচাইয়ের অপেক্ষায়', 'Awaiting re-check']], ['rework', ['রিওয়ার্কে', 'In rework']], ['checker_cleared', ['অনুমোদনের অপেক্ষায়', 'Awaiting approval']]];
  const stageName = (k) => { const p = PENDING.find(([x]) => x === k); return p ? tx(p[1][0], p[1][1]) : k === 'published' ? tx('অনুমোদিত (আর্কাইভে)', 'Approved (in archive)') : t(`stages.${k}`); };
  /** Monitoring header: names the person actually viewing and their scope (not the Project Director by default). */
  function MonitorHead({ user, scopeLabel, desc, right }) {
    return h('div', { className: 'g-task-head g-monhead', 'data-testid': 'pd-head' },
      h('div', { className: 'g-grow' },
        h('div', { className: 'g-eyebrow' }, tx('প্রকল্প পর্যবেক্ষণ', 'Project Monitoring')),
        h('h1', { 'data-testid': 'pd-title' }, `${roleName(user.role)} · ${uname(user)}`),
        h('div', { className: 'g-small g-muted' }, scopeLabel, ' · ', desc)),
      right || null);
  }
  const DRILL_NEXT = { not_captured: 'so', capturing: 'so', ocr_pending: 'so', maker_draft: 'maker', rework: 'maker', submitted: 'checker', resubmitted: 'checker', checker_cleared: 'approver' };
  // B-26: Monitoring filters survive a drill and Back (session only; Restart/Reset clears the session demo state anyway).
  const PD_KEY = 'lrmap-pd-filters';
  const readPd = () => { try { return JSON.parse(sessionStorage.getItem(PD_KEY) || '{}'); } catch (e) { return {}; } };
  function usePdFilter(name, init) {
    const [v, setV] = R.useState(() => { const x = readPd()[name]; return typeof x === 'string' ? x : init; });
    const set = (nv) => { setV(nv); try { sessionStorage.setItem(PD_KEY, JSON.stringify({ ...readPd(), [name]: nv })); } catch (e) { /* storage unavailable */ } };
    return [v, set];
  }
  function Dashboard({ user, data }) {
    const [office, setOffice] = usePdFilter('office', '');
    const [lot, setLot] = usePdFilter('lot', '');
    const [period, setPeriod] = usePdFilter('period', '14');
    const [stage, setStage] = usePdFilter('stage', '');
    const [cond, setCond] = usePdFilter('cond', '');
    const [openRow, setOpenRow] = R.useState(null);
    const { metrics } = data;
    // CR-17: a role sees only its assigned office or district (local demo assignment, not authentication).
    const scopeIds = user.officeId ? [user.officeId] : user.district ? data.offices.filter((o) => o.district === user.district).map((o) => o.id) : null;
    const inScope = (id) => !scopeIds || scopeIds.includes(id);
    const offices = data.offices.filter((o) => inScope(o.id));
    const books = data.books.filter((b) => inScope(b.officeId));
    const lots = data.lots.filter((l) => !scopeIds || (l.officeIds || []).some((id) => scopeIds.includes(id)));
    const scopeLabel = user.officeId ? tx(`পরিধি: ${offices[0]?.nameBn || user.officeId} অফিস`, `Scope: ${offices[0]?.nameEn || user.officeId} office`) : user.district ? tx(`পরিধি: ${offices[0]?.districtBn || user.district} জেলা`, `Scope: ${user.district.charAt(0).toUpperCase() + user.district.slice(1)} district`) : tx('পরিধি: সব অঞ্চল ও লট', 'Scope: all areas and lots');
    const deeds = data.deeds.filter((d) => inScope(d.officeId) && (!office || d.officeId === office) && (!lot || d.lotId === lot) && (!cond || (d.condition || 'good') === cond));
    const officeLot = {};
    for (const d of data.deeds) if (!officeLot[d.officeId]) officeLot[d.officeId] = d.lotId;
    const mrowsAll = metrics.filter((m) => inScope(m.officeId) && (!office || m.officeId === office) && (!lot || officeLot[m.officeId] === lot));
    const allDates = [...new Set(mrowsAll.map((m) => m.date))].sort();
    const periodDates = allDates.slice(-Number(period));
    const mrows = mrowsAll.filter((m) => periodDates.includes(m.date));
    const dates = periodDates;
    const today = new Date().toISOString().slice(0, 10);
    const lastDay = dates.includes(today) ? today : dates[dates.length - 1];
    const seededToday = mrows.filter((m) => m.date === lastDay).reduce((s, m) => s + m.pagesScanned, 0);
    const batch = repo.fH(BATCH);
    const liveToday = batch?.capture?.confirmedAt && batch.capture.confirmedAt.slice(0, 10) === today && (!office || batch.bookId && repo.QY(batch.bookId)?.officeId === office) && (!lot || batch.lotId === lot) ? batch.capture.pages.length : 0;
    const qc = mrows.reduce((a, m) => ({ f: a.f + m.qcFirstPass, t: a.t + m.qcTotal }), { f: 0, t: 0 });
    const periodPages = mrows.reduce((s2, m) => s2 + m.pagesScanned, 0);
    const bex = batch?.capture?.exceptions || [];
    const bcap = batch?.capture?.pages?.filter((p) => p.bookPage != null).length || 0;
    const liveBatchOn = !!batch?.intakeAt && inScope(repo.QY(batch.bookId)?.officeId);
    const count = (st) => deeds.filter((d) => d.stage === st).length;
    const approved = count('published');
    const pend = PENDING.filter(([k]) => !stage || k === stage).map(([k, l]) => [k, l, count(k)]);
    const backlog = pend.reduce((s, x) => s + x[2], 0) + (stage ? 0 : count('not_captured') + count('capturing'));
    const PEND_KEYS = PENDING.map(([k]) => k);
    const drillRows = deeds.filter((d) => (stage ? d.stage === stage : PEND_KEYS.includes(d.stage) || d.stage === 'not_captured' || d.stage === 'capturing'))
      .sort((x, y) => String(y.updatedAt || '').localeCompare(String(x.updatedAt || '')));
    const rework = count('rework');
    const reworkEver = deeds.filter((d) => (d.reworkCount || 0) > 0).length;
    const maxPend = Math.max(1, ...pend.map((x) => x[2]));
    const lotRows = lots.filter((l) => !lot || l.id === lot).map((l) => { const ds = deeds.filter((d) => d.lotId === l.id); return { id: l.id, n: ds.length, pub: ds.filter((d) => d.stage === 'published').length, target: l.targetDeeds }; });
    const booksIn = books.filter((b) => (!office || b.officeId === office) && (!cond || b.condition === cond) && ['checked_out', 'handed_over', 'scan_complete'].includes(b.custody)).length;
    const sel = (tid, value, set, label, opts) => h('select', { className: 'g-select', style: { width: 'auto' }, value, onChange: (e) => set(e.target.value), 'data-testid': tid, 'aria-label': label }, opts.map(([v, l]) => h('option', { key: v, value: v }, l)));
    const SRC = { live: ['লাইভ ডেমো ডাটাবেস', 'Live demo database'], seed: ['সিড করা কাল্পনিক লগ', 'Seeded fictional log'], mix: ['সিড লগ + ডেমো কার্যক্রম', 'Seeded log + demo activity'] };
    const kpi = (tid, n, l, unit, src, tone, pick) => h('div', { className: cx('g-kpi', tone, pick && 'pick', pick && stage === pick.k && 'on'), 'data-testid': tid, ...(pick ? { role: 'button', tabIndex: 0, 'aria-pressed': stage === pick.k, title: tx('নিচের তালিকায় দেখুন', 'Show in the list below'), onClick: () => setStage(stage === pick.k ? '' : pick.k), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setStage(stage === pick.k ? '' : pick.k); } } } : {}) }, h('div', { className: 'n' }, n), h('div', { className: 'l' }, l), h('div', { className: 'u' }, h('span', null, unit), h(Chip, { tone: src === 'live' ? 'green' : 'amber' }, tx(SRC[src][0], SRC[src][1]))));
    return h('div', { className: 'g-task', 'data-testid': 'pd-dashboard' },
      h(MonitorHead, { user, scopeLabel, desc: tx('মোট সম্পন্ন কাজ ও বাকি কাজ আলাদা দেখানো হয়েছে; বই, পৃষ্ঠা ও দলিল আলাদা একক। ফিল্টার KPI ও নিচের দলিল তালিকা একসাথে বদলায়।', 'Completed totals and pending workload are shown separately; books, pages and deeds are separate units. Filters change the KPIs and the record list below together.'),
        right: h('div', { className: 'g-row g-wrap' },
          h('select', { className: 'g-select', style: { width: 'auto' }, value: office, onChange: (e) => setOffice(e.target.value), 'data-testid': 'pd-filter-office', 'aria-label': tx('অফিস', 'Office') }, h('option', { value: '' }, tx('সব অফিস', 'All offices')), offices.map((o) => h('option', { key: o.id, value: o.id }, tx(o.nameBn, o.nameEn)))),
          h('select', { className: 'g-select', style: { width: 'auto' }, value: lot, onChange: (e) => setLot(e.target.value), 'data-testid': 'pd-filter-lot', 'aria-label': tx('লট', 'Lot') }, h('option', { value: '' }, tx('সব লট', 'All lots')), lots.map((l) => h('option', { key: l.id, value: l.id }, l.id))),
          sel('pd-filter-period', period, setPeriod, tx('সময়কাল', 'Period'), [['7', tx('শেষ ৭ দিন', 'Last 7 days')], ['14', tx('শেষ ১৪ দিন', 'Last 14 days')], ['30', tx('শেষ ৩০ দিন', 'Last 30 days')]]),
          sel('pd-filter-stage', stage, setStage, tx('ধাপ', 'Stage'), [['', tx('সব বাকি ধাপ', 'All pending stages')], ...PENDING.map(([k, l]) => [k, tx(l[0], l[1])]), ['published', tx('অনুমোদিত (আর্কাইভে)', 'Approved (in archive)')]]),
          sel('pd-filter-cond', cond, setCond, tx('অবস্থা', 'Condition'), [['', tx('সব অবস্থা', 'All conditions')], ['good', G.condLabel('good')], ['fragile', G.condLabel('fragile')], ['damaged', G.condLabel('damaged')]]),
          h(Chip, { tone: 'outline', 'data-testid': 'pd-scope' }, scopeLabel),
          h(Chip, { tone: 'amber', 'data-testid': 'pd-demo-label' }, tx('ডেমো ডেটা', 'Demo data')),
          h(L.ui.Link, { href: '/w/dashboard/detail', className: 'g-btn g-btn-sm', 'data-testid': 'pd-detail' }, tx('বিস্তারিত বিশ্লেষণ', 'Detailed analytics'))) }),
      h('div', { className: 'g-dash-sec' }, h('h3', null, tx('সম্পন্ন (মোট)', 'Completed (cumulative)'))),
      h('div', { className: 'g-kpis g-kpis-3' },
        kpi('pd-kpi-today', num(seededToday + liveToday), tx(`আজ স্ক্যান করা পৃষ্ঠা${lastDay && lastDay !== today ? ` (সর্বশেষ লগ: ${lastDay})` : ''}`, `Pages scanned today${lastDay && lastDay !== today ? ` (latest log: ${lastDay})` : ''}`), tx('একক: পৃষ্ঠা', 'Unit: pages'), 'mix'),
        kpi('pd-kpi-approved', num(approved), tx('অনুমোদিত দলিল (আর্কাইভে)', 'Approved deeds (in archive)'), tx('একক: দলিল', 'Unit: deeds'), 'live', '', { k: 'published' }),
        kpi('pd-kpi-qc', `${num(qc.t ? Math.round((qc.f / qc.t) * 100) : 0)}%`, tx(`প্রথমবারে ইমেজ QC উত্তীর্ণ (${toBn(period)} দিন) · পৃষ্ঠা ${toBn(periodPages)}`, `First-pass image QC rate (${period} days) · ${periodPages} pages`), tx('একক: ব্যাচ-পৃষ্ঠা', 'Unit: batch pages'), 'seed')),
      liveBatchOn ? h('div', { className: 'g-kpis g-kpis-3', 'data-testid': 'pd-live-batch' },
        kpi('pd-kpi-expected', `${num(bcap)} / ${num(batch.expectedPages)}`, tx(`লাইভ ব্যাচ ${BATCH}: ইমেজকৃত / প্রত্যাশিত বই-পৃষ্ঠা`, `Live batch ${BATCH}: imaged / expected book pages`), tx('একক: পৃষ্ঠা', 'Unit: pages'), 'live'),
        kpi('pd-kpi-gaps', num(bex.length), tx(`অনুমোদিত ফাঁক (স্ক্যান নয়) · অপেক্ষমাণ ${toBn(bex.filter((e) => !e.authorizedAt).length)}`, `Authorized gaps (not scanned) · pending ${bex.filter((e) => !e.authorizedAt).length}`), tx('একক: পৃষ্ঠা', 'Unit: pages'), 'live', bex.some((e) => !e.authorizedAt) ? 'bad' : ''),
        kpi('pd-kpi-custody', t(`stages.custody_${repo.QY(batch.bookId)?.custody}`), tx('বালাম বই ০৭ — ভৌত হেফাজত', 'Register 07 — physical custody'), tx('ডিজিটাল অবস্থা থেকে আলাদা', 'Separate from digital status'), 'live')) : null,
      h('div', { className: 'g-dash-sec' }, h('h3', null, tx('বাকি কাজ (বর্তমান)', 'Pending workload (now)'))),
      h('div', { className: 'g-kpis g-kpis-3' },
        kpi('pd-kpi-backlog', num(backlog), tx('মোট ব্যাকলগ — অনুমোদন বাকি দলিল', 'Total backlog — deeds not yet approved'), tx('একক: দলিল', 'Unit: deeds'), 'live'),
        kpi('pd-kpi-rework', num(rework), tx(`এখন রিওয়ার্কে (অন্তত একবার ফেরত: ${toBn(reworkEver)})`, `In rework now (returned at least once: ${reworkEver})`), tx('একক: দলিল', 'Unit: deeds'), 'live', rework ? 'bad' : '', { k: 'rework' }),
        kpi('pd-kpi-books', num(booksIn), tx('রেকর্ড রুমের বাইরে বালাম বই', 'Register books out of the record room'), tx('একক: বই', 'Unit: books'), 'live')),
      h('div', { className: 'g-grid-2e' },
        h(Panel, { title: tx('বাকি দলিল — ধাপ অনুযায়ী', 'Pending deeds by stage'), icon: 'chart', 'data-testid': 'pd-pipeline' },
          h('div', { className: 'g-hbars' }, pend.map(([k, l, n]) => h('div', { key: k, className: 'r pick', role: 'button', tabIndex: 0, title: tx('এই ধাপে ফিল্টার করুন', 'Filter to this stage'), onClick: () => setStage(stage === k ? '' : k), onKeyDown: (e) => { if (e.key === 'Enter') setStage(stage === k ? '' : k); }, 'data-testid': `pd-stage-${k}` }, h('span', { className: 'l' }, tx(l[0], l[1])), h('span', { className: 'b' }, h('i', { className: k === 'rework' ? 'bad' : '', style: { width: `${Math.round((n / maxPend) * 100)}%` } })), h('b', null, num(n))))),
          h('div', { className: 'g-small g-muted', style: { marginTop: 8 } }, tx('একক: দলিল। শুধু বর্তমানে বাকি কাজ — সম্পন্ন দলিল এখানে নেই। একটি ধাপে ক্লিক করলে ফিল্টার হয়।', 'Unit: deeds. Pending work only — completed deeds are not included. Click a stage to filter.')),
          stage ? h(Btn, { size: 'sm', kind: 'ghost', onClick: () => setStage(''), 'data-testid': 'pd-stage-clear' }, tx('সব ধাপ দেখান', 'Show all stages')) : null),
        h(Panel, { title: tx('লটভিত্তিক অগ্রগতি', 'Progress by lot'), icon: 'layers', 'data-testid': 'pd-progress' },
          h('table', { className: 'g-table' }, h('thead', null, h('tr', null, h('th', null, tx('লট', 'Lot')), h('th', null, tx('রেকর্ড (দলিল)', 'Records (deeds)')), h('th', null, tx('অনুমোদিত', 'Approved')), h('th', null, tx('লক্ষ্য', 'Target')), h('th', null, '%'))),
            h('tbody', null, lotRows.map((r) => h('tr', { key: r.id, 'data-testid': `pd-lot-${r.id}` }, h('td', null, r.id), h('td', { className: 'num' }, num(r.n)), h('td', { className: 'num' }, num(r.pub)), h('td', { className: 'num' }, num(r.target)), h('td', { className: 'num' }, `${num(r.target ? Math.round((r.pub / r.target) * 1000) / 10 : 0)}%`))))),
          h('div', { className: 'g-small g-muted', style: { marginTop: 8 } }, tx('লক্ষ্য ও দলিল সংখ্যা সিড করা কাল্পনিক; প্রদর্শনীর কার্যক্রম গণনায় যুক্ত হয়।', 'Targets and deed counts are seeded fictional figures; demonstration activity is added to the counts.')))),
      h(Panel, { title: stage ? tx(`দলিল তালিকা — ${stageName(stage)}`, `Records — ${stageName(stage)}`) : tx('দলিল তালিকা — বাকি কাজ', 'Records — pending work'), icon: 'list', bodyClass: '', 'data-testid': 'pd-drill',
        right: h('span', { className: 'g-small g-muted', 'data-testid': 'pd-drill-count' }, tx(`${toBn(drillRows.length)}টি দলিল${drillRows.length > 12 ? ' · প্রথম ১২টি দেখানো হচ্ছে' : ''}`, `${drillRows.length} deeds${drillRows.length > 12 ? ' · first 12 shown' : ''}`)) },
        drillRows.length === 0 ? h('div', { className: 'g-panel-b g-muted', 'data-testid': 'pd-drill-empty' }, tx('এই ফিল্টারে কোনো দলিল নেই।', 'No deeds match these filters.'))
          : h('table', { className: 'g-table' },
            h('thead', null, h('tr', null, h('th', null, tx('দলিল', 'Deed')), h('th', null, tx('অফিস', 'Office')), h('th', null, tx('লট', 'Lot')), h('th', null, tx('অবস্থা (ডিজিটাল)', 'Status (digital)')), h('th', null, tx('বইয়ের অবস্থা', 'Book condition')), h('th', null, tx('ফেরত', 'Returned')), h('th', null, ''))),
            h('tbody', null, drillRows.slice(0, 12).map((d) => { const o = reference.RA(d.officeId); const isOpen = openRow === d.id; const nextRole = DRILL_NEXT[d.stage]; return h(R.Fragment, { key: d.id }, h('tr', { 'data-testid': `pd-drill-row-${d.id}`, className: d.stage === 'published' ? undefined : 'g-row-click', onClick: d.stage === 'published' ? undefined : (e) => { if (!e.target.closest('a,button')) setOpenRow(isOpen ? null : d.id); } },
              h('td', null, h('b', null, `${num(d.deedNo)}/${num(d.year)}`)), h('td', null, o ? tx(o.nameBn, o.nameEn) : d.officeId), h('td', null, d.lotId || '—'),
              h('td', null, h(Chip, { tone: d.stage === 'rework' ? 'red' : d.stage === 'published' ? 'green' : 'outline' }, t(`stages.${d.stage}`))),
              h('td', null, G.condLabel(d.condition || 'good')), h('td', { className: 'num' }, d.reworkCount ? `×${num(d.reworkCount)}` : '—'),
              h('td', null, d.stage === 'published' ? h(L.ui.Link, { href: `/w/archive/${d.id}`, className: 'g-btn g-btn-sm', 'data-testid': `pd-drill-open-${d.id}` }, tx('রেকর্ড দেখুন', 'Open record'))
                : h(Btn, { size: 'sm', 'aria-expanded': isOpen, 'data-testid': `pd-drill-details-${d.id}`, onClick: () => setOpenRow(isOpen ? null : d.id) }, isOpen ? tx('লুকান', 'Hide') : tx('বিস্তারিত', 'Details')))),
              isOpen ? h('tr', { className: 'g-drill-detail', 'data-testid': `pd-drill-detail-${d.id}` }, h('td', { colSpan: 7 },
                h('dl', { className: 'g-kv' },
                  h('dt', null, tx('রেকর্ড আইডি', 'Record ID')), h('dd', { className: 'g-mono' }, d.recordId || '—'),
                  h('dt', null, tx('বর্তমান ধাপ', 'Current step')), h('dd', null, t(`stages.${d.stage}`)),
                  h('dt', null, tx('পরবর্তী দায়িত্ব', 'Next responsibility')), h('dd', null, nextRole ? roleName(nextRole) : '—'),
                  h('dt', null, tx('ফেরত চক্র', 'Rework cycles')), h('dd', null, d.reworkCount ? num(d.reworkCount) : tx('নেই', 'None')),
                  h('dt', null, tx('সর্বশেষ হালনাগাদ', 'Last updated')), h('dd', null, d.updatedAt ? fmt(d.updatedAt) : '—')),
                h('div', { className: 'g-small g-muted', style: { marginTop: 6 } }, tx('শুধু পর্যবেক্ষণ — প্রকল্প পর্যবেক্ষণ থেকে রেকর্ড বদলানো যায় না; অনুমোদনের আগে খসড়া তথ্য দেখানো হয় না।', 'Observation only — Project Monitoring cannot change a record, and draft field values are not shown before approval.')))) : null); })))));
  }

  // ================================================================== SO batch queue
  function BatchQueue({ user, batches }) {
    const STEP_OF = (b) => (!b.capture?.confirmedAt ? ['capture', tx('স্ক্যানিং ও আপলোড', 'Scanning and upload')] : !b.qualityConfirmedAt ? ['enhance', tx('ইমেজ এনহান্সমেন্ট ও QC', 'Image enhancement and QC')] : !b.separatedAt ? ['separate', tx('দলিল বিভাজন', 'Deed separation')] : [null, tx('সম্পন্ন', 'Done')]);
    const deedsAtOcr = repo.Qd({ stages: ['ocr_pending'] }).filter((d) => d.batchId === BATCH);
    return h('div', { className: 'g-task', 'data-testid': 'so-queue' },
      h('div', null, h('div', { className: 'g-eyebrow' }, roleName(user.role)), h('h1', { style: { fontSize: 24, margin: '4px 0 0' } }, tx('আমার স্ক্যানিং ব্যাচ', 'My scanning batches'))),
      h(Panel, { title: tx('ব্যাচভিত্তিক কাজ', 'Batch-level work'), icon: 'layers', bodyClass: '' },
        batches.length === 0 ? h('div', { className: 'g-panel-b g-muted', 'data-testid': 'so-queue-empty' }, tx('আপনার জন্য কোনো ব্যাচ বরাদ্দ নেই।', 'No batch is assigned to you.'))
          : h('table', { className: 'g-table' }, h('thead', null, h('tr', null, h('th', null, tx('ব্যাচ', 'Batch')), h('th', null, tx('পরিধি', 'Scope')), h('th', null, tx('পৃষ্ঠা', 'Pages')), h('th', null, tx('পরবর্তী কাজ', 'Next task')), h('th', null, ''))),
            h('tbody', null, batches.map((b) => { const [k, l] = STEP_OF(b); return h('tr', { key: b.id, 'data-testid': `so-batch-${b.id}` }, h('td', null, h('b', null, b.id)), h('td', null, b.pageRange ? `${tx('বই পৃ.', 'book pp.')} ${num(b.pageRange.from)}–${num(b.pageRange.to)}` : '—'), h('td', { className: 'num' }, num(b.capture?.pages?.length || 0)), h('td', null, l),
              h('td', null, k ? h(L.ui.Link, { href: `/w/batch/${b.id}/${k}`, className: 'g-btn g-btn-sm g-btn-primary', 'data-testid': `so-batch-open-${b.id}` }, tx('খুলুন', 'Open')) : null)); })))),
      deedsAtOcr.length ? h(Panel, { title: tx('OCR-এর অপেক্ষায় দলিল খসড়া', 'Deed drafts awaiting OCR'), icon: 'cpu', bodyClass: '' },
        h('table', { className: 'g-table' }, h('tbody', null, deedsAtOcr.map((d) => h('tr', { key: d.id }, h('td', null, h('b', null, `${tx('দলিল', 'Deed')} ${deedLabel(d)}`)), h('td', null, `${num(d.capture.pages.length)} ${tx('পৃষ্ঠা', 'pages')}`), h('td', null, h(L.ui.Link, { href: `/w/read/${d.id}`, className: 'g-btn g-btn-sm', 'data-testid': `so-ocr-open-${d.deedNo}` }, tx('OCR খুলুন', 'Open OCR')))))))) : null,
      h('div', { className: 'g-small g-muted' }, tx('অন্যান্য বালাম বইয়ের দলিলভিত্তিক স্ক্যানিং নিচে (আগের কর্মপ্রবাহ)।', 'Per-deed scanning for other register books is below (earlier workflow).')));
  }

  // ================================================================== routes
  async function deedPage(params) {
    const user = await requireUser();
    const { deedId } = await params;
    return { user, deed: repo.bT(deedId) };
  }
  route('/w/read/:deedId', async ({ params }) => { const { user, deed } = await deedPage(params); return h(Read, { user, deed }); });
  route('/w/text/:deedId', async ({ params }) => { const { user, deed } = await deedPage(params); return h(TextReview, { user, deed }); });
  route('/w/archived/:deedId', async ({ params }) => {
    const { user, deed } = await deedPage(params);
    if (!L.wf.canOpenPage(user.role, 'archive')) return h(L.ui.AccessDenied, { user });
    const citedBy = deed ? repo.Qd({ stages: ['published'] }).filter((x) => x.metadata.previousDeeds.some((p) => p.linkedDeedId === deed.id)) : [];
    const auditCount = deed ? repo._u({ entityId: deed.id, limit: 1000 }).length : 0;
    return h(Archived, { user, deed, citedBy, auditCount, book: deed && deed.bookId ? repo.QY(deed.bookId) : null });
  });
  route('/w/records/:bookId/return', async ({ params }) => {
    const user = await requireUser();
    const { bookId } = await params;
    if (bookId !== BOOK) L.session.redirect(`/w/inventory/${bookId}`);
    return h(Return, { user, book: repo.QY(bookId), batch: repo.fH(BATCH), custody: repo.eK(bookId) });
  });
  route('/w/dashboard', async () => {
    const user = await requireUser();
    if (!L.wf.canOpenPage(user.role, 'dashboard')) return h(L.ui.AccessDenied, { user });
    const data = { books: repo.PP(), metrics: repo.u7(), lots: reference.Fw, offices: reference.k0, deeds: repo.Qd() };
    return h(Dashboard, { user, data });
  });
  route('/w/dashboard/detail', async (props) => h(L.pages.DashboardPage, props));
  route('/w/search', async (props) => {
    const user = await requireUser();
    const page = h(L.pages.SearchPage, props);
    if (!L.wf.canOpenPage(user.role, 'lineage')) return h('div', { className: 'g-search-wrap' }, page);
    const sp = (await props.searchParams) || {};
    const q = Array.isArray(sp.q) ? sp.q[0] : sp.q || '';
    const m = /(\d+|[০-৯]+)\s*(নং\s*)?দাগ|দাগ\s*(নং\s*)?(\d+|[০-৯]+)/.exec(q);
    const dagRaw = m ? (m[1] || m[4]) : null;
    if (!dagRaw) return h('div', { className: 'g-search-wrap' }, page);
    const dag = toAscii(dagRaw);
    const mouza = /চরপাড়া/.test(q) ? 'চরপাড়া' : null;
    const href = `/w/lineage?dag=${dag}${mouza ? `&mouza=${encodeURIComponent(mouza)}` : ''}`;
    // The search box and its results come first; the documented history of the queried plot follows directly.
    return h('div', { className: 'g-search-wrap' }, page,
      h(Panel, { 'data-testid': 'search-lineage-panel' }, h('div', { className: 'g-row g-wrap' },
        h(Icon, { name: 'branch', size: 22, className: 'g-muted' }),
        h('div', { className: 'g-grow' }, h('b', null, tx(`দাগ ${toBn(dag)}${mouza ? `, মৌজা ${mouza}` : ''} — একই তফসিলের দলিল ও নথিভুক্ত হস্তান্তর ইতিহাস`, `Dag ${dag}${mouza ? ', Mouza Charpara' : ''} — deeds of the same parcel and the documented transfer history`)),
          h('div', { className: 'g-small g-muted' }, tx('অনুমোদিত দলিলের বায়া দলিল উল্লেখ থেকে নিয়মভিত্তিকভাবে সাজানো — আইনগতভাবে প্রত্যয়িত মালিকানা নির্ধারণ নয়।', 'Assembled rule-based from the previous-deed references of approved deeds — not a legally certified ownership determination.'))),
        h(L.ui.Link, { href, className: 'g-btn g-btn-primary', 'data-testid': 'search-lineage-open' }, h(Icon, { name: 'branch', size: 17 }), tx('দলিলের পূর্বসূত্র (বায়া) দেখুন', 'View deed lineage (previous deeds)')))));
  });
  // Maker: text review comes before metadata indexing; the consistency panel shows text ↔ metadata mismatches.
  route('/w/indexing/:deedId', async (props) => {
    const { deedId } = await props.params;
    const d = repo.bT(deedId);
    if (d && d.stage === 'maker_draft' && d.textReview && !d.textReview.reviewedAt) L.session.redirect(`/w/text/${deedId}`);
    const user = await requireUser();
    const page = h(L.pages.MakerDeedPage, { ...props, params: Promise.resolve({ deedId }) });
    if (!d || !Array.isArray(d.textReview?.reviewed)) return page;
    return h('div', { style: { display: 'grid', gap: 12 } }, h(ConsistencyPanel, { deed: d, canFix: user.role === 'maker' && ['maker_draft', 'rework'].includes(d.stage) }), page, h(LineageEvidence, { deed: d }));
  });
  route('/w/review/:deedId', async (props) => {
    const { deedId } = await props.params;
    const d = repo.bT(deedId);
    const page = h(L.pages.CheckerDeedPage, { ...props, params: Promise.resolve({ deedId }) });
    if (!d || !Array.isArray(d.textReview?.reviewed)) return page;
    return h('div', { style: { display: 'grid', gap: 12 } }, h(ConsistencyPanel, { deed: d, canFix: false }), page, h(LineageEvidence, { deed: d }));
  });
  route('/w/approval/:deedId', async (props) => {
    const { deedId } = await props.params;
    const d = repo.bT(deedId);
    const page = h(L.pages.ApproverDeedPage, { ...props, params: Promise.resolve({ deedId }) });
    if (!d || !Array.isArray(d.textReview?.reviewed)) return page;
    return h('div', { style: { display: 'grid', gap: 12 } }, h(ConsistencyPanel, { deed: d, canFix: false }), page, h(LineageEvidence, { deed: d }));
  });
  // Record Keeper / Site Coordinator: the primary register follows the guided custody screens.
  route('/w/inventory/:bookId', async (props) => {
    const { bookId } = await props.params;
    if (bookId === BOOK) {
      const b = repo.QY(BOOK);
      const user = await requireUser();
      const batch = repo.fH(BATCH);
      let target = 'intake';
      if (['inventoried', 'assessed'].includes(b.custody)) target = 'handover';
      else if (b.custody === 'handed_over') target = user.role === 'sc' ? 'intake' : 'handover';
      else if (b.custody === 'checked_out') target = user.role === 'sc' && batch?.qualityConfirmedAt ? 'release' : 'intake';
      else if (['scan_complete', 'returned'].includes(b.custody)) target = user.role === 'sc' && b.custody === 'scan_complete' ? 'release' : 'return';
      L.session.redirect(`/w/records/${BOOK}/${target}`);
    }
    return h(L.pages.BookDetailPage, { ...props, params: Promise.resolve({ bookId }) });
  });
  route('/w/capture', async () => {
    const user = await requireUser();
    if (!L.wf.canOpenPage(user.role, 'capture')) return h(L.ui.AccessDenied, { user });
    const batches = repo.LS().filter((b) => b.intakeAt && (user.role === 'sc' || b.assigneeId === user.id));
    return h('div', { style: { display: 'grid', gap: 28 } }, h(BatchQueue, { user, batches }), h(L.pages.CaptureQueuePage, {}));
  });
})();
