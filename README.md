# toolbox

Tuck's Claude Code plugins. This repo is a plugin marketplace. Add it once, then install only the plugins you want.

## Install

Can be found on Claude's marketplace. The main copy is [tuckc13/toolbox](https://github.com/tuckc13/toolbox);

In Claude Code, add the marketplace:

```
/plugin marketplace add tuckc13/toolbox
```

Then install a plugin:

```
/plugin install best-practices@toolbox
```

To get updates later:

```
/plugin marketplace update toolbox
```

## Plugins

| Plugin | What it does |
|---|---|
| `windows-health-audit` | Diagnoses Windows freezes, restarts and connectivity issues. Install with `/plugin install windows-health-audit@toolbox`, then invoke `/windows-health-audit:windows-health-audit`. For other agents, copy the [skill folder](plugins/windows-health-audit/skills/windows-health-audit) and follow the [installation guide](plugins/windows-health-audit/skills/windows-health-audit/INSTALL.md). |
| `best-practices` | Applies Anthropic's guidance for current Claude models: Fable 5.2, Opus 5.5, Sonnet 5.5, and Haiku 5.5. Adds stop and scope rules to each session, asks before destructive shell commands, and adds skills for long runs, subagent audits, reviews, effort, and checks. |
| `code-review-flow` | A code review process for agent-written code. Based on Anthropic's [How the Claude Code team does code review](https://claude.dev/blog/solving-code-review-at-anthropic/). Adds skills to verify work, review with a vote of verifiers, run a security pass, cap review rounds, pick a risk tier, write PR bodies, and turn incidents into evals. |
| `skill-pills` | A band above the prompt: quick-send pills, a new-session handoff, three suggested replies, and context and rate-limit pills. Forked from Token Weather Usage. |
| `nutshell` | Short chat replies in plain, everyday words: the result first, then 5 bullets or fewer. Files, docs, and commits keep their own style. See [nutshell](#nutshell). |

## nutshell

An output style for chat replies. Install it and it is on: the style sets `force-for-plugin`, so it replaces your `outputStyle` setting while the plugin is enabled. To turn it off, disable the plugin.

The rules are in [`output-styles/nutshell.md`](plugins/nutshell/output-styles/nutshell.md): lead with the result, plain words, explain a technical term the first time, link to files in place of pasting them, one question at a time, and full detail only on request.

**Upgrading from stepack:** `nutshell` replaces the `cave-ste` voice of stepack. Uninstall stepack, remove its hooks and `STEPACK_DEFAULT_VOICE` from your settings, and remove an `outputStyle` that names a local copy of Cave STE.

```
/plugin uninstall stepack@toolbox
/plugin install nutshell@toolbox
```

## best-practices

**Each session:** A SessionStart hook loads [`rules.md`](plugins/best-practices/rules.md): continue without check-ins, no self-started review rounds, ask before destructive actions, keep `TASKS.md` on long runs, end with **Blocked on me / Changed / Found**, show check output before you say done, and mark unconfirmed claims.

**Per-model notes:** [`models.md`](plugins/best-practices/models.md) holds what differs by model: default effort, early-stop text, the Fable 5.2 code-ownership sentence, search and date lines, and harness notes. Skills read it. It is not loaded each session.

**General rules:** [`principles.md`](plugins/best-practices/principles.md) holds model-neutral prompt-writing rules: the colleague test, reasons, examples, XML tags, long-document order, and positive wording. `/audit-prompts` reads it.

**Before shell commands:** A PreToolUse hook asks you before `git push --force`, `git reset --hard`, `git clean -f`, `git branch -D`, and `rm -rf`. It asks even in auto mode.

**Skills** (type them; the agent does not start them on its own):

| Skill | Use it to |
|---|---|
| `/best-practices:run-to-done` | Set a finish line, then let the agent run to it. Stops after three review-fix rounds |
| `/best-practices:fan-out` | Split an audit or migration across subagents and check their evidence |
| `/best-practices:review-diff` | List only the merge-blocking problems in the branch or a pull request, with proof. A fresh subagent verifies each one. Old bugs go in a separate Pre-existing list |
| `/best-practices:check-doc` | Find contradictions in numbers, dates, and names in a long document |
| `/best-practices:design-avoid` | Keep a UI away from the model's default look |
| `/best-practices:audit-prompts` | Find "think hard", "show your reasoning", "minimize tool calls", and similar rules in your own instructions |
| `/best-practices:own-it` | Run one coding task as the code owner (Fable 5.2 stance), then review the diff and list every unrequested change |
| `/best-practices:handoff` | Write the final report of a long run for a reader who did not see the work |
| `/best-practices:prune-memory` | Find old cautions, absolute rules, and stale notes in instruction and memory files |
| `/best-practices:set-effort` | Pick an effort level and thinking setting for a task |
| `/best-practices:sync-guidance` | Maintainer only. Compare the plugin with the latest guidance |

**Not covered by a plugin:** the model picker, `/fast`, and the "switch models when a message is flagged" setting. Set those yourself.

## code-review-flow

Every skill is typed by you. The agent does not start them on its own. The skills share two repo files: `REVIEW.md` (what the reviewer must care about) and `.review/ledger.md` (every finding and how it ended).

| Skill | Use it to |
|---|---|
| `/code-review-flow:init-review` | Draft a `REVIEW.md` and check that `CLAUDE.md` lists runnable checks |
| `/code-review-flow:verify-work` | Run checks, show output, and get a fresh-context review before a PR |
| `/code-review-flow:review` | Review a diff with parallel hunters and a vote of 3 verifiers. Tags Important, Nit, Pre-existing. Depth: quick, standard, deep |
| `/code-review-flow:security-pass` | Run a separate security review. Open findings give a `BLOCKED` verdict |
| `/code-review-flow:review-loop` | Review and fix in rounds. Stops after round 3 and re-reviews only new diffs |
| `/code-review-flow:risk-tier` | Pick Low, Medium, or High from the change and give the human approvals needed |
| `/code-review-flow:pr-body` | Write a PR body with Testing, Risk, and How to revert |
| `/code-review-flow:incident-to-eval` | Save an incident as a regression case. A person must confirm it |
| `/code-review-flow:eval-reviewer` | Score the review flow against the saved cases and clean controls |
| `/code-review-flow:explain-slice` | Write an explainer for one module before you change it |
| `/code-review-flow:adopt-review` | Audit a repo against the adoption checklist. Read-only |

**Not built:** the merge queue, feature flags, staged releases, rollback, and branch protection. These are team tools. `/code-review-flow:adopt-review` reports whether you have them.

**Source caveat:** the skills follow the post's structure. The numbers they use are choices of this repo, not the post: 3 hunters at standard depth, 5 at deep, a 2-of-3 vote, and a nit cap of 3. The post names the ideas but gives no such numbers.

## trilemma

A band above the prompt box. It is a mod: a hooks module, with no skills or commands.

- **Suggested prompts:** after each answer, Haiku reads the last 8 messages and writes 3 likely next prompts. Click one to send it. They clear when you send a prompt.
- **Pills:** 4 next, 5 tldr, 6 eli5, 7 opinion, 8 recap, 9 elab. Each one sends one plain prompt.
- **Usage strip:** one line. Left: last turn and context. Middle: the 5-hour and weekly limits. Right: the weekly reset. Cost shows only on API billing. A bar turns amber at 75% and red at 90%, and adds a "full in ~Xh" estimate from the last hour of use.
- **One send per click:** the first click hides the options until the turn ends.

**Terminal only:** keys 1–9 send while the prompt box is empty, and Tab drops the focused prompt into the box for editing. The desktop app draws its own composer and does not report these keys, so use clicks there.

**Cost:** one small Haiku call (at most 200 output tokens) after each answer.

To develop it without installing: `claude --plugin-dir plugins/trilemma`. Tests: `claude plugin test plugins/trilemma`.

## skill-pills

A band above the prompt box, desktop app. It is a mod: a hooks module, with no skills or commands. Forked from Token Weather Usage by Eric Cologni (Apache-2.0).

- **Weather and new session:** the context weather and percent, then `new ↗`, outlined in yellow. From 25% context it asks Claude what the handoff should include (multiple choice), then starts a fresh session with only that.
- **Quick pills:** `next`, `tldr`, `eli5`, `opinion`, `elab`, `recap`, `handy`. Each sends one plain prompt; hover shows exactly what. `handy` asks Claude to use the `handy` skill, which ships with this plugin (`skills/handy`): it writes a session handoff and a copy-paste continue block.
- **Suggested replies:** after each answer, Haiku writes 3 likely replies, shown after a `✦` marker with a short label. Hover shows the full reply. Click sends it. They clear when you send a prompt. Cost: one small Haiku call (at most 300 output tokens) per answer.
- **Usage pills:** context (the last 5 turns on hover), 5-hour and 7-day limits, and the prompt cache only when it is about to lapse or has. Hover explains the stripes, the pace and the reset time. A reading older than 15 minutes shows dim with a `~`.
- **Narrow windows:** the least important pills fold into a `+N ▾` pill; hover it to open them.
- **Weather caption and hover:** from 25% context a short note under the weather recommends a new session (orange from 50%, red from 75%). Hover the weather for what the context costs per message.
- **Replaces Token Weather Usage:** the mod hides that plugin's row, so you can leave it installed.

To develop it without installing: `claude --plugin-dir plugins/skill-pills`.

## Maintaining

1. Run `/best-practices:sync-guidance` in this repo.
2. Approve the drafted edits.
3. Raise `version` in the plugin's `plugin.json`. Users stay on the old version until you do.
4. Push. Users get the change on `/plugin marketplace update toolbox`.
