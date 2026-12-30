# LRMAP prototype — demonstration guide

Written for: the Riseup Labs presenter running the offline LRMAP prototype in front of the client. Every name, deed, number and image is fictional.

## Before you start
- Open `prototype/index.html` in Chrome or Edge. No internet or server is needed. Keep browser zoom at 100%; the target screen is 1366 × 768.
- **Start clean:** on Home, use **নতুন করে শুরু করুন / Start again** and confirm (or **উপস্থাপক / Presenter → Reset**). If a yellow "sample scans were updated" band appears, press **Reset** there.
- **Language:** the বাংলা / EN switch. Bangla is the default.
- Rehearse the route you will use once and time it, including what you say. Machine times: Assisted Presentation in `qa-evidence/2026-12-29/`, guided run in `qa-evidence/2026-12-25/team/QA_AFTER.md`. Your talk is on top of those.

## Home
- Three entries:
  - **সহায়ক উপস্থাপনা / Assisted Presentation** (full width, first). Each screen's work is done with one button press. It becomes **Resume Assisted Presentation** while a presentation is open.
  - **নির্দেশিত ইন্টারঅ্যাকটিভ ডেমো / Interactive Guided Demo** (Start / Resume, which names the stage you are at / Start a new demo after a full run). You do the work yourself, with optional Demo Assist.
  - **Role-based workspaces**.
- The presentation runs in its own copy. Choosing the Guided Demo or Role workspaces from Home closes the presentation, and your guided journey is back exactly as you left it.
- Under them: **Start again** while a run is in progress, or **অনুমোদিত রেকর্ড খুঁজুন / Search approved records** after a full run. **Project Monitoring** is a small shortcut.
- There is no "completed demonstration" screen. After approval you stay in useful search (stage 6).

## The guided screen
1. **Header:** ministry name, **current role and person** (changes visibly at every hand-over), **Presenter** menu (six stages, notes, Project Monitoring, sample cases, overview and limits, reset, exit to role mode), language switch.
2. **Stage strip:** the six stages. A tick means done; the current stage is underlined; "ফেরত ১" (returned 1) appears on stage 5 after a return.
3. **Object header:** the book or deed, its status and custody, who acts now and who is next, **নমুনা / Samples** (practice specimens) and **ইতিহাস / History** (readable audit trail, repeated entries grouped).
4. **Stage workspace:** completed tasks fold into one-line receipts; the active task opens in place with one primary action; later tasks are one line. One small receipt (bottom left) names sender and recipient after each hand-over. There is no Next button.
5. **Demo Assist bar** (on every task head; on stage 6 it sits in the object header, on Monitoring above the dashboard):
   - **নমুনা পূরণ / Fill sample** fills only empty routine fields with fictional sample values, marks them "assisted", shows "n filled · m left", and can be undone (**Undo fill**) or replace your own values (**Replace with sample**). It **never** presses a decision (register, authorize, submit, clear, approve, release…), never ticks an attestation or a Checker mark, and never switches role. The only actions it may press are the simulated QR read and the Checker's Compare. Load demonstration scans, Run text recognition, the RRP request and Search are your own clicks.
   - **ধাপে ধাপে দেখান / Walk me through** shows a coach callout on the next field (Fill this / Continue / Skip hint / Close). The preference is remembered.
   - **এক ক্লিকে / One click: …** (filled green, labelled with what it will do, for example "One click: Verify & Forward to Approver") does the current screen's work and presses its decision. It is the same step as the Assisted Presentation, run on your live journey. At the Checker, independent entries you typed that do not match the source page are replaced with the page values (never the Maker's). If the Maker's value is wrong, it shows the mismatch and the next one-click step is **Return to Maker** → **Correct & Resubmit** → **Re-verify & Forward to Approver**. If a returned field was actually correct (the Checker mis-keyed it), Correct & Resubmit keeps it with the Maker screen's **Value is correct — keep** button, and the Checker verifies it again. When the bar is scrolled away, the same step floats at the bottom left.
   - **এই অংশ বাদ দিন / Skip scene** menu: hide explanations and practice on this screen; skip this task (opens the next task in a **prepared sample**); jump to a prepared sample of a later stage; **আমার যাত্রায় ফিরুন / Return to my journey**.
