# Technical Architecture, Privacy & Migration

Companion to [master plan](00-REVIVAL-MASTER-PLAN.md). Repository baseline: local main, commit 0f2a8e4 (2026-07-30); planning inspection only, no production access, no build or live data verified.

## 1. Keep the stack

Next.js App Router 16.2.4, React 19.2.4, TypeScript, Tailwind 4, Firebase Auth/Firestore/Storage, firebase-admin dependency, Cloudinary uploads, Sanity editorial CMS, PostHog analytics. Retain hosting after confirming actual deployment. Reuse AuthContext, startup validation/location helpers, services and existing admin. Use feature flags and staging. No framework/database migration, no parallel app, no new paid dependencies without approval. Check installed Next.js docs and AGENTS.md when implementing. Do not read or expose .env secrets.

## 2. Actual code findings (not just old issue lists)

| Evidence | Required change before launch |
| --- | --- |
| lib/services/startups.ts: stage union Idea/MVP/Growth/Scaling; submission accepts string; approved directory queries limited 50; slug lookup no status predicate | Versioned stage vocabulary, explicit mappings with unknown/legacy review, unique stable slugs, full indexed pagination, authorization-safe public reads |
| lib/validations/startup.ts: requires description 20–2000 chars, region, category; stage only checked nonempty | Align onboarding and existing form, validate enumerations/limits centrally, allow private draft before full public submission |
| firestore.rules: users and startups allow read if true (lines 80–87, 96–119); owner write guards not complete allowlists; users contain email in AuthContext model | P0 privacy redesign. Split private and public documents, restrict raw reads, use explicit write allowlists. Test role escalation, pending/draft exposure and identity fields. Firestore cannot hide individual fields in a readable document. |
| app/api/startups/route.ts: GET static fixtures; POST checks Bearer prefix and returns fake new-id, no persistence or token verification | Remove stub or replace with real verified/persisted API; keep disabled until safe. No invented successful responses. Audit other write routes similarly. |
| app/api/upload/route.ts: public Cloudinary handler accepts folder from caller, checks declared image type and 5MB, lacks visible auth/ownership check | Lock down authenticated scoped path, quotas, actual file signature/decoding, safe image transformation, safe error responses, prevent private assets being public. |
| app/dashboard/page.tsx: hardcoded fallback 42 views; generic profile completeness and max five owned startups | Remove invented metric; next-action workspace, cursor-based ownership query and separate startup progress |
| app/sitemap.ts: hardcoded .io host; PDFs .org; sitemap currently static routes plus blog/events | Verify host, config canonical, add approved public startup/guide URLs, exclude workspace and draft |
| Older MISSING_PAGES/FIXES/NON_WORKING docs differ from current route inventory | Re-test actual feature journeys; routes exist for most modules, do not treat April checklist as current implementation truth. |

## 3. Data model (proposed, additive)

Stable startupId is existing Firestore ID, never slug. Preserve public listing schema while migrating. Avoid a second competing startup catalog.

