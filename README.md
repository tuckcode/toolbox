# Toolbox

Small, focused plugins for Claude Code. Pick the tool that matches the work in front of you.

## The short version

<table style="width:100%; table-layout:fixed">
<thead>
<tr><th width="34%">Plugin</th><th width="28%">Best for</th><th width="38%">What it adds</th></tr>
</thead>
<tbody>
<tr><td width="34%">🩺 <code>windows&#8209;health&#8209;audit</code></td><td width="28%">A Windows freeze, crash, restart, or network problem</td><td width="38%">Read-only evidence collection and a ranked health report</td></tr>
<tr><td width="34%">🧭 <code>best&#8209;practices</code></td><td width="28%">Long or risky agent work</td><td width="38%">Stop rules, scope control, safer shell prompts, effort guidance, reviews, and handoffs</td></tr>
<tr><td width="34%">🔎 <code>code&#8209;review&#8209;flow</code></td><td width="28%">Reviewing agent-written code</td><td width="38%">Verification, security review, risk tiers, bounded review loops, and PR-ready reports</td></tr>
<tr><td width="34%">🧬 <code>repo&#8209;synthesis</code></td><td width="28%">Choosing or improving software</td><td width="38%">Frontier-first repository research, source audits, capability decisions, and dependency evolution</td></tr>
<tr><td width="34%">💬 <code>nutshell</code></td><td width="28%">Short chat answers</td><td width="38%">Result-first replies in plain language</td></tr>
<tr><td width="34%">📊 <code>skill&#8209;pills</code></td><td width="28%">A busier Claude Code prompt area</td><td width="38%">Quick-send pills, suggested replies, a new-session handoff, usage pills, and a context dial</td></tr>
<tr><td width="34%">🎮 <code>game&#8209;tech</code></td><td width="28%">Choosing or adding game technology</td><td width="38%">Picks matched to genre, art style, engine, and hardware, with costs, fallbacks, and a skip list</td></tr>
</tbody>
</table>

## Install in Claude Code

Add the marketplace once.

```text
/plugin marketplace add tuckc13/toolbox
```

Install only what you want.

```text
/plugin install repo-synthesis@toolbox
/plugin install code-review-flow@toolbox
```

Update the marketplace later.

```text
/plugin marketplace update toolbox
```

## Use the plugins

### 🩺 Windows Health Audit

Use it for Windows stability and connectivity investigation. It runs read-only diagnostics first.

```text
/plugin install windows-health-audit@toolbox
/windows-health-audit:windows-health-audit
```

### 🧭 Best Practices

Use it when a task is long, risky, review-heavy, or needs a clean handoff.

Once installed, it loads its working rules at the start of each session and asks before destructive shell commands (a `PreToolUse` guard on Bash). Its skills run only when you call them.

```text
/plugin install best-practices@toolbox
```

| Command | What it does |
|---|---|
| `/best-practices:run-to-done` | Frames a long task so it runs to a clear finish line without check-ins |
| `/best-practices:own-it` | Runs one coding task as the code owner, then lists every change the task did not ask for |
| `/best-practices:fan-out` | Splits an audit, migration, or big review across subagents and merges one checked table |
| `/best-practices:review-diff` | Lists only merge-blocking problems in a diff or PR, each with proof and a check |
| `/best-practices:handoff` | Writes the final report of a long run for someone who did not see the work |
| `/best-practices:set-effort` | Picks an effort level and thinking setting, with the trade-offs |
| `/best-practices:audit-prompts` | Finds prompt lines that work against current Claude models and proposes edits |
| `/best-practices:prune-memory` | Finds stale notes and absolute rules in instruction and memory files |
| `/best-practices:check-doc` | Checks a long document, deck, or plan for clashing numbers, dates, and names |
| `/best-practices:design-avoid` | Steers a UI design away from the model's default look |
| `/best-practices:sync-guidance` | Maintainer tool: compares Anthropic's current guidance with the plugin and drafts updates |

### 🔎 Code Review Flow

Use it before merging agent-written code or when you need a separate security pass.

```text
/plugin install code-review-flow@toolbox
```