6. **Prepared sample:** an amber band "ডেমো নমুনা — প্রস্তুত প্রেক্ষাপট / Demo sample — prepared context" is shown the whole time. Earlier tasks were prepared with example inputs in a separate copy; nothing you do there reaches your journey. **Return to my journey** restores the saved journey exactly. Stage numbers in the strip stay visible; prepared stages are marked differently from your own ticks.

## Route 0 — Assisted Presentation (recommended; about 5–7 minutes with talk)
Use this route when you want to narrate rather than type. Every screen has **one button**: the large green button at the top of the task. It is labelled with what it will do. One press:

1. fills the fields with fictional sample values;
2. performs the simulated activity (scan, enhance, read text, compare, search…);
3. presses the screen's own decision button, through the same checks a user would meet;
4. moves on to the next screen or role.

Nothing runs by itself. While it works, the button says what it is doing (for example "Independent entry: keying the value from the source page…"). Take as long as you like between presses.

**The band under the stage strip** reads "সহায়ক উপস্থাপনা · কাল্পনিক সেশন / Assisted Presentation · fictional session" and stays visible the whole time. It holds:
- the **দৃশ্যপট / Scenario** selector;
- **আবার শুরু / Restart**;
- **বের হন / Exit**.

**Editing by hand.** You can type your own value into any field before pressing the button; the button keeps your entry ("Any value you change first is kept"). The screen's own buttons stay usable but are drawn as outlines, so the filled green presentation button is the one to press.

**Presenter menu.** It is hidden during a presentation. Use the band's Restart and Exit instead.

**After browser Back.** If Back lands on a finished stage, press **বর্তমান ধাপে যান / Go to current step** in the band.

**When the button is off-screen.** If you scroll the main button away, the same action floats at the bottom left.

