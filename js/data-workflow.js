/* Editable content — LOOP: the seven-gate "How I Ship with AI" ledger with pinned receipts. */
const LOOP = [
  {
    id: "frame",
    num: "01",
    label: "Frame",
    title: "Frame the build.",
    pov: "The product goal and hard limits exist before any code does — including who gets to decide.",
    ai: "Works inside the written scope: `PROJECT_CONTEXT.md` says agents implement only explicitly assigned tasks.",
    mine: "I write the goal and hard limits: the right free model for every task, `opencode` only, and never a paid fallback.",
    receipt: {
      label: "opencode-efficient-agent / PROJECT_CONTEXT.md",
      links: [
        {
          label: "PROJECT_CONTEXT.md",
          href: "https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/PROJECT_CONTEXT.md",
        },
      ],
      quote:
        "“The project owner makes architecture and engineering decisions. AI coding agents implement only explicitly assigned tasks.”",
      note: "Product goal: “The right free model for every task, automatically.” Hard limits include: never fall back to a paid model; do not touch Build or Plan; do not invent undocumented APIs.",
    },
    gate: "Written goal, hard limits, and owner-vs-agent rule are one page of truth for the build.",
  },
  {
    id: "context",
    num: "02",
    label: "Context",
    title: "Load the real constraints.",
    pov: "Agents work from the repo’s real commands and written boundaries, not a vague prompt.",
    ai: "Reads `AGENTS.md` first and uses the listed commands: `npm test`, `npm run typecheck`, `npm run build`, `npm pack --dry-run`.",
    mine: "I keep conventions explicit: strict TypeScript flags, no `any`, documented APIs only, and commands I can rerun.",
    receipt: {
      label: "opencode-efficient-agent / AGENTS.md",
      links: [
        {
          label: "AGENTS.md",
          href: "https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/AGENTS.md",
        },
      ],
      points: [
        "`npm run typecheck` — type-check production and tests.",
        "`npm test` — run all tests; one file: `npm test -- test/routing.test.ts`.",
        "`npm pack --dry-run` — check the package contents before publishing.",
      ],
      note: "Also written down: strict TypeScript flags, no `any` anywhere, documented `@opencode/plugin` V2 APIs only, and no inferred capabilities.",
    },
    gate: "Every command the agent needs is written down and rerunnable from the repo.",
  },
  {
    id: "generate",
    num: "03",
    label: "Generate",
    title: "Draft inside the rails.",
    pov: "The zero-cost guarantee lives in the code path, so a missing price cannot slip through.",
    ai: "Drafts `isVerifiedFreeModel()` so one non-zero or missing cost tier excludes the model.",
    mine: "I set the rule before the code: `opencode` provider, enabled chat models only, every reported cost tier explicitly zero; missing pricing is ineligible.",
    receipt: {
      label: "opencode-efficient-agent / src/routing.ts",
      links: [
        {
          label: "routing.ts",
          href: "https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/src/routing.ts",
        },
      ],
      code: 'export function isVerifiedFreeModel(model: RoutableModel): boolean {\n  return (\n    model.providerID === "opencode" &&\n    model.id.length > 0 &&\n    model.enabled &&\n    (model.type === undefined || model.type === "chat") &&\n    model.costs.length > 0 &&\n    model.costs.every(isZeroCost)\n  );\n}',
      note: "Every selected model still has to pass the live free-model and capability checks; `opencode/auto` is a routing seed, not an eligible model.",
    },
    gate: "Only enabled `opencode` chat models with every tier explicitly zero can be selected.",
  },
  {
    id: "test",
    num: "04",
    label: "Test",
    title: "Prove the refusal paths.",
    pov: "A happy path proves the demo; the refusal cases prove the guarantee.",
    ai: "Adds refusal cases for partial pricing, a `0.01` cache tier, paid providers, disabled and non-chat models, and declared variants.",
    mine: "I require tests for what the system refuses; I run `npm test`, `npm run typecheck`, and `npm run build` before calling it done.",
    receipt: {
      label: "opencode-efficient-agent / test/routing.test.ts",
      links: [
        {
          label: "routing.test.ts",
          href: "https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/test/routing.test.ts",
        },
      ],
      code: 'it("preserves incomplete pricing as ineligible instead of assuming it is free", () => {\n  const mapped = toRoutableModel({\n    providerID: "opencode",\n    id: "incomplete-price",\n    enabled: true,\n    cost: [{ input: 0, output: 0 }],\n  });\n\n  expect(isVerifiedFreeModel(mapped)).toBe(false);\n  expect(mapped.supportsTools).toBe(false);\n  expect(mapped.inputModalities).toEqual([]);\n});',
      note: "Verified locally: `npm test` → 3 files, 13 tests passed; `npm run typecheck` and `npm run build` exit clean.",
    },
    gate: "Partial pricing, paid providers, non-chat models, and variant edge cases all fail as designed.",
  },
  {
    id: "review",
    num: "05",
    label: "Review",
    title: "Review against the rules.",
    pov: "Review is a checklist against the repo’s own rules, not the model’s confidence in its own diff.",
    ai: "Re-reads its diff against the constraints and flags anything it had to assume.",
    mine: "I check the diff against the written bar: no `any`, no invented APIs, no inferred capabilities, no silent paid fallback.",
    receipt: {
      label: "opencode-efficient-agent / PROJECT_CONTEXT.md + AGENTS.md",
      links: [
        {
          label: "PROJECT_CONTEXT.md",
          href: "https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/PROJECT_CONTEXT.md",
        },
        {
          label: "AGENTS.md",
          href: "https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/AGENTS.md",
        },
      ],
      points: [
        "No `any` — explicit types, generics, `unknown` with narrowing, or accurate interfaces. (`AGENTS.md`)",
        "No invented APIs — documented `@opencode/plugin` V2 APIs only. (`AGENTS.md`)",
        "No inferred capabilities — match tools and image needs only from reported capabilities. (`AGENTS.md`)",
        "No silent paid fallback — surface an explicit error when no verified-free model fits. (`PROJECT_CONTEXT.md` + `AGENTS.md`)",
      ],
    },
    gate: "The diff satisfies `PROJECT_CONTEXT.md` and `AGENTS.md` — or it goes back to draft.",
  },
  {
    id: "ship",
    num: "06",
    label: "Ship",
    title: "Make the release boring.",
    pov: "Shipping is a scripted path with checks on both sides, not a brave moment.",
    ai: "Turns the release into scripts and CI: build + tests before pack, typecheck before publish, lint + unit tests + VSIX before Marketplace.",
    mine: "I decide what must pass and keep publish credentials short-lived: OIDC Trusted Publishing, no stored PAT.",
    receipt: {
      label:
        "opencode-efficient-agent / package.json · remove-console-log / ci.yml + publish.yml",
      links: [
        {
          label: "package.json",
          href: "https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/package.json",
        },
        {
          label: "ci.yml",
          href: "https://github.com/dev-himel-0o0/remove-console-log/blob/33ff263/.github/workflows/ci.yml",
        },
        {
          label: "publish.yml",
          href: "https://github.com/dev-himel-0o0/remove-console-log/blob/33ff263/.github/workflows/publish.yml",
        },
      ],
      points: [
        "`opencode-efficient-agent@1.0.2` — `prepack` runs `npm run build && npm test`; `prepublishOnly` runs `npm run typecheck`.",
        "`remove-console-log` v1.6.0 — CI runs `npm run lint` → `npm run test:unit` → package VSIX; release publish verifies the tag matches `package.json`, reruns lint + tests, then publishes with `vsce publish --oidc`.",
      ],
      note: "Verified locally: Efficient Agent typecheck, build, and 13 tests pass; Remove Console Log lint is clean with 42 unit tests passing.",
    },
    gate: "Build, tests, typecheck, lint, VSIX packaging, and OIDC publish are wired before the release exists.",
  },
  {
    id: "maintain",
    num: "07",
    label: "Maintain",
    title: "Turn the bug into a rule.",
    pov: "A release is where the next bug report starts; fixes should sharpen the rules that follow.",
    ai: "Reproduces the failure in a test, fixes the edge case, and records it in the changelog.",
    mine: "I turn the bug into a durable rule: keep the regression test, keep the conservative fallback, and add the lesson to `AGENTS.md` when it generalises.",
    receipt: {
      label:
        "remove-console-log / CHANGELOG.md · opencode-efficient-agent / commit 16dac42",
      links: [
        {
          label: "CHANGELOG.md",
          href: "https://github.com/dev-himel-0o0/remove-console-log/blob/33ff263/CHANGELOG.md",
        },
        {
          label: "commit 16dac42",
          href: "https://github.com/dev-himel-0o0/opencode-efficient-agent/commit/16dac4286b0ae391086404f5e996615885724acc",
        },
      ],
      points: [
        "`remove-console-log` v1.6.0 — fixed nested and multi-line `console.log(...)` calls that left broken fragments, added AST detection for JS/TS/JSX/TSX, and kept a conservative fallback for unparsable files.",
        "`opencode-efficient-agent` commit `16dac42` — “docs: add guideline to avoid using 'any' type and promote explicit types in TypeScript”.",
      ],
      note: "v1.6.0 also added CI, OIDC publishing, and undoable `WorkspaceEdit` edits — maintenance work that loops straight back to Ship.",
    },
    gate: "A shipped bug returns as a test and, when it can happen again, a written rule — then the loop starts over.",
  },
];
