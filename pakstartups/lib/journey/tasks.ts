// lib/journey/tasks.ts
// The PakStartups startup journey, version 1.
// Source: NewPlan/01-STARTUP-JOURNEY-SPEC.md (checklist PDF pp. 1–3).
//
// Task IDs are permanent. Never reuse or renumber an ID: founder progress is
// stored against these keys. firestore.rules mirrors TASK_IDS and NEVER_PUBLIC.

export const GUIDE_VERSION = "v1";

export type StageSlug = "validate" | "build" | "basics" | "grow";

export type EvidenceKind =
  | "summary" // short written answer
  | "count" // a number plus written findings
  | "link" // a link plus a short note
  | "self_check"; // private confirmation, no evidence needed

export type ResourceLink = {
  label: string;
  href: string;
  official?: boolean;
};

export type JourneyTask = {
  id: string;
  stage: StageSlug;
  title: string;
  /** One line used on cards and in the dashboard "next action". */
  short: string;
  what: string[];
  why: string;
  pakistan: string;
  output: string;
  example?: string;
  effort: string;
  evidence: EvidenceKind;
  /** Prompt shown above the main text field in the workspace. */
  prompt: string;
  /** Label for the numeric field when evidence is "count". */
  countLabel?: string;
  /** Never published: no public summary, no links, no uploads. */
  neverPublic: boolean;
  /** Whether the founder may mark this "not applicable" (with a reason). */
  naAllowed: boolean;
  naHint?: string;
  links?: ResourceLink[];
};

export type JourneyStage = {
  number: 1 | 2 | 3 | 4;
  slug: StageSlug;
  title: string;
  summary: string;
  note?: string;
};

export const STAGES: JourneyStage[] = [
  {
    number: 1,
    slug: "validate",
    title: "Validate the idea",
    summary: "Find out whether the problem is real, who has it, and what they do about it today.",
  },
  {
    number: 2,
    slug: "build",
    title: "Build and get first users",
    summary: "Make the smallest thing that solves the core problem and put it in front of real people.",
  },
  {
    number: 3,
    slug: "basics",
    title: "Pakistan business basics",
    summary: "Structure, registration, tax and banking. Read it early, act on it when it applies to you.",
    note: "You don't need to finish this stage before testing your product. Idea-stage founders can mark items \"not needed yet\".",
  },
  {
    number: 4,
    slug: "grow",
    title: "Launch and grow",
    summary: "Make the numbers work, find a channel that repeats, and ask for the right help.",
  },
];

