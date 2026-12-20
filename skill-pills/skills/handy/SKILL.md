---
name: handy
description: >-
  Write the session handoff and a copy-paste continue block. Use when the
  user says /handy or $handy, asks for a handoff, the session is wrapping
  up, context is running out, or you are about to mention a handoff.
---

# Handy

Mentioning a handoff is a request for this skill. Produce the handoff files the repo already requires, and a copy-paste block for the next session.

Do not commit or push unless the user asks.

## Which procedure

1. If `.claude/commands/handy.md` exists in the workspace, read it and follow it. That file is the repo procedure.
2. If that file is absent and both `docs/HANDOFF.md` and `docs/plans/handoffs/` exist, follow the shape below.
3. Otherwise put the copy-paste block in the reply. Write a file only when a handoff directory already exists, or the user asks for a file.

## Shape when the repo already keeps handoffs

1. Gather what landed. Run `git status --short` and `git log --oneline origin/main..HEAD`. Write from that output, not from memory of intent.
2. Add one file under `docs/plans/handoffs/`, named `YYYY-MM-DD-HHMM-<model-slug>-<topic>.md`, using local time. Frontmatter must include `session`, `model`, and a `description` of what changed.
3. Update `docs/HANDOFF.md` in place: the state line if it moved, any affected open threads, and one line in Recent sessions. Do not paste the session into that file.
4. Run `pnpm handoff:check` when that script exists. If `docs/HANDOFF.md` is over 900 lines, prune a resolved thread down to its outcome.

Write what a fresh session cannot infer from the diff: findings with the evidence that settled them, decisions and why, work that was agreed and not built, and what is unverified. A passing test is not proof the running app works.

## Copy-paste block

End with one fenced block. Put every path inside the block.

When step 1 applied, use the block shape from `.claude/commands/handy.md`. Otherwise use this shape, and list the files this session changed plus any index the repo already keeps:

````
```
## Continue — <repo> — <date>

Read first:
1. <files a fresh session must open>

## What happened
<3-6 lines: what changed and what state it is in>

## YSK
<findings, decisions, agreed but unbuilt, unverified claims>

## Next
<the concrete next action>
```
````

## Rules

1. Report state, not intent. Say whether the work is committed, unpushed, or unverified.
2. Name what is unproven.
3. Keep earlier authors' origin lines. Do not attribute an earlier section to this session.
