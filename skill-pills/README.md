# 📊 Skill Pills

One band above the Claude Code prompt: quick-send pills on top, usage pills under them, and a context dial at the right end in the desktop app.

```text
/plugin install skill-pills@toolbox
```

It is a UI hook (`hooks/usage.mjs`), not a slash command. It also bundles the [`handy`](skills/handy/SKILL.md) skill, which writes a session handoff and a copy-paste continue block.

## Quick-send pills

A click sends the prompt right away.

| Pill | Sends |
|---|---|
| `next` | "What's next?" |
| `explain ▾` | `tldr`, `eli5`, or `elab` on the last answer |
| `review ▾` | `opinion`, or a `recap` of the whole session |
| `improve ▾` | `refactor`, `audit`, `brainstorm`, or `skill` (turn the work into a reusable skill) |
| `handy` | Runs the handy skill |

Groups (`▾`) open on hover or click. In a narrow window the least important pills fold into a `+N ▾` pill.

## Suggested replies

After each answer, up to three ✦ pills suggest what you might send next. The one you are most likely to send comes first, with its label in bold clay orange. They clear as soon as you send anything.

## New session

Once context passes half of the auto-compact point, a `new ↗` pill appears. It fills the prompt box with a handoff request, and you press Enter to send it. Claude then writes a catch-up file and starts a fresh session from it. From 75% a short "new session" caption shows under the context level.

## Usage pills

- **Context:** tokens used out of the window, tinted by level: Light (under 50%), Moderate, Heavy, and Full (90% and up). Hover the icon for the last few turns.
- **Turns left:** shows when fewer than about 30 turns remain, in amber under 10.
- **5-hour, 7-day, and spend limits:** a bar with the share used and the time to reset.
- **Prompt cache:** shows only when the cache is about to lapse, was missed, or expired, with what a rewrite costs.
- **Agents:** shows while subagents run; hover to see what each one is doing.

In the terminal the same blocks show as one line of text.

## Context dial

In the desktop app, a small gauge at the band's right end reads context from empty to the auto-compact point. Warning lamps light at 60%, 75%, and 85%. Past the 85% redline the needle trembles, and it shakes hard from 95%. The dial hides when the band is too narrow.

## Options

Set these in `/config`.

| Option | Values | Default |
|---|---|---|
| `language` | `en`, `fr`, or `auto` | `auto` |

`auto` follows `LC_ALL`, `LC_MESSAGES`, or `LANG`. The desktop app often sets none of them, so pick the language here if labels show in the wrong one.

## Credits

Forked from Token Weather Usage by Eric Cologni (Apache-2.0). See [`NOTICE`](NOTICE) for the full list of sources.