export const TASKS: JourneyTask[] = [
  // ─── Stage 1: Validate ──────────────────────────────────────────────────────
  {
    id: "1.1",
    stage: "validate",
    title: "Define the problem",
    short: "Write the problem in 2–3 sentences.",
    what: [
      "Write down who has the problem, what hurts, and how they deal with it today.",
      "Keep it to two or three sentences. If you can't, the problem is still too fuzzy.",
      "Leave your solution out of it for now.",
    ],
    why: "Most early startups fail because they solve something nobody urgently needs. A clear problem statement is what every later step is checked against.",
    pakistan: "Look closely at the workaround people already use: a WhatsApp group, a cousin who knows someone, an Excel sheet, a middleman. If the workaround is \"good enough\", your problem may be weaker than it feels.",
    output: "A short problem statement.",
    example: "University students in Lahore struggle to find reliable, affordable rides to campus. Today they rely on class WhatsApp groups and ride-hailing apps, which are expensive and unpredictable during peak hours.",
    effort: "30 minutes",
    evidence: "summary",
    prompt: "Who has the problem, what hurts, and how do they solve it today?",
    neverPublic: false,
    naAllowed: false,
  },
  {
    id: "1.2",
    stage: "validate",
    title: "Pick your target customer",
    short: "Narrow down to one specific group.",
    what: [
      "Choose one group to serve first. Not \"everyone in Pakistan\".",
      "Describe where they are, what they do, and what they need.",
      "Note how you would actually reach them.",
    ],
    why: "A narrow first customer makes interviews, product decisions and marketing much easier. You can widen later.",
    pakistan: "City, language, income and payment habits vary a lot. \"Small shop owners in Karachi who sell on credit\" is far more useful than \"SMEs\".",
    output: "One paragraph describing your first customer.",
    example: "Second- and third-year students at FAST and UET Lahore who live 5–15 km from campus, don't own a car, and spend more than PKR 8,000 a month on transport.",
    effort: "30 minutes",
    evidence: "summary",
    prompt: "Who exactly is your first customer? Where are they, and what do they need?",
    neverPublic: false,
    naAllowed: false,
  },
  {
    id: "1.3",
    stage: "validate",
    title: "Talk to 10–20 potential users",
    short: "Interview real people about how they handle the problem now.",
    what: [
      "Ask about what people did last time the problem came up, not whether they like your idea.",
      "Avoid leading questions like \"Would you use an app that…?\".",
      "After each conversation, write down the pain, the workaround and anything that surprised you.",
      "Look for patterns and for people who don't have the problem at all.",
    ],
    why: "Compliments are free. Real stories about past behaviour are the cheapest evidence you'll ever get.",
    pakistan: "People are often polite and will say your idea is great. Ask \"When did this last happen? What did you do? How much did it cost?\" to get past that.",
    output: "How many people you spoke to, and what you learned.",
    example: "Spoke to 14 students. 9 described missing class at least once a month because of transport. Most use family drivers or rickshaws; 3 said cost matters less than safety.",
    effort: "1–2 weeks",
    evidence: "count",
    countLabel: "People interviewed",
    prompt: "What patterns did you hear? Include anything that contradicts your idea. Don't include names or contact details.",
    neverPublic: false,
    naAllowed: false,
    links: [{ label: "The Mom Test (book on asking good questions)", href: "https://www.momtestbook.com/" }],
  },
  {
    id: "1.4",
    stage: "validate",
    title: "Map the alternatives",
    short: "Compare 3–5 ways people solve this today.",
    what: [
      "List 3–5 alternatives, including manual ones (WhatsApp groups, Excel, a person who does it).",
      "For each, note price, what's painful about it, and what it does well.",
      "Write down the gap you could fill.",
    ],
    why: "Your real competition is usually the habit people already have, not another startup.",
    pakistan: "Include informal and offline options: the local agent, the Facebook group, the shopkeeper's register. They're often what you have to beat.",
    output: "A short comparison note or a link to a table.",
    effort: "1–2 hours",
    evidence: "summary",
    prompt: "What do people use today, and where does each option fall short?",
    neverPublic: false,
    naAllowed: false,
  },
  {
    id: "1.5",
    stage: "validate",
    title: "Write your value proposition",
    short: "One sentence: who, what problem, how, unlike what.",
    what: [
      "Fill in: We help [who] solve [problem] by [how], unlike [alternative].",
      "Read it to two people from your target group and see if they get it straight away.",
    ],
    why: "This sentence becomes your landing page headline, your pitch opener and the filter for which features matter.",
    pakistan: "Write it in the words your customers use, Urdu or Roman Urdu included, not startup jargon.",
    output: "One sentence.",
    example: "We help students in Lahore get to campus on time by pooling verified rides from their own university, unlike ride-hailing apps that surge at 8am.",
    effort: "30 minutes",
    evidence: "summary",
    prompt: "We help [who] solve [problem] by [how], unlike [alternative].",
    neverPublic: false,
    naAllowed: false,
  },

  // ─── Stage 2: Build & first users ──────────────────────────────────────────
  {
    id: "2.1",
    stage: "build",
    title: "Choose 1–3 core features",
    short: "Decide what's essential and what can wait.",
    what: [
      "Pick the one to three features without which the product doesn't solve the core problem.",
      "Write a \"later\" list for everything else.",
    ],
    why: "The first version should be small enough to ship in weeks, not months.",
    pakistan: "Ask whether a feature is needed on day one or whether you can handle it manually (a phone call, a WhatsApp message) for the first users.",
    output: "A list of must-have features and a \"later\" list.",
    effort: "1 hour",
    evidence: "summary",
    prompt: "Must-have features, and what you've decided can wait.",
    neverPublic: false,
    naAllowed: false,
  },
  {
    id: "2.2",
    stage: "build",
    title: "Build a prototype or MVP",
    short: "Make the fastest thing that solves the core problem.",
    what: [
      "Use the quickest tool that works: a Figma click-through, a Google Form, a WhatsApp-run service, a no-code app, or basic code.",
      "It only needs to solve the core problem for a handful of people.",
    ],
    why: "You learn more from one real person using a rough version than from months of polishing.",
    pakistan: "Plenty of successful local businesses started as a WhatsApp number and a spreadsheet. That counts as an MVP.",
    output: "A screenshot, demo link or live URL.",
    effort: "1–4 weeks",
    evidence: "link",
    prompt: "What did you build, and where can someone see it?",
    neverPublic: false,
    naAllowed: false,
  },
  {
    id: "2.3",
    stage: "build",
    title: "Test with your first 5–10 users",
    short: "Put it in front of people outside your friend circle.",
    what: [
      "Find 5–10 people from your target group who aren't friends or family.",
      "Watch them use it. Don't explain unless they're completely stuck.",
      "Write down the three biggest obstacles they hit.",
    ],
    why: "Friends are kind. Strangers show you where the product actually breaks.",
    pakistan: "University societies, local Facebook groups and community WhatsApp groups are good places to find testers. Ask permission before posting.",
    output: "Number of testers and three findings.",
    effort: "1–2 weeks",
    evidence: "count",
    countLabel: "Users tested",
    prompt: "What were the three biggest obstacles? Don't include names or contact details.",
    neverPublic: false,
    naAllowed: false,
  },
  {
    id: "2.4",
    stage: "build",
    title: "Test willingness to pay or commit",
    short: "Ask for a real commitment, not a compliment.",
    what: [
      "Ask for something that costs the user: a pilot fee, a pre-order, a deposit, a signed letter of intent, or their time.",
      "Social impact projects can test non-financial commitment, such as volunteers or partner sign-ups.",
    ],
    why: "\"I would pay for this\" means little. A payment or a real commitment is evidence.",
    pakistan: "Cash-on-delivery culture and trust gaps are real. A small refundable deposit or a free pilot with a paid follow-on can work better than asking for full payment up front.",
    output: "What you asked for and what happened.",
    effort: "1–2 weeks",
    evidence: "summary",
    prompt: "What did you ask for, and how many said yes? Don't include transaction IDs or receipts.",
    neverPublic: false,
    naAllowed: false,
  },
  {
    id: "2.5",
    stage: "build",
    title: "Align the team",
    short: "Agree on roles, time and decision rules.",
    what: [
      "Talk through who does what, how many hours each person puts in per week, and how decisions get made.",
      "Discuss equity and what happens if someone leaves, before it becomes urgent.",
      "Solo founders can mark this not applicable.",
    ],
    why: "Co-founder conflict is one of the most common reasons early startups fall apart.",
    pakistan: "Family and friendship ties can make these conversations awkward. Writing things down early protects the relationship as well as the company.",
    output: "A private self-check. No documents needed.",
    effort: "1–2 hours",
    evidence: "self_check",
    prompt: "Private notes for your team (never published).",
    neverPublic: true,
    naAllowed: true,
    naHint: "Solo founder",
  },

  // ─── Stage 3: Pakistan business basics ─────────────────────────────────────
  {
    id: "3.1",
    stage: "basics",
    title: "Choose a business structure",
    short: "Sole proprietor, partnership or private limited.",
    what: [
      "Compare the common options: sole proprietorship, partnership (registered or AOP), private limited company, and single member company (SMC).",
      "Note which fits your plans for co-founders, investment and liability.",
      "Decide when you'd need professional advice.",
    ],
    why: "Your structure affects tax, liability, how you take investment and how you split ownership.",
    pakistan: "Private limited companies and SMCs are registered with SECP. Partnerships are registered with the provincial Registrar of Firms. Many founders start as sole proprietors and incorporate when they raise money or sign larger clients.",
    output: "Your choice and a short reason. Private.",
    effort: "1–2 hours",
    evidence: "self_check",
    prompt: "Which structure did you choose and why? (private)",
    neverPublic: true,
    naAllowed: true,
    naHint: "Not needed yet",
    links: [{ label: "SECP", href: "https://www.secp.gov.pk", official: true }],
  },
  {
    id: "3.2",
    stage: "basics",
    title: "Register the business or name",
    short: "Understand when and how to register.",
    what: [
      "If you're forming a company, check name availability and the current process on SECP's eServices portal.",
      "Understand the timing: you usually need registration before signing institutional clients or raising investment.",
      "Idea-stage founders can mark this \"not needed yet\".",
    ],
    why: "Registration lets you sign contracts, open business accounts and take investment as a company.",
    pakistan: "SECP company registration is done online. Fees and steps change, so follow the official guidance rather than old blog posts.",
    output: "A private self-check.",
    effort: "Varies",
    evidence: "self_check",
    prompt: "Where are you in the registration process? (private)",
    neverPublic: true,
    naAllowed: true,
    naHint: "Not needed yet",
    links: [{ label: "SECP eServices", href: "https://eservices.secp.gov.pk", official: true }],
  },
  {
    id: "3.3",
    stage: "basics",
    title: "Understand NTN and tax basics",
    short: "Learn your income and sales tax obligations.",
    what: [
      "Learn how to get a National Tax Number (NTN) through FBR's Iris portal.",
      "Check whether income tax, federal sales tax or provincial sales tax on services applies to you.",
      "Talk to a qualified tax adviser before you file anything you're unsure about.",
    ],
    why: "Many clients, banks and programmes ask for an NTN, and sorting tax early prevents painful penalties later.",
    pakistan: "Sales tax on services is collected by provincial authorities (for example PRA in Punjab and SRB in Sindh), separately from FBR.",
    output: "A private self-check. Don't enter your tax number here.",
    effort: "1–3 hours",
    evidence: "self_check",
    prompt: "What applies to you, and what's still unclear? (private, no tax IDs)",
    neverPublic: true,
    naAllowed: true,
    naHint: "Not needed yet",
    links: [
      { label: "FBR Iris", href: "https://iris.fbr.gov.pk", official: true },
      { label: "Federal Board of Revenue", href: "https://www.fbr.gov.pk", official: true },
    ],
  },
  {
    id: "3.4",
    stage: "basics",
    title: "Separate business money",
    short: "Keep business and personal money apart.",
    what: [
      "Use a separate bank account, or at least a separate wallet, for business money.",
      "Check what each bank needs to open a business or sole-proprietor account.",
    ],
    why: "Mixed money makes it impossible to know if the business works, and it causes problems with tax and investors.",
    pakistan: "Requirements differ by bank and by structure; sole proprietors can often open an account with an NTN and a letterhead. Ask two or three banks.",
    output: "A private self-check. Don't upload bank documents.",
    effort: "1–2 days",
    evidence: "self_check",
    prompt: "Private notes (never published, no account details).",
    neverPublic: true,
    naAllowed: true,
    naHint: "Not needed yet",
  },
  {
    id: "3.5",
    stage: "basics",
    title: "Check sector-specific registrations",
    short: "PSEB, trademarks and any licences your sector needs.",
    what: [
      "If you export IT or IT-enabled services, read about PSEB registration.",
      "Search IPO Pakistan to see whether your name is already trademarked.",
      "Check whether your sector (food, health, finance, education, transport) needs a specific licence.",
    ],
    why: "Some registrations unlock tax benefits; missing a licence can shut you down.",
    pakistan: "Fintech, health and food businesses usually have the heaviest requirements. Check with the relevant regulator early.",
    output: "A private note on what applies to you.",
    effort: "1–3 hours",
    evidence: "self_check",
    prompt: "Which registrations apply to you? (private)",
    neverPublic: true,
    naAllowed: true,
    naHint: "Not applicable to my sector",
    links: [
      { label: "PSEB", href: "https://www.pseb.org.pk", official: true },
      { label: "IPO Pakistan", href: "https://ipo.gov.pk", official: true },
    ],
  },

  // ─── Stage 4: Launch & grow ────────────────────────────────────────────────
  {
    id: "4.1",
    stage: "grow",
    title: "Work out pricing and unit economics",
    short: "Price minus the cost to deliver one unit.",
    what: [
      "Set a price, then subtract the direct cost of delivering one unit (one order, one user per month, one booking).",
      "Write down your assumptions so you can check them later.",
      "Non-profit or social projects can do the same exercise for cost sustainability.",
    ],
    why: "If each sale loses money, more sales make things worse.",
    pakistan: "Account for payment fees, delivery costs, cash-on-delivery returns and the rupee's effect on any imported tools or servers.",
    output: "A private calculation, with an optional public summary.",
    effort: "2–3 hours",
    evidence: "summary",
    prompt: "Price, direct cost per unit, and your key assumptions.",
    neverPublic: false,
    naAllowed: false,
  },
  {
    id: "4.2",
    stage: "grow",
    title: "Track money in and out",
    short: "A weekly look at revenue, expenses and runway.",
    what: [
      "Every week, note money in, money out and how many months you can keep going.",
      "A simple spreadsheet is enough. It stays with you.",
    ],
    why: "Running out of cash by surprise is avoidable.",
    pakistan: "Track PKR and any USD costs separately; exchange rate swings can change your runway quickly.",
    output: "A private self-check. Don't upload financial files.",
    effort: "15 minutes a week",
    evidence: "self_check",
    prompt: "Private notes (never published).",
    neverPublic: true,
    naAllowed: false,
  },
  {
    id: "4.3",
    stage: "grow",
    title: "Find a repeatable channel",
    short: "Test 1–2 ways to reach customers and measure 30 days.",
    what: [
      "Pick one or two channels: university societies, Instagram, LinkedIn, partnerships, direct sales, referrals.",
      "Run them for 30 days and record what happened.",
      "Don't spam groups or buy contact lists.",
    ],
    why: "Growth comes from a channel you can repeat, not from one lucky post.",
    pakistan: "Word of mouth and trusted intermediaries often beat paid ads early on. Track where each user came from.",
    output: "A channel summary and your 30-day numbers.",
    effort: "30 days",
    evidence: "summary",
    prompt: "Which channels did you test, and what happened in 30 days?",
    neverPublic: false,
    naAllowed: false,
  },
  {
    id: "4.4",
    stage: "grow",
    title: "Write a one-page summary or deck",
    short: "Problem, solution, traction, market, team and ask.",
    what: [
      "Cover the problem, solution, traction, market, team and what you're asking for.",
      "Keep it to one page or 8–10 slides.",
    ],
    why: "You'll need this for incubators, competitions, grants and investors. Writing it also shows you where the gaps are.",
    pakistan: "Local programmes often ask for a short summary first. Have a version that reads well on a phone.",
    output: "A link to your summary or deck.",
    effort: "1–2 days",
    evidence: "link",
    prompt: "Link to your summary or deck, plus anything reviewers should know.",
    neverPublic: false,
    naAllowed: false,
  },
  {
    id: "4.5",
    stage: "grow",
    title: "Apply for local support",
    short: "Incubators, accelerators, grants and competitions.",
    what: [
      "Look at National Incubation Centers, Ignite programmes, SMEDA support, university incubators and grants.",
      "Check eligibility and deadlines carefully; they change every cycle.",
      "Apply to the ones that fit your stage.",
    ],
    why: "The right programme can give you mentors, space, credibility and sometimes funding.",
    pakistan: "Many university incubators accept founders from outside the university. Ask your local one.",
    output: "Where you applied and the status.",
    effort: "Varies",
    evidence: "summary",
    prompt: "Which programmes did you apply to, and where do things stand?",
    neverPublic: false,
    naAllowed: true,
    naHint: "Not looking for support right now",
    links: [
      { label: "Ignite", href: "https://ignite.org.pk", official: true },
      { label: "SMEDA", href: "https://smeda.org", official: true },
    ],
  },
];

