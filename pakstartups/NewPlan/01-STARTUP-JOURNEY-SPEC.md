# Startup Journey — Functional & Content Specification

Companion to [master plan](00-REVIVAL-MASTER-PLAN.md). Source: checklist PDF pp. 1–3 and roadmap PDF pp. 1–2. All 20 task identifiers retained. Proposed interaction and privacy defaults are intentionally stricter than the PDFs where evidence might contain personal data.

## Onboarding (stage 0, not part of the 20-task score)

Google sign-in → verified email check → create new startup or request claim of existing listing → basic profile → workspace. Allow private draft, autosave, resume and skip optional links. Only require minimum info to begin; never block learning until incorporation.

| Field | Input / rule | Visibility |
| --- | --- | --- |
| Name + tagline | Name, one-sentence description; existing description retained | Public when approved/published |
| Stage | Idea / Building MVP / Early Users / Generating Revenue; separate from checklist stages | Public |
| City + campus/hub | Canonical existing region ID; optional city/hub; do not request precise address | Public |
| Sector | Existing taxonomy plus other; normalize aliases | Public |
| Founders/team | Name, roles (tech/business/design/other), team size; consent for each named person | Public only with consent |
| Contact and links | Optional website/social/demo; verified account email stays separate | Links public by choice; email private |
| Help needed | Co-founder, feedback, beta testers, mentor, first customers; multi-select, editable | Public by choice |

Support multiple startups per account. MVP: one verified owner and named team metadata; team edit invitations are a later guarded extension. No self-claiming someone else's listing.

## Canonical checklist v1

Every task screen includes What to do, Why, How in Pakistan, expected output, simple example/template, official links if relevant, status, evidence and visibility preview. Public-eligible items are private while drafting; owner explicitly publishes sanitized summary/evidence and moderation approves where required. "Public" below denotes source-intended visibility, not automatic sharing.

| ID / task | Action and useful guidance | Evidence / intended visibility |
| --- | --- | --- |
| 1.1 Define problem | 2–3 sentences: affected group, pain, how solved today. Example: students struggle to find reliable campus rides. | Short summary; public-eligible |
| 1.2 Target customer | Narrow to one specific group; define location, behavior and need. | One paragraph; public-eligible |
| 1.3 Interview 10–20 users | Ask neutral questions about current behavior, not compliments; synthesize pain, patterns and counterexamples. | Count + anonymous findings or sanitized survey link/screenshot; public-eligible; no respondent details |
| 1.4 Map alternatives | Compare 3–5 competitors including manual WhatsApp/Excel workarounds; compare price, pain and gaps. | Comparison note or safe table link; public-eligible |
| 1.5 Value proposition | We help [who] solve [problem] by [how], unlike [alternative]. | One sentence; public-eligible |
| 2.1 Core features | Choose 1–3 must-have features; write what can wait. | Bullets or sketch; public-eligible |
| 2.2 Prototype/MVP | Use fastest fitting tool: Figma, forms, WhatsApp service, no-code, or basic code; solve core problem. | Screenshot/demo link/live URL; public-eligible |
| 2.3 First 5–10 users | Test outside friend circle; observe usage and log 3 obstacles. | Count + 3 sanitized findings; public-eligible |
| 2.4 Willingness to pay/commit | Ask for real pilot, preorder or commitment; social impact can use nonfinancial commitment. | Pricing test or milestone summary; public-eligible; no transaction IDs/receipts |
| 2.5 Team alignment | Discuss roles, weekly time and equity/decision rules; solo founders may mark N/A with reason. | Self-check only; private; no agreement files |
| 3.1 Business structure | Compare sole proprietor, AOP/partnership, private limited/SMC; explain decision and when professional advice is needed. | Choice + note; private |
| 3.2 Entity/name registration | Understand timing and use current official SECP guidance if entity registration applicable. Idea founders may defer. | Self-check Not Needed Yet / In Progress / Done mapped to N/A / In Progress / Done; private |
| 3.3 NTN/tax basics | Review FBR Iris and relevant income/sales tax obligations (including applicable provincial authorities); seek qualified advice. | Self-check + note; private; no tax IDs/certificates |
| 3.4 Dedicated account | Separate business and personal finances using appropriate bank/account type; check bank requirements. | Self-check only; private; no account/bank documents |
| 3.5 Sector registrations | Review PSEB for relevant IT/export businesses, IPO Pakistan trademark search and sector-specific needs. | Self-check + applicability note; private |
| 4.1 Pricing & unit economics | Price minus direct delivery cost; describe simple assumptions; noncommercial startup can adapt to cost sustainability. | Private default; optional sanitized public summary |
| 4.2 Track money in/out | Weekly revenue/expenses/runway tracking; spreadsheet stays with founder. | Self-check only; private; no financial files |
| 4.3 Repeatable channel | Identify 1–2 channels, test outreach and report 30-day traction; avoid spam. | Channel summary + traction post; public-eligible |
| 4.4 Startup summary/deck | Problem, solution, traction, market, team and ask in one page or 8–10 slides. | Link or sanitized PDF (PDF upload gated until safe pipeline); private default, optional public |
| 4.5 Local support | Review relevant NIC, Ignite, SMEDA, university incubators/grants; eligibility/deadlines vary. | Application status or milestone; public-eligible, no application files |