| Command | What it does |
|---|---|
| `/code-review-flow:verify-work` | Runs the repo checks on your change, shows the output, and gets a fresh-context review before a PR |
| `/code-review-flow:review` | Reviews a branch diff with parallel bug hunters and a vote of verifiers; tags Important, Nit, or Pre-existing |
| `/code-review-flow:security-pass` | Runs a separate security review; open findings block the merge verdict |
| `/code-review-flow:review-loop` | Runs review, fix, and re-review rounds, capped at three |
| `/code-review-flow:risk-tier` | Picks Low, Medium, or High risk from the change and says how many approvals it needs |
| `/code-review-flow:pr-body` | Drafts a PR description with Testing, Risk, and How to revert sections |
| `/code-review-flow:explain-slice` | Writes an explainer for one module or path |
| `/code-review-flow:init-review` | Drafts a `REVIEW.md` and checks that `CLAUDE.md` is short and lists runnable checks |
| `/code-review-flow:adopt-review` | Audits a repo against the review-process adoption checklist |
| `/code-review-flow:incident-to-eval` | Turns a past incident, revert, or fix-forward into a regression case |
| `/code-review-flow:eval-reviewer` | Scores the review flow against saved incident cases and clean controls |

### 🧬 Repo Synthesis

Use it when a repository list or README comparison is not enough. It can research a software problem, inspect source, compare individual capabilities, evaluate stale repositories and forks, or assess dependency replacements.

```text
/plugin install repo-synthesis@toolbox
/repo-synthesis:repo-synthesis
```

It is harness- and model-agnostic. It does not require helper bots, a specific provider, or a particular model.

### 💬 Nutshell

Use it when you want concise chat replies. It affects chat output only. Files and code keep their own style.

```text
/plugin install nutshell@toolbox
```

### 📊 Skill Pills

Use it when you want one-click controls above the Claude Code prompt. It adds a UI hook, not a slash command, and bundles the `handy` handoff skill.

```text
/plugin install skill-pills@toolbox
```

- **Quick-send pills:** `next`, `handy`, and three groups that open on hover or click: `explain` (tldr, eli5, elab), `review` (opinion, recap), and `improve` (refactor, audit, brainstorm, skill).
- **Suggested replies:** up to three ✦ pills after each answer, with the most likely one first.
- **New session:** a `new ↗` pill appears once context passes half the auto-compact point. It fills in a handoff prompt for you to send.
- **Usage pills:** context, 5-hour and 7-day limits, spend limit, the prompt cache when it is about to lapse, and running agents. Hover the icons for details.
- **Context dial (desktop app):** a gauge from empty to the auto-compact point, with warning lamps at 60%, 75%, and 85%.

See [`skill-pills/README.md`](skill-pills/README.md) for the details and the language option.

### 🎮 Game Tech

Use it to choose, explain, or build game technology, from ambient occlusion and LODs to DLSS, physics, and audio. It covers any genre, engine, or art style. It reads the project first, recommends a short ranked list, and waits for your pick before it builds.

```text
/plugin install game-tech@toolbox
/game-tech:game-tech
```

## Portable skill folders

The repository also keeps ordinary skill folders that can be copied into another compatible agent's skill directory.

| Skill | Folder |
|---|---|
| Repo Synthesis | [`repo-synthesis/skills/repo-synthesis`](repo-synthesis/skills/repo-synthesis) |
| Windows Health Audit | [`windows-health-audit/skills/windows-health-audit`](windows-health-audit/skills/windows-health-audit) (see its [`INSTALL.md`](windows-health-audit/skills/windows-health-audit/INSTALL.md)) |
| Best Practices skills | [`best-practices/skills`](best-practices/skills) |
| Code Review Flow skills | [`code-review-flow/skills`](code-review-flow/skills) |
| Game Tech | [`game-tech/skills/game-tech`](game-tech/skills/game-tech) |
| Handy | [`skill-pills/skills/handy`](skill-pills/skills/handy) |

Follow each skill's own instructions and the target harness's documented installation path. A Claude Code plugin install and a portable skill copy are separate installation methods.

## Repository layout

Each plugin is a top-level directory. Internal folders contain that plugin's manifest, skills, hooks, scripts, references, tests, or notices.

```text
.claude-plugin/marketplace.json
best-practices/
code-review-flow/
game-tech/
nutshell/
repo-synthesis/
skill-pills/
windows-health-audit/
```

## Maintenance

1. Make the smallest change that improves one plugin.
2. Run the plugin's checks and `claude plugin validate .`.
3. Update the plugin version when behavior changes.
4. Update this README when installation or invocation changes.
5. Push only after the working tree and validation output are clean.

## Boundaries

Toolbox plugins do not grant permission to change a target system, publish content, access private credentials, or call paid services. Each plugin must follow the host's permissions and ask before consequential mutations.
