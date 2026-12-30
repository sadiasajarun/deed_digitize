/*
 * LRMAP guided layer — persistent sample selector and isolated practice exercises.
 *
 * The selector sits in the object header of stages 1–4. It opens fictional specimens prepared offline
 * (window.LRMAP_SPECIMENS, assets/guided/specimens.js). An exercise keeps its own local state only: it never writes
 * to the browser database, never changes the main journey's records and leaves no audit entry. Closing it returns
 * to the same task with the main draft untouched.
 */
(function () {
  'use strict';
  const G = window.LRMAP && window.LRMAP.guided;
  const SPEC = window.LRMAP_SPECIMENS || [];
  if (!G || !SPEC.length) return;
  const { h, R, L, Icon, tx, num, toAscii, cx, Btn, Chip, Note } = G;

  const PRIMARY = ['handwritten', 'printed', 'damaged'];
  const KIND_LABEL = {
    handwritten: ['হাতে লেখা (সিমুলেটেড)', 'Handwritten (simulated)'],
    printed: ['মুদ্রিত', 'Printed'],
    damaged: ['ক্ষতিগ্রস্ত', 'Damaged'],
    capture: ['স্ক্যানের সমস্যা', 'Capture problems'],
    shared: ['ভাগাভাগি পৃষ্ঠা', 'Shared page'],
    complex: ['জটিল তফসিল', 'Complex schedule'],
  };
  const FIELD_LABEL = {
    deedNo: ['দলিল নং', 'Deed no.'], deedType: ['দলিলের প্রকৃতি', 'Deed type'], mouza: ['মৌজা', 'Mouza'], jlNo: ['জে.এল. নং', 'JL no.'],
    khatian: ['খতিয়ান নং', 'Khatian no.'], dag: ['দাগ নং', 'Plot (dag) no.'], landClass: ['জমির শ্রেণি', 'Land class'], totalArea: ['দাগের মোট জমি', 'Total area of the plot'],
    transferredArea: ['হস্তান্তরিত জমি', 'Area transferred'], transferor: ['দাতা', 'Transferor'], transferee: ['গ্রহীতা', 'Transferee'],
    boundaryEast: ['পূর্বে (চৌহদ্দি)', 'East boundary'], boundaryWest: ['পশ্চিমে (চৌহদ্দি)', 'West boundary'], transferredTotal: ['মোট হস্তান্তর', 'Total transferred'],
    previousDeed: ['পূর্ববর্তী দলিল', 'Previous deed'],
  };
  const norm = (v) => toAscii(String(v ?? '')).replace(/\s+/g, ' ').replace(/[।.,]+$/, '').trim().toLowerCase();
  /** Practice fields: flat string answers of the specimen (structured answers are shown as the expected outcome instead). */
  const entryFields = (sp) => Object.entries(sp.expected || {}).filter(([k, v]) => typeof v === 'string' && FIELD_LABEL[k]).slice(0, 8);

  // D12: practice checks accept equivalent formats — Bangla or Latin digits, unit spellings (শতাংশ/শতক/decimal),
  // a deed number written with its year in any separator, and name honorifics with ঃ / : / . .
  const AREA = new Set(['totalArea', 'transferredArea', 'transferredTotal']);
  const NUMERIC = new Set(['jlNo', 'khatian', 'dag']);
  const DEEDNO = new Set(['deedNo', 'previousDeed']);
  const UNIT_RX = /(শতাংশ|শতক|ডেসিমাল|ডিসিমাল|decimals?|dec\.?|shotangsho|shatak)/i;
  const digits = (v) => (toAscii(String(v ?? '')).match(/\d+/g) || []);
  const plain = (v) => norm(v).replace(/[ঃ:.\-–—'"“”()]/g, '').replace(/\s+/g, ' ').trim();
  function matchField(k, input, expected) {
    const raw = String(input ?? '').trim();
    if (!raw) return { ok: false, msg: ['ফাঁকা — ছবি দেখে লিখুন', 'Empty — read it from the image'] };
    if (DEEDNO.has(k)) {
      const [en, ey] = digits(expected); const [n, y] = digits(raw);
      if (n === en && y === ey) return { ok: true };
      if (n === en && !y) return { ok: false, msg: ['নম্বর ঠিক — সালও লিখুন (যেমন ১২৫৪/১৯৮৫)', 'Number is right — add the year too (e.g. 1254/1985)'] };
      return { ok: false, msg: ['মেলেনি — ছবিতে আবার দেখুন', 'Does not match — look at the image again'] };
    }
    if (AREA.has(k)) {
      const [ev] = digits(expected); const [v, extra] = digits(raw);
      const unitOk = !raw.replace(/[\d০-৯\s.,]/g, '') || UNIT_RX.test(raw);
      if (v === ev && !extra && unitOk) return { ok: true };
      if (v === ev && !unitOk) return { ok: false, msg: ['সংখ্যা ঠিক — একক শতাংশ/শতক লিখুন', 'Number is right — use the unit শতাংশ/শতক (decimals)'] };
      return { ok: false, msg: ['মেলেনি — ছবিতে আবার দেখুন', 'Does not match — look at the image again'] };
    }
    if (NUMERIC.has(k)) {
      const e = digits(expected).join('/'); const v = digits(raw).join('/');
      return v && v === e ? { ok: true } : { ok: false, msg: ['মেলেনি — ছবিতে আবার দেখুন', 'Does not match — look at the image again'] };
    }
    return plain(raw) === plain(expected) ? { ok: true } : { ok: false, msg: ['মেলেনি — ছবিতে আবার দেখুন', 'Does not match — look at the image again'] };
  }
  const HINT = (k) => (DEEDNO.has(k) ? ['নম্বর/সাল — যেমন ১২৫৪/১৯৮৫; বাংলা বা ইংরেজি অঙ্ক', 'Number/year — e.g. 1254/1985; Bangla or Latin digits']
    : AREA.has(k) ? ['সংখ্যা ও একক — শতাংশ, শতক বা decimal', 'Number and unit — শতাংশ, শতক or decimal']
      : NUMERIC.has(k) ? ['শুধু নম্বর; বাংলা বা ইংরেজি অঙ্ক', 'Number only; Bangla or Latin digits']
        : ['ছবিতে যেমন আছে; “মোঃ”/“মো:” দুটোই চলে', 'As written on the image; “মোঃ” or “মো:” both work']);

  // Shared page (book p.141): the lines of the page, top to bottom, with the deed each belongs to (A = 1252, B = 1253).
  // y/h are fractions of the page image height, measured on /demo-assets/cases/shared-page-p141.jpg.
  const SP_ROWS = [
    { y: 0.118, h: 0.034, want: 'A', bn: 'দলিল নং ১২৫২/১৯৮৫ — পূর্ব পৃষ্ঠার পর', en: 'Deed 1252/1985 — continued from the previous page' },
    { y: 0.158, h: 0.040, want: 'A', bn: 'উক্ত জমির দখল অদ্যই গ্রহীতাকে বুঝাইয়া দিলাম।', en: 'Possession handed to the transferee today' },
    { y: 0.202, h: 0.040, want: 'A', bn: 'এতদর্থে স্বেচ্ছায় এই দলিল সম্পাদন করিলাম।', en: 'Executed of free will' },
    { y: 0.245, h: 0.130, want: 'A', bn: 'সাক্ষী ও দলিল লেখকের স্বাক্ষর · — দলিল নং ১২৫২ সমাপ্ত —', en: 'Witness and writer signatures · “end of deed 1252”' },
    { y: 0.424, h: 0.040, want: 'B', bn: 'দলিল নং ১২৫৩/১৯৮৫ · হেবা ঘোষণা', en: 'Deed 1253/1985 · Heba declaration (heading)' },
    { y: 0.482, h: 0.038, want: 'B', bn: 'দাতা: মোঃ হারুনুর রশিদ · গ্রহীতা: মোসাঃ রহিমা খাতুন', en: 'Transferor and transferee of 1253' },
    { y: 0.523, h: 0.124, want: 'B', bn: 'আমি দাতা … হেবা করিলাম। … কোনো স্বত্ব রহিল না।', en: 'Body of the gift declaration (three lines)' },
    { y: 0.655, h: 0.035, want: 'B', bn: '— দলিল নং ১২৫৩ সমাপ্ত —', en: '“End of deed 1253”' },
  ];
  const SP_DEED = { A: '১২৫২/১৯৮৫', B: '১২৫৩/১৯৮৫' };
  function checkShared(assign, links, store) {
    const issues = [];
    SP_ROWS.forEach((r, i) => { if (assign[i] !== r.want) issues.push([`লাইন ${num(i + 1)} ভুল দলিলে — “${r.bn.slice(0, 28)}…” দলিল ${SP_DEED[r.want]}-এর`, `Line ${i + 1} is on the wrong deed — it belongs to deed ${toAscii(SP_DEED[r.want])}`]); });
    const firstB = assign.indexOf('B'); const lastA = assign.lastIndexOf('A');
    if (firstB >= 0 && lastA > firstB) issues.push(['সীমানা একটিই হবে — দলিল ১২৫২-এর সব লাইন আগে, তারপর ১২৫৩', 'There is one boundary — all lines of 1252 first, then 1253']);
    if (!links.A || !links.B) issues.push(['দুটি দলিলকেই মাস্টার পৃষ্ঠা ১৪১-এর সাথে যুক্ত করুন', 'Link both deeds to master page 141']);
    if (store !== 'refer') issues.push([store === 'copy' ? 'ছবি কপি করলে পৃষ্ঠাটি দুবার গোনা হয় — একই মাস্টার ছবি উল্লেখ করুন' : 'দলিল ১২৫৩ কীভাবে পৃষ্ঠাটি পাবে বেছে নিন', store === 'copy' ? 'Copying the image counts the page twice — refer to the same master image' : 'Choose how deed 1253 gets the page']);
    return issues;
  }

  // ------------------------------------------------------------------ selector (object header)
  let openId = null;
  const listeners = new Set();
  const setOpen = (id) => { openId = id; listeners.forEach((fn) => fn(id)); };
  function SampleSelector() {
    const [pop, setPop] = R.useState(false);
    const [more, setMore] = R.useState(false);
    const ref = R.useRef(null);
    R.useEffect(() => {
      if (!pop) return undefined;
      const k = (e) => { if (e.key === 'Escape') setPop(false); };
      const c = (e) => { if (ref.current && !ref.current.contains(e.target)) setPop(false); };
      window.addEventListener('keydown', k); document.addEventListener('mousedown', c);
      return () => { window.removeEventListener('keydown', k); document.removeEventListener('mousedown', c); };
    }, [pop]);
    const prim = PRIMARY.map((k) => SPEC.find((s) => s.kind === k)).filter(Boolean);
    const rest = SPEC.filter((s) => !prim.includes(s));
    const tile = (sp) => h('button', { key: sp.id, type: 'button', className: 'g-stile', 'data-testid': `sample-tile-${sp.kind}${sp.kind === 'complex' ? `-${sp.id.slice(-4)}` : ''}`,
      onClick: () => { setPop(false); setOpen(sp.id); } },
      h('img', { src: L.files.fileSrc(sp.thumb || sp.pages[0].url), alt: '' }),
      h('span', null, h('b', null, tx(...(KIND_LABEL[sp.kind] || [sp.kind, sp.kind]))), h('small', null, tx(sp.titleBn, sp.titleEn))));
    return h('div', { className: 'g-ssel', ref },
      h(Btn, { size: 'sm', icon: 'image', 'aria-expanded': pop, 'aria-haspopup': 'dialog', 'data-testid': 'sample-selector', onClick: () => setPop((v) => !v) }, tx('নমুনা', 'Samples')),
      pop ? h('div', { className: 'g-ssel-pop', role: 'dialog', 'aria-label': tx('অনুশীলন নমুনা', 'Practice samples') },
        h('div', { className: 'g-small g-muted' }, tx('কাল্পনিক নমুনা — আলাদা অনুশীলনে খোলে; মূল রেকর্ড অপরিবর্তিত থাকে।', 'Fictional specimens — they open as a separate exercise; the main record stays unchanged.')),
        h('div', { className: 'g-stiles' }, prim.map(tile)),
        more ? h('div', { className: 'g-stiles' }, rest.map(tile))
          : h('button', { type: 'button', className: 'g-ctx-more', 'data-testid': 'sample-more', onClick: () => setMore(true) }, tx(`আরও কেস (${num(rest.length)})`, `More cases (${rest.length})`))) : null);
  }

  // ------------------------------------------------------------------ exercise
  function Exercise({ sp, onClose }) {
    const [page, setPage] = R.useState(Math.max(0, (sp.focusPage || sp.rawTextPage || (sp.regions[0] && sp.regions[0].page) || 1) - 1));
    const [hl, setHl] = R.useState(null);
    const [done, setDone] = R.useState({});
    const [vals, setVals] = R.useState({});
    const [checked, setChecked] = R.useState(false);
    const [showAns, setShowAns] = R.useState(false);
    const head = R.useRef(null);
    R.useEffect(() => { head.current && head.current.focus(); const k = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
    const pg = sp.pages[page];
    const regs = sp.regions.filter((r) => r.page - 1 === page);
    const fields = entryFields(sp);
    const tasks = (G.lang() === 'bn' ? sp.tasksBn : sp.tasksEn) || [];
    const rec = sp.ocrMode === 'recorded' ? L.fixtures.OCR_RECORDED[pg.url] || L.fixtures.OCR_RECORDED[sp.pages[0].url] : null;
    const results = checked ? fields.map(([k, v]) => ({ k, v, ...matchField(k, vals[k], v) })) : [];
    const shared = sp.kind === 'shared';
    const [assign, setAssign] = R.useState(() => SP_ROWS.map(() => 'A'));
    const [links, setLinks] = R.useState({ A: false, B: false });
    const [store, setStore] = R.useState('');
    const [spRes, setSpRes] = R.useState(null);
    const score = results.filter((r) => r.ok).length;
    return h('section', { className: 'g-ex', role: 'region', 'aria-label': tx('অনুশীলন নমুনা', 'Practice sample'), 'data-testid': 'exercise' },
      h('div', { className: 'g-ex-band', 'data-testid': 'exercise-band' },
        h(Icon, { name: 'info', size: 18 }),
        h('div', { className: 'g-grow' },
          h('b', { tabIndex: -1, ref: head }, tx('অনুশীলন নমুনা — ', 'Practice sample — '), tx(sp.titleBn, sp.titleEn)),
          h('div', { className: 'g-small' }, tx('আলাদা অনুশীলন: কিছুই সংরক্ষিত হয় না, অডিটে লেখা হয় না। মূল যাত্রার রেকর্ড ও খসড়া অপরিবর্তিত।', 'A separate exercise: nothing is saved or audited. The main journey’s records and draft are unchanged.'))),
        h(Btn, { kind: 'primary', size: 'sm', icon: 'arrowL', 'data-testid': 'exercise-return', onClick: onClose }, tx('মূল কাজে ফিরুন', 'Back to the main task'))),
      h('div', { className: 'g-ex-body' },
        h('div', { className: 'g-ex-doc' },
          h('div', { className: 'g-ex-tools' },
            h('button', { type: 'button', className: 'g-iconbtn', disabled: page === 0, 'aria-label': tx('আগের পৃষ্ঠা', 'Previous page'), onClick: () => setPage(page - 1), 'data-testid': 'exercise-prev' }, h(Icon, { name: 'arrowL', size: 16 })),
            h('span', { className: 'g-ex-pn' }, tx(`পৃষ্ঠা ${num(page + 1)}/${num(sp.pages.length)}`, `Page ${page + 1}/${sp.pages.length}`), pg.bookPage ? tx(` · বই পৃ. ${num(pg.bookPage)}`, ` · book p. ${pg.bookPage}`) : ''),
            h('button', { type: 'button', className: 'g-iconbtn', disabled: page === sp.pages.length - 1, 'aria-label': tx('পরের পৃষ্ঠা', 'Next page'), onClick: () => setPage(page + 1), 'data-testid': 'exercise-next' }, h(Icon, { name: 'arrowR', size: 16 })),
            h('span', { className: 'g-sp' }),
            h(Chip, { tone: 'outline' }, tx('কাল্পনিক নমুনা', 'Fictional specimen'))),
          h('div', { className: 'g-ex-canvas' },
            h('div', { className: 'g-ex-page' },
              h('img', { src: L.files.fileSrc(pg.url), alt: tx(`নমুনা পৃষ্ঠা ${num(page + 1)}`, `Specimen page ${page + 1}`) }),
              shared ? SP_ROWS.map((r, i) => h('span', { key: `b${i}`, className: cx('g-sp-band', assign[i] === 'A' ? 'is-a' : 'is-b'), 'data-testid': `exercise-sp-band-${i + 1}`, style: { left: '10%', width: '84%', top: `${r.y * 100}%`, height: `${r.h * 100}%` } }, h('b', null, `${num(i + 1)} · ${assign[i] === 'A' ? '১২৫২' : '১২৫৩'}`))) : null,
              (shared ? regs.filter((r) => hl === r.id) : regs).map((r, i) => h('span', { key: r.id, className: cx('g-ex-rg', hl === r.id && 'on'), style: { left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` }, title: tx(r.labelBn, r.labelEn) },
                h('i', null, num(sp.regions.indexOf(r) + 1)))))),
          sp.pages.length > 1 ? h('div', { className: 'g-ex-thumbs' }, sp.pages.map((p, i) => h('button', { key: i, type: 'button', 'aria-current': i === page ? 'page' : undefined, 'aria-label': tx(`পৃষ্ঠা ${num(i + 1)}`, `Page ${i + 1}`), onClick: () => setPage(i) },
            h('img', { src: L.files.fileSrc(p.thumb || p.url), alt: '' }), h('span', null, num(i + 1))))) : null),
        h('div', { className: 'g-ex-work' },
          h('h3', null, tx('করণীয়', 'What to do')),
          h('ul', { className: 'g-ex-tasks' }, tasks.map((tk, i) => h('li', { key: i }, h('label', { className: 'g-check' }, h('input', { type: 'checkbox', checked: !!done[i], onChange: (e) => setDone({ ...done, [i]: e.target.checked }), 'data-testid': `exercise-task-${i}` }), h('span', null, tk))))),
          h('h3', null, tx('চিহ্নিত অংশ', 'Marked regions')),
          h('ol', { className: 'g-ex-regs' }, sp.regions.map((r, i) => h('li', { key: r.id },
            h('button', { type: 'button', className: cx(hl === r.id && 'on'), onClick: () => { setPage(r.page - 1); setHl(r.id); }, 'data-testid': `exercise-region-${r.id}` }, h('i', null, num(i + 1)), tx(r.labelBn, r.labelEn), h('small', null, tx(` · পৃ. ${num(r.page)}`, ` · p. ${r.page}`)))))),
          sp.rawText || rec ? h('div', { className: 'g-ex-ocr' },
            h('h3', null, tx('কাঁচা OCR টেক্সট', 'Raw OCR text')),
            h('div', { className: 'g-small g-muted' }, rec ? tx(`পূর্বে রেকর্ড করা অফলাইন রান — ${rec.engine}; এই ইমেজে পরিমাপকৃত গড় আস্থা ${num(rec.confidence)}%।`, `Earlier recorded offline run — ${rec.engine}; average confidence measured on this image ${rec.confidence}%.`)
              : tx('প্রস্তুত করা সিমুলেটেড টেক্সট — কোনো OCR ইঞ্জিন চালানো হয়নি, তাই আস্থার মান দেখানো হয় না।', 'Prepared simulated text — no OCR engine was run, so no confidence value is shown.')),
            h('pre', { className: 'g-pre' }, rec ? rec.text : sp.rawText)) : null,
          shared ? h('div', { className: 'g-ex-entry', 'data-testid': 'exercise-sp' },
            h('h3', null, tx('অনুশীলন: দুটি দলিলের সীমানা', 'Practice: the boundary between two deeds')),
            h('div', { className: 'g-small g-muted' }, tx('শুরুতে পুরো পৃষ্ঠা একটি দলিলে ধরা আছে (“এক পৃষ্ঠা = এক দলিল”)। প্রতিটি লাইন কোন দলিলের তা বেছে নিন — ছবিতে রঙিন অংশ সাথে সাথে বদলায়।', 'At first the whole page is treated as one deed (“one page = one deed”). Choose which deed each line belongs to — the coloured bands on the image change at once.')),
            h('ol', { className: 'g-sp-lines' }, SP_ROWS.map((r, i) => h('li', { key: i },
              h('span', null, h('b', null, `${num(i + 1)}. `), tx(r.bn, `${r.bn} — ${r.en}`)),
              h('span', { className: 'g-sp-seg', role: 'radiogroup', 'aria-label': tx(`লাইন ${num(i + 1)} — দলিল`, `Line ${i + 1} — deed`) }, ['A', 'B'].map((d) => h('button', {
                key: d, type: 'button', role: 'radio', 'aria-checked': assign[i] === d, className: cx(assign[i] === d && 'on', d === 'A' ? 'is-a' : 'is-b'),
                'data-testid': `exercise-sp-row-${i + 1}-${d.toLowerCase()}`, onClick: () => { const n = assign.slice(); n[i] = d; setAssign(n); setSpRes(null); },
              }, d === 'A' ? '১২৫২' : '১২৫৩')))))),
            h('div', { style: { display: 'grid', gap: 6, marginTop: 10 } },
              h('span', { className: 'g-label' }, tx('মাস্টার পৃষ্ঠা ১৪১ (বই ০৭) যুক্ত করুন', 'Link master page 141 (book 07)')),
              ['A', 'B'].map((d) => h('label', { key: d, className: 'g-check' }, h('input', { type: 'checkbox', checked: links[d], onChange: (e) => { setLinks({ ...links, [d]: e.target.checked }); setSpRes(null); }, 'data-testid': `exercise-sp-link-${d.toLowerCase()}` }),
                h('span', null, tx(`দলিল ${SP_DEED[d]} → পৃষ্ঠা ১৪১, অঞ্চল ${num(d === 'A' ? 1 : 2)}`, `Deed ${toAscii(SP_DEED[d])} → page 141, region ${d === 'A' ? 1 : 2}`)))),
              h('span', { className: 'g-label' }, tx('দলিল ১২৫৩ পৃষ্ঠাটি কীভাবে পাবে?', 'How does deed 1253 get the page?')),
              [['refer', tx('একই মাস্টার ছবি উল্লেখ করবে (অঞ্চল ২)', 'Refer to the same master image (region 2)')], ['copy', tx('ছবির একটি কপি নিজের পৃষ্ঠা হিসেবে রাখবে', 'Keep a copy of the image as its own page')]].map(([v, l]) => h('label', { key: v, className: 'g-check' },
                h('input', { type: 'radio', name: 'sp-store', checked: store === v, onChange: () => { setStore(v); setSpRes(null); }, 'data-testid': `exercise-sp-store-${v}` }), h('span', null, l)))),
            h('div', { className: 'g-small', role: 'status', 'data-testid': 'exercise-sp-count', style: { marginTop: 8 } },
              tx(`মাস্টার ইমেজ: ${num(store === 'copy' ? 2 : 1)} · দলিল-পৃষ্ঠা সংযোগ: ${num((links.A ? 1 : 0) + (links.B ? 1 : 0))} · বই পৃষ্ঠা গণনা: ${num(store === 'copy' ? 2 : 1)}`, `Master images: ${store === 'copy' ? 2 : 1} · deed–page links: ${(links.A ? 1 : 0) + (links.B ? 1 : 0)} · book pages counted: ${store === 'copy' ? 2 : 1}`)),
            h('div', { className: 'g-row g-wrap', style: { marginTop: 8 } },
              h(Btn, { kind: 'primary', size: 'sm', 'data-testid': 'exercise-sp-check', onClick: () => setSpRes(checkShared(assign, links, store)) }, tx('মিলিয়ে দেখুন', 'Check')),
              h(Btn, { size: 'sm', 'data-testid': 'exercise-sp-reset', onClick: () => { setAssign(SP_ROWS.map(() => 'A')); setLinks({ A: false, B: false }); setStore(''); setSpRes(null); } }, tx('আবার শুরু', 'Start again'))),
            spRes ? h('div', { className: cx('g-sp-result', spRes.length ? 'bad' : 'ok'), role: 'status', 'data-testid': 'exercise-sp-result' },
              spRes.length ? h('ul', { style: { margin: 0, paddingLeft: 18 } }, spRes.map((x, i) => h('li', { key: i }, tx(x[0], x[1]))))
                : tx('ঠিক আছে — সীমানা লাইন ৪ ও ৫-এর মাঝে; দুটি দলিল একই মাস্টার পৃষ্ঠা ১৪১ উল্লেখ করে, পৃষ্ঠাটি একবারই গোনা হয়।', 'Correct — the boundary is between lines 4 and 5; both deeds refer to the same master page 141, counted once.')) : null) : null,
          fields.length ? h('div', { className: 'g-ex-entry' },
            h('h3', null, tx('অনুশীলন এন্ট্রি', 'Practice entry')),
            h('div', { className: 'g-ex-fields' }, fields.map(([k]) => {
              const r = results.find((x) => x.k === k);
              return h('label', { key: k, className: cx(r && (r.ok ? 'is-ok' : 'is-bad')) }, h('span', { className: 'g-label' }, tx(...FIELD_LABEL[k])),
                h('input', { className: 'g-input', value: vals[k] || '', onChange: (e) => { setVals({ ...vals, [k]: e.target.value }); setChecked(false); }, 'data-testid': `exercise-field-${k}` }),
                h('span', { className: 'g-ex-hint', 'data-testid': `exercise-hint-${k}` }, tx(...HINT(k))),
                r && !r.ok ? h('small', { 'data-testid': `exercise-msg-${k}` }, tx(...r.msg)) : null);
            })),
            h('div', { className: 'g-row g-wrap' },
              h(Btn, { kind: 'primary', size: 'sm', 'data-testid': 'exercise-check', onClick: () => setChecked(true) }, tx('আমার এন্ট্রি মিলিয়ে দেখুন', 'Check my entry')),
              checked ? h('span', { role: 'status', 'data-testid': 'exercise-score' }, tx(`${num(score)}/${num(fields.length)} ঘর মিলেছে`, `${score}/${fields.length} fields match`)) : null)) : null,
          h('details', { className: 'g-std', open: showAns, onToggle: (e) => setShowAns(e.currentTarget.open), 'data-testid': 'exercise-outcome' },
            h('summary', null, tx('প্রত্যাশিত ফলাফল', 'Expected outcome')),
            h('p', null, tx(sp.outcomeBn, sp.outcomeEn)),
            fields.length ? h('dl', { className: 'g-kv' }, fields.map(([k, v]) => h(R.Fragment, { key: k }, h('dt', null, tx(...FIELD_LABEL[k])), h('dd', null, v)))) : null),
          h(Note, { tone: 'blue' }, tx(sp.noteBn, sp.noteEn)))));
  }
  /** Overlay host, rendered once inside the workspace shell. */
  function ExerciseHost() {
    const [id, setId] = R.useState(openId);
    R.useEffect(() => { listeners.add(setId); return () => { listeners.delete(setId); }; }, []);
    const sp = id ? SPEC.find((s) => s.id === id) : null;
    if (!sp) return null;
    const close = () => { setOpen(null); requestAnimationFrame(() => document.querySelector('[data-testid=sample-selector]')?.focus()); };
    return h('div', { className: 'g-ex-wrap' }, h(Exercise, { key: sp.id, sp, onClose: close }));
  }
  Object.assign(G, { SampleSelector, ExerciseHost, openSample: setOpen, SPECIMENS: SPEC });
})();
