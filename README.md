# LRMAP — Document Digitization & Archiving System (demonstration prototype)

Demonstration prototype prepared by Riseup Labs. All data is fictional. It does not imply government endorsement or the award of any contract.

## Open the prototype

Open **`prototype/index.html`** in Microsoft Edge or Google Chrome: double-click it, or drag it into the browser. There is nothing to install, no server and no internet connection. Firefox has not been tested.

The Home screen offers three entries:

- **Assisted Presentation** (new). The presenter narrates and presses one contextual button per screen, for example **Register Sample Book**, **Scan Sample Pages**, **Verify & Forward to Approver** or **Approve & Archive**. Each press:
  - fills fictional sample values;
  - performs the simulated activity on screen;
  - presses the screen's own decision through its normal checks;
  - moves on to the next screen and role.

  Nothing runs by itself. A **Scenario** selector covers:
  - handwritten-style;
  - printed;
  - damaged;
  - missing page;
  - incorrect OCR value;
  - Checker rejection and rework;
  - multiple parties and parcels;
  - missing lineage link.

  The presentation runs in an isolated copy. **Restart** and **Exit** sit in its band; Exit restores the guided journey exactly. The 19-press core journey takes about 5–7 minutes with talk.
- **Interactive Guided Demo** (Start, then **Resume** — which names the stage — and **Start a new demo** after a full run). It takes one fictional register book through six working stages:
  1. Register & assign
  2. Scan & organize
  3. Return book & read text
  4. Review & index
  5. Verify & approve
  6. Find & use the record

  Each task has an optional **Demo Assist** bar: **Fill sample** (routine fields only, never a decision), **Walk me through**, **One click: …** (does the screen's work and presses its decision, labelled with it), and **Skip scene** (opens an isolated *prepared sample*; **Return to my journey** restores the live run exactly). The assisted route takes about 6–7 minutes with talk. See `DEMO_GUIDE.md`.
- **Role-based workspaces**: pick a demonstration role. Each role sees its scope, its worklist and the next task waiting for it; one **Switch demo role** link changes role. No presentation controls appear here.

Below the entries: **Start again** while a run is in progress (with a confirmation), or **Search approved records** after a full run; **Project Monitoring** is a small shortcut.

- **Language:** the বাংলা / EN switch.
- **Screens tested:** 1366 × 768 (target), 1920 × 1080 and 1024 × 768.
- **Saved progress:** progress is stored in this browser and survives a reload; unsent text in the active task is kept for the browser session.
- **Start over:** Home → **Start again** (during a run) or **Start a new demo** (after a full run), or **Presenter → Reset**.
- **Another computer:** copy the whole `prototype/` folder.

## Files

| Path | What it is |
|---|---|
| `prototype/index.html` | Entry page (unchanged entry point) |
| `prototype/assets/app.js`, `app.css` | The application: roles, workflow rules, storage, workspace screens |
| `prototype/assets/guided/stage.js` | Six-stage workspace: stage routes, strip, object header, receipts, hand-over receipt, presenter menu, prepared-sample band, role bar (scope, worklist, hand-off item), scope guard, Monitoring hand-off |
| `prototype/assets/guided/present.js` | Assisted Presentation: per-screen one-press plans, scenarios, presentation band (scenario, Restart, Exit), floating action |
| `prototype/assets/guided/assist.js`, `assist-fixtures.js` | Demo Assist engine (Fill sample, Walk me through, Skip scene, session drafts) and the per-task sample values |
| `prototype/assets/guided/samples.js` | Sample selector and isolated practice exercises |
| `prototype/assets/guided/core.js`, `screens-*.js` | Task screens, workflow actions and terminology, used inside the stages |
| `prototype/assets/guided/assets.js`, `specimens.js` | Asset version stamp and checksums; practice specimen data |
| `prototype/assets/guided/guided.css`, `cases.css`, `bundle-fixes.css` | Design tokens and stage layout; hold/exercise styles; fixes for the bundled screens |
| `prototype/demo-assets/` | Fictional scans: handwriting-style deed pages (font-derived) and `cases/` specimens (damaged, capture problems, shared page) |
| `DEMO_GUIDE.md` | How to present it, including rehearsal scripts |
| `PROJECT_KNOWLEDGE.md` | Domain knowledge, workflow, data model, demo scenario |
| `PROJECT_CHANGES.md` | Decisions and changes, newest first |
| `qa-evidence/2026-12-24/` | Before/after QA evidence and team working papers for the six-stage redesign |
| `qa-evidence/2026-12-25/` | Demo Assist / continuous-enhancement iteration: team papers, issue register, before/after screenshots, QA report |
| `recovery/before-6-stage-2026-12-24.zip`, `recovery/before-assist-2026-12-25.zip` | Copies of the prototype and docs before each iteration |

## What is real and what is simulated
- **Works in the browser:**
  - workflow rules, role hand-overs and office/district scope (a browser-side demonstration, not access security);
  - the audit trail with its hash chain;
  - SHA-256 checksums;
  - canvas image enhancement;
  - rule-based search, lineage evidence and JSON/CSV downloads.
- **Simulated or recorded:**
  - **Deed 1254:** the handwriting-style pages are generated from a font; they are not real handwriting. Their OCR is a prepared simulated result with no confidence score.
  - **Printed sample:** OCR comes from an earlier recorded Tesseract run, not a live one.
  - **Scanner, QR read and mock RRP:** simulated. The mock RRP returns approved records in the requester's scope with areas as stated (value and unit); no share or owner is calculated.
  - **Demo Assist sample values:** fictional; the Checker's values come from the page's ground truth, never from the Maker's entry.
- **Not included:**
  - real handwriting recognition or AI;
  - servers, APIs and real login;
  - PDF/A output;
  - the government emblem in the masthead was supplied by the Riseup Labs team on 29 Dec 2026 (file `images.jfif`); the seal was separated from the ministry-name text beneath it and the white background outside the seal was removed, with the seal itself not redrawn, recoloured or reshaped. Stored as `prototype/assets/brand/ministry-emblem.png`. Its official source and permission to use it should be confirmed before any external showing.
