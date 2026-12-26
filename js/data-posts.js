/* Editable content — POSTS (essays and stories). Block types: p, h2, code, list, note. */
const POSTS = [
  {
    slug: "what-70000-installs-taught-me",
    title: "What 70,000 installs taught me about building tools people keep",
    date: "Dec 2026",
    readTime: "5 min read",
    tags: ["Developer Tools", "Open Source"],
    excerpt:
      "A 70,000-install VS Code extension looks like a simple find-and-delete. The hard part was making every removal safe enough that people could trust it with real code.",
    body: [
      {
        type: "p",
        text: "Remove Console Log has crossed 70,000 installs on the VS Code Marketplace. On paper, it is one of the simplest tools I have built: open a JavaScript or TypeScript file, run one command, and every `console.log` call disappears. Easy to explain, easy to demo, easy to install. What I did not expect was that installs would be the easy part. The hard part is trust.",
      },
      {
        type: "p",
        text: "Every install is someone letting a small script edit source code they ship. The hard part is trust.",
      },
      { type: "h2", text: "A one-line problem with sharp edges" },
      {
        type: "p",
        text: "Debug logging left in a codebase is harmless until it is not — noisy production logs, leaked values, or just one more thing to clean up before a release. The obvious fix is to search for `console.log` and delete the lines. Maybe that works on a small file:",
      },
      {
        type: "code",
        code: 'export function submitOrder(cart) {\n  console.log("submitting", cart.id);\n  if (!cart.items.length) {\n    console.log("empty cart");\n    return { ok: false };\n  }\n  return api.post("/orders", cart);\n}',
      },
      {
        type: "p",
        text: "A regex can remove those two lines. Then real code shows up:",
      },
      {
        type: "code",
        code: 'if (ready) console.log("ready");\n\nconst total = items.reduce((sum, item) => {\n  console.log("item", item.id);\n  return sum + item.price;\n}, 0);',
      },
      {
        type: "p",
        text: "Delete the first line and you have changed control flow. Delete the middle line carelessly and you can break the arrow function body. A call in expression position is worse: `const value = console.log(...)` still expects a value after the call is gone. A regex cannot tell the difference between a call that is a whole statement, a call that is the only body of an `if`, and a call hiding inside a template literal or a regex pattern.",
      },
      {
        type: "p",
        text: "So I stopped trying to make the text matching smarter and moved the extension to a real parser.",
      },
      { type: "h2", text: "Parse, decide, then edit — once" },
      {
        type: "p",
        text: "The extension now parses each file as JS, TS, JSX, or TSX with the Babel parser and walks the syntax tree. Every matching call gets classified before anything changes:",
      },
      {
        type: "list",
        items: [
          "A standalone expression statement is removed along with the statement.",
          "A direct control-statement body, like `if (ready) console.log(...)`, becomes an empty block `{}` so the syntax stays valid.",
          "A call in expression position is replaced with `undefined`, which is what `console.log` returns anyway.",
        ],
      },
      {
        type: "p",
        text: 'The matching covers the variants people actually write: optional chaining such as `console?.log`, bracket access such as `console["log"]`, and `window.console.log` or `globalThis.console.log`. Strings, comments, JSX text, and regex literals are left alone because they are not calls in the tree.',
      },
      {
        type: "code",
        code: '// before\nif (ready) console.log("ready");\nconst total = items.reduce((sum, item) => {\n  console.log("item", item.id);\n  return sum + item.price;\n}, 0);\n\n// after\nif (ready) {}\nconst total = items.reduce((sum, item) => {\n  return sum + item.price;\n}, 0);',
      },
      {
        type: "p",
        text: "All of those edits are applied as one `WorkspaceEdit`. One undo restores the whole file, not just the last removal. That detail matters more than it sounds — a tool that edits code in several places should make the way back obvious. The extension also reports how many calls it removed, so you know whether the result matches what you expected.",
      },
      { type: "h2", text: "Constraints are features" },
      {
        type: "p",
        text: "Supporting VS Code 1.79, which allows an older extension host, meant pinning Babel parser to 7.x. Files that cannot be parsed take a conservative fallback instead of a partial rewrite. I also kept the default scope narrow: only `console.log`, even though people have asked for `console.warn`, `console.error`, `console.info`, and `console.debug`. Those can be added later as opt-in options. A narrow tool that is safe is more useful than a broad tool that is almost safe.",
      },
      {
        type: "p",
        text: "The feedback that mattered most was not requests for more features but edge cases: a call in an unusual position, a file with a syntax shape I had not tested, a report that made me revisit an assumption. Each one became a regression test, and the tool became a little narrower and more predictable as a result.",
      },
      { type: "h2", text: "What 70,000 installs actually taught me" },
      {
        type: "p",
        text: "Installing an extension costs a click. Keeping it installed costs trust. A developer installs the extension on a Monday, points it at a real repository, and if one file comes back mangled, it is uninstalled and reviewed badly. The things that kept people using it were unglamorous: one undoable edit, a clear count of what changed, a narrow promise, and behaviour that does not surprise you on a file you care about.",
      },
      {
        type: "p",
        text: "I still think the best developer tools are small — not small in ambition, but small in the number of ways they can surprise you.",
      },
      {
        type: "p",
        text: "I am still maintaining Remove Console Log. Next on the list is opt-in removal for other console methods under the same safety rules, a workspace-wide batch command with a preview, and more regression tests for awkward syntax. If you have used it, thank you for trusting it with your code.",
      },
    ],
  },
  {
    slug: "no-silent-paid-fallback",
    title: "Why my coding agent isn’t allowed to pick a paid model",
    date: "Dec 2026",
    readTime: "4 min read",
    tags: ["AI Engineering", "Open Source"],
    excerpt:
      "I wanted my coding agent to default to free models without ever quietly falling back to a paid one. That constraint turned out to be more interesting than the routing itself.",
    body: [
      {
        type: "p",
        text: "Coding agents are most useful when you stop thinking about which model is answering. You write a prompt, the agent uses a model, and you get on with the task. That is also where the risk is. Some jobs — fixing a race condition, untangling a failing test — deserve a strong model. Others — drafting a release note, summarising a spec — are handled perfectly well by a free one. Doing that trade-off by hand every time is tedious, and forgetting once can mean a long session quietly runs on a paid model.",
      },
      { type: "h2", text: "The rule I started with" },
      {
        type: "p",
        text: "OpenCode Efficient Agent adds a primary agent called Efficient. The rule is simple to state: send the task to a free model that can handle it, and if none can, stop. Never fall back to a paid model silently. I could live with the agent refusing a task. I did not want to discover a bill later.",
      },
      {
        type: "p",
        text: "On each request, Efficient profiles the prompt and any attached images: what kind of task it is, how complex it looks, whether it needs tools, reasoning, vision, or a long context window. It then reads the live `opencode` provider catalog, filters it down to chat models whose costs are verified zero, matches the required capabilities, and picks a model. The choice is cached for the request and shown in the composer so the session does not drift between models.",
      },
      { type: "h2", text: "What counts as free" },
      {
        type: "p",
        text: "The strictness lives in the definition. A model is free only when input, output, cache-read, and cache-write costs are all explicitly zero. This is the rule in simplified form:",
      },
      {
        type: "code",
        code: '// simplified: every pricing tier must be an explicit zero\nfunction isVerifiedFree(model) {\n  if (model.provider !== "opencode") return false;\n  if (model.type !== "chat") return false;\n  return (\n    model.cost.input === 0 &&\n    model.cost.output === 0 &&\n    model.cost.cacheRead === 0 &&\n    model.cost.cacheWrite === 0\n  );\n}',
      },
      {
        type: "p",
        text: "A missing price field is not zero. It means the cost is unknown, so the model is ineligible. That matters in an agent loop where context is resent and cache reads happen constantly: a model with free input and output but an unpriced cache read is not something I want to call free. Paid models and non-chat models in the catalog are filtered out for the same reason.",
      },
      { type: "h2", text: "Refusing is a feature" },
      {
        type: "p",
        text: "The clearest test of the rule is vision. A prompt that asks the agent to look at a screenshot needs a model that accepts images. Suppose the only vision-capable model in the catalog has incomplete pricing. It fails the verified-free check, the remaining free models do not support vision, and no candidate is left. The agent stops with a clear error instead of routing the request to the vision model and hoping the cost is acceptable.",
      },
      {
        type: "p",
        text: "That can be inconvenient, but the failure is visible and honest. Just as important, the plugin does not touch the rest of the workflow: Build, Plan, and the default agent stay exactly as configured. Routing runs only when Efficient is the active agent, and the choice stays fixed for the whole request.",
      },
      { type: "h2", text: "What I’m still figuring out" },
      {
        type: "p",
        text: "The current version is deliberately narrow. It supports the `opencode` provider because that is where I can verify pricing reliably. The obvious next steps are broader provider support without weakening the zero-cost verification, configurable routing policies per project, and more tests for partial pricing and capability edge cases.",
      },
      {
        type: "p",
        text: "The tension is always the same: more providers and more flexibility make the agent useful in more situations, but every new pricing shape is another chance for a model to look free when it is not. I would rather keep the rule strict and make the refusals visible than make the agent slightly more convenient and slightly less honest.",
      },
      {
        type: "p",
        text: "The constraint was never that the agent should be cheap. It is that the agent should be honest about what it is doing.",
      },
      {
        type: "p",
        text: "Efficient is open source and installs with `opencode plugin add opencode-efficient-agent` on Node 20 or newer. If you try it and it blocks a task you expected to work, I would like to hear about it. And if it ever spends your money without being asked, that is a bug.",
      },
    ],
  },
  {
    slug: "from-first-programming-class-to-first-internship",
    title: "From my first programming class to my first internship",
    date: "Dec 2026",
    readTime: "4 min read",
    tags: ["Career", "Personal Story"],
    excerpt:
      "My path into software wasn’t a straight line. It started with one class in my first year at university, then contests, hackathons, project showcases, and an internship that turned coursework into work.",
    body: [
      {
        type: "p",
        text: "People sometimes assume I always knew I wanted to be a software engineer. I didn’t. My first year at university introduced me to programming, and I only knew one thing afterward: I loved it. That was enough to start.",
      },
      { type: "h2", text: "A class that changed the plan" },
      {
        type: "p",
        text: "Before that class, code looked like something other people understood. Then I wrote my first small programs, watched them run, and realized the computer would do exactly what I told it to — no more, no less. That was frustrating for about five minutes and addictive after that.",
      },
      {
        type: "p",
        text: "I was not the person in the room who already had a five-year plan. I was the person who stayed a little longer to make one more thing work. Looking back, that habit mattered more than any single topic I studied.",
      },
      { type: "h2", text: "Competitions, hackathons, and demos" },
      {
        type: "p",
        text: "The more I learned, the more I wanted to test it. I started participating in coding competitions, including ICPC and NCPC, along with hackathons and project showcases. I did not enter them expecting a trophy. What I gained was a way of working that has stayed with me since.",
      },
      {
        type: "p",
        text: "Contests put a clock on your thinking. They force you to read a problem carefully, split it into parts, test an idea quickly, and move on when it doesn’t hold. Sometimes the most useful moment is realizing your first approach is wrong while there is still time to change it.",
      },
      {
        type: "p",
        text: "Hackathons and project showcases taught me something different: software is not finished when it runs on your laptop. Someone else has to open it, use it, and ask for the next thing. Explaining my work to other people — and hearing where it confused them — was often more valuable than the demo itself.",
      },
      { type: "h2", text: "The internship that made it real" },
      {
        type: "p",
        text: "I graduated in 2019, and my first internship came in 2021 at DHEO, a delivery service company. I joined as a Software Engineering Intern, and for three months I worked on internal web features for delivery operations: order tracking and dashboards for merchants and couriers.",
      },
      {
        type: "p",
        text: "It was my first time seeing code leave a classroom and become part of someone’s workday. I wrote and tested REST API endpoints and database queries for shipment reporting, fixed reported bugs, and added tests alongside senior engineers. I sat in code reviews and stand-ups and learned how much of engineering happens in the space between people, not just in the editor.",
      },
      {
        type: "p",
        text: "One lesson from that internship stayed with me: a small fix that makes someone’s daily work less annoying is just as real as a large feature. Reliability is built from those small things.",
      },
      { type: "h2", text: "What I would tell my first-year self" },
      {
        type: "list",
        items: [
          "Follow the part you enjoy. Curiosity is a better compass than a plan you made before you knew anything.",
          "Finish things and show them to people — a contest, a hackathon demo, an internship application. Feedback only happens after something exists.",
          "Ask questions earlier. The people around you are part of the learning, not a distraction from it.",
        ],
      },
      {
        type: "p",
        text: "After DHEO, I joined TechnoNext as a Software Engineer in 2022. For four years I built customer-facing features for the Cartup e-commerce platform and dashboards for Admin, Sellers, Logistics, and Accounting teams. I arrived there with the foundation I had started building in my first year and in that internship: keep learning, test your work, and do not be afraid to change your approach.",
      },
      {
        type: "p",
        text: "From a first-year programming class to my first internship was not a straight line, and that turned out to be fine. The through-line was never a perfect plan. It was curiosity, a willingness to keep showing up, and the luck of finding work I genuinely like doing. That is still what pushes me to build developer tools and learn new ways of engineering today.",
      },
    ],
  },
];
