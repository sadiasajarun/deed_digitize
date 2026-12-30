# PROJECT_CHANGES — LRMAP Digitization Prototype

## Latest change: unblocking Correct & Resubmit (29 Dec 2026, evening)

- **Problem:** in the Assisted Presentation, independent Checker entries typed by the presenter were compared as typed. A typo on a correct field (khatian ২১০ keyed as 89) got that field rejected. The Maker could never clear it, because a rejected field only counted as corrected when its value changed. **Correct & Resubmit** then stopped with "The screen is not ready yet".
- **Checker step:** both the presentation and the guided one-click step now replace any independent entry that does not match the source page before comparing (never with the Maker's value).
- **Maker rework screen (role workspaces too):** each returned field that is not yet corrected has a new **মান সঠিক — রাখুন / Value is correct — keep** button. It records that the value was re-checked against the source page and keeps it unchanged, with a reason in the audit log. The field still goes back to the Checker for re-verification.
- **Correct & Resubmit:** now resolves every returned field. A wrong value is corrected from the source page; one that already matches is kept with the button above.
- **Verified (headless Edge):** the stuck state (khatian rejected by hand) completes to publication at 1366 Bangla and 1024 English. A typo without a comparison completes in one rework cycle. The guided one-click run completes end to end. Guided regression: 90/90. 0 errors, 0 network requests. Not yet re-run by independent QA.

## Earlier change: emblem and one-click guided step (29 Dec 2026, later)

- **Emblem.** The government emblem is now in the guided header, on Home and in the role workspaces (`assets/brand/ministry-emblem.png`). It was supplied by the Riseup Labs team on 29 Dec 2026 (file `images.jfif`); the seal was separated from the ministry-name text beneath it and the white background outside the seal was removed, with the seal itself not redrawn, recoloured or reshaped. Stored as `prototype/assets/brand/ministry-emblem.png`. Its official source and permission to use it should be confirmed before any external showing.
  - The footer and limits text are updated.
  - Changed files: `stage.js`, `screens-capture.js`, `app.js` (`main_EmblemPlaceholder`), `guided.css`.
- **Guided demo, one click.** Demo Assist has **One click: <step>** (`present.js` `QuickStep`, `assist.js`), with a floating copy when the bar is out of view.
  - From the reported Checker state (hand-typed "8u9u", 88, 89, 900, three compared and all mismatched; the Maker's dag still ৩৪৩), four one-click presses reach the Approver: Show Mismatch → Return to Maker → Correct & Resubmit → Re-verify & Forward. The record then publishes with dag ৩৪৮.
- **Verification** (lead, headless Edge):
  - the reported state at 1366 Bangla and 1024 English passes end to end, with 0 errors and 0 requests;
  - guided regression: 1366 rework 90/90, 1024 clean 83/83, 1920 clean 83/83;
  - Assisted Presentation: handwritten 19 presses and rework 12 presses complete;
  - lifecycle 12/12; Demo Assist script clean;
  - emblem loads in all four places (192×192 source).
  - Independent QA has not re-run this change.

## Earlier change: Assisted Presentation mode (29 Dec 2026)

**Source.** Client brief "Add Assisted Presentation Mode to the Existing HTML Prototype" (29 Dec 2026).
- **Evidence** is in `qa-evidence/2026-12-29/`:
  - `00_BRIEF.md`;
  - `qa/QA_REPORT.md` (independent QA);
  - `review/REVIEW.md` (PM, BA, Product Designer and UI/UX review);
  - `LEAD_RESPONSE.md` (disposition of every finding);
  - `maker/` (logs and screenshots).
- **Scope.** This is an addition to the 25–28 Dec build, not a redesign. The entry file and the offline launch are unchanged. The Interactive Guided Demo and the Role-based workspaces keep working independently.

**What changed.**
- **Home** (`screens-capture.js`). Three entries:
  - **Assisted Presentation** (full width; Resume while open);
  - **Interactive Guided Demo** ("about 5–7 minutes with Demo Assist", A-14);
  - **Role-based workspaces**.

  The other two entries close an open presentation first.
- **Presentation engine** (`assets/guided/present.js`, new; loaded in `index.html`).
  - **One contextual button per screen**, labelled as in the brief. "Show Deed Lineage" replaces "Show Ownership Lineage" (PRD 9.6). One press:
    1. fills empty fields with fictional values (the presenter's own entries are kept);
    2. performs the simulated activity on screen;
    3. presses the screen's own decision buttons and answers its own confirmation, so every validation and handler runs;
    4. moves on to the next screen and role.
  - **The Checker** keys values from the specimen ground truth with the Maker's values hidden.
  - **Approval** is a separate press in the Approver role.
  - **Eight scenarios:** handwritten core, printed, damaged hold, missing or out-of-order page, incorrect OCR value, Checker rejection and rework (split into Show Mismatch, then Return to Maker), multiple parties and parcels (partition deed 1256: 3 parties, 2 parcels), and missing lineage link.
  - **Screen behaviour:**
    - a floating copy of the action appears when the main button is covered;
    - the next action is brought into view after each press;
    - the view is kept on the result for lineage and RRP;
    - quiet scrolling during the Checker step;
    - the screen's own primary buttons are drawn as outlines while presenting.
- **Isolation** (`core.js`: `startPresentation`, `exitPresentation`, `isPresenting`).
  - The presentation runs in the prepared-sample copy, marked `present`.
  - Exit restores the live snapshot exactly. Refresh and Back keep the presentation.
  - Band (`stage.js` + `present.js`): "Assisted Presentation · fictional session", the scenario select, **Go to current step** (after Back), Restart and Exit.
  - The Presenter menu is hidden while presenting.
- **QA defects from 25 Dec fixed in this pass:**
  - A-01: sample drafts never reach the live journey.
  - A-02: role workspaces label sample and presentation state.
  - A-03/A-04: the receipt is in-flow, auto-hides, and is cleared on restart.
  - A-05: Fill no longer presses Load scans, OCR, RRP or Search.
  - A-08 (part): `[unknown]` tokens shown in words in revisions and the recheck diff.

  Status table: `qa-evidence/2026-12-25/team/ISSUES.md`.
- **Layout** (`guided.css`):
  - the header never overprints, and the language switch stays on screen;
  - no horizontal overflow at 1024 on Enhance/QC, Maker text or lineage;
  - stage-6 object title kept whole beside the action;
  - the Enhance "Applied" line reads in Bangla in Bangla mode (`screens-capture.js`).

**Verification** (lead, after the final edit; playwright-core with headless Edge; Playwright MCP was not connected).
- **All 8 scenarios** completed at 1366 with 0 errors and 0 network requests.

  | Scenario | Presses |
  |---|---|
  | Handwritten core | 19 |
  | Printed | 11 |
  | Damaged | 19 |
  | Pages | 18 |
  | ocrError | 9 |
  | Rework | 12 |
  | Multi | 12 |
  | Lineage | 6 |

- **Language and width:** English and Bangla checked at 1024, 1366 and 1920.
- **Lifecycle:** 12/12. **A-01/A-02 isolation:** 3/3. **Targeted fix checks:** 10/10.
- **Guided demo regression:** 1366 rework 90/90, 1024 clean 83/83, 1920 clean 83/83.
- **Independent QA:** sign-off GIVEN with conditions. QA's re-check confirmed D1, D2, D3, D7 and the review fixes. Its one new finding, R1 (Checker press scrolling), was fixed afterwards and verified by the lead with a scroll trace, but not re-run by QA.

**Not done / limits.**
- No duplicate-page case (the bundled scans cannot produce one).
- The multi-party deed ends at Checker submission.
- No faded page in the damaged scenario.
- "Populate & Submit" shows few visible changes when the fields are already filled.
- The English history drawer shows some Bangla detail.
- The Monitoring scope chip does not follow the filter.
- OCR, scanning and RRP remain simulated.
- The ministry emblem is still unavailable.

## Earlier change: Demo Assist and continuous enhancement (25–26 Dec 2026)

**Source.** `LRMAP_Claude_Code_Guided_UX_Refinement.md` (master instruction). The same six agent roles took part (PM, BA, Product Designer, UI/UX Designer, HTML Prototype Maker as two instances, QA). Papers, the issue register (`ISSUES.md`), before/after screenshots and the QA report are in `qa-evidence/2026-12-25/`. Recovery copy: `recovery/before-assist-2026-12-25.zip`. This is an enhancement of the 24 Dec build, not a redesign; the entry file and offline launch are unchanged.

**What changed.**
- **Home** (`screens-capture.js`): two equal entries (Guided demonstration / Role-based workspaces). Resume names the stage; Restart is guarded by a confirmation; after a full run the entry reads "Start a new demo" and the line offers "Search approved records". The "completed demonstration" entry and the stage-6 finish panel are removed.
- **Demo Assist** (`assist.js`, `assist-fixtures.js`, new): Fill sample (empty routine fields only; marked assisted; counts; undo/replace), Walk me through (coach callout), Skip scene (hide explanations, skip task, jump to a later stage, return). Decisions, attestations and Checker marks are never filled. Checker sample values come from the specimen ground truth. Shown on every task head, on stage 6 (object header) and on Monitoring; not in role mode. Unsent text in the active task survives a reload (session drafts).
- **Prepared sample** (`core.js`, `stage.js`): the earlier preview is now the single skip mechanism — a separate copy with an amber "Demo sample — prepared context" band and "Return to my journey", which restores the saved snapshot exactly. A missing snapshot restarts cleanly instead of adopting example data. Prepared Checker marks use ground truth (no fabricated verification).
- **Damaged hold** (Maker-A; `core.js`, `screens-capture.js`, `cases.css`): Place on hold (note + condition photo), scanning blocked, Record Keeper decides release (conservator review, stabilization, evidence, overhead/book-cradle only) / keep (reason, review date) / return to shelf; wrong role read-only; header and role bar name the Record Keeper while the book is on hold.
- **Checker and rework** (Maker-B; `app.js`, `bundle-fixes.css`): comparison grid with mismatches first and group confirms; targeted rework (live validation, one fix that syncs text and metadata, recheck of changed/dependent fields only, earlier marks kept); Approver order risk → checklist → decision with nothing covering the checklist; "Go to field" scrolls to and focuses the rejected field.
- **Lineage and RRP:** share/remaining/current-owner calculation and the conceptual share sketch removed (PRD 9.6); unconfirmed links dashed; chip unclipped. Mock RRP uses one contract (`LRMAP.rrp`): scoped list, area with unit, no share/owner, every request audited.
- **Stage 6 search:** one search box; results in the first viewport; record pinned above; no finish panel.
- **Stage 3 OCR:** pipeline tiles reduced to one status line; the three-case comparison is one control until opened.
- **Role workspaces** (`stage.js`, `guided.css`): same design system; role bar with scope, My worklist, the hand-off item ("Awaiting you: …" for the role that owns the next open task, "Next: role — task" for others), Practice samples, Switch demo role, Home; no strip, Presenter menu or Assist; KPI tiles compacted so the first worklist row is higher; queue counts match lists, rows clickable (Maker-B).
- **Scope and honesty:** generic denial for missing and out-of-scope records (no metadata leak); archive office filters scoped; Site Coordinator no longer sees another office's batch; access text says the check runs in this prototype, not on a server.
- **History:** readable state labels, identical consecutive entries grouped ×n; audit before/after in words.
- **Monitoring:** in-progress drill rows expand read-only details; filters survive leaving and Back.
- **Exercises** (Maker-A): interactive shared page p.141 (assign lines, link both deeds to one master; "copy image" counted twice); practice checks accept Bangla/Latin digits and units, with format hints; capture drills name the exact book pages, with Rescan next to the error.
- **Handover:** the QR read enables the identity checkbox; one click ticks it, and it is never ticked automatically (attestation). One receipt per hand-over (no duplicate toast).

- **Validation round (28 Dec, from PD+UIUX and PM+BA):** prepared samples now advance like the live journey (Checker → Approver → stage 6) — the jump route works end to end; hand-over receipt docked in the action bar's hint slot; sticky viewers below the chrome; arriving cards keep the Assist bar visible; role bar one line in English at 1366 and names the record its task is about; role-mode search results in the first screen; history drawer labels all guided actions in words and shows one language; Esc closes the coach and returns focus from menus; readable disabled buttons; internal PRD references removed from screens; "deed lineage" replaces "ownership history"; masthead is the ministry name only (no placeholder mark); compact Checker progress panel and Approver risk grid.

**Verification.** Lead regression (local playwright-core driver, headless Edge, fresh profile, visible clicks): e2e journey 1366 clean 83/83, 1366 rework 90/90, 1024 rework 90/90, 1920 clean 83/83, 0 console errors; targeted scripts for assist, skip/return, role handoff, hold, RRP, B-17, Monitoring. Maker-B: rework 25/25, dependency 10/10, queues/scope/lineage/RRP 14/14. Independent QA results and sign-off status: `qa-evidence/2026-12-25/team/QA_AFTER.md`.

**Not done / limits.** See `ISSUES.md` (open: B-30 partly, B-32 partly, B-33 deferred, seeded MYM-BATCH-014 notification). Strict no-scroll for every long form, approved-edition retention, a lineage "conflicting" state and live OCR/RRP/login/PDF/A remain out of scope.

## Earlier change: six-stage workspace and UI/UX fix (24 Dec 2026)

**Source.** `LRMAP_Claude_Code_UI_UX_Fix.md` (master instruction). Six agent roles took part: PM, BA, Product Designer, UI/UX Designer, HTML Prototype Maker and QA. Their working papers and the shared issue table are in `qa-evidence/2026-12-24/team/`. Baseline QA ran before any edit (`qa-evidence/2026-12-24/before/`). The recovery copy is `recovery/before-6-stage-2026-12-24.zip`.

**What changed.**
- **Six-stage workspace** (`assets/guided/stage.js`):
  - The 18-step wizard, the 7-stage tracker, the bottom presenter bar, the Next button, the next-ask prompt and the hand-over overlay are removed.
  - Six stage routes replace them. Each stage has an object header, receipts for done tasks, the active task in place, and one line per later task.
  - Old task routes redirect into the stage, in both guided and role mode.
  - A non-blocking hand-over receipt names the sender and the recipient. The role switches visibly and focus moves to the next task's first field.
  - The presenter menu moved into the header. A Monitoring hand-off has a "Back to the demonstration" button.
- **Home:**
  - text masthead with a disclosed emblem placeholder (no seal drawn);
  - the book visual;
  - one Start/Resume that names the next stage;
  - Role workspaces, Project Monitoring and a More menu.
  - "১৮ ধাপ" is gone.
- **Visual:**
  - UI/UX tokens: 16.5–17.5 px body text, focus colour #0b5cad, control borders 3.6:1, plain panels.
  - Legacy variables are aliased, so bundle screens follow the new palette.
  - Only one success toast shows at a time.
- **Samples** (`samples.js`, data from the Maker in `specimens.js`):
  - a persistent selector: Handwritten, Printed, Damaged, plus more cases;
  - each case opens an isolated exercise with marked regions, tasks and a practice entry check. Nothing is saved.
  - The Maker regenerated the 1254/1255/1256 pages as **font-derived handwriting-style** scans, disclosed as such (p.3 shows ৩৪৮).
  - New specimens: damaged/torn, capture problems, a shared page with measured regions.
  - Stale recorded OCR for 1254 was removed. An asset version stamp and a stale-session reset prompt were added.
- **Business rules:**
  - simulated QR/ID lookup at handover, stored in the audit;
  - unit-aware blind entry ("৬০" = "৬০ শতাংশ"), checked in the UI and in the action;
  - confirmation dialogs removed from maker submit and checker clear/return (Approve keeps its confirmation);
  - office/district scope enforced on every deed/book action (in the prototype's in-browser action layer), on queues, stage routes and direct archive links, and — after the QA after-pass found a leak (D8) — on search results, the archive list, exports and lineage;
  - "Intelligent search" renamed to rule-based search;
  - PRD IDs removed from operator screens;
  - Monitoring is titled for the viewing user, and its stage filter and KPI clicks drive a record drill-down;
  - lineage nodes are labelled verified / candidate (same dag and mouza only) / not an ownership transfer;
  - uncertain-word chips show "corrected" after review;
  - the suggested-update card opens in view with focus;
  - the `archive` step now belongs to the Search officer;
  - a visible busy indicator while a preview is prepared or the live state is restored;
  - inside a stage the bundle's duplicate title block and record strip are hidden, so the document and the work panel are on the first screen.

**Measured (Playwright script, clicks only, fresh profile; `qa-evidence/2026-12-24/after/`).**

| Run | Result |
|---|---|
| 1366 × 768, rework route | 89/89 |
| 1366 × 768, clean route | 82/82 |
| 1024 × 768, rework route | 89/89 |
| 1920 × 1080, clean route | 82/82 |

- **Navigation-only clicks:** 2 (Start and Back from Monitoring). The baseline was 20.
- **Confirmation dialogs:** 1. The baseline was 3.
- **Next clicks:** 0. The baseline was 2.
- **Independent QA after-pass (playwright-cli, as run):** navigation-only clicks went from 20 to 8 (minimum path 8 → 4), total clicks from 80 to 70, and confirmations from 3 to 1. It found 5 P1 defects (D1, D2, D6, D7, D8). All five were then fixed. D7, D8 and D1 were re-tested by script and pass; D2 and D6 were made sticky. See `qa-evidence/2026-12-24/QA_REPORT.md`.

**Deferred (not done).**
- Authorized release from a damaged hold (I-19).
- Full Bangla localisation of every aria label in bundle viewers (I-21).
- A strict no-page-scroll workstation for the long bundle Maker/Checker/Approver forms: the viewer is sticky and the action bar is sticky instead.
- The archive page's office filter still lists every office name, although rows outside scope are hidden (P3).
- QA P2 items left open: D5 (recheck repeats every blind entry), D9 (damaged-hold feedback), D10 (triple handover announcement), D11 (raw state codes in History), D16 (stage-6 search results below the fold), plus the P3 list in the QA report.

## 0. Earlier change: workflow, usability and presentation restructuring (16 Dec 2026)

**Why.** The prototype had every capability, but a presentation did not make the operational story visible. It did not show who does each task, what they receive, what they produce and who receives it next. Specific problems found on inspection:

- The demonstration started at deed level: pages were "captured for deed 1254" before any deed had been separated from the register book. A register book holds many deeds; deeds only exist digitally after separation.
- Physical handover, intake, condition assessment and return were mixed into one book screen. Nothing showed the Site Coordinator handing the Scanning Operator a real task.
- Image enhancement, OCR and text review were tabs of one capture studio, so the separate responsibilities and outputs were not visible.
- The presenter dock moved between screens but did not check that a step's work was actually done, and there was no handover confirmation between roles.
- Simulated OCR results showed numeric confidence scores (labelled "illustrative"), which the brief does not allow.
- The checker could not clear the record until a critical field was found in a collapsed group ("Transaction"), which was closed by default.
- The dashboard did not show the pipeline as the primary visual and did not separate live counts from seeded figures.

**What changed.**
- **Opening screen and overview.** The new landing page has the ministry name in Bangla and English, an emblem placeholder, the project and system names, and three entry points: guided demonstration, role-based workspace, project overview. The **Project Overview** shows the five phases (users, status, input, output, progress, open), the proposed responsibility model (government vs Riseup Labs) and the data hierarchy.
- **16-step guided sequence** (`PROJECT_KNOWLEDGE.md` §10.4, script in `DEMO_GUIDE.md`). New screens cover:
  - record handover (Record Keeper);
  - intake, condition assessment and batch assignment (Site Coordinator);
  - batch capture from zero pages, with upload or demonstration scans;
  - image enhancement on its own screen (original vs enhanced, advanced controls collapsed, originals preserved);
  - document separation into deeds 1254 / 1255 / 1256 with editable page ranges;
  - OCR (image → recognition → text, page by page);
  - Maker text review (raw and reviewed text as separate versions);
  - the archive summary;
  - physical return with custody history and partial-register progress;
  - a Project Director dashboard with the pipeline as the main visual.
  
  Steps 8–12 and 14 reuse the existing Maker, Checker, Approver, search and lineage screens, relabelled ("Submit to Checker", "Return to Maker for Correction", "Correct & Resubmit", "Verify & Send to Approver", "Approve & Publish to Digital Archive").
- **Presenter bar.** It shows step x/16, title, phase, responsible person, document and task, with Prev, Overview, Reset and Continue. Step status is derived from the saved data, so Continue stays disabled until the action is really done. On completion a confirmation strip shows what was completed, received from, completed by, assigned to and output, then **Continue as ‹next role›**.
- **Workflow tracker** (Capture → OCR → Text Review → Indexing → Verification → Approval → Archive) on every operational screen, with the current role and the expected output.
- **Task header** on every guided screen: performed by, received, expected output, next received by, plus a government or Riseup Labs (proposed) label.
- **Honesty fixes.**
  - Simulated OCR no longer shows any numeric confidence, in the new OCR screen or in the Maker and Checker field hints, the Maker warning dialog or the viewer labels. Uncertainty is shown qualitatively.
  - The recorded real tesseract.js output is shown separately, labelled "recorded".
  - Deeds 1255 and 1256 say that no OCR result exists.
  - The dashboard labels live database counts and seeded production figures separately.
  - The approval wording states that approval is not a certification of legal land ownership.
  - The search screen adds a direct link to the ownership history, worded as rule-based and not legally certified.
- **Checker usability.** The "Transaction" group (it contains a critical field) is open by default.
- **Canonical checker comment** updated to the brief's text (`PROJECT_KNOWLEDGE.md` §10.5); it is also the dag quick-fill.
- **Data.** Fictional scans for deeds 1255/1985 (7 pages) and 1256/1985 (10 pages) were added in `prototype/demo-assets/deeds/`, with the same watermark and "no government seal" notice as the 1254 pages. Batch-level state lives inside the existing book, batch and deed records (`PROJECT_KNOWLEDGE.md` §9.14). No new storage tables and no migration: existing saved data still loads.

**How it is built.** The original bundle (`prototype/assets/app.js`) is unchanged in behaviour except for small, marked patches:
1. A `window.LRMAP` bridge exposes the store, repository, workflow functions, UI components and pages.
2. Extension routes are matched before the built-in ones.
3. The workspace layout can be replaced by the guided shell.
4. Unknown action types are dispatched to registered extension actions, with the same role authorization, audit trail and save path.
5. Boot waits until the document is parsed, so the extension scripts register first.
6. The simulated-confidence and checker-group fixes above.

The new layer is readable plain JavaScript with no build step, in `prototype/assets/guided/`:
- `core.js`: the 16 steps, workflow actions, presenter bar, tracker and shell;
- `assets.js`: checksums of the new scans;
- `screens-capture.js`: landing, overview, handover, intake, capture, enhancement, separation;
- `screens-records.js`: OCR, text review, archive summary, return, dashboard and routing glue;
- `guided.css`.

All existing role workspaces, menus and pages still work.

**Verified** in headless Microsoft Edge and Google Chrome from `file://`, at 1920 × 1080, 1366 × 768 and the 1024 × 768 projector fallback, in Bangla and English. Testing drove the real interface (clicks and typing), not code inspection:
- The full 16-step guided demonstration ran end to end with no console errors: handover, intake, capture from zero, enhancement saved as a derivative, quality check, separation into three deeds, OCR, text review, metadata submission, checker rejection of dag ৩৪৩ with the Bangla comment, the record in the rework queue, correction to ৩৪৮, re-verification with double entry, approval (blocked while the checklist was incomplete), archive summary, search with three results and the 1985 → 2010 → 2025 lineage, physical return, and the dashboard.
- A reload in the middle (after the checker's rejection) kept the presenter step, the rework stage and the role.
- **Reset** returned everything to the seed state and step 1.
- Continue was disabled before each step's action, and later steps could not be opened.
- Role-based workspace sweep with the network forced offline: 10 roles × 26 pages × 2 languages = 520 page loads with no errors. The only short page was the intended 404 for a nonexistent book ID. No non-local resources are requested.

**Limitations.**
- OCR runs only as the simulated fixture (deed 1254) plus recorded engine output; there is no in-browser OCR engine.
- The responsibility split is a proposal.
- The tracker and presenter bar take about 145 px of height at 1366 × 768.
- Firefox was not tested. At 1024 × 768 the layout stacks (presenter bar wraps, step dots hidden, two-column panels become one); it works but needs more scrolling.
- Saved state belongs to one browser profile.

## 0b. Standalone HTML prototype (16 Dec 2026)

The Next.js build was replaced by a standalone HTML prototype in `prototype/`. It opens directly from disk (`prototype/index.html`) in Microsoft Edge or Google Chrome (both tested; Firefox has not been tested). No Node.js, installation, server or network is needed. The Next.js source, `node_modules`, build output and runtime data were removed, which took the project from about 1.4 GB to about 20 MB.

**How it was made.** The final Next.js version was compiled into one browser bundle. Every screen, role, workflow rule, text string and seeded record is the same code as before. The server parts were replaced with browser equivalents:

| Before (Next.js build) | Now (HTML prototype) |
|---|---|
| SQLite (`node:sqlite`) in `data/runtime/` | An in-memory store saved to the browser's IndexedDB (`lrmap-html-prototype`). The deterministic seed runs in the browser on first open. |
| Captured pages and derivatives on disk, served by `/api/files` | Kept in IndexedDB and shown through object URLs |
| Server actions and API routes | The same functions, called inside the page. Export downloads are still real JSON, CSV and SHA-256 manifest files. |
| Session and language cookies | `localStorage` |
| SHA-256 via `node:crypto` | A plain-JavaScript SHA-256, checked against Node's output. The audit hash chain works as before. |
| App Router URLs (`/w/dashboard`) | Hash URLs (`index.html#/w/dashboard`), so links work from `file://` |

**What is different.**
- **OCR panel.** A page opened from disk cannot run the tesseract engine. The panel now shows **real** tesseract.js (`ben`) results, recorded once offline when the prototype was packaged, for the printed sample (confidence 91, character match 92.3%) and every bundled scan. The panel is labelled "recorded results". OCR on your own uploaded image is not available in this version and says so. The simulated OCR draft for the 1985 deed is unchanged.
- **Scan images.** The deed and register scans are high-quality JPEGs instead of PNGs (48 MB down to 8 MB). Their SHA-256 values were recomputed from the JPEG files. Each deed scan also ships as a small `.js` data file, because a `file://` page cannot read the pixels of plain image files for the canvas enhancement tools.
- **Saved state** belongs to the browser profile. Use **Admin → Reset demonstration** to restore the seed. Clearing the browser's site data also resets it.
- The admin "System status" panel shows the browser and IndexedDB instead of Node.js and the SQLite path.

**Verified** in headless Edge and Chrome, from `file://`:
- Every workspace page loads for all ten roles without errors.
- The full primary scenario runs end to end: assessment and checkout, demo scan load, canvas enhancement saved as a derivative, QC, segmentation, OCR, maker submit, checker rejection on the dag number, rework, double-entry clearance, approval and publication, then archive, search and export downloads.
- The audit chain stays intact, and the demonstration reset works.
- Data survives a page reload.
- English mode, role switching, presenter mode and page upload all work.

Sections 2, 3, 5 (live OCR row), 6 and 10 below describe the Next.js build and are kept as history.


A record of the decisions made while building the demonstration prototype, where they differ from or add to the brief, and why. Read it together with `PROJECT_KNOWLEDGE.md` (the domain reference) and `DEMO_GUIDE.md` (how to present).

## 1. Design direction

- Three HTML concepts were produced first (`.claude-project/design/samples/`). The client chose **Option A — Institutional** for the workspace screens and **Option B's landing page**, and asked for larger, more spacious screens.
- What changed as a result:
  - The base font is 15 px.
  - The header is 92 px tall and the sidebar is 284 px wide (84 px collapsed).
  - Main content has 40 px padding and a maximum width of 1760 px.
  - Panels have 28 px horizontal padding.
  - Document viewers fill most of the viewport height.
- The colour tokens are deep green `#1E6B4F`, primary `#257A57`, canvas `#F5F7F5`, amber accent `#D49A3D` and danger `#B3372F`. They are defined in `src/app/globals.css` (`@theme`).
- Client review (15 Dec 2026) asked for these changes:
  - **Lighter green.** The original near-black green (`#102F25`) was lifted to the values above. White text on every green surface still meets WCAG AA. Toasts now use the neutral dark ink colour.
  - **Shorter landing page.** It now shows the ministry, the system name, one headline and the two entry buttons. The lead paragraph, the six workflow chips and the audit line were removed. The disclaimer and the Riseup Labs attribution remain.
  - **Simpler Project Director view.** The dashboard keeps the scenario tracker, four headline tiles (books, pages captured, awaiting review, published), the stage chart with its drill-down and recent activity. The six other tiles, the office and trend charts, the "today" panel and the date-range filter were removed. These changes apply to every role that uses the dashboard. The Project Director sidebar went from nine items to six. Inventory, lineage and activity are still reachable from the tracker, from search and archive, and from the notification bell.
  - **Prefilled register form.** The register-book form opens filled in for the office: the next book and shelf numbers, the first year not yet covered, and the room, page estimate and lot of the latest shelved book. Every field stays editable.
  - **Guided register-book page.** The five custody steps are a clickable stepper with Back / Next buttons, and only the current step's action appears under it.
    - The forms open filled in: suggested condition notes, the first scanning operator and a return date seven days out. Checkout no longer asks for a second confirmation.
    - When the viewer's role cannot act on a step, the page names who does it and offers a demo role switch ("Continue as Record Keeper / Scanning Operator") instead of disabled controls.
    - Details, deeds and the two histories moved into tabs below the workflow.

## 2. Technology stack

| Concern | Choice | Reason |
|---|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript strict | One process serves the UI and the server logic, so the demo runs from a single offline launch |
| Styling | Tailwind CSS v4 | As requested in the brief; tokens live in CSS |
| Icons / charts / motion | lucide-react, Recharts 3, Motion | As requested in the brief; all are bundled locally |
| Persistence | SQLite through Node's built-in `node:sqlite` | No native build step and no external database. One file: `data/runtime/lrmap.sqlite` |
| OCR | tesseract.js 7 + `@tesseract.js-data/ben` (local Bangla traineddata) | Genuine offline printed-Bangla OCR with no CDN download |
| Fonts | `@fontsource/noto-sans-bengali`, `@fontsource/plus-jakarta-sans` | Self-hosted, with no remote font requests |

Notes:
- The project rules in `.claude/rules` describe a NestJS + React Router pipeline. This prototype is a **single offline demonstration build**, which the brief asked for. A separate backend and database server would add install and launch steps without changing what can be demonstrated.
- `node:sqlite` prints an "ExperimentalWarning" in the console. This is expected on Node 22–24 and is harmless.

## 3. Architecture

- **Domain logic** (`src/lib/domain`) is pure TypeScript: types, field paths, permissions, navigation, reference data and the presenter journey.
- **Server logic** (`src/lib/server`):
  - `workflow.ts` holds every state transition. Each one checks the role (`ACTION_ROLES`), checks the record's state, runs inside a transaction, appends an audit event and raises notifications.
  - `repo.ts` handles data access.
  - `seed.ts` builds the deterministic dataset.
- **One server action** (`src/app/actions.ts → performAction`) dispatches every UI mutation. Permissions are therefore enforced on the server, never only by hiding buttons.
- **Session.** The demo "session" is a cookie that names the selected demo user. It is a presentation convenience and **not authentication**. The role switcher is labelled as presentation-only.

## 4. Data and assets

- **Dataset.** Every person, deed, register and number is fictional:
  - the primary deed ১২৫৪/১৯৮৫ and the related deeds ৩২০১/২০১০ and ৫৪২০/২০২৫;
  - 280 further seeded Dhaka and Mymensingh records, labelled as demonstration data.
- **Deed page images** were generated by `scripts/generate-assets.mjs`, which renders HTML templates with headless Edge:
  - Every page carries the watermark "নমুনা দলিল — শুধুমাত্র প্রদর্শনের জন্য" and a "DEMO · কাল্পনিক তথ্য" footer.
  - There are no real signatures, seals or identifiers. The signatures are drawn squiggles labelled fictional, and page 8 states that there is no official seal.
  - The 1985 pages **imitate** a handwriting style using a printed font (Nirmala UI) with jitter and paper ageing. They are not genuine handwriting and not historical documents.
- **Illustrations.** The register spread, condition photos and dag sketch are illustrations, labelled as such. The dag sketch is labelled "ধারণাগত চিত্র — জরিপ নকশা নয়" (conceptual, not a survey map). Its west boundary is shown as unknown because no deed states it.
- **Seed alignment.** The seeded metadata of the 2010 and 2025 deeds was aligned with the text drawn on their page images: book/volume/page references, witnesses, deed writers and boundaries.

## 5. OCR: what is real and what is simulated

| Item | Status |
|---|---|
| Printed Bangla OCR (`/api/ocr/live`, "Real offline OCR" panel) | **REAL.** tesseract.js runs on the server using local `ben` data. Verified offline with `npm run verify-ocr`: about 1.7 s, engine confidence 91, all expected tokens found, and genuine minor errors |
| OCR draft for the handwriting-style 1985 deed | **SIMULATED.** A pre-written fixture (`src/lib/fixtures/ocr-simulated-1254.ts`) labelled "সিমুলেটেড ওসিআর ফলাফল (ডেমো)". Its confidence values are illustrative, not measured |
| Controlled exception | The fixture reads the dag as ৩৪৩ (true value ৩৪৮) at an illustrative confidence of 0.41. This drives the checker-rejection scenario |
| OCR draft for other seeded records | No field-level fixture exists. Only catalogue identifiers (deed number, year, office, type) are pre-filled, and every other field stays explicitly unknown |

## 6. Capture studio

- These image operations run for real on an HTML canvas in the browser: rotate, crop, brightness, contrast, grayscale and noise reduction.
- Deskew is a **simulated preview**, labelled as such.
- Masters are stored once and cannot be overwritten. Each enhancement is saved as a new derivative file, and SHA-256 checksums are recorded.
- There is **no physical scanner integration**. Pages are uploaded, or loaded from the bundled demonstration scans.

## 7. Audit, security and integration claims

- **Audit log.** It is append-only, and each event stores a SHA-256 hash chained to the previous one, which makes local edits **detectable** (`verifyAuditChain`). This is tamper-evidence in a local demo database. It is **not** tamper-proof storage.
- **Watermarking.** Viewing is watermarked with the demo user and time. Screenshots are not prevented and no claim is made that they are.
- **Encryption.** No production-grade encryption is claimed.
- **RRP export.** It produces real JSON/CSV files and a SHA-256 manifest with a draft schema version. PDF/A is shown as *proposed*. The status reads "Integration-ready data package — RRP API specification pending." No live RRP connection exists or is claimed.

## 8. Branding

- **Emblem.** The authentic government emblem could not be obtained from a verified official source in an offline build. An explicit placeholder is shown instead: a dashed circle reading "সরকারি প্রতীক — স্থানধারক / Official emblem placeholder". No emblem was drawn or substituted.
- **Attribution.** Riseup Labs appears only as "Demonstration Prototype Prepared by Riseup Labs". A "Demonstration Environment" tag is shown on every screen.
- **No endorsement.** No contract award, deployment or endorsement is implied.

## 9. Licences of bundled third-party resources

- Noto Sans Bengali and Plus Jakarta Sans: SIL Open Font License 1.1 (via Fontsource).
- tesseract.js and the tessdata `ben` model: Apache-2.0.
- Next.js, React, Recharts and Motion: MIT.
- lucide-react: ISC.

## 10. Runtime switches added for development

- `LRMAP_DATA_DIR`: the folder name under `data/` used for the runtime store (default `runtime`).
- `NEXT_DIST_DIR`: an alternative build output folder.
- Together they let an isolated second instance run side by side. Neither is needed for the demo.

## 2026-12-17 — Final UX, workflow and realistic-case validation
- **UI simplified to four areas:** a compact header, one 7-stage workflow tracker (with sub-steps, rework loop, document ID and custody), the task workspace (one context line plus expandable Details), and a fixed bottom bar with a single presenter menu.
- **Guided continuation:** after a successful action, the state is persisted (`main_db.fl`), the handover is shown, and the next role's workspace for the same record opens automatically. A failed action stays on the screen. Role mode never impersonates: it shows the handover and returns to the user's own queue.
- **Bangla terminology:** one central `TERMS` table in `guided/core.js`, applied to the bundle dictionary and to all guided strings.
- **Capture:** validation covers coverage, missing pages, duplicates (SHA-256), sequence, book references, format (magic bytes), readability (≥600 px) and no mixing of demo and upload images. Pages can be rescanned, removed, replaced and reordered. Authorized exceptions are never counted as captured. Confirm stays disabled until the batch is valid.
- **Physical return:** a new Site Coordinator release step. Custody becomes `scan_complete` only after scope, QC, exceptions and the post-scan condition are done. The return shows 412 / 142–166 / captured / remaining, and the register is never marked digitized.
- **Separation:** groups can be deeds, supporting records or exceptions. Overlaps, gaps, invalid bounds and duplicate deed numbers are blocked. Book page references and image identity are preserved.
- **OCR binding:** the 1254 fixture is used only when all 8 page checksums match the sample manifest. Other images get no prepared text and are sent to manual transcription.
- **Text ↔ metadata:** raw OCR text is immutable. Edits are kept as revisions. Affected metadata fields are suggested and applied only with agreement. A consistency panel is shown, and a `beforeAction` guard blocks submit, clear and approve while text and metadata disagree.
- **Search:** criteria must match the same parcel. Reviewed and checksum-bound page text can be searched, with a page snippet. Only approved records appear. The search is labelled rule-based.
- **Exports:** correct file extensions and media types. The package includes masters and derivatives with SHA-256, raw and reviewed text, revisions, approval history and book/page references. The PDF/A claim was removed.
- **Dashboard:** 6 metrics, with cumulative totals separate from pending work. Books, pages and deeds are separate units. Office and lot filters, a detail link, and live vs seeded labels were added.
- **Sample Cases** page (`/cases`) with cases A–F.
- Recovery point: `recovery/before-final-ux-2026-12-17.zip`.


## 2026-12-23 — Open step navigation (guided demonstration)

- No step is locked any more:
  - **Menu** step list: every step is enabled.
  - **Continue**: always enabled, including on a step that is not done.
  - **Back**: always enabled.
  - Overview phase buttons: enabled.
  - Tracker stages: clickable in the guided demonstration.
- **Automatic completion:** opening a later step first completes the earlier open steps. Each step's own workflow action runs as that step's role, with demonstration inputs:
  - capture loads the demonstration scans;
  - separation uses the canonical 1254/1255/1256 split;
  - text review corrects dag 343→348, and the maker accepts the matching metadata;
  - the checker re-keys every critical field;
  - the approval checklist is completed.

  All workflow rules still apply, and every action is written to the audit trail. If a step cannot be completed (for example, a book held as damaged), the demonstration opens that step and shows the reason.
- **Rework loop:** opening step 12 or 13 directly prepares the rework loop, with the checker returning dag 343. Otherwise the rework steps are passed over.
- **Hand-over overlay:** automatic hand-over is suppressed while steps are being completed automatically.
- **Tests (Edge, run 2026-12-23):**
  - Open-navigation tests: 20/20.
  - Guided flow regression: 44/45. The one failure is the old "Continue disabled before the action" check, which this change removes on purpose.
  - Edge-case tests: 21/21.
  - The audit chain verifies.
- **Capture exceptions (same day):**
  - The book-page field is now a list limited to the batch range (142–166), with pages that have no image listed first and pre-selected. Out-of-range entries such as "2" can no longer be made.
  - A new button, **Record all N pages without an image**, records every missing page at once.
  - **Next** on an incomplete capture now completes it: it removes images that can never pass the checks (mixed, duplicate, out of range or unusable), records the pages that have no image as *unavailable* exceptions, has the Site Coordinator authorize them, and confirms. Every action is audited.
  - Separation of uploaded images follows the register's catalogued deeds by book page.
  - Test (Edge): 19 of 25 pages uploaded, then Next through to step 17 — 10/10 passed. Open-navigation tests re-run: 20/20 passed.


## 2026-12-23 (later) — 18-step explicit-action flow, Preview mode, CR-01–CR-18 (partial)

**Sources.** The PRD v1.0 (22 Dec 2026) and the PRD Gap Assessment were **not available locally**. The changes follow the change-request brief only.

**Recovery point.** `recovery/before-18-step-2026-12-23.zip`.

**Supersedes.** The earlier "open navigation / automatic completion" entry above is kept as history. Its silent auto-completion has been removed from the live journey.

- **CR-01 Landing and palette:**
  - The ministry identity comes first: Bangla name, then English, then LRMAP.
  - Short title, a five-stage flow (Physical register → Scan & QC → OCR & review → Verified archive → Search & RRP readiness) and one primary **Start Guided Demo** action.
  - Secondary entries: Role Workspaces, Project Overview, Sample Cases and **Demo Boundaries** (working / recorded-simulated / not included).
  - Warm-white canvas, a white header and a navy presenter bar replace the dark-green bands. Riseup Labs is shown discreetly.
  - The emblem is still a marked placeholder; this is a **presentation blocker**.
- **CR-02 Navigation:**
  - 18 steps; the first step is **Register Book**.
  - The live journey requires explicit actions. **Next** on an unfinished step names the missing action and offers *Do this task* or *Preview the next step*.
  - Blocked screens name the missing step and offer **Open step N**.
  - Later steps open only as an isolated **Preview**: the live DB state is snapshotted (memory plus IndexedDB), earlier steps are prepared with labelled example inputs, and an amber band is shown. **Return to the live journey** restores the snapshot exactly. The preview survives a reload.
  - No automatic exception authorization on Next.
- **CR-03 Cases:** a view-only **Compare three cases** panel on the capture and OCR screens:
  - A — printed, RECORDED tesseract.js;
  - B — handwritten 1254, SIMULATED;
  - C — damaged/faded, NOT AVAILABLE, red hold, a fictional page faded by a browser filter.

  The main batch is never changed.
- **CR-04 Register Book:** a new Record Keeper step and the `guided.register` action:
  - type, room, shelf, estimated pages, a removable-label option and a permanent demo ID;
  - a duplicate warning, plus custody and audit entries.

  Handover requires registration.
- **CR-07 Standards:** a collapsible panel listing the PRD §8.4 targets, the QC checks, fragile-book guidance and the prototype's limits.
- **CR-08 Shared page:** a labelled illustration of one page holding the end of one deed and the start of the next. The main batch is unchanged.
- **CR-14 Mock RRP receiver:** on the archive screen. It returns approved browser data only (labelled "illustrative contract — no government API") and shows the 2027/2028 continuation concept and the cut-off gap.
- **Not changed in this pass:** CR-05 (operator queue view), CR-06 (exception taxonomy beyond unavailable/damaged), CR-09–CR-13 (OCR region highlighting, UNKNOWN/NOT_APPLICABLE marking in text review, lineage capture at indexing, a separate blind-entry screen beyond the existing double entry), CR-15 (search already handles the canonical query) and CR-16/17 (extra dashboard filters, district/office scoping of role workspaces). These remain as before.
- **Tests (Edge, run 2026-12-23).** A smoke test covering the landing page, register, duplicate warning, Next prompt, menu preview, exit restore, blocked fix, handover → intake → capture, case chooser isolation, no auto-exceptions, preview across reload and repeated reset:
  - 1366×768: 26/26 after one fix;
  - 1920×1080: 26/26;
  - 1024×768: 26/26.

  No JavaScript errors. The full 18-step manual end-to-end run and the rework path were **not** re-run after this change.

## 2026-12-23 (final) — remaining CRs aligned with PRD v1.0 and the Gap Assessment

**Sources.** PRD v1.0 (22 Dec 2026, internal to Riseup Labs) and *Land Deed Archiving — PRD Gap Assessment and Recommendations* were supplied and read. The entry above was written before they were available. Nothing from PRD §16 (stakeholder engagement) is copied into the prototype.

- **CR-05 Intake (condition vs readability, operator queue):**
  - Readability (clear / faded / largely illegible) is a separate radio group from physical condition. It is stored on the book (`book.readability`) and in the audit entry.
  - Condition labels give the handling rule: Good · Green; Fragile · Amber (V-cradle, never forced flat); Damaged · Red (stop until the Record Keeper and a conservator decide in writing).
  - After assignment, a **receiving operator's work queue** lists that operator's batches: scope, priority, condition and readability, handover from→to with time, and next task. Custody authority stays with the government Record Keeper.
- **CR-06 Capture exceptions:**
  - Exception reasons are now *physically missing before capture (pre-existing loss)* and *damaged — cannot be scanned safely*. The old *unavailable* value still loads and is shown as "Not located".
  - The help text states that a capture omission is not an exception.
  - **Exception drills** run real, reversible actions on the batch: remove page #5 (count check blocks confirmation) and swap #10/#11 (order check fails; pressing again undoes it). Duplicate and blur behaviour are explained, with the live unique-SHA count.
  - A rescan counter is shown. The drill text says that the gap appears at the end of the range because images map to pages in scan order; the operator finds the skipped page from the physical page numbers.
- **CR-09 Release and return reconciliation:**
  - A release check requires expected pages = unique scanned pages + authorized pre-existing gaps, with 0 unexplained.
  - A **page manifest** lists sequence, book page and SHA-256 per master, plus gap rows. It is labelled as a browser manifest, not a second storage copy.
  - The return screen shows each deed's digital stage beside the physical custody. The return acknowledgement names any authorized gaps.
- **CR-10 OCR view:**
  - Pipeline tiles: scanned image → text regions → recognition → OCR text → metadata suggestions.
  - Uncertain words and unreadable sections are buttons that highlight their region on the scan. The production HTR/LLM step is marked as a target, not implemented.
- **CR-11 Text review:**
  - A marker bar inserts `[ILLEGIBLE: reason]`, `[UNKNOWN: reason]` or `[NOT APPLICABLE: reason]` at the cursor. A reason is required. Per-region buttons focus the region and prefill the reason instead of inserting text.
  - A **Compare** mode shows raw OCR against reviewed text line by line, with changed lines marked.
- **CR-12 Lineage evidence:** on the Maker, Checker and Approver screens.
  - Outgoing previous-deed references are shown as confirmed / candidate / unapproved / gap.
  - Incoming published deeds that cite this one are shown as confirmed / candidate / pending.
  - Evidence chips: same mouza, same dag, earlier recipient = later transferor.
  - Rule shown: a name or dag alone never creates a link; the Approver confirms. Standing notice: this is not a title or ownership verdict.
- **CR-13 Blind double entry:** already present in the Checker (value hidden until re-keyed). Unchanged.
- **CR-15 Search:** unchanged. It already answers the canonical query.
- **CR-16 Dashboard:**
  - Period (7/14/30 days), stage and condition filters. The QC KPI follows the period.
  - A live-batch row shows imaged/expected pages, authorized gaps (and pending) and custody.
  - Stage bars filter when clicked.
- **CR-17 Scope:**
  - The dashboard is scoped by the user's office or district, with a scope chip.
  - A District Registrar sees only their district's offices, books, deeds, metrics and lots.
  - Search, lineage and the workspaces are **not** scoped.
- **Tests (Edge, run 2026-12-23), new full live end-to-end script.** It covers register → handover → intake → capture drills → enhance → separate → release → return → OCR → text review → maker → checker → approval → archive → search → dashboard, then a reload:
  - 1366×768, rework path: 56/56 after two test-assertion fixes;
  - 1920×1080, first-pass path: 54/54;
  - 1024×768, rework path: 57/57, including the lot-scope check added after a fix.

  The smoke test passed 26/26 at 1366×768, 1920×1080 and 1024×768. No JavaScript errors.

  Two issues found and fixed during testing:
  - the District Registrar's lot table showed Dhaka lots;
  - the skip-drill text overstated which page the system identifies.

