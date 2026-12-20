# Toolbox

Small, focused plugins for Claude Code. Pick the tool that matches the work in front of you.

## The short version

<table>
<colgroup>
  <col width="30%">
  <col width="28%">
  <col width="42%">
</colgroup>
<thead>
<tr><th>Plugin</th><th>Best for</th><th>What it adds</th></tr>
</thead>
<tbody>
<tr><td>🩺 <code>windows-health-audit</code></td><td>A Windows freeze, crash, restart, or network problem</td><td>Read-only evidence collection and a ranked health report</td></tr>
<tr><td>🧭 <code>best-practices</code></td><td>Long or risky agent work</td><td>Stop rules, scope control, safer shell prompts, effort guidance, reviews, and handoffs</td></tr>
<tr><td>🔎 <code>code-review-flow</code></td><td>Reviewing agent-written code</td><td>Verification, security review, risk tiers, bounded review loops, and PR-ready reports</td></tr>
<tr><td>🧬 <code>repo-synthesis</code></td><td>Choosing or improving software</td><td>Frontier-first repository research, source audits, capability decisions, and dependency evolution</td></tr>
<tr><td>💬 <code>nutshell</code></td><td>Short chat answers</td><td>Result-first replies in plain language</td></tr>
<tr><td>📊 <code>skill-pills</code></td><td>A busier Claude Code prompt area</td><td>Optional quick actions, handoffs, suggested replies, context, and rate-limit indicators</td></tr>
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

Use it when a task is long, risky, review-heavy, or needs a clean handoff. Its skills are invoked explicitly.

```text
/plugin install best-practices@toolbox
/best-practices:run-to-done
/best-practices:review-diff
/best-practices:handoff
```

### 🔎 Code Review Flow

Use it before merging agent-written code or when you need a separate security pass.

```text
/plugin install code-review-flow@toolbox
/code-review-flow:verify-work
/code-review-flow:review
/code-review-flow:security-pass
```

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

Use it when you want optional controls above the Claude Code prompt. It adds UI hooks rather than a slash command.

```text
/plugin install skill-pills@toolbox
```

It can show quick prompts, handoff controls, suggested replies, context usage, and rate-limit information.

## Portable skill folders

The repository also keeps ordinary skill folders that can be copied into another compatible agent's skill directory.

| Skill | Folder |
|---|---|
| Repo Synthesis | [`repo-synthesis/skills/repo-synthesis`](repo-synthesis/skills/repo-synthesis) |
| Windows Health Audit | [`windows-health-audit/skills/windows-health-audit`](windows-health-audit/skills/windows-health-audit) |
| Best Practices skills | [`best-practices/skills`](best-practices/skills) |
| Code Review Flow skills | [`code-review-flow/skills`](code-review-flow/skills) |
| Handy | [`skill-pills/skills/handy`](skill-pills/skills/handy) |

Follow each skill's own instructions and the target harness's documented installation path. A Claude Code plugin install and a portable skill copy are separate installation methods.

## Repository layout

Each plugin is a top-level directory. Internal folders contain that plugin's manifest, skills, hooks, scripts, references, tests, or notices.

```text
.claude-plugin/marketplace.json
best-practices/
code-review-flow/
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
