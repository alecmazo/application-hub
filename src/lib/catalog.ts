/**
 * Curated catalog for known apps under alecmazo.
 * Live GitHub metadata (description, updated_at, language, commits) overlays this.
 * Launch URLs always point at the live deploy so you get the latest shipped code.
 */

export type AppCategory =
  | "live"
  | "suite"
  | "backend"
  | "local"
  | "archive";

export type AppStatus = "live" | "api" | "local" | "scaffold" | "archive";

export type CatalogEntry = {
  /** Unique id — usually the GitHub repo name */
  id: string;
  repo: string;
  title: string;
  tagline: string;
  category: AppCategory;
  status: AppStatus;
  /** Primary one-click launch URL when available */
  launchUrl?: string;
  /** Secondary deep links (sub-apps inside a monorepo) */
  surfaces?: { label: string; url: string }[];
  /** Force-include even if private / missing from public API */
  alwaysShow?: boolean;
  /** Hide empty / non-product repos by default */
  hidden?: boolean;
  /** Keep the curated tagline even when the GitHub repo has its own description */
  preferTagline?: boolean;
  languageHint?: string;
  tags?: string[];
};

export const GITHUB_USER = "alecmazo";

export const CATALOG: CatalogEntry[] = [
  {
    id: "sliwinska",
    repo: "sliwinska",
    title: "Edyta Śliwińska",
    tagline:
      "Edyta Śliwińska digital home — Bay Area DWTS pro marketing site, wedding first-dance storefront, corporate packages, and Sliw desk.",
    category: "live",
    status: "live",
    launchUrl: "https://edytasliwinska.com",
    surfaces: [
      {
        label: "Marketing site",
        url: "https://edytasliwinska.com",
      },
      {
        label: "Vercel preview",
        url: "https://sliwinska.vercel.app",
      },
      {
        label: "Weddings booking",
        url: "https://weddings.edytasliwinska.com",
      },
      {
        label: "Corporate packages",
        url: "https://corporate.edytasliwinska.com",
      },
      {
        label: "Sliw desk",
        url: "https://sliw.edytasliwinska.com",
      },
      {
        label: "GitHub repo",
        url: "https://github.com/alecmazo/sliwinska",
      },
    ],
    languageHint: "Python",
    tags: [
      "edytasliwinska",
      "dance",
      "weddings",
      "DWTS",
      "marketing",
      "Vercel",
      "Railway",
    ],
  },
  {
    id: "stem-spark",
    repo: "stem-spark",
    title: "Stem Spark",
    tagline:
      "Family STEM tutor for Leia & Michael — math-first mastery paths with gymnastics and soccer themes, interactive lessons, and progress tracking.",
    category: "live",
    status: "live",
    launchUrl: "https://alecmazo.github.io/stem-spark/",
    surfaces: [
      {
        label: "Live site",
        url: "https://alecmazo.github.io/stem-spark/",
      },
      {
        label: "GitHub repo",
        url: "https://github.com/alecmazo/stem-spark",
      },
    ],
    languageHint: "TypeScript",
    tags: ["education", "STEM", "kids", "math", "GitHub Pages", "React"],
  },
  {
    id: "midterms-2026",
    repo: "application-hub",
    title: "Midterms 2026 Dashboard",
    tagline:
      "Election-night dashboard for 11 states: early in-person and mail ballots vs registered voters, 2026 vs 2022 charts, poll-close timeline (PT), and race calls.",
    category: "live",
    status: "live",
    launchUrl: "https://alecmazo.github.io/application-hub/midterms-2026/",
    alwaysShow: true,
    preferTagline: true,
    surfaces: [
      { label: "Live dashboard", url: "https://alecmazo.github.io/application-hub/midterms-2026/" },
      { label: "Data (JSON)", url: "https://github.com/alecmazo/application-hub/blob/main/public/midterms-2026/data.json" },
    ],
    languageHint: "HTML",
    tags: ["elections", "midterms", "2026", "GitHub Pages"],
  },
  {
    id: "family-tree",
    repo: "application-hub",
    title: "Mazo Family History",
    tagline:
      "Family history of the Mazo, Povolotsky, Golubov, Nisenbaum, Katsnelson and Savelev lines, with an interactive tree, timeline, places, DNA summary, and sources.",
    category: "live",
    status: "live",
    launchUrl: "https://alecmazo.github.io/application-hub/family-tree/",
    alwaysShow: true,
    preferTagline: true,
    surfaces: [
      { label: "Live site", url: "https://alecmazo.github.io/application-hub/family-tree/" },
      { label: "Data (JSON)", url: "https://github.com/alecmazo/application-hub/blob/main/public/family-tree/data.json" },
    ],
    languageHint: "HTML",
    tags: ["family history", "genealogy", "Mazo", "GitHub Pages"],
  },
  {
    id: "home",
    repo: "application-hub",
    title: "San Rafael Home",
    tagline:
      "House dashboard for the San Rafael home: Flume water, PG&E electric and gas, Nest climate, Govee lights, and open maintenance issues.",
    category: "live",
    status: "live",
    launchUrl: "https://alecmazo.github.io/application-hub/home/",
    alwaysShow: true,
    preferTagline: true,
    surfaces: [
      { label: "Live dashboard", url: "https://alecmazo.github.io/application-hub/home/" },
      { label: "Data (JSON)", url: "https://github.com/alecmazo/application-hub/blob/main/public/home/data.json" },
    ],
    languageHint: "HTML",
    tags: ["home", "San Rafael", "Flume", "PG&E", "Nest", "Govee", "GitHub Pages"],
  },
  {
    id: "workouts",
    repo: "application-hub",
    title: "Muscle Map",
    tagline:
      "Gym companion: fuzzy exercise search, front/back muscle map, workout logger, weekly coverage gaps, and equipment-aware alternatives. Works offline on a phone.",
    category: "live",
    status: "live",
    launchUrl: "https://alecmazo.github.io/application-hub/workouts/",
    alwaysShow: true,
    preferTagline: true,
    surfaces: [
      { label: "Live app", url: "https://alecmazo.github.io/application-hub/workouts/" },
      { label: "Exercise data (JSON)", url: "https://github.com/alecmazo/application-hub/blob/main/public/workouts/exercises.json" },
    ],
    languageHint: "HTML",
    tags: ["workouts", "gym", "muscles", "training", "GitHub Pages"],
  },
  {
    id: "novato-home-build",
    repo: "application-hub",
    title: "Novato Home Build",
    tagline:
      "Project manager for the custom Mediterranean home in Novato: land, plans, 3D, permits, bids, schedule",
    category: "live",
    status: "live",
    launchUrl: "https://novato-home-build.vercel.app",
    alwaysShow: true,
    preferTagline: true,
    surfaces: [
      { label: "Live app", url: "https://novato-home-build.vercel.app" },
    ],
    languageHint: "TypeScript",
    tags: ["Novato", "home build", "construction", "project management", "Vercel"],
  },
  {
    id: "turf-pad-builder",
    repo: "turf-pad-builder",
    title: "Turf Pad Builder",
    tagline:
      "Interactive hillside turf pad and Fern tennis / multi-sport court planner with cut-fill, drainage, and BOM.",
    category: "live",
    status: "live",
    launchUrl: "https://alecmazo.github.io/turf-pad-builder/",
    languageHint: "TypeScript",
    tags: ["GitHub Pages", "construction", "React"],
  },
  {
    id: "soccer-rankings",
    repo: "application-hub",
    title: "Soccer Rankings",
    tagline:
      "Browse U12–U16 boys by US or state. Default layout is Matchday Cards. CA Tables show official MLS NEXT Homegrown/Academy and ECNL/ECNL-RL California conference standings. Marin FC 2013/14 ECNL is highlighted only (not Blue 2014/15). Unofficial composite among seeded teams.",
    category: "live",
    status: "live",
    launchUrl: "https://alecmazo.github.io/application-hub/soccer-rankings",
    alwaysShow: true,
    preferTagline: true,
    surfaces: [
      {
        label: "Live rankings",
        url: "https://alecmazo.github.io/application-hub/soccer-rankings",
      },
      {
        label: "Hub home",
        url: "https://alecmazo.github.io/application-hub/",
      },
    ],
    languageHint: "TypeScript",
    tags: [
      "soccer",
      "rankings",
      "youth",
      "MLS NEXT",
      "ECNL",
      "GotSport",
      "GitHub Pages",
    ],
  },
  {
    id: "MarinFC-reports",
    repo: "application-hub",
    title: "MarinFC-reports",
    tagline:
      "Marin FC coaching reports for B2013-14 Blue. The dashboard lists every report; each report is its own page, so a single link can go to the coach.",
    category: "live",
    status: "live",
    launchUrl: "https://alecmazo.github.io/application-hub/MarinFC-reports/",
    alwaysShow: true,
    preferTagline: true,
    surfaces: [
      {
        label: "Report dashboard",
        url: "https://alecmazo.github.io/application-hub/MarinFC-reports/",
      },
    ],
    languageHint: "HTML",
    tags: ["soccer", "Marin FC", "reports", "GitHub Pages"],
  },
  {
    id: "soccer-capture",
    repo: "soccer-capture",
    title: "Soccer Capture",
    tagline:
      "DGA Sports field kit: two phones film left/right halves, a third monitors both and syncs record start. Clips hand off to Soccer Analyzer (split_half L/R → raw/).",
    category: "live",
    status: "live",
    launchUrl: "https://alecmazo.github.io/soccer-capture/",
    surfaces: [
      {
        label: "Live site",
        url: "https://alecmazo.github.io/soccer-capture/",
      },
      {
        label: "GitHub repo",
        url: "https://github.com/alecmazo/soccer-capture",
      },
      {
        label: "Soccer Analyzer (ingest)",
        url: "https://github.com/alecmazo/soccer-analyzer",
      },
    ],
    languageHint: "TypeScript",
    tags: ["DGA", "mobile", "GitHub Pages", "capture", "soccer"],
  },
  {
    id: "Soccer-Activate",
    repo: "Soccer-Activate",
    title: "Soccer Activate",
    tagline:
      "Elite soccer activation for a 13-year-old path — timed drills, check-offs, development tracker, and an X locker for bookmarked instruction videos you tap mid-session.",
    category: "live",
    status: "live",
    launchUrl: "https://alecmazo.github.io/Soccer-Activate/",
    alwaysShow: true,
    surfaces: [
      {
        label: "Live app",
        url: "https://alecmazo.github.io/Soccer-Activate/",
      },
      {
        label: "X video locker",
        url: "https://alecmazo.github.io/Soccer-Activate/videos",
      },
      {
        label: "GitHub repo",
        url: "https://github.com/alecmazo/Soccer-Activate",
      },
    ],
    languageHint: "TypeScript",
    tags: ["soccer", "training", "youth", "X", "React", "GitHub Pages"],
  },
  {
    id: "OncoVigil",
    repo: "OncoVigil",
    title: "OncoVigil",
    tagline:
      "Cancer pipeline tracker with a dedicated SPOP-mutant prostate desk, weekly ClinicalTrials.gov refresh, step-by-step mechanisms, and company/trial contacts.",
    category: "live",
    status: "live",
    launchUrl: "https://alecmazo.github.io/OncoVigil/",
    alwaysShow: true,
    surfaces: [
      {
        label: "Live app",
        url: "https://alecmazo.github.io/OncoVigil/",
      },
      {
        label: "SPOP desk",
        url: "https://alecmazo.github.io/OncoVigil/spop",
      },
      {
        label: "Mechanism lab",
        url: "https://alecmazo.github.io/OncoVigil/lab",
      },
      {
        label: "GitHub repo",
        url: "https://github.com/alecmazo/OncoVigil",
      },
    ],
    languageHint: "TypeScript",
    tags: [
      "oncology",
      "SPOP",
      "mRNA",
      "immunotherapy",
      "prostate",
      "colorectal",
      "GitHub Pages",
      "React",
    ],
  },
  {
    id: "claude-research-analyst",
    repo: "claude-research-analyst",
    title: "DGA Capital Research",
    tagline:
      "Institutional equity research pipeline: SEC EDGAR XBRL → Excel → Grok reasoning → Word / Gamma decks. GP terminal, LP portal, mobile research PWA.",
    category: "suite",
    status: "live",
    launchUrl: "https://portfolio.dgacapital.com",
    surfaces: [
      {
        label: "GP Terminal",
        url: "https://portfolio.dgacapital.com",
      },
      {
        label: "GitHub monorepo",
        url: "https://github.com/alecmazo/claude-research-analyst",
      },
    ],
    languageHint: "Python",
    tags: ["DGA", "research", "Railway", "FastAPI"],
  },
  {
    id: "soccer-analyzer",
    repo: "soccer-analyzer",
    title: "Soccer Analyzer",
    tagline:
      "Single-PC soccer video analysis: multi-cam fusion, DGA_Balls detection, studio / film / teamstats dashboards. Ingests Soccer Capture L/R clips from raw/.",
    category: "local",
    status: "local",
    alwaysShow: true,
    languageHint: "Python",
    tags: ["CV", "YOLO", "private", "FastAPI"],
  },
  {
    id: "dga-backend",
    repo: "dga-backend",
    title: "DGA Capital Backend",
    tagline: "API backend for the DGA Capital widget suite.",
    category: "backend",
    status: "api",
    launchUrl: "https://dga-backend.vercel.app",
    languageHint: "Python",
    tags: ["Vercel", "API"],
  },
  {
    id: "DanceFusion",
    repo: "DanceFusion",
    title: "DanceFusion",
    tagline: "DanceFusion interface (placeholder repo).",
    category: "archive",
    status: "scaffold",
    languageHint: undefined,
    tags: ["interface"],
    hidden: true,
  },
  {
    id: "technical-discussion",
    repo: "technical-discussion",
    title: "Technical Discussion",
    tagline: "Early Jupyter notes and technical discussion material.",
    category: "archive",
    status: "archive",
    languageHint: "Jupyter Notebook",
    tags: ["notes"],
    hidden: true,
  },
];

export const CATEGORY_LABEL: Record<AppCategory, string> = {
  live: "Live apps",
  suite: "Product suite",
  backend: "Services",
  local: "Local / private",
  archive: "Archive",
};

export const STATUS_LABEL: Record<AppStatus, string> = {
  live: "Live",
  api: "API",
  local: "Local only",
  scaffold: "Scaffold",
  archive: "Archive",
};
