# PakStartups

A free, volunteer-run community for Pakistani founders: **from idea to launch, one step at a time.**

- **Guide** (`/guide`): 20 practical steps in 4 stages, with Pakistani paperwork explained and official links.
- **Workspace** (`/dashboard`): a private place per startup to track each step, keep notes and see what to do next.
- **Directory and updates** (`/startups`, `/updates`): founders share listings, milestones and weekly updates. Everything public is reviewed by a volunteer first.

The product plan is in `NewPlan/` (start with `00-REVIVAL-MASTER-PLAN.md`). `NewPlan/IMPLEMENTATION-NOTES.md` explains how the code implements it.

## Status

- Framework: Next.js 16 App Router, React 19, TypeScript
- Backend: Firebase (Auth + Firestore); Cloudinary for images; Sanity for the blog; PostHog for consented analytics
- Stage: revival (Dec 2026). Ideas, co-founder Match and B2B were retired; old links redirect.

## Where to help

- Review the guide content against current SECP / FBR / PSEB rules (`lib/journey/tasks.ts`)
- Moderation tooling and admin quality of life (`app/admin/requests`)
- Accessibility and mobile polish
- Firestore rules tests with the emulator

## Tech Stack

- Next.js 16 (App Router)
- React 19
- TypeScript 5
- Firebase Web SDK
- Tailwind CSS 4

## Quick Start

### 1. Prerequisites

- Node.js 20+
- npm 10+
- A Firebase project (for full functionality)

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `./.env.local.example` to `./.env.local` and fill values:

```bash
cp .env.local.example .env.local
```

Required values:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Optional (features switch off or degrade without them):

- `NEXT_PUBLIC_SITE_URL`: canonical URL, defaults to `https://pakstartups.org`
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: image uploads
- `FIREBASE_ADMIN_PROJECT_ID`: used by the upload route to verify ID tokens (falls back to the public project id)
- `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`: analytics, only after a visitor consents
- `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `SANITY_API_WRITE_TOKEN`: blog
- `DISCORD_WEBHOOK_URL`: contact form delivery

### 4. Run locally

```bash
npm run dev
```

Open `http://localhost:3000`.

## Scripts

- `npm run dev` - Start local development server
- `npm run build` - Build production bundle
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run test:journey`, `test:startup-validation`, `test:startup-rules`, `test:event-detail`, `test:event-announcement` - acceptance checks

After deploying the new Firestore rules, run `npx tsx scripts/backfill-public-profiles.ts --dry-run` (then without `--dry-run`) once, so existing members get public profiles. It needs service-account credentials in `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL` and `FIREBASE_ADMIN_PRIVATE_KEY` (see `scripts/lib/admin.ts`); run it from a trusted machine, never in the browser or on the host.

## Project Structure

- `app/` - Routes and UI pages (App Router)
- `components/` - Shared UI and layout components
- `lib/` - Firebase config, auth context, hooks, services
- `scripts/` - Seeding/admin utility scripts
- `public/` - Static assets

## Open Source Workflow

Please read these before contributing:

- `CONTRIBUTING.md`
- `CODE_OF_CONDUCT.md`
- `SECURITY.md`
- `ROADMAP.md`

Use the issue templates and PR template in `.github/` when opening work items and pull requests.

## Security Note

Do not commit real secrets. Keep local credentials in `.env.local` only.

If you discover a vulnerability, do not open a public issue. Follow `SECURITY.md`.

## License

This project is licensed under the MIT License. See `LICENSE`.
