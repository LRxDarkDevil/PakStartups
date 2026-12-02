# Execution Roadmap, Backlog & Relaunch

Companion to [master plan](00-REVIVAL-MASTER-PLAN.md). Estimates are proposed elapsed weeks for 2 active engineers + part-time design/content/ops/QA; not commitments. One engineer or limited availability will extend this. No existing feature marked done unless actually tested. Prioritize working vertical slices; each ticket needs owner, dependencies, acceptance evidence and PR.

## 1. Sequence and release gates

| Release | Indicative window | Deliverable / exit gate |
| --- | --- | --- |
| R0 Foundation | Week 1 | Audit, backup/restore in staging, canonical host decision, architecture/UX agreement, P0 security plan, fix direct public private-data exposure and unsafe endpoints before new writes. CI baseline recorded. |
| R1 Guide | Weeks 2–3 | New home, public 4 stages + all 20 reviewed task guides, resource templates, existing navigation/directory preserved. Five beginner usability sessions, all links functional, legal review. |
| R2 Founder workspace | Weeks 4–6 | Onboarding, private workspace, status/evidence and next-action dashboard, safe progress, owner consent/public milestone, moderation, migration and regression. Pilot 20–30 teams; no critical privacy bugs. |
| R3 Living profiles | Weeks 7–8 | Public approved update timeline/feed, composer, moderation/reporting, optional weekly nudges, founder relaunch campaign. Gates: enough useful pilot updates, staff can handle queue, working opt-out. |
| R4 Opportunities | Weeks 9–12+ (conditional) | Comments/mentor intake, contextual introductions, activity/consented filters, pilot university challenge. Ship only if sustained usage and moderation capacity. |

Guide and foundation tasks may run in parallel, but do not release unsafe writes. Launch first pilot on R2; broader announcement after R3 if retention/quality supports it. Do not build R4 as a prerequisite. Planning estimates exclude unknown infra/legal remediation and content translation.

## 2. Implementation-ready ticket list

| ID | Priority / release | Work item | Acceptance evidence / dependency |
| --- | --- | --- | --- |
| PSR-01 | P0 R0 | Audit branch, production deployment, domain and data | Inventory, current-route smoke test, .io/.org owner decision, backup/restore dry run; no destructive operation |
| PSR-02 | P0 R0 | Public/private Firestore split and role protection | Rules emulator tests deny private/pending reads, owner tampering, role escalation; migrate dependent reads |
| PSR-03 | P0 R0 | Secure API and uploads | Real token verification, no stub success, rate/size/path validation, remove or disable unsafe endpoints; after 02 for sensitive data |
| PSR-04 | P0 R0 | CI and feature flags | Lint/build/typecheck/test scripts baseline and staging rollback; existing failures logged |
| PSR-05 | P0 R1 | Navigation and homepage | Journey CTA primary, directory secondary, old links work, mobile/accessibility, no invented stats |
| PSR-06 | P0 R1 | Versioned 20-task data and guide | Each source item represented exactly once; read without login; version, examples, evidence and privacy rules |
| PSR-07 | P0 R1 | Content/templates/links | Review each item with owner; legal reviewer checks official refs, all templates work, resource review dates |
| PSR-08 | P0 R2 | Onboarding and claim | Create/resume, existing owner access, authorized claim request, verified email private, unique ID/slug; depends 02/03 |
| PSR-09 | P0 R2 | Workspace + dashboard | Multi-startup selector, stages/counts, next action, no hardcoded stats, loading/error state; depends 06/08 |
| PSR-10 | P0 R2 | Task editor + evidence | Four statuses; NA reason, save/reopen/retry, self-check privacy, notes/links, safe image if ready; depends 03/06/08 |
| PSR-11 | P0 R2 | Progress calculation | Server-derived, versioned, correct NA/edge cases, optional coarse snapshot, no verification implication; depends 10 |
| PSR-12 | P0 R2 | Public profile projection + review | Explicit preview/consent, approve, withdraw, existing profile works unassessed, private data absent; depends 02/08/11 |
| PSR-13 | P0 R2 | Legacy migration + smoke | ID/slug preservation, no invented completion, legacy stage mapping, report, staging dry run and safe rollback |
| PSR-14 | P0 R2 | Analytics and privacy operations | Meaningful task event dedupe, cohort funnel, export/delete plan operational, no PII |
| PSR-15 | P0 R2 | Pilot and usability QA | 20–30 recruited teams, mobile/E2E and privacy tests, feedback triage, 7/14-day cohort readout |
| PSR-16 | P1 R3 | Update composer/review | Draft, three types, public preview/approval, edit and withdrawal, report/block abuse |
| PSR-17 | P1 R3 | Timeline/feed + directory improvements | Approved updates only, cursor paging, stage/city/help filters, recent activity, old URLs preserved |
| PSR-18 | P1 R3 | Reminder preferences | Weekly dashboard nudge; opt-in digest if delivery setup validated; stop/unsubscribe, dedupe |
| PSR-19 | P1 R3 | Relaunch assets/SEO | Canonical host, metadata/sitemap, approved startup stories, outreach and support; no fake metrics |
| PSR-20 | P2 R4 | Mentor feedback and opportunities | Verified/consented mentor role, moderation, safe intro, status and feedback; no public contact scraping |
| PSR-21 | P2 R4 | University cohort pilot | One partner, scoped opt-in cohort, deadlines, same task IDs, private individual evidence; aggregate results only |
| PSR-22 | P2 R4 | Discovery filters and service review | Opted-in progress filtering, real search >50 entries, evaluate B2B/match/ideas adoption; no automatic feature retirement |