export const TASK_IDS = TASKS.map((t) => t.id);
export const NEVER_PUBLIC = new Set(TASKS.filter((t) => t.neverPublic).map((t) => t.id));

export function getTask(id: string): JourneyTask | undefined {
  return TASKS.find((t) => t.id === id);
}

export function getStage(slug: string): JourneyStage | undefined {
  return STAGES.find((s) => s.slug === slug);
}

export function tasksForStage(slug: StageSlug): JourneyTask[] {
  return TASKS.filter((t) => t.stage === slug);
}

export function stageOfTask(id: string): JourneyStage | undefined {
  const task = getTask(id);
  return task ? getStage(task.stage) : undefined;
}

export const DECLARED_STAGES = ["Idea", "Building MVP", "Early Users", "Generating Revenue"] as const;
export type DeclaredStage = (typeof DECLARED_STAGES)[number];

export const HELP_TAGS = [
  { id: "co-founder", label: "Co-founder" },
  { id: "feedback", label: "Feedback" },
  { id: "beta-testers", label: "Beta testers" },
  { id: "mentor", label: "Mentor" },
  { id: "first-customers", label: "First customers" },
] as const;
export type HelpTagId = (typeof HELP_TAGS)[number]["id"];

/** Map legacy directory stages to the new vocabulary without guessing. */
export function mapLegacyStage(stage: string | undefined): DeclaredStage | null {
  if (!stage) return null;
  if ((DECLARED_STAGES as readonly string[]).includes(stage)) return stage as DeclaredStage;
  if (stage === "Idea") return "Idea";
  if (stage === "MVP") return "Building MVP";
  // Growth / Scaling are ambiguous: keep the legacy label until the founder confirms.
  return null;
}