Stages: 1 Validate idea; 2 Build & first users; 3 Pakistan business basics; 4 Launch & grow. Each has five steps. The examples in the source are guidelines, not universal success thresholds; actual counts can be smaller while In Progress. Stage 3 can be explored early and completed when applicable, not a gate to MVP testing.

## Status, evidence & progress

Statuses persisted: not_started, in_progress, done, not_applicable. Default missing item = not_started. N/A requires reason and only for allowed cases with contextual prompts; defer not-applicable for now (e.g. early registration) and review after stage changes. Do not mark done merely on file upload. For done require appropriate nonempty typed summary or confirmation; private self-checks do not need documents. Save notes while in progress. Reopen any item and log status change. No forced sequence: recommend first unfinished relevant item, let users work in parallel; resume last active item.

**Private score:** floor(100 × done / (20 − approved-by-rule N/A count)); in-progress does not count. If denominator zero show Not assessed, not 100. Display counts explicitly, e.g. 12 done / 20 applicable = 60%; when 2 N/A, 12/18 = 66%, with 2 excluded. N/A does not imply completion and is revisited. Stage score uses same rule with its five tasks. Example: 3 Done, 1 In Progress, 1 N/A → 3/4 = 75%. Do not change published scores when guide version changes silently.

**Public score:** owner explicitly opts in to publishing a coarse overall self-reported completion snapshot (no private item states or evidence); explain that aggregate includes private steps and may allow inferences. Owner can disable at any time; by default display only approved public milestone summaries and self-declared startup stage. No badges on unclaimed/unassessed legacy listings. Label "Founder-reported basic setup: 60%" and "Basic setup completed (self-reported)" only when all applicable tasks done and at least one assessed. Show counts/N/A and guide version where opted in; separate from existing independently controlled listing verification. Public snapshot excludes individual legal/financial statuses. At 100% owner still may publish updates; no automatic stage change or certification.

## Evidence & updates lifecycle

Text, links, confirmations first; safe images after authenticated media controls; sanitized PDF later. Owner-only private evidence for public-eligible tasks until explicit selection to publish. Compliance items 2.5, 3.1–3.5, 4.2 never publish raw notes or evidence; disable file upload. Do not ask for personal identifiers, credentials, tax IDs, contracts, bank documents or personal data of interviewees. For any media show redaction checklist, review preview and permissions. Edit public submission via new pending revision; withdraw immediately; report and unpublish; deletion clears accessible assets and cache per retention policy.

R3 composer prompts:
- Progress update: What did we achieve this week? What did we learn? What's next?
- Need help: What is the blocker and what type of help would make a difference?
- Looking for: Co-founder, beta testers, early customers, mentor or feedback; clear call to action and opt-in contact route.

Draft → submitted → approved/published or changes requested/rejected → withdrawn/archived. Timeline shows newest approved updates, linked public milestone (optional), date, tags and startup link. Not every task creates a post. Weekly prompt on dashboard when inactive; email/Discord digests only opt-in, easy unsubscribe, deduplicated. Comments and mentor feedback R4 only after reporting/moderation capacity.

## Content operations

Keep versioned task content in repository as typed data initially (stable IDs, localized title, objective, steps, evidence rule, visibility policy, resource IDs, last-reviewed date, reviewer); no parallel CMS copy. Reuse knowledge resources where valid; editorial blog in existing Sanity. Start English with simple words, add reviewed Urdu/Roman Urdu only after clarity testing; no machine-translated legal instructions without review. Each resource needs owner, title, source, official destination, last verified date, next review; no dead placeholder links. Verify SECP eZfile, FBR Iris, PSEB, IPO, SMEDA, Ignite/NIC and other links against official sources at implementation and periodically; no legal/eligibility claims based only on this PDF. Review legal guide with qualified local reviewer before launch. Starter templates: problem statement, interview script/synthesis, competitor table, MVP scope, feedback log, team discussion prompts, unit economics, cash tracker, one-page deck and opportunity application checklist.
