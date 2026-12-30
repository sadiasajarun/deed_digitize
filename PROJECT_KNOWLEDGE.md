# PROJECT_KNOWLEDGE.md — LRMAP Intelligent Document Digitization & Archiving System

> **Permanent source of truth** for domain knowledge, requirements, workflow, data model, demo scenario, and design principles.
> Any future designer, developer, tester, or AI agent must be able to work from this file without relying on prior conversations.
> **Status of the project:** the demonstration prototype is built and kept as a standalone HTML prototype in `prototype/` (open `prototype/index.html`). See `PROJECT_CHANGES.md` §0 for what that version does and does not include.

---

## 0. How to Read and Maintain This Document

### 0.1 Status tags

Every statement of substance carries, or sits under a heading that carries, one of these tags. Never blur them.

| Tag | Meaning |
|---|---|
| **[CONFIRMED]** | Stated by the client (Project Director's office / government counterpart) as a requirement or expectation. |
| **[PROPOSED]** | Riseup Labs enhancement or design choice. Not requested by the client. |
| **[ASSUMPTION]** | Planning input not verified with the client or any authoritative source. |
| **[DEMO]** | Fictional data or simulated behaviour that exists only in the prototype. |
| **[PRODUCTION-TARGET]** | Required for a real deployment, **not** implemented in the prototype. |
| **[VERIFY]** | Legal, statutory, or factual point that must be confirmed with legal counsel or an official source before being relied upon. |

### 0.2 Anti-fabrication rules (binding on all agents)

1. Do not invent legal provisions, citations, API specifications, government endpoints, statistics, or research references.
2. Do not invent missing deed values. A missing or illegible field is stored as an explicit **unknown** state (see §9.10).
3. Do not present assumptions (§5) as verified inventory or contractual quantities.
4. Do not imply government endorsement, an awarded contract, or an existing integration with the Registration Resource Planner (RRP).
5. Do not claim production readiness, legal validity, or ownership determination anywhere in the UI, copy, or documentation.
6. Do not draw, trace, recolor, distort, or approximate any government emblem (see §1.3).

### 0.3 Related files (see §18)

`PROJECT_KNOWLEDGE.md` (this file) · `PROJECT_CHANGES.md` · `README.md` · `DEMO_GUIDE.md`

> Note on location: this file lives in the **repository root** per the project brief. The repository's `.claude/rules` mention `.claude-project/docs/PROJECT_KNOWLEDGE.md` as a generic pipeline path; if a pipeline tool requires that path, mirror or symlink — do not fork the content.

---

## 1. Project Identity

### 1.1 Identity block [CONFIRMED]

| Item | Value |
|---|---|
| Government | Government of the People's Republic of Bangladesh (গণপ্রজাতন্ত্রী বাংলাদেশ সরকার) |
| Ministry | Ministry of Law, Justice and Parliamentary Affairs (আইন, বিচার ও সংসদ বিষয়ক মন্ত্রণালয়) |
| Project | Land Registration Management Automation Project — **LRMAP** |
| Proposed module | **Intelligent Document Digitization & Archiving System** |
| Prototype prepared by | **Riseup Labs** |
| Purpose of prototype | Working software demonstration for the Project Director's office |
| Prototype readiness deadline | **15 December 2026** |

Bangla rendering of the project name is a **[PROPOSED]** UI label and must be reviewed by a native-speaking domain reviewer before the demo: ভূমি নিবন্ধন ব্যবস্থাপনা স্বয়ংক্রিয়করণ প্রকল্প (এলআরএমএপি).

### 1.2 Brand prominence rule [CONFIRMED]

The **Ministry name must receive the highest visual prominence** throughout the application: it appears in the persistent header of every screen, on the login screen, and on printed/exported artifacts. Project name second, module name third, "Prepared by Riseup Labs" is visibly present but visually subordinate.

Visual hierarchy of the header, top to bottom of importance:
1. Ministry name (Bangla primary, English secondary) + official emblem
2. LRMAP project name
3. Module name
4. Role / office / lot context
5. Riseup Labs attribution (footer or small header tag)

Official branding references (consult for naming and emblem sourcing):
- https://minlaw.gov.bd/
- https://lawjusticediv.gov.bd/

### 1.3 Emblem and branding rules [CONFIRMED]

- Use the **authentic ministry/government emblem obtained from a verified official source** (the official websites above or an official asset supplied by the client).
- **Never** invent, redraw, trace, recolor, stretch, crop, or substitute an unofficial emblem. No lookalike icon, no AI-generated seal.
- If the official asset cannot be obtained and verified before build time, use a clearly labelled neutral placeholder (plain text wordmark "[Official emblem placeholder]") and record this in `PROJECT_CHANGES.md`. Do not ship a fake emblem to "look finished".
- The asset must be stored locally (offline requirement) with its source URL and retrieval date recorded in `PROJECT_CHANGES.md`.
- Usage rights and any government branding guidelines for use in a vendor prototype are **[VERIFY]** with the client.

### 1.4 Mandatory disclaimers [CONFIRMED]

The application is a **demonstration prototype**. A persistent, unobtrusive banner/footer must state (Bangla primary, English alternate):

- "ডেমো প্রোটোটাইপ — কাল্পনিক তথ্য। সরকারি অনুমোদন বা চুক্তি প্রদান বোঝায় না।"
  / "Demonstration prototype — fictional data. Does not imply government endorsement or an awarded contract."
- On any relationship graph / lineage view: "নথিতে লিপিবদ্ধ তথ্যের ভিত্তিতে; সরকার-প্রত্যয়িত মালিকানা নির্ধারণ নয়।"
  / "Based on evidence recorded in the deeds; not a government-certified ownership determination."
- On any simulated OCR result: see §9 / §10.5 (simulation labelling).

---

## 2. Project Background and Positioning

### 2.1 Background [CONFIRMED]

- The Government of Bangladesh is transitioning its deed registration system toward digital operations.
- The government's core **Registration Resource Planner (RRP)** will be developed **separately** by a government-designated entity.
- Riseup Labs is exploring the **document digitization and archiving** opportunity, covering **historical land registration documents**.
- The proposed system converts physical records into **secure, verified, searchable, structured digital records** that can later be integrated with the RRP.

### 2.2 What this system IS

A digitization-and-archive production system: physical custody tracking, scanning, image preparation, OCR, structured indexing, multi-level human verification, approved-record archive, search, monitoring, and RRP-ready export.

### 2.3 What this system is NOT [CONFIRMED]

- Not a land **registration** system (it does not register new deeds).
- Not a **mutation** (নামজারি) system.
- Not a **land ownership certification** system.
- Not a replacement for the **RRP**.
- Not a source of legal truth: digitizing a deed does not make it more or less valid (see §4.3).

Any screen, label, or report that could be read as one of the above is a defect.

---

## 3. Requirements Register

Requirement IDs are stable; cite them in code comments, tests, and `PROJECT_CHANGES.md`.

### 3.1 Confirmed client requirements [CONFIRMED]

| ID | Requirement |
|---|---|
| C-01 | Large-scale historical document digitization. |
| C-02 | Initial operational coverage: **Dhaka and Mymensingh**. |
| C-03 | **Lot-wise and office-wise** operations. |
| C-04 | **On-site scanning** and physical record management. |
| C-05 | Handle old, fragile, damaged, and **handwritten** documents. |
| C-06 | **Single-page and batch** document upload. |
| C-07 | **Image enhancement** and preparation. |
| C-08 | **Printed and handwritten Bangla OCR**. |
| C-09 | **OCR confidence** and **human correction**. |
| C-10 | **Structured deed metadata indexing**. |
| C-11 | **Maker, Checker, Approver** workflow. |
| C-12 | **Rejection, correction, resubmission**. |
| C-13 | Complete **audit trail**. |
| C-14 | **Field-based, full-text, and AI-assisted Bangla search**. |
| C-15 | **Original scan and extracted information side by side**. |
| C-16 | Daily **productivity, QC, rework, and backlog** monitoring. |
| C-17 | **Role-based access** and **watermarked viewing**. |
| C-18 | **Offline demonstration** capability. |
| C-19 | **Recorded walkthrough** as backup. |
| C-20 | **Open-format and RRP-ready** data export. |

### 3.2 Proposed enhancements [PROPOSED]

These are Riseup Labs additions. They must not be presented as client requirements.

| ID | Enhancement |
|---|---|
| P-01 | Physical **chain-of-custody** ledger (checkout/return, condition before/after) as a first-class feature. |
| P-02 | **Documented ownership lineage graph** linking deeds via previous-deed references (evidence view, not legal determination). |
| P-03 | **Field-level source highlighting**: click a field → bounding region on the scan page. |
| P-04 | **Double-entry verification** for critical fields where configured. |
| P-05 | **Presenter mode / scenario reset** for repeatable demos. |
| P-06 | Versioned **metadata schema** with `schema_version` on every export. |
| P-07 | Checksums (SHA-256) on masters, derivatives, and exports with integrity verification screen. |
| P-08 | Role-specific contextual workspaces with work queues and SLA/aging indicators. |
| P-09 | Condition-aware scanning guidance panel (Good/Fragile/Damaged). |

### 3.3 Assumptions [ASSUMPTION]

See §5 (quantities and geography) and §19 (open questions). All remain unconfirmed.

### 3.4 Explicitly out of scope for the prototype

- Real land records or real personal data of any kind.
- Live integration with RRP or any government system.
- Production-grade security certification, hosting, and data-residency deployment.
- Statistically valid handwritten-Bangla OCR accuracy claims.
- Legal opinions on deed validity or ownership.

---

## 4. Bangladesh Land Registration Domain Knowledge

> Explanations below are for orientation of designers and developers. Statutory details are **[VERIFY]** with legal counsel before any legal reliance. Where a point is uncertain it is marked rather than guessed.

### 4.1 Glossary

| Term (Bangla) | English | Explanation |
|---|---|---|
| **দলিল** (dolil) | Deed | The instrument recording a transaction concerning land (sale, gift, partition, mortgage, lease, power of attorney, etc.). Registered at a sub-registry office. |
| **নকল** (nokol) | Certified copy | An officially issued copy of a registered deed, obtained from the registration office on application. Distinct from the original deed. |
| **বালাম বই** (balam boi) | Register book | The bound volume in which registered deed copies are recorded in sequence at the registration office. **One book contains many deeds.** |
| **সূচিবই / সূচি বই** | Index book | Index volumes used to locate entries in register books (conventionally by party name, property, etc.). The Registration Act requires indexes to be kept (section 55 is relevant — **[VERIFY]** exact index structure). |
| **বায়া দলিল** (baya dolil) | Previous deed | The earlier deed through which the transferor acquired the land. Chain of baya deeds traces documented acquisition history. Often cited in the deed text. |
| **মৌজা** (mouza) | Mouza | Smallest revenue/survey unit of land administration (a village-level cadastral unit) within an upazila/thana. |
| **জেএল নম্বর** (JL No.) | Jurisdiction List number | The number identifying a mouza within an upazila/thana. A mouza name alone is not unique; mouza + JL + upazila is. |
| **খতিয়ান** (khatian) | Record of rights | The land record entry listing owners/possessors and shares for a survey; issued per survey (CS/SA/RS/BS) and per mutation. A deed does not replace a khatian. |
| **দাগ** (dag) | Plot | A numbered plot on the survey map/record. Plot numbers differ by survey series; a "previous dag" links an older survey's plot number to the current one. |
| **তফসিল** (tofsil) | Land schedule | The section of a deed that describes the property: location, mouza, survey, khatian, dag, area, class, boundaries. |
| **চৌহদ্দি** (chauhoddi) | Boundary | Description of the four boundaries (north, south, east, west) of the land, typically by reference to neighbours' land, roads, canals. |
| **নামজারি** (namjari) | Mutation | The administrative process by which the land office updates the record of rights (khatian) after a transfer or succession. **Separate from registration.** Not in scope. |
| Land survey map | Mouza map / cadastral map | Sheets showing plots (dags) of a mouza. A deed's schedule refers to it but does not contain it. |
| **CS** | Cadastral Survey | The earliest comprehensive record-of-rights survey (colonial era). |
| **SA** | State Acquisition (survey/records) | Records prepared after the State Acquisition and Tenancy Act era. |
| **RS** | Revisional Survey | Later revision survey of records. |
| **BS / BRS** | Bangladesh Survey / Bangladesh Revisional Survey | The more recent survey series, rolled out progressively by area. |
| Ownership share | অংশ | A fraction or quantity of ownership in a plot, e.g. 1/2 or 60 decimals out of 100. |

Survey series and years differ by district and are not uniform; do not hard-code survey years per district. [VERIFY]

### 4.2 Land measurement units

- **শতাংশ (decimal)**: 100 decimals = 1 acre. 1 acre = 43,560 sq ft (fixed international relationship).
- **কাঠা, বিঘা, গণ্ডা, কড়া, একর, হেক্টর, বর্গফুট, বর্গমিটার** also appear in deeds. Kata/bigha/ganda sizes **vary regionally** and historically; never apply a single global conversion silently.
- The data model must store **original text**, **numeric value**, **unit**, and (optionally) a **normalized value in a canonical unit with the conversion factor and its source named**. If the factor is uncertain, leave the normalized value unknown (§9.10).

### 4.3 Transfer and acquisition concepts

- **Ownership acquisition methods** appearing in deeds and history: purchase (ক্রয়), inheritance (ওয়ারিশ/উত্তরাধিকার), gift (হেবা/দান), partition (বণ্টন), exchange, court decree, government settlement, and other applicable methods. Store as a controlled vocabulary plus free-text original.
- **Partial plot transfer**: only part of a dag's area is transferred (e.g. 60 of 100 decimals). A deed's schedule must record both the plot's total area and the transferred area.
- **Undivided share transfer**: the transferor conveys a fractional share of jointly held land without physical demarcation.
- **Multiple plot transfer**: one deed's schedule covers several dags (and possibly several mouzas).
- **Multiple parties**: several sellers/buyers with distinct shares; representatives (attorney, guardian) may act.

### 4.4 Original deed vs. registry records [CONFIRMED as brief; legal specifics VERIFY]

- After registration, the **original deed is generally returned to the entitled party** (the person presenting/the transferee).
- The **registration office retains the statutory register records** (the register book copy/entry and index entries).
- Hence what the project digitizes is primarily the **registry-retained record** in register books (and, where held, other retained documents), not private copies. This is the reason the capture unit is a **bound book**.

### 4.5 Registration Act, 1908 — references to research (do not over-claim) [VERIFY]

The brief lists these provisions as research references. Summarised only at a high, hedged level:

| Section | Orientation only |
|---|---|
| 51 | Concerns the **registers/books** kept in registration offices. |
| 52 | Concerns **duties of the registering officer** on a document being presented/registered (endorsements, copying into the register). |
| 52A | A provision relevant to **particulars to be recorded/furnished in documents** in the Bangladesh version of the Act (e.g. party identification-related requirements). Exact scope and current text must be confirmed. |
| 55 | Concerns **indexes** to be kept by registering officers. |
| 60 | Concerns the **certificate of registration**. |
| 61 | Concerns **endorsement and copying** after registration and return of the document. |

Other references named in the brief: government-prescribed property-transfer deed formats; Directorate of Registration (নিবন্ধন অধিদপ্তর) resources; the Ministry of Law, Justice and Parliamentary Affairs official websites. **Do not quote section text, cite amendments, or give legal conclusions in the product without counsel-verified wording.**

### 4.6 Document-type distinctions [CONFIRMED]

| Document | Purpose | Authority |
|---|---|---|
| Registered deed | Records a transaction concerning land | Registration office |
| Khatian (record of rights) | Records who holds the land per survey/mutation | Land administration |
| Mutation (নামজারি) record | Updates the khatian after transfer/succession | Land administration |
| Survey map | Shows plot location and shape | Survey/land administration |

### 4.7 Limits of digitization (must appear in training and help text) [CONFIRMED]

Digitizing a deed **does not independently establish**:
1. the legal validity of the deed,
2. the current legal owner of the land, or
3. the exact geographic boundaries of the land.

Search results and lineage views present **recorded evidence only**.

---

## 5. Planning Context and Assumptions [ASSUMPTION]

> **These figures are preliminary, research-based planning assumptions. They are NOT verified project inventory, NOT contractual quantities, and NOT the prototype's dashboard data.** Do not reuse them as KPIs in the prototype UI.

| Parameter | Value | Note |
|---|---|---|
| Dhaka district sub-registry offices | 23 | Reported figure; unverified |
| Mymensingh district sub-registry offices | 15 | Directory-listed; unverified |
| Combined potential coverage | **38 offices** | 23 + 15 |
| Assumed historical archive period | 30 years | Assumption |
| Illustrative base estimate — deeds | **5.94 million** | Illustrative only |
| Assumed average pages per deed | **8** | Assumption |
| Illustrative base estimate — pages | **47.52 million** | 5.94 M × 8 |

Derived illustration (for sizing discussion only): 5.94 M deeds ÷ 38 offices ≈ 156,300 deeds per office over 30 years ≈ 5,200 per office per year. Real distribution is highly uneven.

**Unconfirmed:** actual geographic scope, archive year range, number of offices, document mix (deeds vs. other registers), lot boundaries, volume of handwritten vs. printed material, condition distribution, digitization quantities.

Rule: the prototype dashboards use the **tiny synthetic dataset in §10** (plus clearly labelled synthetic aggregate demo figures if charts need volume). Never label demo counts as these planning numbers.

---

## 6. User Roles

> Role labels in Bangla are **[PROPOSED]** UI strings, subject to native-reviewer approval.
> Principle [CONFIRMED]: **government officers retain appropriate oversight**. Riseup Labs' operational staff are presented as **supporting** the registration office, never replacing its statutory authority. The UI must never suggest that a vendor user holds statutory authority.

### 6.1 Role summary

| # | Role | Bangla label (proposed) | Scope |
|---|---|---|---|
| 1 | Project Director | প্রকল্প পরিচালক | Cross-district, cross-lot |
| 2 | District Registrar / Supervising Officer | জেলা রেজিস্ট্রার / তত্ত্বাবধায়ক কর্মকর্তা | District |
| 3 | Site Coordinator | সাইট সমন্বয়কারী | Office/site |
| 4 | Record Keeper | রেকর্ড কিপার | Office/physical records |
| 5 | Scanning Operator | স্ক্যানিং অপারেটর | Assigned batches |
| 6 | Maker | মেকার (তথ্য এন্ট্রিকারী) | Assigned deeds |
| 7 | Checker | চেকার (যাচাইকারী) | Assigned deeds |
| 8 | Approver | অনুমোদনকারী | Deeds cleared by Checker |
| 9 | Authorized Search Officer | অনুমোদিত অনুসন্ধান কর্মকর্তা | Approved records only |
| 10 | System Administrator | সিস্টেম প্রশাসক | System configuration |

### 6.2 Role details

#### 6.2.1 Project Director
- **Responsibility:** Cross-district and cross-lot progress, productivity, QC quality, backlog, risks, operational performance.
- **Workspace / queue:** Executive overview; lot and office drill-down; exception/risk list. Not a task-processing queue.
- **Permissions:** View dashboards, reports, approved-record search (per access policy), audit summaries; export reports.
- **Restrictions:** Cannot edit metadata, approve deeds, or alter workflow data. Read-only oversight (no silent overrides).
- **Expected actions:** Review KPIs, drill into delayed lots/offices, open an exception, request report export.

#### 6.2.2 District Registrar / Supervising Officer
- **Responsibility:** District-level monitoring, office-level progress, exception handling, oversight of statutory record handling.
- **Workspace:** District overview, office comparison, exception queue, custody overview.
- **Permissions:** View all items within district; resolve/escalate exceptions; approve physical record checkout policy exceptions (as configured); view audit trail for district.
- **Restrictions:** No metadata editing; cannot approve deeds unless also assigned the Approver role (role separation enforced).
- **Expected actions:** Acknowledge exceptions, review custody log, confirm return of high-risk records.

#### 6.2.3 Site Coordinator
- **Responsibility:** Local team coordination, batch allocation, office coordination, issue escalation.
- **Workspace:** Batch board (unassigned / in progress / blocked), team load, issue log.
- **Permissions:** Create and assign batches, reassign work, raise/escalate issues, view office progress.
- **Restrictions:** Cannot perform maker/checker/approver actions on deeds; cannot see records outside assigned office/lot.
- **Expected actions:** Allocate batch to operator, rebalance queues, escalate blocked batch.

#### 6.2.4 Record Keeper
- **Responsibility:** Physical record identification, inventory, condition assessment, checkout and return confirmation.
- **Workspace:** Physical inventory list (book, shelf, condition), checkout/return queue.
- **Permissions:** Register/update physical book inventory; assess and record condition (with photos); issue checkout; confirm return and post-return condition.
- **Restrictions:** Cannot edit scanned images or metadata. Return confirmation requires condition check; cannot close custody with an unresolved discrepancy.
- **Expected actions:** Locate book, record condition, hand over to scanning, confirm physical return.

#### 6.2.5 Scanning Operator
- **Responsibility:** Book/page capture, image preparation, page sequencing, deed segmentation, image QC.
- **Workspace:** Assigned batches, capture/upload screen, page sequence grid, segmentation tool, image QC flags.
- **Permissions:** Upload single/batch pages; apply non-destructive enhancement (deskew, crop, contrast); reorder pages; mark deed boundaries within a book; flag rescan.
- **Restrictions:** Cannot alter original master; cannot enter or edit metadata; cannot approve own QC (image QC sign-off by a second person as configured).
- **Expected actions:** Capture, verify completeness/sequence/clarity, segment into deeds, submit batch for OCR/indexing.

#### 6.2.6 Maker
- **Responsibility:** Review OCR output, enter/correct metadata, reference source pages, submit.
- **Workspace:** Maker queue (new, in progress, **returned for correction**); split view with scan viewer left, metadata form right.
- **Permissions:** Edit metadata fields of assigned deeds in `Draft`/`Rework`; accept/overwrite OCR; mark field unknown/illegible; add remarks; submit.
- **Restrictions:** Cannot review own work as Checker; cannot approve; cannot edit after submission until returned.
- **Expected actions:** Verify every critical field against the scan, set source page for each, submit; fix rejected fields and resubmit.

#### 6.2.7 Checker
- **Responsibility:** Independent verification against the original scan, critical-field checks, rejection with review comments.
- **Workspace:** Checker queue; same split view with Maker values, OCR values, and field verification controls.
- **Permissions:** Verify or reject individual fields; add comments; clear the deed or return to Maker.
- **Restrictions:** Must not be the same person as the Maker of that deed; cannot edit values (only reject/clear — corrections go back to Maker); cannot approve.
- **Expected actions:** Check each critical field; reject with specific comment; re-verify after resubmission; clear.

#### 6.2.8 Approver
- **Responsibility:** Final verification, approval, authorization of digital archival publication.
- **Workspace:** Approver queue (deeds cleared by Checker); final digital QC checklist; publication confirmation.
- **Permissions:** Approve (publish to archive) or return with reason; view full history/audit of the deed.
- **Restrictions:** Cannot be the Maker or Checker of the same deed; cannot edit metadata.
- **Expected actions:** Verify final QC checklist, approve; approval creates the immutable approved version.

#### 6.2.9 Authorized Search Officer
- **Responsibility:** Search and view approved records according to access permissions.
- **Workspace:** Search; record viewer; saved lists.
- **Permissions:** Search, view approved records with watermark; export only if permitted by policy.
- **Restrictions:** **Only approved records** are visible; never drafts or in-process items; watermarking mandatory; every view is audited.
- **Expected actions:** Search by field/full-text/natural language, open source-linked result, view lineage evidence.

#### 6.2.10 System Administrator
- **Responsibility:** User management, role permissions, organizational configuration, technical administration.
- **Workspace:** Users/roles, org hierarchy (districts, offices, lots), reference data, system settings, demo reset.
- **Permissions:** Manage accounts, assign roles, configure thresholds, manage controlled vocabularies, reset the demo scenario (prototype).
- **Restrictions:** Cannot approve deeds or edit approved records; actions are audited; no hidden super-user bypass of workflow.
- **Expected actions:** Create user, assign role/scope, configure lot, run reset.

### 6.3 Permission matrix (R = read, W = write, A = act in workflow, — = none)

| Capability | PD | DR | SC | RK | SO | Maker | Checker | Approver | Search | Admin |
|---|---|---|---|---|---|---|---|---|---|---|
| Executive dashboard | R | R(district) | R(office) | — | — | — | — | — | — | R |
| Physical inventory | R | R | R | W | R | — | — | — | — | R |
| Custody checkout/return | R | R/A | R | A | R | — | — | — | — | R |
| Batch assignment | R | R | A | — | R | — | — | — | — | R |
| Upload/scan/segment | — | — | R | — | W | — | — | — | — | — |
| OCR draft view | R | — | — | — | R | W | R | R | — | — |
| Metadata edit | — | — | — | — | — | W | — | — | — | — |
| Field verify/reject | — | — | — | — | — | — | A | R | — | — |
| Approve/publish | — | — | — | — | — | — | — | A | — | — |
| Search approved | R | R | R | — | — | R | R | R | R | R |
| View audit | R(summary) | R(district) | R(office) | — | — | R(own) | R(own) | R(own) | — | R |
| User/role admin | — | — | — | — | — | — | — | — | — | W |
| Export | R(report) | R | — | — | — | — | — | — | per policy | W(config) |

Segregation of duties is a system rule, not a convention: the **same user can never be Maker, Checker, and Approver on one deed**.

---

### 6.4 Responsibility model in the guided demonstration [PROPOSED]

The guided demonstration labels every task as a **government responsibility** or a **Riseup Labs responsibility (proposed)**. This split is a proposal for discussion; it is not confirmed by the client, and nothing in the UI may present it as agreed.

| Responsibility | Roles | Tasks in the demonstration |
|---|---|---|
| Government | Record Keeper, Approver, Project Director, District Registrar, Authorized Search Officer | Authorize handover of physical records; acknowledge their return; final approval and publication; monitoring; authorized search |
| Riseup Labs (proposed) | Site Coordinator, Scanning Operator, Maker, Checker | Intake and condition assessment, batching, capture, enhancement, separation, OCR, text review, indexing, independent verification |

The Site Coordinator role (`sc`) represents the Riseup Labs site lead. Statutory authority (approval, custody of the original record) stays with government officers (§6 principle).

## 7. End-to-End Operational Workflow

### 7.1 Lifecycle [CONFIRMED]

```
 1 Physical inventory
 2 Condition assessment
 3 Record checkout
 4 Batch assignment
 5 Page capture
 6 Image enhancement
 7 Image QC
 8 Deed segmentation
 9 OCR
10 Metadata indexing
11 Maker submission
12 Checker review ──(reject)──► Rework (Maker) ──► back to 11
13 Checker clearance
14 Approver review ──(return)──► Rework (Maker) or Checker
15 Final digital QC
16 Digital archival publication
17 Physical record return
18 Authorized search and export
```

**Hard rule [CONFIRMED]:** *No document may become an approved, searchable archive record before completing the required verification and approval steps (stages 11–16).*

### 7.2 Stage definitions

| # | Stage | Role | Entry condition | Required information | Permitted actions | Exit condition | Status after | Key audit / custody events |
|---|---|---|---|---|---|---|---|---|
| 1 | Physical inventory | Record Keeper | Book exists in office record room | Office, book no., volume, year range, shelf location, approx. page count | Register book; edit inventory | Book listed with location | `Inventoried` | `book.registered` |
| 2 | Condition assessment | Record Keeper | Book `Inventoried` | Condition (Good/Fragile/Damaged), notes, condition photos, handling restriction flag | Assess; escalate Damaged for specialist review | Condition recorded and, if Damaged, handling decision recorded | `Assessed` | `condition.assessed` (pre-scan) |
| 3 | Record checkout | Record Keeper (+ Site Coordinator) | `Assessed`, handling decision allows scanning | Requester, purpose, lot/batch, expected return date | Issue checkout | Custody transferred to scanning team | `CheckedOut` | `custody.checkout`, chain-of-custody entry |
| 4 | Batch assignment | Site Coordinator | Books `CheckedOut`; operators available | Batch ID, books/page ranges, assignee, priority | Create batch, assign, reassign | Batch assigned | `Batch:Assigned` | `batch.assigned` |
| 5 | Page capture | Scanning Operator | Batch assigned, record in hand | Scanner/device, operator, capture settings (resolution, colour mode) | Capture/upload pages; single or batch | All pages captured; masters stored | `Captured` | `page.captured`, master checksum recorded |
| 6 | Image enhancement | Scanning Operator (system-assisted) | Masters exist | Enhancement parameters | Non-destructive deskew, crop, denoise, contrast; derivative created | Derivatives generated; masters untouched | `Enhanced` | `page.enhanced` (parameters logged) |
| 7 | Image QC | Scanning Operator / QC reviewer | Derivatives exist | Checklist: completeness, sequence, clarity, orientation | Pass; flag rescan | All pages pass or rescan done | `ImageQC:Passed` / `Rescan` | `imageqc.passed` / `imageqc.failed` |
| 8 | Deed segmentation | Scanning Operator | Pages passed QC | For each deed: start/end page, deed number if visible | Define deed boundaries within the book; split/merge | Each deed has a page range | `Segmented` | `deed.segmented` |
| 9 | OCR | System | Deed segmented | OCR engine/version | Run OCR; produce text, per-field draft, confidence | OCR output stored with confidence | `OCRDone` | `ocr.completed` (engine, mode: real/simulated) |
| 10 | Metadata indexing | Maker (system pre-fills) | OCR done | See §9 | Review/edit fields, set unknown/illegible, set source page | Draft complete or partially complete with explicit unknowns | `Draft` | `metadata.edited` |
| 11 | Maker submission | Maker | `Draft`; mandatory fields complete or explicitly unknown | Maker declaration | Submit | Locked for Maker | `Submitted` | `maker.submitted` |
| 12 | Checker review | Checker (≠ Maker) | `Submitted` | Verification per critical field | Verify / reject field; comment; return | All critical fields verified or deed returned | `UnderReview` → `Rejected` or `Verified` | `checker.field_verified`, `checker.field_rejected` |
| 12a | Rework | Maker | `Rejected` | Correction + reply | Edit only rejected fields (others locked unless reopened) | Resubmitted | `Resubmitted` | `maker.resubmitted` (with diff) |
| 13 | Checker clearance | Checker | All critical fields verified | Clearance declaration | Clear | Deed queued for approval | `CheckerCleared` | `checker.cleared` |
| 14 | Approver review | Approver (≠ Maker, ≠ Checker) | `CheckerCleared` | Review of record, history | Approve or return | Decision recorded | `Approved` or `Returned` | `approver.approved` / `approver.returned` |
| 15 | Final digital QC | Approver / system | Approval pending | Checklist: pages complete, metadata consistent, checksums valid, no open rejections | Pass/fail checklist | All checks pass | part of `Approved` | `finalqc.passed` |
| 16 | Digital archival publication | System (on approval) | Final QC passed | Immutable version snapshot | Publish to searchable archive | Record is searchable and exportable | `Published` | `archive.published`, version created, export checksum |
| 17 | Physical record return | Record Keeper | Digitization of all deeds in the book published (or return decision made) | Post-scan condition, return confirmation, shelf location | Confirm return; record condition after | Custody closed | `Returned` | `custody.returned`, `condition.assessed` (post-return) |
| 18 | Authorized search and export | Search Officer / others | `Published` | Query/filters | Search, view (watermarked), export per policy | — | — | `record.viewed`, `record.exported` |

> The return of the physical book (17) is independent of publication of each deed in the book; a book may be returned when scanning is complete and verified as complete, even though some deeds remain in review. The prototype must show both statuses separately (physical custody status vs. digital record status).

### 7.3 Rejection and rework rules

1. **Rejection is field-level and specific.** A Checker rejecting a field must supply a comment (Bangla or English) naming the problem and, when known, the expected value or page.
2. A deed with any rejected field is `Rejected` and returns to the **original Maker** (or reassigned Maker via Site Coordinator).
3. Maker may edit only rejected fields; other verified fields remain locked unless the Checker reopens them.
4. Resubmission records a **field-level diff** (old value, new value, reason, timestamp).
5. Checker re-verifies at minimum the changed fields and re-checks dependent fields (e.g. a changed dag number triggers a re-check of the schedule).
6. Rework cycles are counted and surfaced in dashboards (**rework rate** is a KPI). More than N rejections (configurable; default 3) auto-escalates to the Site Coordinator.
7. Approver may **return** a deed to the Checker or Maker with a reason; return reopens the relevant stage and is audited.
8. Rejection never deletes prior values; every value is versioned.

### 7.4 Status transitions (state machines)

**Digital deed record**
```
Segmented → OCRDone → Draft → Submitted → UnderReview
UnderReview → Rejected → (Maker edits) → Resubmitted → UnderReview
UnderReview → Verified → CheckerCleared → Approved → Published
CheckerCleared/Approved → Returned (to Maker/Checker) → ...
Published → Superseded (when a corrected version is published; prior versions retained)
```
Allowed transitions are enforced centrally; any other transition is an error and is audited if attempted.

**Physical book custody**
```
Inventoried → Assessed → CheckedOut → InScanning → ScanComplete → Returned
CheckedOut/InScanning → OnHold (damage/issue) → CheckedOut | Returned
Returned → (closed)
```

**Page**: `Captured → Enhanced → QC:Passed | QC:Rescan(→ Captured)`.

**Batch**: `Created → Assigned → InProgress → ImageQC → Segmented → InIndexing → Completed`; `Blocked` may be entered from any in-progress state.

**Field**: `Unverified → MakerEntered → CheckerVerified | CheckerRejected → MakerCorrected → CheckerVerified`. Also `Unknown`/`Illegible` as explicit states (§9.10).

### 7.5 Chain-of-custody events

Every physical movement writes an immutable custody entry: `book_id`, `event` (inventory, assessed, checkout, handover-to-operator, return-to-record-keeper, return-to-shelf, hold, damage-reported), `from_user`, `to_user`, `location_from`, `location_to`, `condition_at_event`, `photo_refs`, `timestamp`, `witness/confirmer`. Condition is recorded at **three** points: **before scanning, after scanning, at physical return** (§11).

### 7.6 Exception handling

| Exception | Handling |
|---|---|
| Missing/torn/illegible page | Mark page `Missing`/`Illegible`; record reason and photo; Maker marks dependent fields unknown; Checker acknowledges; cannot be silently skipped. |
| Page sequence error | Operator reorders; original capture order preserved in log. |
| Rescan needed | Page returns to `Captured`; old master retained and marked superseded. |
| Deed spans books/volumes | Allow linking segments; flagged for supervisor review. |
| Damage during handling | Stop; `OnHold`; incident report; Record Keeper + District Registrar notified. |
| Duplicate deed detected | Block publication; Site Coordinator resolves; both retained with link. |
| OCR failure / very low confidence | Route to Maker for full manual entry; log as `ocr.failed`. |
| Checker/Maker conflict of interest | System refuses assignment (segregation of duties). |
| Rejection loop > threshold | Auto-escalate. |
| Checksum mismatch | Block publication/export; raise integrity incident. |
| Offline prototype missing asset | Fail visibly with a diagnostic, never silently fetch from network. |

---

## 8. Quality of Records: Versioning Principles

- **Masters are immutable.** Enhancements create derivatives; masters never change.
- **Metadata is versioned.** Each submission, resubmission, and approval creates a version; approved versions are immutable. A later correction creates a new version that supersedes, never overwrites.
- **Every state change is an audit event**; audit entries are append-only.
- **Dates** are stored in ISO-8601 plus original text (Bangla numerals/calendar as written).

---

## 9. Metadata Architecture

### 9.1 Design principles

1. **Relational, repeatable entities**: parties, parcels, survey references, previous deeds, witnesses, attachments are child records, never concatenated strings.
2. **Original text + normalized value**: every extracted field keeps `original_text` (exactly as in the document, e.g. Bangla digits and spellings) and `normalized_value` (e.g. ASCII numeric, canonical unit). Searching uses both.
3. **Source reference**: every critical field has `source_page_id` and optional `source_region` (bounding box).
4. **Verification status per critical field** (§9.9).
5. **Explicit unknown** (§9.10): never inferred, never defaulted.
6. **Schema versioned**: `schema_version` stored with each record and export.
7. **Bangla-aware**: Bangla digits (০–৯) normalized for search; spelling variants of names handled through a separate normalized/phonetic field, not by editing the original.

### 9.2 Entity overview

```
Office ──< Lot ──< Batch ──< PhysicalBook ──< Page
                              │                 │
                              └──< Deed (page range in a book) >── Page(s)
Deed ──< DeedParty >── Person
Deed ──< PropertyParcel ──< BoundaryDescription / SurveyReference
Deed ──< PreviousDeedReference  (link to another Deed when known)
Deed ──< Witness, DeedWriter, Attachment, Correction/Remark
Deed ──< OcrResult ──< OcrField
Deed ──< DeedVersion ──< FieldVerification
Deed/Page/Book ──< AuditEvent, CustodyEvent
```

### 9.3 Registration information (Deed)

| Field | Notes |
|---|---|
| `deed_number` (original + normalized) | e.g. ১২৫৪ / 1254 |
| `deed_type` | Controlled vocab + original text: সাফ কবলা (sale), হেবা (gift), বণ্টননামা (partition), বন্ধক (mortgage), ইজারা (lease), আমমোক্তারনামা (power of attorney), উইল (will), এওয়াজ (exchange), other |
| `registration_year` | |
| `execution_date` | Date the deed was executed (original text + ISO) |
| `registration_date` | |
| `district`, `sub_registry_office` | References to Office hierarchy |
| `book_number`, `volume` | Register book reference (e.g. বালাম বই নং ০৭) |
| `start_page`, `end_page` | Page range within the book |
| `book_type` | Register book category (non-testamentary immovable property etc.) [VERIFY classification terms] |

### 9.4 Parties (repeatable)

`DeedParty`: `role` (seller/transferor, buyer/transferee, donor, donee, mortgagor, mortgagee, lessor, lessee, attorney/representative, guardian, executant, claimant, other), `person` link or inline: `name_original`, `name_normalized`, `father_or_husband_name`, `mother_name`, `identity_reference` (type + number **as written, only if present**), `address_original`, `address_structured` (village, upazila, district), `occupation`, `age_as_written`, `ownership_share` (fraction and/or area), `representing` (if a representative: whom), `source_page_id`, `verification_status`.

### 9.5 Property schedule (repeatable)

`PropertyParcel`: `district`, `upazila`, `mouza`, `jl_number`, `survey_type` (CS/SA/RS/BS/BRS/other), `khatian_number`, `dag_number`, `previous_dag_number`, `land_classification` (e.g. agricultural, homestead, pond — controlled vocab + original), `total_plot_area` (value/unit/original), `acquired_area` (what the transferor had), `transferred_area`, `ownership_fraction` (e.g. 3/5), `area_unit`, **`boundaries`**: `north`, `south`, `east`, `west` (original text each), `transfer_kind` (full plot / partial plot / undivided share), `source_page_id`, `verification_status`.

A deed may have many parcels; a parcel may have many survey references (e.g. both RS dag and BS dag).

### 9.6 Ownership history (repeatable)

`PreviousDeedReference` (বায়া দলিল): `previous_deed_number`, `previous_registration_year`, `previous_registration_office`, `acquisition_method` (purchase/inheritance/gift/partition/other + original text), `previous_parties` (names as written), `acquired_area`, `source_reference` (page in current deed where cited), `linked_deed_id` (nullable — populated only if that deed exists in the archive), `verification_status`.

Linking rule: **never auto-link on fuzzy match without human confirmation**. A link records evidence: "Deed A cites Deed B". It does not assert legal title.

### 9.7 Transaction details

`deed_value` (number), `deed_value_in_words` (original text), `currency` (default BDT, stated), `transfer_type`, `consideration_description`, `possession_description`, `special_conditions` (free text), `stamp_or_fee_references` (only if recorded in the document). All fields optional-with-unknown.

### 9.8 Supporting information

`Witness` (name, address, source page), `DeedWriter` (deed writer/scribe name, licence number if present), `Attachment` (affidavit, power of attorney copy, map sketch, photograph pages; type, page range), `SignatureOrThumbprint` (present: yes/no/unclear, page), `Correction` (interlineation/cancellation noted on the deed, page, text), `Remark` (reviewer or maker note, author, timestamp).

### 9.9 Verification status vocabulary

| Status | Meaning |
|---|---|
| `OCR_DRAFT` | System-extracted, unreviewed |
| `MAKER_ENTERED` | Entered/accepted by Maker |
| `CHECKER_VERIFIED` | Independently verified against scan |
| `CHECKER_REJECTED` | Rejected with comment |
| `MAKER_CORRECTED` | Corrected after rejection, pending re-verification |
| `APPROVED` | Part of an approved version |
| `UNKNOWN` | Not present or not determinable (see §9.10) |
| `ILLEGIBLE` | Present but unreadable |

**Critical fields** (require Checker verification; configurable): deed number, deed type, registration year/date, office, book/page, party names and roles, ownership shares, mouza, JL number, survey type, khatian number, dag number, transferred area, boundaries, deed value, previous-deed references. Double-entry [PROPOSED P-04] may be required for a subset (e.g. dag, khatian, area, deed number).

### 9.10 Unknown, illegible, and missing values

- Provide explicit values for each field: **value present**, **`UNKNOWN`** (not in document or not available historically), **`ILLEGIBLE`**, **`NOT_APPLICABLE`**.
- UI must show these as distinct, visible states — never an empty box that could be mistaken for "not yet entered".
- Never auto-fill from other records, default values, or AI inference. AI suggestions, if shown, are labelled suggestions requiring Maker acceptance.
- Exports carry the state, not a null that loses meaning.

### 9.11 Digital archiving information

`Record`: `record_id` (unique, stable, human-readable e.g. `LRM-MYM-SAD-1985-001254`), `lot`, `batch`, `physical_shelf_location`, `condition` (pre/post/return), `page_count`, `scanner_device`, `operator`, `capture_settings`, `original_file_refs` (master files), `derivative_file_refs`, `ocr_data_refs`, `ocr_confidence` (overall + per field), `ocr_mode` (**`REAL` | `SIMULATED`**, §10.5), `review_status`, `version_history`, `checksums` (SHA-256 per file and per export manifest), `created_at/updated_at`, `audit_history`.

### 9.12 OCR data

`OcrResult`: engine name/version, mode, language(s), timestamp, full text per page, **word/line boxes**, **per-field extraction** (`field_name`, `raw_text`, `suggested_value`, `confidence 0–1`, `source_page`, `source_region`). Confidence thresholds are configurable; default presentation bands **[PROPOSED]**: ≥ 0.90 high, 0.70–0.89 medium (review), < 0.70 low (mandatory attention).

### 9.13 Audit event schema

`AuditEvent`: `event_id`, `timestamp (UTC + local)`, `actor_id`, `actor_role`, `action`, `entity_type`, `entity_id`, `field` (nullable), `old_value`, `new_value`, `reason/comment`, `ip_or_device` (prototype: local device label), `session_id`, `prev_hash` (hash chain [PROPOSED]). Append-only; no edit/delete from the UI, including for Administrators.

---

### 9.14 Data hierarchy and batch-level records [CONFIRMED hierarchy; storage PROPOSED]

```
Physical record (register book) → Batch → Captured pages → Deed drafts → OCR text → Metadata → Verified record → Approved archive record
```

- A **register book** (বালাম বই) holds many deeds. Pages are captured per **batch** (a page range of one book), not per deed. Deed records are created or activated only at **document separation**, when the operator sets each deed's first and last page.
- A **catalogue entry** (a deed already listed in the register index, such as 1254/1985) is distinct from a **newly digitized record** (a deed found during separation, such as 1255/1985 and 1256/1985). Separation activates the former and creates the latter; the UI labels which is which.
- **Raw OCR text** and **reviewed text** are kept as separate versions (v1 and v2). Neither overwrites the other.
- Physical custody (handover, intake, checkout, scan complete, return) is tracked separately from the digital workflow. Returning a batch does not mark the whole register complete; the register keeps a digitization progress figure (pages digitized of estimated pages).

In the HTML prototype these batch-level records live inside the existing book, batch and deed records (no new tables): `book.handover`, `book.digitization`, `batch.capture`, `batch.separation`, `deed.digitizedFrom`, `deed.catalogueEntry`, `deed.ocrPreview` and `deed.textReview`.

## 10. Connected Demo Scenario [DEMO]

> One consistent **fictional** dataset reused by **every** screen: dashboards, queues, viewers, search, lineage, exports, audit, custody. If any screen shows a different name, number, date, or quantity, that is a defect. All values below are the canonical values; items marked ◇ were not given in the brief and are fixed here so all screens agree — they may be changed only by updating this section first.

### 10.1 Primary office and physical context

| Item | Value |
|---|---|
| District | ময়মনসিংহ |
| Sub-registry office | ময়মনসিংহ সদর |
| Lot | `DEMO-MYM-01` |
| Batch | `MYM-BATCH-001` |
| Register book | বালাম বই নং ০৭ |
| Physical location | রেকর্ড রুম A, তাক ০৩ |

### 10.2 Primary deed (awaits digitization)

| Item | Value |
|---|---|
| Deed number | ১২৫৪/১৯৮৫ (1254/1985) |
| Deed type | সাফ কবলা |
| Condition | **Fragile** |
| Pages | **8** |
| Transferor (বিক্রেতা) | মোঃ আব্দুল করিম |
| Transferee (ক্রেতা) | মোঃ আব্দুর রহিম |
| Mouza | চরপাড়া |
| JL number | ৫২ |
| Survey | RS |
| Dag number | **৩৪৮** |
| Khatian number | ২১০ |
| Original land holding (of transferor in this dag) | ১০০ শতাংশ |
| Transferred area | ৬০ শতাংশ |
| Execution date ◇ | ১২ মার্চ ১৯৮৫ |
| Registration date ◇ | ১৪ মার্চ ১৯৮৫ |
| Deed value ◇ | ৳ ৪৫,০০০ (fictional) |
| Pages' role ◇ | Page 1 cover/stamp; pages 2–3 recital and **schedule (তফসিল) with dag on page 3**; boundaries on page 3; pages 4–7 terms, witnesses, signatures; page 8 registrar endorsement |
| Book page range ◇ | Book ০৭, pages ১৪২–১৪৯ |

The deed **begins as a physical record awaiting digitization** (custody status `Assessed`, ready for checkout; digital status none).

### 10.3 Related historical transactions (the lineage)

| Year | Deed | Transferor → Transferee | Area transferred | Status at demo start |
|---|---|---|---|---|
| 1985 | ১২৫৪ (1254) | মোঃ আব্দুল করিম → মোঃ আব্দুর রহিম | ৬০ শতাংশ | Physical; **to be digitized in the demo** |
| 2010 | ৩২০১ (3201) | মোঃ আব্দুর রহিম → জামাল ◇ | ৩০ শতাংশ | **Already approved** archive record |
| 2025 | ৫৪২০ (5420) | জামাল ◇ → আরিফ ◇ | ১০ শতাংশ | **Already approved** archive record |

◇ Full fictional names for later parties: **মোঃ জামাল উদ্দিন** and **মোঃ আরিফ হোসেন**. Dates ◇: Deed ৩২০১/২০১০ registered ১৮ আগস্ট ২০১০; Deed ৫৪২০/২০২৫ registered ০৫ ফেব্রুয়ারি ২০২৫. Values ◇: ৳ ৬,০০,০০০ (2010) and ৳ ৪,৫০,০০০ (2025), fictional. Office for both later deeds: ময়মনসিংহ সদর (demo simplification). Plot references (mouza চরপাড়া, JL ৫২, RS, dag ৩৪৮, khatian ২১০) are held identical across all three deeds; **no mutation or new khatian is simulated**.

> **Superseded 25 Dec 2026 (PRD 9.6):** the prototype no longer calculates or displays residual holdings, shares or a current owner. The lineage and the mock RRP show only each deed's stated references and stated areas (value and unit). The arithmetic below is kept as background for authors only and must not appear on screen.

Arithmetic of recorded quantities (illustrative of deed-recorded transfers, **not** a determination of present ownership):
- Original holding in dag ৩৪৮: 100 decimals (Karim)
- After 1985: Karim retains 40 (recorded residue by arithmetic only); Rahim acquires 60
- After 2010: Rahim retains 30; Jamal acquires 30
- After 2025: Jamal retains 20; Arif acquires 10

Do not display "current owner" labels. Use "recorded transfer" / "লিপিবদ্ধ হস্তান্তর".

**Lineage behaviour:** Before the 1985 deed is approved, the 2010 deed's previous-deed reference (to 1254/1985) is shown as **"referenced, not yet digitized"**. After the 1985 deed is **approved and published**, the link resolves and the three-deed transfer sequence appears complete in the relationship graph with the evidence disclaimer (§1.4).

Remaining party relation in the 2010 deed: its previous-deed reference cites ১২৫৪/১৯৮৫ with acquisition method "ক্রয়" (purchase). The 2025 deed cites ৩২০১/২০১০.

### 10.4 Guided demonstration sequence (six stages, 24 Dec 2026)

The guided demonstration follows register book ০৭ and deed ১২৫৪/১৯৮৫ through **six working stages**. Each stage is one persistent workspace (`#/w/stage/<id>`): completed tasks fold into receipts, the active task opens in place and later tasks are one line. A task is complete only when its action has really been performed; there is no Next button. Internally the 18 audited events (register … dashboard) still drive the presenter state.

| Stage | Roles | Tasks (primary action) | Output |
|---|---|---|---|
| 1 Register & assign (`register-assign`) | Record Keeper → Site Coordinator | Register the book; identify it (simulated QR/ID lookup) and authorize handover; assess condition and readability and assign to the Scanning Operator | Inventory record with a demo ID; custody with the Site Coordinator; batch `MYM-BATCH-001`, book pages ১৪২–১৬৬ |
| 2 Scan & organize (`scan-organize`) | Scanning Operator | Confirm 25 scanned pages (exception drills); enhance and pass image QC; create deed drafts 1254 / 1255 / 1256 | Masters unchanged, derivatives separate, three deed drafts |
| 3 Return book & read text (`return-read/<deed>`) | Site Coordinator → Record Keeper → Scanning Operator | Send the book back (post-scan condition, page check, SHA-256 manifest); accept it on the shelf; run (simulated) OCR and send to the Maker | Book back in রেকর্ড রুম A; raw OCR text kept |
| 4 Review & index (`review-index/<deed>`) | Maker | Confirm reviewed text (raw unchanged); index metadata with source pages; send to the Checker | Reviewed text v2 and indexed metadata |
| 5 Verify & approve (`verify-approve/<deed>`) | Checker → [Maker rework → Checker] → Approver | Blind re-entry of critical fields (unit-aware: ৬০ = ৬০ শতাংশ); return with field reasons or clear; approve with checklist | Published record — not a legal ownership certification |
| 6 Find & use (`find-use/<deed>`) | Authorized Search Officer | Open the approved record; run the rule-based search "চরপাড়া মৌজার ৩৪৮ দাগের সকল দলিল দেখাও।"; open the ownership history | Three approved deeds 1254 → 3201 → 5420 (60 → 30 → 10 decimals) |
| Project Monitoring (`/w/dashboard`, observer) | Project Director (or the viewing user's scope) | Filters drive KPIs and a record drill-down | Seeded fictional logs plus demo activity |

The correction path (stage 4 sends ৩৪৩ unchanged; the Checker returns it) shows a rework loop on stage 5. Deeds 1255/1985 and 1256/1985 are fictional (a হেবানামা and a বণ্টননামা; different mouzas); they stay in the OCR queue (§10.7). The earlier 16- and 18-step sequences are recorded in `PROJECT_CHANGES.md`.

### 10.5 Controlled OCR exception [DEMO — SIMULATED]

- The deed's **actual** dag number is **৩৪৮**.
- For deterministic demonstration, the OCR **draft** extracts **৩৪৩** with **low confidence** (suggested value 0.41 ◇ — below the 0.70 low-confidence threshold).
- Checker rejects the field with a specific Bangla comment (canonical text, set by the restructuring brief of 16 Dec 2026; it replaces the 14 Dec text):
  > "মূল দলিলের পৃষ্ঠা ৩-এ আর.এস. দাগ নং ৩৪৮ স্পষ্টভাবে লেখা আছে, কিন্তু জমা দেওয়া মান ৩৪৩। মূল স্ক্যান দেখে দাগ নং ৩৪৮ সংশোধন করুন।"
- Maker corrects to **৩৪৮** and resubmits (diff recorded: ৩৪৩ → ৩৪৮, source page 3).
- Checker verifies the corrected value; Approver authorizes publication.

**Transparency rule (mandatory):** The UI must label this OCR output as **"সিমুলেটেড ওসিআর ফলাফল (ডেমো) / Simulated OCR result (demo)"**, and `ocr_mode = SIMULATED` is stored and exported. It must be **clearly distinguished from measured live OCR results**. If the prototype also runs a genuine local OCR engine on synthetic pages, its output is labelled `REAL`, with its engine/version, and no accuracy claim may be inferred from the scripted exception. **No accuracy percentage derived from the demo may be shown as a performance claim.**

### 10.6 Other synthetic data (guidance)

- Additional deeds/pages needed to make queues and dashboards non-empty must be synthetic, internally consistent, and tagged `DEMO` in the data. Use clearly fictional names (avoid names of known real persons).
- All page images are **synthetic documents** visibly watermarked "DEMO / কাল্পনিক" in the viewer chrome, not embedded in the image masters.
- No real national ID, NID, phone, or address. Identity references, if shown, use obviously synthetic formats (e.g. `DEMO-0001`).
- Dashboard numbers (productivity, QC pass rate, backlog) are **synthetic demo aggregates**, flagged "ডেমো ডেটা", never the §5 planning numbers.

---

### 10.7 What is actual, recorded and simulated [DEMO]

| Area | Status | Notes |
|---|---|---|
| Workflow rules, role permissions, custody log, maker–checker–approver, rework, audit hash chain, notifications | **Actual** | Working logic on the saved demonstration data |
| Image enhancement, derivative storage, SHA-256 checksums, JSON / CSV / manifest exports | **Actual** | Computed in the browser |
| OCR result for deed ১২৫৪/১৯৮৫ | **Simulated** | A prepared fixture (`ocr_mode = SIMULATED`). Uncertain words and unreadable sections are shown qualitatively; **no confidence score is shown for simulated results** (none was measured). |
| tesseract.js output in the OCR screen's "Recorded engine output" tab | **Recorded** | A real engine run on the same pages, recorded when the prototype was packaged; shown with the engine's own confidence. Not live. |
| OCR for deeds ১২৫৫ and ১২৫৬ | **Not available** | The screen says so; the deeds remain in the OCR queue |
| Bangla natural-language search | **Rule-based** | Pattern analysis; not an AI or language model |
| Ownership history | **Derived** | From approved deeds' previous-deed references; not a legal determination |
| Dashboard productivity, QC rate, other offices' and lots' records | **Seeded fictional data** | The pipeline counts are live counts of the demonstration database, so demonstration actions update them |
| RRP integration, scanner hardware, real accounts and authentication | **Not implemented** | Proposed or out of scope |
| Government / Riseup Labs responsibility split | **Proposed** | §6.4 |

## 11. Fragile Document Handling

### 11.1 Condition categories [CONFIRMED]

| Category | Definition (working) | Default handling |
|---|---|---|
| **Good** | Intact binding and paper; handles normally; no active deterioration | Standard flatbed/ book scanner capture; normal handling procedure |
| **Fragile** | Brittle/yellowed paper, loose or weakened binding, light tearing, faded ink — can be handled with care | Minimal handling; overhead/book-cradle scanning; no forced flattening; trained handler only; gloves/support as per conservation guidance |
| **Damaged** | Significant tears, losses, mould, water damage, fused/brittle pages, detached folios | **Stop; specialist assessment before any handling decision**; may be deferred, photographed in situ, or sent for conservation |

### 11.2 Handling and capture guidance (to be shown in P-09 guidance panel and training material)

- **Overhead or book-cradle scanning** preferred over flatbed for bound registers; avoid breaking the spine.
- **Minimal handling**: one page turn at a time, support the page, avoid pressure on the gutter.
- **Condition photographs** before scanning (cover, spine, representative problem areas).
- **Suitable protective materials** (clean support surfaces, non-abrasive page supports, appropriate gloves/clean hands per conservator advice).
- **Conservation-approved procedures** [VERIFY with a qualified conservator]: do not apply tape, adhesives, or moisture; do not unfold or flatten brittle material without assessment.
- **Do not assume every damaged document may be flattened or handled without specialist assessment [CONFIRMED].** The system's checkout workflow must block scanning of a `Damaged` book until a documented handling decision exists.

### 11.3 Condition tracking points [CONFIRMED]

Condition is recorded at **(1) before scanning, (2) after scanning, (3) at physical return**, each with assessor, timestamp, notes, photo refs. A worsening between points raises an incident and notifies the District Registrar.

---

## 12. Quality Assurance and Security

### 12.1 QA controls

| Control | Detail |
|---|---|
| Master preservation | Original masters stored read-only, never overwritten; SHA-256 at capture. |
| Non-destructive enhancement | Derivatives with logged parameters; reversible by regenerating from master. |
| Page completeness/sequence | Expected vs. captured page count; gap and duplicate detection. |
| Image clarity/orientation | Sharpness/skew/blank-page checks with operator confirmation. |
| Independent verification | Checker ≠ Maker; Approver ≠ both. |
| Double-entry | Where configured for critical fields; mismatches forced to resolution. |
| Human review of uncertain OCR | Low-confidence fields cannot be auto-accepted. |
| Approved-record access | Only `Published` records appear in search. |
| Role-based permissions | §6. |
| Watermarking | Viewer overlay: user, role, timestamp, "DEMO" (prototype); persisted on exports where applicable. |
| Audit logs | §9.13. |
| Chain of custody | §7.5. |
| Checksums & integrity | Verification screen; scheduled recheck. |

### 12.2 Prototype vs. production

| Capability | Prototype (implemented/simulated) | Production target [PRODUCTION-TARGET] |
|---|---|---|
| Authentication | Local demo accounts, one per role | Government-approved identity, MFA, session policy |
| Authorization | Role- and scope-based checks in the app | Same, enforced server-side with policy review and periodic access recertification |
| Encryption at rest/in transit | **Not claimed** (offline local setup); documented as design requirement | Encrypted storage, TLS, key management under government control |
| Watermarking | On-screen overlay in viewer | Overlay + forensic/export watermarking per policy |
| Audit trail | Append-only local log, hash-chained [P] | Tamper-evident, centralized, retained per government policy |
| Backup/DR | Reset and re-seed for demo | Government-designated backup/DR |
| Hosting/data residency | Presenter's laptop, offline | **Government-designated hosting and data residency** |
| Integrity | SHA-256 checks | Same + signed manifests |
| Penetration testing/certification | None | Required before go-live |

The prototype UI must **not** state or imply that production security controls are in place. A "Prototype boundaries" page lists these differences.

---

## 13. Search and Intelligence

### 13.1 Search modes [CONFIRMED C-14]

| Mode | Behaviour |
|---|---|
| Exact deed number + year | e.g. ১২৫৪/১৯৮৫ or 1254/1985 — Bangla and ASCII digits equivalent |
| Party name | Partial and variant-tolerant (e.g. "মোঃ", "মো:", "Md." prefixes; spelling variants), with the original text always shown |
| Mouza / dag / khatian | Structured filters; JL number to disambiguate mouza |
| Office / district filters | Hierarchical |
| Bangla full-text | Over OCR text of approved records and verified metadata; Bangla tokenization and normalization (digits, joiners, common spelling variants) |
| Bangla natural-language | e.g. "চরপাড়া মৌজার ৩৪৮ দাগের সব দলিল"; implemented offline as rule/intent parsing into structured filters in the prototype [PROPOSED]; LLM use is optional and, if used, must be local/offline |
| Related deed discovery | Same parcel (mouza+JL+survey+dag), same parties, previous-deed links |
| Ownership lineage | **Documented** chain per §10.3, evidence-only disclaimer |
| Side-by-side viewer | Scan image with extracted fields; clicking a field highlights its source region |
| Source-linked results | Every hit links to the page (and region) it came from |

### 13.2 AI boundaries [CONFIRMED]

AI **retrieves and presents** information. It must **not**:
- invent or infer missing facts,
- fill unknown fields,
- determine legal ownership or validity,
- answer from outside the approved archive.

Natural-language answers are composed only of retrieved records, each cited by record ID and page. If nothing is found, the system says so. Where a query exceeds capability, the system says what it understood and what filters it applied.

### 13.3 Access

Search covers **approved records only**. Each view/search is audited. Viewing is watermarked. **Prototype status (24 Dec 2026):** office/district scope is enforced on workflow actions, on the Maker/Checker/Approver queues, on stage routes, on direct archive-record links, and on search results, the archive list, exports and lineage (a District Registrar sees only their district). The authorized search officer and the Project Director are national roles in the demo. This is browser-side enforcement in a prototype; production needs server-side policy enforcement.

---

## 14. RRP Integration Boundary

### 14.1 Posture

The **actual RRP APIs and schema are not available**. No existing government API connection may be asserted or simulated as real. The prototype demonstrates **RRP-ready, open-format export** only. Any mock "RRP endpoint" screen must be labelled **"Illustrative data contract — not an RRP specification"**.

### 14.2 Proposed export package [PROPOSED]

| Artifact | Purpose |
|---|---|
| **Structured JSON** per deed | Full metadata, parties, parcels, previous-deed references, verification status, source page refs, `schema_version` |
| **CSV** | Flat tables: deeds, parties, parcels, previous_deeds, audit summary |
| **Original image references** | Relative paths/URIs to master and derivative files; not embedded |
| **PDF/A archival output** | **Production target.** The prototype may output PDF or note PDF/A as deferred; do not claim PDF/A compliance unless validated |
| **File checksums** | SHA-256 manifest for every file in the package |
| **Versioned schema** | `schema_version` (semantic versioning) + published JSON Schema file |
| **API-ready contracts** | OpenAPI-style definitions drafted as a **proposal**; versioned; clearly marked non-normative |

### 14.3 Illustrative JSON shape (non-normative)

```json
{
  "schema_version": "0.1.0-draft",
  "record_id": "LRM-MYM-SAD-1985-001254",
  "ocr_mode": "SIMULATED",
  "demo": true,
  "registration": {
    "deed_number": { "original": "১২৫৪", "normalized": "1254" },
    "deed_type": { "original": "সাফ কবলা", "code": "SALE" },
    "registration_year": 1985,
    "district": "ময়মনসিংহ",
    "sub_registry_office": "ময়মনসিংহ সদর",
    "book": { "number": "০৭", "start_page": 142, "end_page": 149 }
  },
  "parties": [
    { "role": "TRANSFEROR", "name_original": "মোঃ আব্দুল করিম", "verification": "APPROVED", "source_page": 1 },
    { "role": "TRANSFEREE", "name_original": "মোঃ আব্দুর রহিম", "verification": "APPROVED", "source_page": 1 }
  ],
  "parcels": [
    {
      "mouza": "চরপাড়া", "jl_number": "৫২", "survey_type": "RS",
      "khatian_number": "২১০", "dag_number": { "original": "৩৪৮", "normalized": "348" },
      "total_area": { "value": 100, "unit": "decimal", "original": "১০০ শতাংশ" },
      "transferred_area": { "value": 60, "unit": "decimal", "original": "৬০ শতাংশ" },
      "verification": "APPROVED", "source_page": 3
    }
  ],
  "previous_deeds": [],
  "files": [ { "path": "masters/…", "sha256": "…", "type": "master" } ],
  "integrity": { "manifest_sha256": "…" }
}
```

Values unknown in a record are emitted as `{ "state": "UNKNOWN" }`, not omitted or nulled.

### 14.4 Governance

- Schema changes bump `schema_version`; exports record the version used.
- Mapping to the real RRP schema is a later, client-led activity: **[ASSUMPTION]** that a mapping layer will be required.

---

## 15. UI/UX Principles

### 15.1 Character [CONFIRMED]

Premium, minimalistic, professional; suitable for a high-level government presentation. Calm, document-centred, high legibility on projectors.

### 15.2 Design tokens [CONFIRMED]

| Token | Value |
|---|---|
| Deep forest green (header, emphasis) | `#102F25` |
| Primary green (actions, accents) | `#216046` |
| Light canvas | `#F5F7F5` |
| White surfaces | `#FFFFFF` |
| Muted amber (attention, fragile, low-confidence) | `#D49A3D` |
| Restrained red (rejection, critical) | to be chosen as a muted, accessible red (e.g. in the `#B3372F` range) [PROPOSED value]; used sparingly |

Derived neutrals (text, borders, muted) are to be defined in the design system and must meet contrast requirements. Do not add decorative gradients.

### 15.3 Typography [CONFIRMED]

- English/Latin: **Plus Jakarta Sans** or **Inter**.
- Bangla: **Noto Sans Bengali**.
- **All fonts locally hosted** (offline requirement); no CDN. Verify font licences (both are open-licensed; record the licence in `PROJECT_CHANGES.md`).
- Bangla needs more line-height and larger minimum sizes than Latin; test conjuncts (যুক্তাক্ষর) rendering; support Bangla numerals in UI and data.

### 15.4 Language [CONFIRMED]

**Bangla-first default**, English option via a persistent language switch. Every string externalized to locale files. Data stored in its original language is never machine-translated silently. Numerals: UI chrome follows locale; document data displays original digits with the normalized value available.

### 15.5 Layout principles

- Ministry-prominent header (§1.2); consistent shell across roles.
- **Role-specific navigation and contextual workspaces are mandatory [CONFIRMED]**: each role sees only relevant menu items and lands on its own workspace (§6.2).
- Document viewer: zoom, pan, rotate, page filmstrip, side-by-side with fields, field-to-region highlighting, watermark overlay, condition badges.
- Whitespace, clear hierarchy, restrained card use. Avoid cluttered dashboards, excessive cards, and generic admin-template look.
- Charts must be purposeful: productivity trend, QC pass/rework, backlog by stage/office. Accessible colour pairs; labels, not colour alone.
- Subtle animation only (state transitions); respect reduced-motion preference.
- Status chips for workflow state, condition (Good/Fragile/Damaged), OCR confidence band, and verification state; each with text label, not colour alone.
- Accessibility: WCAG 2.1 AA target for contrast, keyboard operability, focus visibility, ARIA labels (bilingual).
- Projector-safe: minimum text sizes, high-contrast mode, no hover-only information, no dependence on subtle shades.

### 15.6 Screen inventory (indicative; to be refined in design phase)

1. Login / role selection (demo accounts) with ministry header
2. Role dashboards (PD, DR, SC) 
3. Physical inventory & custody (Record Keeper)
4. Batch board (Site Coordinator)
5. Capture/upload, enhancement, image QC, segmentation (Operator)
6. Maker workspace (split viewer + metadata form + OCR confidence)
7. Checker workspace (field verify/reject)
8. Approver workspace (final QC, publish)
9. Search (field, full-text, natural-language), result viewer, lineage graph
10. Audit & custody timeline
11. Integrity verification & export
12. Admin: users/roles/org/reference data/demo reset
13. Prototype boundaries & disclaimers page

---

### 15.7 Guided presentation principles [CONFIRMED by the 16 Dec 2026 brief; implementation PROPOSED]

- Opening screen: ministry name in Bangla and English, emblem placeholder, project title, system name, and three entry points (guided demonstration, role-based workspace, project overview). Riseup Labs appears discreetly as preparer only.
- Every guided task screen states **who performs it, what they received, the task, the expected output and who receives it next**, and carries one primary action.
- A presenter bar shows step, responsible user and document, with Prev / Continue / Overview / Reset. Continue is disabled until the step's action is done; a handover confirmation (completed, received from, completed by, assigned to, output) precedes the next role.
- A workflow tracker (Capture → OCR → Text Review → Indexing → Verification → Approval → Archive) appears on every operational screen with the current role and expected output.
- Target resolutions 1920 × 1080 and 1366 × 768; minimal scrolling; distinct visual stages.

---

## 16. Prototype Constraints [CONFIRMED]

| Constraint | Implication |
|---|---|
| **Fully offline core demonstration** | No network calls in the core path; all assets (fonts, icons, emblem, libs, OCR, images) bundled locally. |
| No real land records | Synthetic data only; visibly labelled. |
| No real personal identifiers | See §10.6. |
| No mandatory external API | Optional integrations must degrade gracefully and never be needed for the demo. |
| Local assets and **persistent local data** | Embedded/local database; state survives restart. |
| Clearly identified synthetic documents | Watermark/label in viewer; `demo: true` in data. |
| Transparent simulation boundaries | Everything simulated is labelled (OCR exception, aggregate metrics, RRP contract). A "what is real vs simulated" panel is required. |
| **Repeatable demonstration with reset** | One-action reset to the §10 baseline (primary deed back to physical/awaiting state; 2010 and 2025 deeds approved); idempotent and verified. |
| Stable performance for screen sharing/projector | Fast, no layout shifts, resilient to low-spec laptops; test at 1920×1080 and 1366×768, and a projector-like 1024×768 fallback. |
| **No production-readiness claims** | Unless independently verified; none are planned. |
| **Recorded walkthrough as backup** [CONFIRMED C-19] | Produced after the build, from the scripted scenario in `DEMO_GUIDE.md`. |

Prototype timing: readiness deadline **15 December 2026**.

---

## 17. Claims Policy (what copy may and may not say)

| May say | Must not say |
|---|---|
| "Demonstration prototype with fictional data" | "Approved/endorsed by the Government" |
| "Proposed module" | "Awarded", "contracted", "official system" |
| "Evidence recorded in the deeds" | "Owner of the land", "legal ownership", "title verified" |
| "RRP-ready export (illustrative contract)" | "Integrated with RRP", "RRP API" |
| "Simulated OCR result" for the scripted exception | "OCR accuracy of X%" derived from demo |
| "Production target" for security items | "Secure", "compliant", "certified" |

---

## 18. Development Knowledge Management [CONFIRMED]

| File | Role | Update trigger |
|---|---|---|
| `PROJECT_KNOWLEDGE.md` | Permanent domain knowledge and requirements (this file) | Requirement, domain, scenario, or design-principle change; keep edits deliberate and recorded in `PROJECT_CHANGES.md` |
| `PROJECT_CHANGES.md` | Implementation decisions, completed work, unresolved issues, latest changes (newest first), asset provenance (emblem source/date, font licences) | **Every** work session |
| `README.md` | Installation, execution, and offline demonstration instructions | Any run/setup change |
| `DEMO_GUIDE.md` | Presenter walkthrough, role order, scripted timings, reset instructions, troubleshooting | Created during implementation; updated with every scenario change |

Agent conventions:
1. Read this file first; then `PROJECT_CHANGES.md` for current state.
2. If implementation requires a decision not covered here, record it in `PROJECT_CHANGES.md`; if it changes a requirement, update this file and tag it.
3. Keep the demo dataset in **one seed source** (e.g. a single fixtures file); screens consume it, never re-type it.
4. Never mark an item done in `PROJECT_CHANGES.md` unless verified in the running app.
5. Technology stack is **not decided here**. Constraints: runs fully offline on a presenter laptop (Windows assumed), local persistence, local fonts, Bangla (Unicode, conjuncts) correct, deterministic seed/reset, stable under projector. Stack selection must be recorded as the first entry in `PROJECT_CHANGES.md`. Note that repository `.claude/rules` currently describe a NestJS/React pipeline template (and refer to an unrelated project name) — treat those rules as applicable only if the team chooses that stack.

---

## 19. Open Questions and Risks

| # | Question / risk | Owner | Impact |
|---|---|---|---|
| Q1 | Final geographic scope, archive years, office list, lot boundaries | Client | Sizing, lot design |
| Q2 | Real document mix, handwriting share, condition distribution | Client / pilot | OCR approach and effort |
| Q3 | Official emblem asset, usage rights for prototype | Client / Ministry | Branding compliance |
| Q4 | Legal wording of statutory references (ss. 51, 52, 52A, 55, 60, 61) and index/book classifications | Legal counsel | Help text, disclaimers |
| Q5 | RRP schema, identifiers, APIs, timelines | Government-designated RRP entity | Export mapping |
| Q6 | Data-residency/hosting and security classification | Client / ICT authority | Production architecture |
| Q7 | Retention and access rules for scanned legal records | Client / Legal | Role and watermark policy |
| Q8 | Conservation policy for Fragile/Damaged books | Conservator / Directorate | Handling workflow |
| Q9 | Handwritten Bangla OCR feasibility and acceptable accuracy thresholds | Riseup Labs / client | Productivity assumptions |
| Q10 | Native-speaker review of all Bangla UI strings and the demo comment text | Reviewer | Credibility with audience |
| Q11 | Whether Checker clearance and Approver approval are by distinct government and/or operational staff | Client | Role mapping, §6 |
| R1 | Overstatement risk: audience may read the lineage graph as ownership proof | — | Mitigated by disclaimers (§1.4) |
| R2 | Demo fragility (offline fonts, OCR engine, data corruption) | — | Mitigated by reset, backup recording (C-19) |
| R3 | Using the §5 planning numbers as if factual | — | Keep separated from demo data |

---

## 20. Sources and Attribution

Only sources named in the project brief are referenced; no other citations are made in this document.

- Ministry of Law, Justice and Parliamentary Affairs — https://minlaw.gov.bd/
- Legislative and Parliamentary Affairs / Law and Justice Division — https://lawjusticediv.gov.bd/
- Registration Act, 1908 (sections 51, 52, 52A, 55, 60, 61 — referenced for research; text not reproduced here)
- Government-prescribed property transfer deed formats; Directorate of Registration resources (not reproduced)

Planning figures in §5 come from the project brief's preliminary research and are unverified.

*End of PROJECT_KNOWLEDGE.md*

## Final UX and validation layer (2026-12-17)
**Workflow (17 guided steps)**
1. Handover (Record Keeper)
2. Intake (Site Coordinator)
3. Capture
4. Enhance and QC
5. Separate (Scanning Operator)
6. Release (Site Coordinator)
7. Return (Record Keeper)
8. OCR (Scanning Operator)
9. Text review
10. Metadata indexing (Maker)
11. Check (Checker)
12. Correct (Maker; only if rework)
13. Recheck (Checker; only if rework)
14. Approve
15. Archive
16. Search
17. Dashboard

The tracker groups these into 7 stages. It supports both a first-pass clear and the reject loop.

**Rules enforced in code**
- Capture confirm requires a complete, duplicate-free, ordered set of valid JPEG/PNG images of at least 600 px. Demo and uploaded images are never mixed.
- Exceptions need Site Coordinator authorization and are not counted as captured.
- Book release requires capture, QC, authorized exceptions, a pages-checked confirmation and the post-scan condition.
- Return records partial digitization (`complete:false`).
- Separation must cover every page exactly once.
- The prepared OCR text is used only when all 8 checksums equal the sample manifest (`L.fixtures.sampleBinding`). Otherwise the record goes to manual transcription, with no confidence score.
- Raw OCR text is immutable. Reviewed text is kept with its revisions.
- Metadata suggestions are applied only with the Maker's agreement.
- `L.beforeAction` blocks `maker.submit`, `checker.clear` and `approver.approve` while the dag or khatian in the reviewed text contradicts the metadata.
- Search shows only `published` records. Mouza, dag and khatian must match one parcel. Free text is searched in the metadata and in reviewed or checksum-bound page text.

**Real vs simulated**
- Real: checksums, image decoding and validation, persistence, the audit hash chain, exports, and the recorded tesseract.js output in Case A.
- Simulated: the 1254 OCR text.
- Seeded: the dashboard history and the 148 published background deeds.

**Dependencies**
- An official ministry emblem must come from an authorized source. A placeholder is used until then.
- Live OCR on arbitrary uploads needs a server or a local engine. Tesseract was not available on the build machine, and this is documented, not bundled.
- There is no PDF/A rendition and no live RRP integration.

## Open step navigation (2026-12-23)

**Navigation.** No step of the guided demonstration is locked. You can open any step from any of these:
- the **Menu** step list;
- a tracker stage;
- the overview phase buttons;
- **Back** and **Next step**.

All of them work whether or not the current task is done. Back passes over rework steps that do not apply.

**Automatic completion.** Opening a later step first completes the earlier open steps (`prepareUpTo` in `guided/core.js`).
- Each step runs its own workflow action, as its own role, with demonstration inputs. All workflow rules still apply, and each action is audited with the note "Demonstration: completed automatically to open a later step directly".
- What each step does:

  | Step | Automatic action |
  |---|---|
  | Handover | Authorize |
  | Intake | Condition and operator |
  | Capture | Load the demo scans, or keep uploads |
  | Enhance | QC checklist |
  | Separate | Canonical split 1254 / 1255 / 1256, by book page for uploads |
  | Release | Release the book |
  | Return | Acknowledge the return |
  | OCR | Simulated OCR for checksum-bound images; manual transcription otherwise |
  | Text review | Corrects dag 343 → 348; the maker accepts the matching metadata; empty manual pages are filled with "[illegible]" |
  | Organize | Submit |
  | Check | Checker re-keys every critical field and clears |
  | Approve | Full checklist, with all link candidates confirmed |
  | Archive, search, dashboard | Marked as visited |

**Rework loop.** Opening step 12 or 13 directly prepares the rework loop. The checker returns dag 343, the maker corrects it, and the checker re-checks. This happens only while the misread value 343 is still in the record; otherwise the record clears first time.

**Hand-overs.** Automatic hand-overs are suppressed while steps are being completed.

**Failures.** If a step cannot be completed, the demonstration opens that step and shows the reason. Going back shows completed steps read-only; Reset restarts.

**Capture exceptions.** The book-page field is a list limited to the batch range (142–166), with pages that have no image listed first and pre-selected. **Record all N pages without an image** records every missing page at once.

On an incomplete capture, **Next** does the following:
1. removes images that can never pass (mixed, duplicate, out of range or unusable);
2. records the pages without an image as *unavailable* exceptions;
3. has the Site Coordinator authorize them;
4. confirms the capture.


## 18-step explicit-action flow and Preview (2026-12-23, later) — supersedes "Open step navigation" above

**Steps.**
1. Register Book
2. Handover
3. Intake & Assign
4. Capture
5. Enhance & QC
6. Separate
7. Release
8. Return
9. OCR
10. Text Review
11. Indexing
12. Checker
13. Correction (conditional)
14. Recheck (conditional)
15. Approve & Publish
16. Archive & Lineage
17. Search & RRP readiness
18. PD Dashboard

**Starting state.** At reset the physical book is **unregistered**. The older catalogue entry is shown as pre-existing, not as a registration.

**Live journey.**
- It advances only through explicit presenter actions; nothing is auto-completed.
- `goStep` refuses, without changing anything, while an earlier step is open.
- The UI explains the missing action and offers a direct fix.

**Preview.**
- `previewStep` snapshots the live MemDb state (in memory and in IndexedDB key `lrmap-guided-preview-snapshot`).
- It then runs the earlier steps' workflow actions with labelled example inputs inside that copy.
- `exitPreview` restores the snapshot exactly. Reset discards it.

**Never in the live journey:** jumping does not approve, fabricate pages, authorize exceptions, confirm links or decide checker/rework outcomes.

**New elements.**
- `guided.register` action with a duplicate check.
- `CaseChooser` (view-only, cases A/B/C).
- Image standards panel.
- Shared-page illustration.
- `MockRrp` panel: approved browser data only; no server or API.
- Landing redesign with Demo Boundaries.

**Open items.**
- The verified emblem asset is still missing (a presentation blocker).
- PRD v1.0 (internal) and the Gap Assessment were supplied on 23 Dec 2026 and are not stored in the repository. The final CR pass follows them (see PROJECT_CHANGES.md, "2026-12-23 (final)").
- Implemented in the final pass: intake readability separate from condition, plus the operator queue (CR-05); the pre-existing/damaged exception taxonomy and capture drills (CR-06); release reconciliation, the page manifest and digital-vs-physical return (CR-09); OCR region highlighting (CR-10); reasoned ILLEGIBLE/UNKNOWN/NOT_APPLICABLE markers and raw-vs-reviewed compare (CR-11); lineage evidence at Maker/Checker/Approver (CR-12); dashboard period/stage/condition filters, the live batch row and district/office scope (CR-16/17).
- Still limited: blind entry (CR-13) and search (CR-15) are unchanged. Scoping applies to the dashboard only. The manifest is browser-only (no redundant storage copies). There is no screen recording.

## Demo Assist, prepared samples and role hand-off (2026-12-25/26) — supersedes the "Preview" notes above

Source: `LRMAP_Claude_Code_Guided_UX_Refinement.md`. Evidence and issue register: `qa-evidence/2026-12-25/`.

**Entry.** Home has two equal entries: Guided demonstration (Start / Resume naming the stage / Start a new demo after a full run) and Role-based workspaces. Restart (confirmed) while a run is in progress; "Search approved records" after a full run; Monitoring as a small shortcut. No "completed demonstration" screen and no finish panel on stage 6.

**Demo Assist** (`assets/guided/assist.js`, fixtures in `assist-fixtures.js`).
- Shown only in guided mode: on each task head, in the stage-6 object header, above Monitoring.
- Fill sample: fills only empty routine fields with fictional values (native input events), marks them `data-assisted`, reports filled / left / kept, supports undo and replace. Decision buttons (submit, authorize, approve, clear, reject, release, return, confirm…) are never pressed unless a step is explicitly a non-decision action (the simulated QR read and Checker Compare; since 29 Dec Load demonstration scans, Run text recognition, the RRP request and Search are the presenter's own clicks). Attestations (handover identity, QC checks, pages checked, approval checklist) and Checker marks are never filled.
- Checker sample values are the specimen ground truth (১২৫৪ / ৩৪৮ / ২১০ / ৬০ শতাংশ), never the Maker's values.
- Walk me through: anchored coach callout (Fill this / Continue / Skip hint / Close); preference in `localStorage` `lrmap-assist-walk`.
- Skip scene: hide optional explanations/practice; skip this task or jump to a later stage — both open a **prepared sample**; Return to my journey.
- Session drafts: unsent input in the active task is saved in `sessionStorage` `lrmap-guided-drafts` and restored after a reload; cleared when the step completes. Bundle tasks with their own state (organize, check, correct, recheck, approve) are excluded.

**Prepared sample** (the former Preview, now the only skip mechanism). The live MemDb state is snapshotted (memory + IndexedDB); earlier steps are run with labelled example inputs in the copy; an amber band "Demo sample — prepared context" stays visible; Inside the sample the journey advances like the live one (next role, next task). Return to my journey restores the snapshot exactly. If the snapshot is missing, the demo restarts cleanly with a message (it never adopts the example data). Prepared Checker marks follow ground truth, so an uncorrected ৩৪৩ in the live run is rejected in the sample.

**Damaged hold** (`guided.hold.*` actions). Red condition at intake → Place on hold (note + condition photo required) → scanning blocked → only the office's Record Keeper decides: release (conservator review, stabilization, evidence photo, overhead or book-cradle method), keep (reason, review date) or return to shelf. After release the batch is high priority with a no-flatbed handling chip. The object header and the role bar name the Record Keeper while the book is on hold.

**Role workspaces.** Same design system as guided mode. Role bar: scope (office / district / national; role and person in the tooltip), My worklist (ROLE_HOME), the hand-off item, Practice samples, Switch demo role, Home. The hand-off item reads the live journey: the first open step is shown as "Awaiting you: <task>" (link to the real task screen) to the role that owns it and as "Next: <role> — <task>" to everyone else. No strip, Presenter menu or Assist in role mode.

**Verification and rework** (bundle, Maker-B). Checker comparison grid with mismatches first and group confirms; targeted rework with live validation and a one-step fix; recheck only of changed and dependent fields; earlier marks kept; Approver order risk → checklist → decision.

**Lineage and RRP.** No shares, residues or current owner (PRD 9.6). Confirmed links solid, stated-only links dashed. Mock RRP contract `LRMAP.rrp.list(user)` / `.request(id)`: approved records in scope, area as value + unit, every request audited, no network.

**Scope.** Missing and out-of-scope records get the same generic denial. Archive office filters are limited to the user's scope. Access wording says the check runs in this prototype (no server claim).

**Monitoring.** In-progress drill rows expand read-only details (record ID, step, next responsibility, rework cycles, last update); filters persist for the session.

**Masthead.** The authorized ministry emblem is still unavailable; the masthead uses the ministry name only and the limitation is disclosed.


## Assisted Presentation mode (2026-12-29)

Source: client brief "Add Assisted Presentation Mode to the Existing HTML Prototype" (29 Dec 2026). Evidence: `qa-evidence/2026-12-29/`.

### Entry
- Home has three entries:
  - **Assisted Presentation** (`entry-present`; "Resume Assisted Presentation" while one is open);
  - **Interactive Guided Demo** (`entry-guided`);
  - **Role-based workspaces** (`entry-enter`).
- Choosing either of the other two closes an open presentation first.

### Isolation
- `G.startPresentation(scenario, startStepIndex)` lives in `core.js`.
  - It snapshots the live MemDb, in memory and in IndexedDB `PREVIEW_KEY`, as the prepared sample does.
  - It reseeds the copy without clearing the live journey's files.
  - It records `gmeta().preview.present = { scenario, startedAt, seen }`.
  - It prepares the earlier steps with the existing PREP functions, then opens the scenario's start step.
- `G.exitPresentation()` restores the snapshot exactly and returns Home. If the snapshot is missing, it reseeds cleanly.
- `G.isPresenting()` / `G.presentMeta()` read the marker.
- Because the marker lives in the persisted copy, refresh and Back keep the presentation.

### Contextual action (`assets/guided/present.js`)
- `PresentBar` replaces the Demo Assist bar while presenting (`AssistBar` delegates to it). It shows:
  - one primary button, `present-action`;
  - a note on what the press will do;
  - "any value you change first is kept".
- Each screen has a plan.
  - A plan fills empty fields with the Demo Assist fixtures (it keeps presenter entries), performs the simulated activity, then clicks the screen's own decision buttons and answers the screen's own confirmation.
  - Real DOM events are used, so every existing validation and handler runs.
  - A failure stops with a toast; nothing is bypassed.
- Plans with several presses on one screen (enhance → QC; capture drills; hold → release; stage 6 search → lineage → RRP → monitoring) track progress in `present.seen`.
- After a press that changes screen or task, the next action is scrolled into view. When the main button is out of view, `present-float-action` floats at the bottom left.

### Band
`PresentBand` (`present-band`) replaces the amber prepared-sample band while presenting. It reads "Assisted Presentation · fictional session" and holds:
- the scenario select (`present-scenario`), which restarts in that scenario;
- Restart (`present-restart`);
- Exit (`present-exit`).

### Integrity
- **Roles.** Role switches happen through the workflow's own hand-over, and the header always shows the acting role.
- **Checker.**
  - Independent entries use `G.groundTruth`: the specimen values from the page, never the Maker's values.
  - Compare, marks and group confirms are the Checker screen's own controls.
  - A mismatch is marked incorrect with a reason and returned to the Maker.
- **Approval.** A separate press in the Approver role (checklist, link confirmations, comment, approve, confirm).
- **Lineage scenario.** Leaves the earlier-deed link unconfirmed, so the lineage shows the dashed link and "1 link not confirmed".
- **Naming.** The lineage button is **Show Deed Lineage**, not "Ownership Lineage": no ownership is determined (PRD 9.6).

### Scenarios
| id | Starts at | What it shows |
|---|---|---|
| handwritten | register | Core journey |
| printed | ocr | Recorded printed OCR shown first |
| damaged | intake | Hold → Record Keeper release |
| pages | capture | Dropped page + swapped pair flagged, then rescan/reorder |
| ocrError | text | Wrong OCR value corrected from the source |
| rework | text | Misread kept → Checker return → Maker fix → recheck |
| multi | organize | Partition deed 1256: page transcripts typed from the fictional page images, 3 parties, 2 parcels, previous-deed reference; submitted to the Checker; then back to 1254 |
| lineage | approve | Unconfirmed link |

### Limits
- A *duplicate* page cannot be produced with the bundled scans, so the page scenario shows a missing page and an out-of-order pair.
- The multi-party deed ends at Checker submission.
- All OCR, scanning and RRP remain simulated.

### Related fixes in the same pass
- **A-01.** Sample drafts use their own session key and never reach the live journey.
- **A-02.** Role workspaces show the sample band when inside a sample.
- **A-03/A-04.**
  - The hand-over receipt is in-flow when there is no action bar.
  - It auto-hides after 7 s and is cleared on restart.
- **A-05.** Demo Assist Fill no longer presses Load scans / Run OCR / RRP request / Search.
- **A-08.** `[unknown]`-style tokens in Maker revisions and the Checker recheck diff are shown in words.
- **A-14.** The Guided Demo entry says about 5–7 minutes.

### Review-round additions (same day)
- **Presenter menu.** Hidden while presenting. Its Reset would have wiped the saved guided journey.
- **Band.** Offers **Go to current step** when no presentation action is on screen (for example, after browser Back).
- **Action styling.** `body[data-presenting]` restyles the screen's own primary buttons as outlines, so the filled presentation button is the single prominent action.
- **Visibility.** Uses a hit test (`elementFromPoint`) against the sticky chrome. For 3 s after a press, a partly covered button is nudged into view; otherwise the floating copy appears.
- **Checker.** Runs in quiet-scroll mode. In the rework scenario it is split into **Verify & Show Mismatch** and **Return to Maker**.
- **RRP.** The response is kept in view after the press, as the lineage view is.
- **Enhancement.** The press sets contrast +30 and brightness +10, so original and enhanced visibly differ.

## Emblem and guided one-click step (29 Dec 2026, later)

**Emblem.** It replaces the "name only" masthead in the guided header, on Home and in the bundle header (`main_EmblemPlaceholder` now renders the image). It was supplied by the Riseup Labs team on 29 Dec 2026 (file `images.jfif`); the seal was separated from the ministry-name text beneath it and the white background outside the seal was removed, with the seal itself not redrawn, recoloured or reshaped. Stored as `prototype/assets/brand/ministry-emblem.png`. Its official source and permission to use it should be confirmed before any external showing. The Home footer and the limits table no longer say the emblem is not included. §1.3 still applies: never redraw or approximate it.

**One click (guided demo).** `G.QuickStep` in `present.js` is rendered in the Demo Assist bar (`assist-do`), with a floating copy (`assist-do-float-action`) when the bar is out of view.
- It runs the Assisted Presentation plan for the current step on the live journey.
- Multi-press progress is kept in page memory, never in the guided metadata.
- At the Checker, hand-typed independent entries that differ from the specimen ground truth are replaced. Bangla and Latin digits are treated as equal.
- An actual Maker error still goes through the honest path: **Show Mismatch** → **Return to Maker** → **Correct & Resubmit** → **Re-verify & Forward**.
- It is an explicit, labelled choice. **Fill sample** still never presses a decision.

### Keeping a wrongly rejected value (2026-12-29)

- In rework, a returned field that is not yet corrected shows **Value is correct — keep** (`indexing-rework-keep-<path>`). It calls `maker.saveDraft` with `keep: true`: the value is unchanged, the field becomes `maker_corrected` with a re-check-against-source reason (audited as `field.accepted`), and the Checker re-verifies it after resubmission.
- The presentation and guided one-click Checker steps replace any independent entry that does not match the source page before comparing.