| Path | Ownership / key fields |
| --- | --- |
| startups/{id} | Existing directory document, eventually approved public-only projection; slug, name/tagline, desc, canonical location, public team consent, public links, stage, helpTags, origin/verification, moderation status, safe approved summary, opted-in progress snapshot, lastPublicActivityAt; no email/private notes. Server writes trusted fields. |
| startupWorkspaces/{id} | Private authoritative workspace with ownerUid, members/roles, draft profile, guideVersion, private progress counters, timestamps, publish state; access owner/authorized editor only. Existing startups linked by ID. |
| startupWorkspaces/{id}/tasks/{taskId} | Stable task ID + guideVersion, status, evidence type, note, safe refs, NA reason, confirmation, updatedBy, timestamps; private by default; no public reader. |
| startupWorkspaces/{id}/activity/{eventId} | Minimal change metadata (taskId, previous/new status, actor, timestamp), not duplicated evidence or sensitive notes; restricted. |
| startupPublicMilestones/{id}/items/{taskId} | Explicitly selected sanitized text and approved public assets; publication state; only published readable publicly. Server copies allowed fields, not whole task. |
| startupUpdates/{updateId} | Public approved projection: startupId, type, body, tags, optional approved milestoneId, publishedAt, lastEditedAt. Draft/review payload in private workspace subcollection updates, not same publicly readable doc. |
| startupClaims/{claimId} | Requester, startupId, reason, safe verification workflow, reviewer, outcome; only claimant and authorized review staff. |
| startupModeration/{id} | Minimal queue for requested public payload, report type, status, reviewer, decision/reason, timestamps; role-gated. Audit log append-only; do not mirror private tasks. |
| users/{uid}, publicProfiles/{uid} | Migrate to owner-only private user doc with email/preferences; explicit public projection for consented profile fields. Preserve references used by matchmaking/events/admin. |
| startupSlugs/{slug} | Server transaction reserves slug → startupId, aliases for intentional rename; collision handling, non-enumeration of private draft names. |
| content | Versioned checklist definitions in code, reuse knowledgeResources for reviewed resource metadata; IDs never reused. |

Progress state transitions and visibility in [01](01-STARTUP-JOURNEY-SPEC.md). Calculations authoritative on server; missing task docs equivalent to not_started for version. Recompute counters transactionally from 20 known IDs on mutation (bounded) or validated incremental counts with reconciliation. No client-writable completion, badges, trust flags or counts. Public snapshot written only after opt-in; disable revokes projection immediately. Server timestamps; operation ID/version check for retries/concurrent edits. Version changes pin existing founders until explicit migration; map IDs, preserve evidence, no fabricated done. Backfill only genuine existing fields, not task completion.

Stage mapping: Idea → Idea, MVP → Building MVP; existing Growth/Scaling ambiguous relative to Early Users/Revenue; keep legacy value/display until founder confirms rather than assume revenue. Preserve separate legacyStage and declaredStage for compatibility, canonical category/region aliases. Add validation and indexes for approved/public stage, region, sector, activity, ownership and feed ordered by publishedAt; define Firestore index requirements from actual queries. No full scan on every request.

## 4. Service/API contracts

Implement shared server-only Firebase Admin initialization and verified ID token helper; no client credentials or trusting a UID from request body. New sensitive mutations via Next route handlers/server actions with verified owner/role and exact schema. Keep existing safe reads where rules allow; avoid both old and new independent writers to same fields.

- Create/claim workspace (idempotent create, collision detection); read own workspaces and task states; private drafts never list publicly.
- PATCH task status/evidence with task ID, guideVersion, allowed fields, expected revision/idempotency key; returns normalized task + progress; validate evidence/NA rule.
- Publish/withdraw profile or milestone: preview, explicit consent, allowed projection, moderation queue, server recompute.
- R3 update draft/edit/submit/withdraw + approved cursor feed and report.
- Admin review with explicit role and recorded reason; prevent reviewers silently changing founder progress.
- Return consistent errors (400 invalid, 401 unauthenticated, 403 forbidden, 404 unavailable, 409 version conflict, 429 abuse, 5xx generic); no secret/internal error messages. Never return fake success. Rate limit per UID/IP using durable shared mechanism, not in-process memory alone; cap payload; App Check where supported as defense in depth.

## 5. Privacy and security gates

Deny by default. Unauthenticated visitor can read only approved public projections and permitted editorial resources. Owner can access only own private workspace; MVP single owner, future editors cannot change ownership/roles/publication without explicit grant. Admin role must be protected (server-managed custom claims or protected ACL, verified on each mutation); moderation sees public submissions, not all private evidence. No self-assigned role or ownership. Admin SDK bypasses rules so every server endpoint enforces access checks. Audit all legacy match/event/user public dependencies when migrating.

