/* Evidence-backed skills and public projects used by the skills explorer. */
const SKILL_PROJECTS = {
  opencode: {
    title: "OpenCode Efficient Agent",
    href: "#/work/opencode-efficient-agent",
    description:
      "A TypeScript OpenCode plugin that profiles tasks and routes to eligible free models.",
  },
  crowdpass: {
    title: "CrowdPass API",
    href: "#/work/crowdpass-api",
    description:
      "A TypeScript REST API with JWT auth, PostgreSQL, Neon, and Zod validation.",
  },
  consoleLog: {
    title: "Remove Console Log",
    href: "#/work/remove-console-log",
    description:
      "A syntax-aware JavaScript and TypeScript VS Code extension with 70K+ installs.",
  },
  devXcg: {
    title: "dev-xcg",
    href: "#/work/dev-xcg",
    description:
      "A zero-dependency Node.js CLI that scaffolds typed Express modules.",
  },
  portfolio: {
    title: "This portfolio",
    href: "https://github.com/dev-himel-0o0/portfolio-v0",
    description:
      "The responsive site you’re viewing, built with plain HTML, CSS, and JavaScript.",
  },
  modernPortfolio: {
    title: "h.dev-portfolio-v0",
    href: "https://github.com/dev-himel-0o0/h.dev-portfolio-v0",
    description:
      "A Next.js portfolio built with React 19, Tailwind CSS, GSAP, and Lenis.",
  },
  firstBug: {
    title: "Fix Your First Bug",
    href: "https://github.com/dev-himel-0o0/fix-your-first-bug",
    description:
      "A small Next.js and TypeScript project for practicing a first open-source fix.",
  },
  tsPatterns: {
    title: "ts-architecture-patterns",
    href: "https://github.com/dev-himel-0o0/ts-architecture-patterns",
    description:
      "A TypeScript library for explicit Result and async-state patterns, with tests and CI.",
  },
  scalableBackend: {
    title: "Scalable Backend Architecture",
    href: "https://github.com/dev-himel-0o0/scalable-backend-architecture---clean-code",
    description: "An Express 5 and TypeScript REST API backed by PostgreSQL.",
  },
  neovim: {
    title: "Neovim dotfiles",
    href: "https://github.com/dev-himel-0o0/neovim-dotfiles",
    description:
      "A Lua-based Neovim setup for TypeScript and JavaScript development.",
  },
};

const SKILL_GROUPS = [
  {
    title: "Languages",
    skills: [
      {
        id: "typescript",
        name: "TypeScript",
        icon: "typescript",
        projects: ["opencode", "crowdpass", "devXcg", "tsPatterns", "firstBug"],
      },
      {
        id: "javascript",
        name: "JavaScript",
        icon: "javascript",
        projects: ["consoleLog", "portfolio"],
      },
      {
        id: "lua",
        name: "Lua",
        icon: "lua",
        projects: ["neovim"],
      },
      {
        id: "html",
        name: "HTML5",
        icon: "html5",
        projects: ["portfolio"],
      },
      {
        id: "css",
        name: "CSS3",
        icon: "css",
        projects: ["portfolio"],
      },
    ],
  },
  {
    title: "Frontend & UI",
    skills: [
      {
        id: "react",
        name: "React",
        icon: "react",
        projects: ["modernPortfolio"],
      },
      {
        id: "nextjs",
        name: "Next.js",
        icon: "nextdotjs",
        projects: ["modernPortfolio", "firstBug"],
      },
      {
        id: "tailwind",
        name: "Tailwind CSS",
        icon: "tailwindcss",
        projects: ["modernPortfolio"],
      },
      {
        id: "gsap",
        name: "GSAP",
        icon: "gsap",
        projects: ["modernPortfolio"],
      },
    ],
  },
  {
    title: "Backend & data",
    skills: [
      {
        id: "nodejs",
        name: "Node.js",
        icon: "nodedotjs",
        projects: ["opencode", "crowdpass", "devXcg"],
      },
      {
        id: "express",
        name: "Express 5",
        icon: "express",
        projects: ["crowdpass", "devXcg", "scalableBackend"],
      },
      {
        id: "jwt",
        name: "JWT",
        icon: "jsonwebtokens",
        projects: ["crowdpass"],
      },
      {
        id: "postgresql",
        name: "PostgreSQL",
        icon: "postgresql",
        projects: ["crowdpass", "scalableBackend"],
      },
      {
        id: "neon",
        name: "Neon",
        icon: "neon",
        projects: ["crowdpass"],
      },
      {
        id: "zod",
        name: "Zod",
        icon: "zod",
        projects: ["crowdpass"],
      },
    ],
  },
  {
    title: "Developer tools",
    skills: [
      {
        id: "git",
        name: "Git",
        icon: "git",
        projects: ["tsPatterns", "firstBug"],
      },
      {
        id: "github",
        name: "GitHub",
        icon: "github",
        projects: ["tsPatterns", "firstBug"],
      },
      {
        id: "npm",
        name: "npm",
        icon: "npm",
        projects: ["opencode", "devXcg"],
      },
      {
        id: "babel-parser",
        name: "Babel Parser",
        icon: "babel",
        projects: ["consoleLog"],
      },
      {
        id: "github-actions",
        name: "GitHub Actions",
        icon: "githubactions",
        projects: ["tsPatterns"],
      },
      {
        id: "vitest",
        name: "Vitest",
        icon: "vitest",
        projects: ["tsPatterns"],
      },
      {
        id: "playwright",
        name: "Playwright",
        icon: "playwright",
        projects: ["firstBug"],
      },
    ],
  },
  {
    title: "AI engineering",
    skills: [
      {
        id: "opencode",
        name: "OpenCode",
        icon: "opencode",
        projects: ["opencode"],
      },
    ],
  },
];