| # | Role (header) | Button (Bangla · English) | What the audience sees |
|---|---|---|---|
| 1 | Record Keeper | নমুনা বই নিবন্ধন · Register Sample Book | Book ID and QR created; the hand-over receipt names the recipient |
| 2 | Record Keeper | হস্তান্তর নিশ্চিত করে এগিয়ে যান · Confirm Handover & Continue | Simulated QR read, ID match, identity tick, purpose; book handed to the Site Coordinator |
| 3 | Site Coordinator | মূল্যায়ন করে বই বরাদ্দ করুন · Assess & Assign Book | Condition and readability set separately; batch created and assigned |
| 4 | Scanning Operator | নমুনা পৃষ্ঠা স্ক্যান করুন · Scan Sample Pages | Demonstration scans appear and are confirmed (labelled simulated) |
| 5 | Scanning Operator | উন্নত করে এগিয়ে যান · Enhance & Continue | Contrast +30, brightness +10, noise reduction: the original master and the visibly enhanced copy side by side; the enhanced copy is saved separately |
| 6 | Scanning Operator | মান যাচাই করে এগিয়ে যান · Perform QC & Continue | Four QC checks ticked; image quality confirmed |
| 7 | Scanning Operator | দলিল আলাদা করে এগিয়ে যান · Separate Deeds & Continue | Page ranges 1254 / 1255 / 1256 become deed drafts |
| 8 | Site Coordinator | বই রেকর্ড রুমে ফেরত পাঠান · Return Book to Record Room | Pages checked; book sent back |
| 9 | Record Keeper | বই ফেরত নিশ্চিত করুন · Confirm Book Return | Return acknowledged; custody back on the shelf |
| 10 | Scanning Operator | টেক্সট শনাক্ত করে এগিয়ে যান · Extract Text & Continue | Simulated text read; sent to the Maker |
| 11 | Maker | টেক্সট সংশোধন করে এগিয়ে যান · Correct Text & Continue | Page 3 opens beside the text; ৩৪৩ is corrected to ৩৪৮; the dag suggestion is applied to the metadata |
| 12 | Maker | মেটাডেটা পূরণ করে চেকারের কাছে পাঠান · Populate & Submit to Checker | Metadata filled; sent to the Checker |
| 13 | Checker | যাচাই করে অনুমোদকের কাছে পাঠান · Verify & Forward to Approver | Independent values keyed from the page (the Maker's hidden); Compare; group confirms; sent on |
| 14 | Approver | অনুমোদন ও আর্কাইভ · Approve & Archive | Checklist, earlier-deed link, comment, approval; the record is published |
| 15 | Search officer | নমুনা দলিল খুঁজুন · Search Sample Deed | Bangla query "চরপাড়া মৌজার ৩৪৮ দাগের সকল দলিল দেখাও।"; results explain why they match |
| 16 | Search officer | দলিলের পূর্বসূত্র দেখান · Show Deed Lineage | 1985 → 2010 → 2025 chain as stated in the deeds; no ownership is calculated |
| 17 | Search officer | RRP প্রতিক্রিয়া দেখান · Show RRP Response | Mock RRP response: area with unit, no share or owner, audited |
| 18–19 | Project Director | প্রকল্প পর্যবেক্ষণ খুলুন · Open Project Monitoring → অফিস অনুযায়ী পর্যবেক্ষণ দেখান · Filter Monitoring by Office | The live run beside the illustrative history |

**Timing.** In headless test runs the 19 presses take about 100–108 seconds of machine time. Each press shows its work for 2–17 seconds; the Checker press is the longest. Allow about 15–20 seconds of talk per screen for the 5–7 minute target.

**Scenarios (দৃশ্যপট).** Choosing one restarts the presentation at the screen where the scenario matters. Earlier screens are prepared in the same isolated copy.

| Scenario | Starts at | What it shows | Presses |
|---|---|---|---|
| হাতের লেখা-ধাঁচের বাংলা দলিল · Handwritten-style Bangla deed (core journey) | Registration | The full journey above | 19 |
| মুদ্রিত দলিল · Standard printed deed | Text reading | **Show Printed Deed OCR** (the recorded offline run of the printed sample), then the journey | 11 |
| ক্ষতিগ্রস্ত / ঝাপসা বই · Damaged / faded book | Intake | **Assess Book — Damaged, Place on Hold** → **Review Hold & Release Book** (Record Keeper: conservator review, stabilization, overhead method) → assign, then the journey | 19 |
| পৃষ্ঠা বাদ / ক্রম ভুল · Missing / out-of-order page | Scanning | Scan → **Drop a Page & Swap Two** (capture checks flag both) → **Rescan, Reorder & Confirm**, then the journey | 18 |
| ভুল OCR মান · Incorrect OCR value | Maker text | **Correct OCR Value & Continue**: the wrong dag in the text is fixed from the source image | 9 |
| চেকারের প্রত্যাখ্যান ও সংশোধন · Checker rejection & rework | Maker text | **Keep OCR Text** (৩৪৩ left) → Checker **Verify & Show Mismatch** (the mismatch stays on screen to explain) → **Return to Maker** → Maker **Correct & Resubmit** → **Re-verify & Forward** | 12 |
| একাধিক পক্ষ ও তফসিল · Multiple parties & parcels | Indexing | Partition deed 1256: open → transcribe → **Enter 3 Parties & 2 Parcels** (৭০১ নাল ৯০ শতাংশ, ৭০২ ভিটা ১৫ শতাংশ; previous deed ২৯৮১/১৯৬৪ noted as not in the archive) → submit to the Checker; then back to 1254 | 12 |
| অনুপস্থিত পূর্বসূত্র সংযোগ · Missing lineage link | Approval | **Approve & Archive (link not confirmed)** → the lineage shows "১টি সংযোগ নিশ্চিত নয়" and a dashed link | 6 |

**Integrity points.**
- The header shows the real role at every step. Maker, Checker and Approver are different people.
- The Checker's values come from the source page, never from the Maker.
- Approval is its own press, made in the Approver role.
- Every press goes through the screen's own buttons and confirmations. A blocked check stops with a message; nothing is skipped silently.
- **Exit** restores your guided journey and its audit trail exactly. **Restart** starts the presentation copy again.
- A page refresh or the browser Back button keeps the presentation where it was.

## Route A — guided run with Demo Assist (about 6–7 minutes with talk)
Decisions (bold) are always your own click.

| # | Stage (role) | Do this | Say this |
|---|---|---|---|
| 0 | Home | **Interactive Guided Demo**. | "One fictional register book, from the shelf to a verified, searchable record." |
| 1 | Register & assign (Record Keeper → Site Coordinator) | The register fields are already prefilled (Fill sample shows nothing left) → **Register the book**. Handover: **Read QR (simulated)**, tick the identity box yourself (your attestation), **Authorize Record Handover**. Intake: Fill sample (fragile, faded, note, operator) → **ব্যাচ তৈরি ও স্ক্যানিংয়ে বরাদ্দ করুন / Create Batch & Assign for Scanning**. | "Nothing leaves the shelf without a name and a time; condition and readability are separate decisions." |
| 2 | Scan & organize (Scanning Operator) | Press **Load demonstration scans** (labelled simulated) → **Confirm scanned pages**. Tick the 4 QC checks yourself → **Confirm Image Quality**. The ranges 1254/1255/1256 are already preset → **Create deed drafts**. | "Problems are caught while the book is still in the room; masters are never altered." |
| 3 | Return book & read text (SC → RK → SO) | Fill sample (condition, note), tick "pages checked" yourself → **Send the book back to the record room**. Record Keeper: Fill sample, tick the two checks yourself → **Acknowledge the return**. Press **Run text recognition** (simulated) → **Send to Maker**. | "The book is home before anyone types a word; the text read is labelled simulated." |
| 4 | Review & index (Maker) | Walk me through: page 3 → the uncertain word ৩৪৩ → the source image shows ৩৪৮. Type ৩৪৮ in the text (your decision) → **Confirm reviewed text** → accept the dag suggestion → **Apply** to metadata → **Send to Checker**. | "One wrong digit points to someone else's land; the person reading the page decides." |
| 5 | Verify & approve (Checker → Approver) | Checker: Fill sample types the independent values from the page (১২৫৪, ৩৪৮, ২১০, ৬০ শতাংশ) and compares them — the Maker's values stay hidden until then → **Confirm (n)** on each inspected group → **Send to Approver**. Approver: risk summary → **Reviewed all system-checked items — tick them**; tick the 3201 link only if you confirm it (that decides solid or dashed in the lineage) → **Approve and publish to the archive** + the one confirmation. | "A second person checks blind; only the government officer approves — and approval is not a title certificate." |
| 6 | Find & use (Search officer) | Fill sample puts "চরপাড়া মৌজার ৩৪৮ দাগের সকল দলিল দেখাও।" in the box; press **Search**; results appear in the first screen. **দলিলের পূর্বসূত্র (বায়া) দেখুন / View deed lineage (previous deeds)**: 1254/1985 60 of 100 decimals → 3201/2010 30 → 5420/2025 10 decimals, as stated in each deed. Then **রেকর্ডে ফিরুন / Back to the record** → **Request from RRP (mock)**: area with unit, no share or owner. | "We show what is recorded and what is missing; we never calculate shares or declare a current owner." |
| 7 | Project Monitoring (Project Director) | **প্রকল্প পর্যবেক্ষণ** on the strip. Fill sample sets office and lot; open one row's **Details**; **Back to the demonstration**. Filters stay as you left them. | "Your morning view: the live run separate from illustrative history." |

## Route B — jump (1–2 minutes)
1. From any task: **এই অংশ বাদ দিন / Skip scene → Jump to a prepared sample → ৫ Verify & approve**.
2. The amber band appears. Checker: Fill sample → group confirms → **Send to Approver**; the Approver opens in the sample → **Approve and publish to the archive**; the sample moves on to stage 6.
3. Skip scene → **৬ Find & use**: search and open the record.
4. **আমার যাত্রায় ফিরুন / Return to my journey**: you are back at the same task, role and inputs; the live record was not verified or approved.

## Route C — role handoff (about 2 minutes)
1. Home → **Role-based workspaces** → **Record Keeper**. The role bar shows the scope, **My worklist**, and **"Awaiting you: Register the physical book"**. Open it → **Register the book** → **Read QR (simulated)**, tick the identity box yourself, **Authorize Record Handover**. The bar now shows "Next: Site Coordinator — Intake…".
2. **ডেমো ভূমিকা বদলান / Switch demo role** → **Site Coordinator**: "Awaiting you: Book ০৭/১৯৮৫ · Intake, inventory and batch" → open → **Create Batch & Assign for Scanning**.
3. Switch role → **Scanning Operator**: the job is in the queue. Maker, Checker and Approver queues show their items; queue counts match the rows; clicking a row opens it.
4. Role mode has no stage strip, Presenter menu or Demo Assist. The role stays the same after each submit.

## Route D — mismatch and targeted rework (+1.5 minutes)
1. Stage 4: **do not** correct ৩৪৩ (Skip hint) → **Send to the Checker**.
2. Checker: Fill sample (independent ৩৪৮) → **Compare**: the dag mismatch is listed first. Confirm the other groups; dag **Incorrect** → reason (quick-fill) → **Mark incorrect** → **Return for rework**.
3. Maker: only the dag is highlighted. Use **Go to field** (it scrolls to and focuses the field), type ৩৪৮ — the counter and consistency warning update as you type — then the one fix **Save and use ৩৪৮ in the text** → **Send to Checker**.
4. Checker: earlier marks are kept; only the dag needs blind entry → **Send to Approver** → **Approve and publish to the archive**. History shows v1 (৩৪৩), the return reason and v2 (৩৪৮) in readable words; the strip shows ফেরত ১.

## Route E — damaged book on hold (+1.5 minutes)
1. Intake (Site Coordinator): choose the red **Damaged** condition. The button becomes **Place on hold**; a note and a condition photo are required. Submit: scanning is blocked, and the object header shows "Now: Record Keeper → Next: Site Coordinator".
2. As Site Coordinator the hold card is read-only (the decision button is disabled); in guided mode it offers the switch to the Record Keeper. In role mode the Record Keeper's bar shows "Awaiting you: Decide the book on hold".
3. Record Keeper decides: **Release after stabilization** (conservator review, stabilization tick, evidence photo, overhead or book-cradle only), **Keep on hold** (reason, next review date), or **Return to shelf**.
4. After release, intake creates the batch at high priority and capture shows a "no flatbed" handling chip. No Reset is needed. Practising it on a prepared sample is safe; on the live book it is also recoverable.

## Route F — restart
Home → **Start again** (during a run) or **Start a new demo** (after a full run) → confirm → stage 1 is fresh: audit trail, queues, drafts and prepared-sample checkpoints are reset.

## Practice samples and edge cases
- **নমুনা / Samples** (object header, stages 1–4) or **Practice samples** (role bar) open isolated exercises: damaged/faded page with illegible regions, missing and duplicate pages, a shared page p.141 (assign 8 lines to deeds 1252/1253 and link both to one master; "copy the image" shows it counted twice), unreadable fields. Answers accept Bangla or Latin digits and শতাংশ/শতক/decimal; each field shows a format hint.
- In stage 2, the capture drills show a skipped page (names book p.146) and a wrong order (names the images and book pages), with **Rescan** next to the error. A physical gap at p.166 needs the Site Coordinator's authorization.
- Stage 3 has **Compare three cases (printed · handwritten · damaged)** as one small control; it opens a view-only comparison.

## Points to make honestly
- **OCR:** in the main flow it is simulated (a prepared result bound to the page checksums, no confidence score). The printed sample shows a recorded earlier offline Tesseract run. No OCR engine runs in the browser.
- **Deed 1254 pages:** they look handwritten but are generated from a font. Repeated letters look identical up close.
- **Demo Assist:** fills fictional sample values only; every decision is the presenter's click. The Checker's sample values come from the page itself, never from the Maker's entry.
- **Scope:** office/district scope is applied in this browser to actions, queues, direct record links, search, the archive list and its office filter, exports, lineage and the mock RRP. Show it with Role workspaces → District Registrar (Mymensingh): no Dhaka records. The access check runs in this prototype; there is no server.
- **Lineage:** stated deed references and areas as written; no share, remaining land or current owner is calculated — that is a legal determination outside the archive.
- **Mock RRP:** an illustrative contract inside the browser; no government API. Each request is written to the audit log.
- **Not included:** PDF/A rendition, live RRP, real login, real handwriting recognition.
- **Ministry emblem:** shown in the masthead, on Home and in the role workspaces. It was supplied by the Riseup Labs team on 29 Dec 2026 (file `images.jfif`); the seal was separated from the ministry-name text beneath it and the white background outside the seal was removed, with the seal itself not redrawn, recoloured or reshaped. Stored as `prototype/assets/brand/ministry-emblem.png`. Its official source and permission to use it should be confirmed before any external showing.
- **Monitoring figures:** seeded fictional history plus the live demo activity — not measured nationwide work.
- **Contract:** a proposal prototype; it does not imply endorsement or a contract award.

## If something goes wrong
- In a prepared sample, **Return to my journey** always brings back the saved journey. If the saved journey is missing, the demo restarts cleanly with a message rather than keeping example data.
- **Presenter → Reset** or Home **Start again** restores the starting state.
- **Presenter → Exit to role mode** and Home **Guided demonstration** switch between modes.
- The presentation is tested at 1024, 1366 and 1920 px wide. 1366 × 768 or larger is recommended.
- In the Assisted Presentation, if a press stops with "The screen is not ready yet — press the button again", press it again; the work continues from where it stopped. **Exit** always returns to your guided journey as it was.
- Progress survives a page refresh (IndexedDB); unsent text in the active task is kept for the browser session.
