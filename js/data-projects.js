/* Editable content — PROJECTS: cards on the home page plus #/work/<slug> detail views. */
const PROJECTS = [
  {
    slug: "opencode-efficient-agent",
    title: "OpenCode Efficient Agent",
    category: "AI Developer Tool",
    summary:
      "An OpenCode plugin that profiles each prompt and routes it only to models with verified-zero pricing — or stops.",
    cover: "assets/projects/opencode-efficient-agent.webp",
    coverAlt:
      "Illustrative routing diagram: a prompt passes a strict $0 filter and capability match before reaching a routed free model.",
    stack: ["TypeScript", "Node.js", "OpenCode", "npm"],
    liveLabel: "View on npm",
    liveUrl: "https://www.npmjs.com/package/opencode-efficient-agent",
    repoUrl: "https://github.com/dev-himel-0o0/opencode-efficient-agent",
    overview: [
      "OpenCode Efficient Agent adds a primary agent called Efficient to OpenCode. It reads each prompt and any attached images, profiles the task, filters the live opencode catalog down to models with verified-zero pricing, and matches the capabilities the task requires.",
      "The selected model is cached for the request and reflected in the composer, so the routing decision stays consistent from the first token to the last. Build, Plan, and the default agent are left untouched — routing only runs when Efficient is active.",
    ],
    challenges: [
      {
        title: "Defining “free” strictly",
        text: "A model qualifies only when input, output, cache-read, and cache-write costs are all explicitly zero. A missing price field is not treated as free — the model is simply ineligible.",
      },
      {
        title: "Routing without hijacking the workflow",
        text: "Routing had to run only when Efficient is the active agent and stay consistent for the whole request. The choice is cached per request rather than recalculated turn by turn, so the model does not drift mid-task.",
      },
      {
        title: "Failing honestly",
        text: "When no eligible free model supports the capabilities a prompt needs — for example vision — the plugin stops with a clear error. It does not silently fall back to a paid model.",
      },
    ],
    improvements: [
      "Broaden provider support while keeping the same strict zero-cost verification across every pricing tier.",
      "Add configurable routing preferences and per-project policies, such as preferring a reasoning model for certain tasks.",
      "Expand catalog-edge and capability test coverage, including partial pricing and provider quirks.",
    ],
  },
  {
    slug: "crowdpass-api",
    title: "CrowdPass API",
    category: "Backend · Ticketing",
    summary:
      "A REST API for community events and seat-based booking — with JWT auth, seat inventory, and consistent errors.",
    cover: "assets/projects/crowdpass-api.webp",
    coverAlt:
      "Illustrative ticketing API panel: a seat grid for a community event next to a 201 Created booking response.",
    stack: ["TypeScript", "Express 5", "PostgreSQL", "Neon"],
    liveLabel: "Live API",
    liveUrl: "https://eventhive-api-indol.vercel.app/",
    repoUrl: "https://github.com/dev-himel-0o0/eventhive-api",
    overview: [
      "CrowdPass API — the backend behind the EventHive project — is a REST service for community events and seat-based ticket booking. It ships with JWT authentication for attendees and organizers, event CRUD, bookings, seat inventory, and cancellation flows across ten endpoints.",
      "Validation is handled with Zod, errors pass through one centralized AppError shape, and data access uses parameterized SQL over a raw pg Pool — no ORM. The service is deployed on Vercel with a Neon PostgreSQL database.",
    ],
    challenges: [
      {
        title: "Keeping seat counts honest",
        text: "A booking decrements available seats and a cancellation restores them. Shrinking an event’s total seats has to respect tickets already sold, so the total is recalculated against confirmed bookings instead of being overwritten blindly.",
      },
      {
        title: "Business rules at the boundary",
        text: "Organizers cannot book their own events, past events cannot be booked or cancelled, and an event with confirmed bookings cannot be deleted. Those checks sit next to the data rules rather than being left to the client.",
      },
      {
        title: "Consistent, safe API errors",
        text: "Validation, authentication, ownership, conflicts, and PostgreSQL constraint failures all map to one predictable error shape — without leaking stack traces or SQL details to callers.",
      },
    ],
    improvements: [
      "Use transactions and row locking around seat decrements so concurrent booking attempts cannot oversell an event.",
      "Add automated integration tests and CI covering all ten endpoints, including auth, ownership, and inventory edge cases.",
      "Publish an OpenAPI spec and a small frontend demo so the API is easier to explore.",
    ],
  },
  {
    slug: "remove-console-log",
    title: "Remove Console Log",
    category: "VS Code Extension",
    proof: "70K+ installs",
    summary:
      "Removes every console.log from JS, TS, JSX and TSX files in one undoable, syntax-aware command.",
    cover: "assets/projects/remove-console-log.webp",
    coverAlt:
      "Before-and-after code editor illustration showing two console.log calls removed in one undoable edit.",
    stack: ["JavaScript", "Babel Parser", "VS Code API", "Mocha"],
    liveLabel: "VS Code Marketplace",
    liveUrl:
      "https://marketplace.visualstudio.com/items?itemName=c0der-himel.remove-console-log",
    repoUrl: "https://github.com/dev-himel-0o0/remove-console-log",
    overview: [
      "Remove Console Log is a VS Code extension that removes every console.log call from the active JavaScript, TypeScript, JSX, or TSX file with one command. It parses the file with Babel instead of pattern-matching text, applies all edits as a single undoable WorkspaceEdit, and reports how many calls were removed.",
      "It has crossed 70,000 installs on the VS Code Marketplace and supports VS Code 1.79 and newer.",
    ],
    challenges: [
      {
        title: "Regex breaks real code",
        text: "Finding console.log is easy; deleting it without leaving stray parentheses, breaking nested or multiline calls, or changing control flow is not. The extension parses each file into an AST so it can reason about where the call actually sits.",
      },
      {
        title: "Context-aware removal",
        text: "Standalone calls are removed entirely, a direct control-statement body becomes a block, and calls in expression position are replaced with undefined. Strings, comments, JSX text, and regex literals are left untouched.",
      },
      {
        title: "Compatibility on an older extension host",
        text: "Supporting VS Code 1.79 meant pinning Babel parser 7.x and keeping a conservative fallback for files that cannot be parsed.",
      },
    ],
    improvements: [
      "Add opt-in removal for console.warn, console.error, console.info, and console.debug under the same safety rules.",
      "Offer a workspace-wide batch command with a preview of changes before applying them.",
      "Grow regression tests for tricky syntax such as optional chaining, bracket notation, and calls inside arrow-function bodies.",
    ],
  },
  {
    slug: "dev-xcg",
    title: "dev-xcg",
    category: "Developer CLI",
    summary:
      "A zero-dependency CLI that scaffolds a typed, convention-based Express CRUD module in one command.",
    cover: "assets/projects/dev-xcg.webp",
    coverAlt:
      "Terminal illustration of npx dev-xcg blog-post generating five typed module files, with none overwritten.",
    stack: ["TypeScript", "Node.js", "npm"],
    liveLabel: "View on npm",
    liveUrl: "https://www.npmjs.com/package/dev-xcg",
    repoUrl: "https://github.com/dev-himel-0o0/dev-xcg",
    overview: [
      "dev-xcg is a zero-runtime-dependency CLI that scaffolds a convention-based, typed Express CRUD module. One command — npx dev-xcg blog-post — creates five files under src/modules/blog-post/: an interface, controller, service, repository, and route.",
      "Names are validated as lowercase kebab-case, writes are preflighted and exclusive, and a failed run cleans up only what it created. It targets Node 20 and newer.",
    ],
    challenges: [
      {
        title: "Safe generation",
        text: "The CLI validates the resource name, blocks path traversal, checks the target directory up front, and refuses to overwrite anything that already exists.",
      },
      {
        title: "Clean failure and no overwrite",
        text: "Files are written with the exclusive wx flag. If a run fails partway through, dev-xcg removes only the files and directories it created, leaving existing work untouched.",
      },
      {
        title: "Staying lightweight",
        text: "It runs with zero runtime dependencies and zero configuration so npx can invoke it instantly on Node 20 and newer.",
      },
    ],
    improvements: [
      "Support custom templates and a project-level config file.",
      "Add an optional helper to register generated routes in the app’s router.",
      "Expand tests and worked examples in the docs for more project layouts.",
    ],
  },
];