Media: no sensitive compliance files at all. Text/self-check first; safe image upload in R2 once pipeline is ready. Authenticated upload to server-derived startup folder; validate actual MIME signature and limits (e.g. 5MB image), allow safe formats, strip EXIF, re-encode, quotas, remove orphaned files and rate limits. Private objects served only via authorized short-lived URLs, never public Cloudinary URL. Public copy created separately after preview/review; revoke and invalidate cache upon withdrawal. PDF optional R3+ only if content scanning, file validation, safe delivery and deletion implemented; otherwise use sanitized links. No external links automatically fetched (SSRF); HTTP(S) allowlist schemes, safe rendering, no executable HTML. Minimize retained data; publish clear consent, retention, export/deletion and report processes. No private evidence or email in analytics, URL, logs, notifications, webhook or sitemap. Use staging tests and secret scanning, least privilege, backups and incident playbook.

## 6. Migration and rollback

1. Inventory production collections/counts/fields, readers/writers, existing hosting, canonical domain and permissions with authorized access. Export backup and test restore on isolated staging. Do not execute db:clear, seed demo records into production or alter legacy data blindly.
2. Add server-only services, private workspace collection, public projection and indexes behind feature flag. Test compatibility with current client. Before opening new data, close raw public-read paths or migrate compatible readers; remove personal fields from public docs, review cached exposure and rotate any leaked credentials if needed.
3. Dry-run migration with report: startup/user IDs, slugs, status, trust/source, missing region/stage, duplicate owners; exclude demo records from public results. Classify historical records without assuming all verified. Require review of orphan/nominated records; no automatic claim. Never fabricate checklist completion. Generate empty v1 workspace lazily on first owner action; migration is idempotent with version and checkpoint. Use batch size and rate limit, log counts not PII.
4. Canary cohort, monitor read/write costs, errors, privacy rules and directory counts; validate before enabling all users. Back up before migrations; rollback UI flags to compatible prior read path, preserve writes and private access restrictions. Do not roll back to permissive rules. Test rollback with staging snapshot. Confirm existing event/blog/match functionality.
5. After stability and owner approval, retire obsolete flags/routes/fields with explicit migration and retention plan. Update README, PRD and ROADMAP, architecture decisions and operations docs.

## 7. Tests and acceptance

Use existing npm run lint/build, typecheck, test:startup-validation, test:startup-rules, event tests; add emulator and integration tests. CI staging Firebase config only, no real credentials. Unit: 20 stable IDs, valid status transitions, NA eligibility, progress edge cases, stage mapping, schema validation. Integration: create/draft/resume, unique slug, idempotent retry, concurrent revision, owner vs non-owner, self-approval denial, private/public separation, withdrawal, claim, upload quotas and malicious files, pagination across >50 records. E2E: guest guide, login, onboarding, done/self-check, refresh/reopen, opt-in snapshot, pending profile, published profile, admin review, mobile, old deep links and data migration rollback. Negative test direct SDK/API reads of another owner's data and unpublished projection, role tampering, unauthorized upload, raw evidence via direct URLs, analytics leak. Release only when critical gates pass and actual build/lint/test logs recorded. No live tests performed for this plan.

## 8. Instrumentation

PostHog with consent/config, avoid text/evidence/contact in payload. Events: guide_view, startup_workspace_created, onboarding_completed, task_started, task_completed (dedupe first meaningful transition), task_reopened, milestone_publication_requested, milestone_published, update_published, directory_search, startup_profile_view, help_request_sent, help_request_accepted. IDs internal pseudonymous where appropriate, taskId/guideVersion/stage/status, release cohort. Server timestamps and dedupe; never count failed writes as completed. Track moderation backlog, error rate, latency, read cost, upload failures and resource freshness. Dashboards: activation funnel, weekly progressing startups, cohort retention, task completion drop-off, opportunity outcomes. Baseline after launch; no fake counters.
