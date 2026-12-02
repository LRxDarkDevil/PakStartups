# UX, Visual Revamp & Route Plan

Companion to [master plan](00-REVIVAL-MASTER-PLAN.md). Keep Next.js routes and PakStartups identity; make the journey the organizing principle.

## 1. Information architecture

Public top navigation: How It Works / Startup Guide, Explore Startups, Updates (R3), Resources (guides, events, ecosystem), Log in / Start Your Startup. Logged in: My Workspace primary. Admin stays role-gated, not in public nav. Match/B2B are secondary links in Resources and contextual CTAs; avoid dead or placeholder links. Mobile: compact header and clear next action, no crowded mega-menu.

| Surface / route | Change |
| --- | --- |
| / | Hero "From idea to launch, one step at a time." CTA Start Your Startup → sign-in/onboarding; secondary Explore Startups → existing directory. Returning users get Continue My Journey. Four-stage preview, authentic recent updates after R3, guide/resources, trust/FAQ. Preserve SEO and event announcement if relevant. |
| /guide (new) | Public four-stage overview, 20 tasks, free without login; stage detail /guide/[stage], stable anchor per task; action links deep-link into workspace after sign-in. |
| /startups/submit | Existing route becomes progressive onboarding; keep old submission link and validation compatibility. Private draft separate from directory approval; established listing path supported. |
| /dashboard | Startup selector, next action, stage progress, recent saved work, publish/update state, help and relevant resources. No startup → create or claim; multiple startups → paginated list. |
| /dashboard/startups/[id] (new) | Owner workspace with 4 collapsible stages, status counts, task cards, progress, quick public profile preview. |
| /dashboard/startups/[id]/tasks/[taskId] (new) | Guide + task input, evidence, private/public preview, save/update status, next and previous. Persist on refresh, accessible validation. |
| /dashboard/startups/[id]/updates (R3 new) | List drafts and publication status, edit, preview, withdraw. |
| /startups | Existing discovery, real server-backed paginated search/filter, preserve category/region URLs; stage, help tags and recency; completion filter only on opted-in records R4. |
| /startups/[slug] | Living public profile: team/description, stage, help tags, links, trust origin, approved progress summaries, updates R3; optional aggregate score. No raw private info; existing established profiles render without tracker. |
| /startups/[slug]/edit | Preserve; edit identity, public fields and preferences; link to workspace not a duplicate checklist. |
| /startups/nominate | Preserve nominations; claim request + admin verification, no automatic ownership. |
| /updates (R3 new) | Paginated latest approved public updates; filter by topic, stage, city and help type; no engagement leaderboard. |
| /knowledge/*, /blog/*, /events/*, /ecosystem/* | Maintain, fix real content and routes; link contextually from tasks; no duplicate resource CMS. |
| /ideas/* | Preserve existing working flows and link validation tools, demote broad ideas board; do not publish founder private notes. |
| /match/*, /b2b/* | Preserve compatible functionality; optional contextual help links; no new standalone marketplace. |
| /settings/*, /notifications, /profile/[username] | Preserve, strengthen public/private settings, notification opt-in, export/delete, ownership boundaries. |
| /admin (existing) | Existing startup review plus proposed /admin/claims, /admin/updates (R3), /admin/reports, resource health and audit; permissions server enforced. |
| /privacy, /terms, /support, /contact, /faq | Revise terms/consent, data handling, educational disclaimer, real support form; retain URLs. |

Existing URLs are not deleted or arbitrarily redirected. Keep working old deep links, preserve startup slugs and add aliases if rename is necessary. Any retired route requires deliberate mapping, 301 only if genuine replacement, otherwise 404/410 as appropriate. Audit current Header/Footer, sitemap/robots and legacy URLs.

## 2. Experience blueprint

Visitor: open guide → read actual task (no auth wall) → select Start Your Startup → Google login → create/claim → land in workspace → select task → enter evidence or self-check → save → see immediately updated private progress. Private draft starts tracking immediately even while public listing pending. Publish profile is explicit, preview shows what strangers see.

Returning founder: dashboard opens last workspace, displays "Next: talk to potential users" with estimated effort and reason. Cards show done/applicable count, not a giant list. Show completion separately from user-profile strength. Provide expandable stage summaries and next task CTA. A user may update later-stage work without finishing all prior tasks.

Public visitor: search/filter, open startup, see genuine status and opted-in milestones, read timeline, click safe link or request contact (existing authenticated connection flow after consent). If no updates, say "No public updates yet" instead of inventing activity.

Admin: review listing/claim and publication queues, see submitted public payload only; approve/reject with reason, report abuse, revoke approval or hide content; private notes are not a moderation requirement. Track stale queues and resource links. No blanket employee access to private evidence.

## 3. Design system direction

Retain Hallmark emerald (#0f5238), light mint (#d5fde2), near-black text, off-white background. Simplify gradients, remove loud hero decoration and unnecessary icons. One accent, readable typography, compact cards, restrained motion. Give roadmap stages numbered visual identity with status labels/icons; color never sole cue. Use existing shared UI/components where possible; central tokens and reusable StepCard, StageProgress, EvidenceEditor, VisibilityPreview, UpdateCard, EmptyState, StatusBadge, StartupSwitcher. No giant dashboard statistics as primary UI. Desktop split panel (journey left, current task right); mobile stacked stages with sticky save/next where not obstructive. Aim for WCAG AA, keyboard focus, labeled inputs, screen-reader progress, 44px touch targets, readable contrast, reduced-motion, 360px layouts and slow networks.

Homepage content: specific promise, four-stage guide preview, credible examples labeled illustrative, genuine approved startup previews, founder benefits, Pakistan resource links, FAQ. No made-up counts or logos. Use lightweight real screenshots only with consent; avoid heavy stock imagery. Copy in beginner-friendly English. Explain status and visibility in plain language. Urdu localization later using reviewed content and proper RTL.

## 4. Required UI states and checks

Every data-driven screen: loading skeleton, empty state with relevant CTA, offline/failure + retry, no-permission, draft, saving/saved, unsaved leave warning, confirmation on delete/withdraw. Optimistic updates only with rollback on failure and server reconciliation. File progress, errors, keyboard access, explicit public/private switch with preview. Never silently lose notes after auth expiry. No public preview should request private documents. Prevent duplicate submission by disabled in-flight button + backend idempotency. Validate on mobile, desktop, keyboard and low bandwidth. No clickable-looking dummy elements.

## 5. Discovery and SEO

Use URL-backed filters, cursor pagination across full dataset; current getStartups limits 50 before region filtering, which cannot support reliable full search. Do not filter only first page. Begin indexed category/region/stage/recency and bounded search; add dedicated search service only if measured need. Canonical public guide pages and eligible approved profiles, meaningful metadata, sitemap, Open Graph, structured data only for accurate fields, robots/noindex for private workspace, pending or draft pages and thin filter duplicates. The repository sitemap uses pakstartups.io while both PDFs use pakstartups.org: verify ownership, live deployment and chosen canonical host before redirect/SEO changes. Use one configured base URL. Preserve old public URLs and backlinks; track 404s. No SEO indexing for personal evidence.
