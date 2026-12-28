// Public snapshot, 28 December 2026. Verify contributions against the portfolio
// and implementation details against the linked project README before editing.
const portfolio = "https://antoniopavic.dev/";
const github = "https://github.com/pavich5/";

export type Project = {
  readonly id: string;
  readonly name: string;
  readonly kind: "work" | "personal";
  readonly company?: string;
  readonly summary: string;
  readonly technologies: readonly string[];
  readonly topics: readonly string[];
  readonly source: string;
};

export const projects: readonly Project[] = [
  {
    id: "globetrotter",
    name: "Globetrotter",
    kind: "personal",
    summary:
      "Antonio built a travel booking flow with Clerk sign-in, Stripe checkout and email confirmation. The server verifies prices and payment ownership. Tests cover tampering and webhook signatures. Trips are sample data.",
    technologies: [
      "React",
      "TypeScript",
      "Next.js",
      "Stripe",
      "Clerk",
      "MongoDB",
    ],
    topics: [
      "Travel",
      "Booking",
      "Payments",
      "Webhooks",
      "Authentication",
      "Testing",
      "Security",
      "AI",
      "API",
      "Integration",
    ],
    source: github + "Travel-Agency",
  },
  {
    id: "cockpit",
    name: "Cockpit",
    kind: "work",
    company: "Ludotech",
    summary:
      "Antonio built GPT Playbooks to track sales call topics and used Rust and HTML for video and transcripts. He helped move the UI from HTMX to React and added live updates with ElectricSQL.",
    technologies: ["Rust", "React", "HTML", "HTMX", "ElectricSQL", "GPT"],
    topics: ["AI", "Transcripts", "Real-time", "Video", "Migration"],
    source: portfolio,
  },
  {
    id: "pabau",
    name: "Pabau reporting",
    kind: "work",
    company: "Pabau",
    summary:
      "Antonio cut a PostgreSQL query from 60 to 3 seconds across five million rows by adding indexes and simplifying joins. He built spreadsheet exports with S3 downloads and maintained unit and Playwright tests.",
    technologies: ["PostgreSQL", "Playwright", "Amazon S3", "Excel", "CSV"],
    topics: [
      "Reporting",
      "Performance",
      "SQL",
      "Databases",
      "Testing",
      "Exports",
      "Healthcare",
    ],
    source: portfolio,
  },
  {
    id: "ap-motorworks",
    name: "AP Motorworks",
    kind: "personal",
    summary:
      "Antonio built an independent Porsche configurator with 36 exterior views. Pricing and configuration logic run separately from React. Tests cover invalid data, browser storage recovery and shareable links.",
    technologies: ["React", "TypeScript", "Vite", "Motion", "React Router"],
    topics: [
      "Frontend",
      "Animation",
      "Testing",
      "Validation",
      "Browser storage",
      "Porsche",
      "Configurator",
    ],
    source: github + "AP-motorworks",
  },
  {
    id: "quarzo-life",
    name: "Quarzo Life",
    kind: "work",
    company: "Ludotech",
    summary:
      "Antonio built claim and beneficiary workflows for French life insurance, including broker authorization and eligibility checks. He worked on recurring and one-time payments and protected bank data with Vault-managed keys.",
    technologies: ["Vault", "AES-256-GCM", "HMAC-SHA-256"],
    topics: [
      "Insurance",
      "Payments",
      "Security",
      "Authorization",
      "Encryption",
      "Claims",
    ],
    source: portfolio,
  },
  {
    id: "createshorts",
    name: "CreateShorts",
    kind: "personal",
    summary:
      "Antonio built a React editor and Python pipeline that uses AI to find highlights in long recordings. Edits are saved locally. Tests cover reopening edits, clip categories and overlay timing.",
    technologies: ["React", "Python", "Docker"],
    topics: ["AI", "Video", "Testing", "Pipeline", "Frontend"],
    source: github + "CreateShorts",
  },
  {
    id: "smart-termin",
    name: "Smart Termin",
    kind: "personal",
    summary:
      "Antonio built the salon booking interface and designed the database. Teams can manage appointments, client records and staff schedules. The repository includes an ASP.NET Core API.",
    technologies: ["React", "TypeScript", "Vite", "MySQL", "ASP.NET Core"],
    topics: [
      "Booking",
      "Scheduling",
      "Databases",
      "SQL",
      "SaaS",
      "API",
      "Frontend",
    ],
    source: github + "Smart-Termin",
  },
  {
    id: "moj-prevoz",
    name: "Moj Prevoz",
    kind: "personal",
    summary:
      "Antonio built the frontend and database for a ride-sharing app and helped deploy the C# backend on Azure. Riders could message drivers and share their location. The team later removed the app from both mobile stores.",
    technologies: [
      "React Native",
      "TypeScript",
      "Expo",
      "ASP.NET Core",
      "C#",
      "Azure",
      "MySQL",
    ],
    topics: [
      "Mobile",
      "iOS",
      "Android",
      "Databases",
      "SQL",
      "Deployment",
      "Ride-sharing",
      "Messaging",
    ],
    source: github + "Moj-Prevoz",
  },
];

export const profile = {
  id: "profile",
  name: "Antonio Pavic",
  summary:
    "Antonio is a full-stack software engineer in Skopje, North Macedonia. He started coding in 2018, studied computer technology and automation at Nikola Karev in Strumica and attended a software engineering bootcamp at Seavus in 2022–2023. He speaks Macedonian natively and English fluently.",
  source: portfolio,
} as const;

export type Position = {
  readonly id: string;
  readonly company: string;
  readonly role: string;
  readonly period: string;
  readonly summary: string;
  readonly technologies: readonly string[];
  readonly source: string;
};

export const experience: readonly Position[] = [
  {
    id: "ludotech",
    company: "Ludotech",
    role: "Software Engineer",
    period: "Jan 2025 – Present",
    summary:
      "Antonio works with React, TypeScript and Rust on insurance software and AI applications. His work includes claims and payments for Quarzo Life and topic tracking for Cockpit.",
    technologies: ["React", "TypeScript", "Rust", "Next.js", "ElectricSQL"],
    source: portfolio,
  },
  {
    id: "pabau-engineer",
    company: "Pabau",
    role: "Software Engineer (full-time)",
    period: "Mar 2023 – Jan 2025",
    summary:
      "Antonio optimized PostgreSQL queries for clinic reports, added Excel and CSV exports through Amazon S3 and maintained unit and end-to-end tests.",
    technologies: [
      "Next.js",
      "NestJS",
      "PostgreSQL",
      "Playwright",
      "Amazon S3",
    ],
    source: portfolio,
  },
  {
    id: "pabau-intern",
    company: "Pabau",
    role: "Software Engineering Intern",
    period: "Jan 2023 – Mar 2023",
    summary:
      "Antonio started his engineering career as an intern and moved into a full-time software engineering role in March 2023.",
    technologies: [],
    source: portfolio,
  },
];

// Listed skills are distinct from technologies found in individual repositories.
export const skills: readonly string[] = [
  "React",
  "Next.js",
  "TypeScript",
  "React Native",
  "JavaScript",
  "HTML",
  "CSS",
  "Tailwind",
  "Bootstrap",
  "Rust",
  "Node.js",
  "NestJS",
  "Express",
  "Deno",
  "GraphQL",
  "Postman",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Docker",
  "Git",
  "CI/CD",
  "Deployment",
  "Playwright",
  "Unit testing",
];
