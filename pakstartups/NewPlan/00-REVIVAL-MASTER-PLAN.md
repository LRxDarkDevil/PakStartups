# PakStartups Revival & Revamp — Master Plan

**Date:** 2026-12-02 | **Status:** Proposed consolidated plan, ready for team review | **Scope:** Revive the existing PakStartups application, not a greenfield replacement.

## 1. Decision

Transform PakStartups from a directory-first discovery site into **Pakistan's practical idea-to-launch platform**. The startup directory remains a valuable public discovery layer; the founder's guided journey becomes the primary product and retention loop.

**Promise:** Know what to do next, build your startup one step at a time, show real progress, and find the people and opportunities that help you move forward.

Primary audience: university students, first-time founders, solo founders and early businesses in Pakistan. Secondary audiences: mentors, co-founders, incubators, investors, service providers and university entrepreneurship societies. An established startup can still list without completing a beginner checklist.

## 2. What the two source PDFs specify

Both dated 25 November 2026, read in full (5 pages).
- [Startup Data & Progress Checklist](01_startup_checklist-pakstartups.pdf), pp. 1–3: seven initial profile data groups; four stages of five actions each; four statuses; specified evidence types and visibility; no public compliance documents.
- [Simple Product Roadmap](roadmap-pakstartups.pdf), pp. 1–2: launch the guide, then progress tracking and profile completion, then regular updates and feed, then mentor/community feedback, discovery filters and university challenges.
- Keep that dependency order. Existing users and startup profiles must survive the change. Design and implementation details below are proposed decisions, not requirements explicitly present in the PDFs.

## 3. One product, four layers

| Layer | Purpose | Release |
| --- | --- | --- |
| Launch guide | Free, readable Pakistan-specific playbook, actionable tasks, linked tools | R1 |
| Founder workspace | Startup profile, checklist statuses, evidence, next action, progress | R2 |
| Living profiles | Opt-in public milestones and weekly updates, public activity feed | R3 |
| Opportunity network | Helpful comments, mentor introductions, curated opportunities, campus cohorts | R4 |

Flywheel: visitor reads a useful guide → creates/claims startup → completes first task → returns to next action → publishes safe milestone/update → receives relevant discovery or help → progresses and invites others. Never require a public post to finish a private task. Do not rank founders by incorporation, funding or raw post volume.

## 4. Reconcile with existing product

The July 26 approved directory-first decision in [primary-product-decision](../docs/primary-product-decision.md) and [PRD](../docs/PRD.md) is historical; this proposal deliberately replaces the primary homepage CTA and success metrics while preserving directory and brand. Existing approved governance/ownership and retirement decisions remain until explicitly changed.

| Original module | Revamp decision |
| --- | --- |
| Homepage | Rewrite around Start Your Startup / Continue My Journey; secondary Explore Startups. No fictional testimonials or numbers. |
| Startup directory and nomination | Retain URL, ID, slug, owner, moderation, region and trust metadata. Add opt-in progress/activity filters later. Keep established listings eligible. |
| Startup submission/edit | Simplify for idea-stage founders; preserve nomination for third parties, verified-email privacy, existing edits and review flow. Add claim workflow for existing nominated startup. |
| Dashboard | Replace generic metric cards with next action, progress, pending publication, recent work and startup selector; remove fallback 42 views. |
| Ideas | Integrate useful survey/validation/resources links into Stage 1–2; retain old URLs while auditing demand. Private startup notes never auto-post to the ideas board. |
| Knowledge | Reuse guides, toolkit, resource directory; connect each item to practical material. Audit dead CTAs and outdated resources. |
| Events and ecosystem | Retain, curate and link to relevant checklist stages (workshops, incubators, opportunities). |
| Blog/Sanity | Retain as editorial publishing, founder stories and SEO; not a second milestone feed. |
| Matchmaking | Keep functioning connections; surface contextual help tags and opt-in mentor intro after core journey; fix duplicate requests. |
| B2B | Retain functional request routes as secondary; no expansion before R4 evidence. Business Support Exchange stays gated as in existing phase-2 spec. |
| Discord/WhatsApp | Keep confirmed channels for distribution/support; verify live invite and community preference. Do not forcibly migrate based on stale plan. Platform owns progress, not chat. |
| Admin/settings/legal | Keep and strengthen moderation, identity, privacy, export/deletion, reporting and contact. |
| Jobs/freelancing | Remain retired; Freelancer profile role remains valid. No bidding, escrow or job board revival. |

Remove links to broken/deprecated promises from primary nav, not data or public URLs. Route-level decisions in [02](02-UX-AND-ROUTE-PLAN.md).

## 5. Scope guardrails

**MVP (R1–R2):** readable full guide; Google sign-in; founder onboarding; multiple startup workspaces; 20 statuses, evidence and self-checks; next-action dashboard; existing discovery; privacy and moderation; analytics, backups, staging and regression tests. Launch founder pilot before building feed.

**Next (R3):** public milestone summaries, update composer and feed, content reporting, recent activity and consent-aware reminders.

**Later (R4):** mentor comments/requests, opportunities and cohort challenges, richer search. No AI scoring, payments, fundraising platform, legal filing service, mobile app, chat, gamified leaderboards or marketplace rewrite in MVP. Add only with evidence and an owner.

Legal material is educational, not professional advice; registration, tax, and program eligibility vary. Checklist completion is founder-reported groundwork, **not legal compliance, startup quality, investment readiness or verification**. No CNIC, bank statements, agreements, tax certificates or interviewee PII uploads.

## 6. Measures of success

North star: **weekly progressing startups** = distinct startup IDs with at least one meaningful task completion or published meaningful update in a rolling seven days (deduplicated, exclude demos/admin test events and repeated toggles). Track weekly cohort retention, not just registrations.

Initial pilot targets (hypotheses, not current metrics): recruit 20–30 founder teams; 60% complete onboarding + one meaningful task within 7 days; 40% of activated startups return and progress during week 2; 30% complete Stage 1 within 30 days; zero known critical privacy/security leaks. Capture actual baselines before revising. Track guide-to-create conversion, time-to-first-task, task abandonment, moderation backlog, evidence rejection, useful introductions, feedback satisfaction. Old PRD market counts and pilot claims are not independently validated; do not publish them as fact.

## 7. Team operating model

Product owner prioritizes one loop and signs release gates; technical lead owns architecture, privacy and migrations; design lead owns mobile UX and accessibility; content lead reviews every task and authoritative reference; ops/community lead recruits founders and moderates submissions; QA owns acceptance evidence. Roles can be combined; assign names before kickoff. Weekly review: metric cohort, founder friction, next backlog, content freshness and risk. Do not make all modules equal priorities.

## 8. Read this plan in order

1. [Checklist & content spec](01-STARTUP-JOURNEY-SPEC.md) — all 20 items, inputs, evidence, visibility and calculations.
2. [UX & route plan](02-UX-AND-ROUTE-PLAN.md) — screens, navigation and compatibility.
3. [Technical architecture & migration](03-TECHNICAL-ARCHITECTURE.md) — data, auth, security, migration and tests.
4. [Delivery roadmap](04-EXECUTION-ROADMAP.md) — sequencing, owners, backlog, launch gates and operations.

This suite is one coherent plan. The PDFs and old repository docs are retained unchanged. Once approved, update README/ROADMAP/PRD to reference this plan as current; record decision and archive contradictory priorities. No implementation, deployment, production data audit or dependency upgrades were performed as part of planning.