P0 = must release safely; P1 = next product loop; P2 = conditional expansion. Suggested owners: engineering 01–04/08–14/16–18/22; product/design 05/06/09/10/15; content/qualified reviewer 07/19; ops 15/19–21. Assign actual responsible person at kickoff. Any critical P0 found blocks relevant launch.

## 3. First two sprints, concrete starting point

Sprint 1: create branch, reproduce local build using existing lockfile and approved staging credentials; audit API/rules/auth and all route links; choose canonical domain; map data access and protect existing public profile email/pending reads; draft guide schema from [01](01-STARTUP-JOURNEY-SPEC.md); design homepage + dashboard + task editor prototypes; start resource review. No product code deployed until tests and rollback documented.

Sprint 2: finish guide and real homepage CTA, implement typed task data, all public guides and knowledge links, add workspace private skeleton and tested ownership service behind flag; evaluate five actual beginner founders completing a task from guide, fix biggest friction. Then build one vertical slice (1.1 → save → refresh → progress) before generalizing to all 20 tasks. No feed until this loop works.

## 4. Relaunch and community activation

- Recover old founders via opt-in outreach: explain new journey, existing profile remains, offer claim/resume link; never bulk mark old records complete.
- Recruit first 20–30 teams via university entrepreneurship societies, incubators, existing community channels and founder contacts. Invite Idea and MVP founders, not only already successful startups. Provide short onboarding workshop; collect qualitative blockers with consent.
- Publish real, actionable guide content: interviews, simple MVP, local business basics with qualified review. Use existing blog for editorial examples; each page links to relevant free guide. Keep social distribution linked to platform task rather than disconnected chat.
- Run weekly "build update" prompt; spotlight only consented real milestones, no spam or vanity leaderboards. Moderate reports promptly (pilot target review within two business days, urgent privacy incidents immediately upon detection); define duty owner and escalate.
- After R3, partner outreach with actual pilot results. University challenge proposal: 4 weeks, stages 1–2 emphasis; optional public showcase, mentor office hours, no forced registration/legal docs. Later cohorts do not expose individual private data. No claim of institutional partnerships until confirmed.
- Monetization later: optional transparent sponsorship of workshops/resources or managed introductions with disclosure, not paywalled core checklist or paid verification. Test willingness and legal/operational requirements first. Do not introduce payments/concierge until core traction and team approval.

## 5. Decision gates & scorecard

At end of R2: security regression, confirmed backup/recovery, guide review, 20 task IDs, founder activation and first-task friction. Targets in master plan; measure actual cohort after enough time. If activation weak, simplify onboarding/guide rather than add features. If retention weak, interview non-returners and improve next action/value. R3 gate: founders genuinely want to share, several consented useful updates, moderator staffing and reporting path. R4 gate: recurring weekly progress, requests for feedback/opportunities, validated mentor/partner capacity. Track cohorts over 2–4 weeks, avoid overinterpreting small sample.

## 6. Risks and explicit unresolved decisions

| Risk | Mitigation / owner |
| --- | --- |
| Stale or wrong legal guidance | Official source verification and qualified local review, review dates, educational disclaimer; content lead |
| Private evidence leak | P0 split, least privilege, no sensitive uploads, public preview, emulator/endpoint tests, rapid withdrawal; tech lead |
| Low founder retention | Focus on next action, lightweight inputs and relevant help, pilot interviews; product |
| Spam/fake progress | Clear self-report vs verification, moderation, rate limits, no reward for raw counts; ops |
| Directory/SEO breakage | Preserve IDs/slugs/URLs, canonical check, migration dry run; engineering |
| Feature sprawl | Single core loop, conditional R4, no marketplace rewrite; product |
| Unknown legacy deployment/data | Authorized audit, staged backups, preserve unknown records; tech lead |
| Staffing/cost | Measure Firebase/media/read costs, cap workloads, assign moderator and review capacity; ops |

Open decisions before implementation: canonical .org or .io; actual production hosting/ownership/access; private data migration dependencies; design approval; team capacity/assigned owners; published aggregate progress opt-in wording; public update moderation SLA; resource/legal reviewer. Proposed defaults are in this plan; none require delaying free guide drafting. Do not treat existing July metrics, market size or reported concierge pilot as verified evidence without source validation. No live services or production data were changed.

## 7. Definition of release done

Relevant user journey works end-to-end on staging, mobile and desktop; real error/empty/loading states; security/rules and API tests pass; no fake data; privacy/export/delete and moderation process documented; resources reviewed; analytics without PII; migration/rollback tested; existing directory, auth, events and content regressions checked. Product/technical owner approves before public deploy. Record release notes and monitor actual metrics after rollout. The next task is PSR-01, then PSR-02/03 and PSR-06 in parallel, not a broad redesign sprint.
