# Install the Windows health audit skill

This skill runs in any agent that can read a folder and run a command. It uses
Markdown and Windows PowerShell only. It needs no feature of a named vendor.
The audit needs a Windows PC. The agent does not have to be that PC.

Get the folder from the repository that holds this file. Keep the folder
together: `SKILL.md`, `references/` and `scripts/`. The links inside `SKILL.md`
are relative to that folder.

## Step 1: place the folder

Two ways. Choose one.

**Link.** Point your agent's skills directory at one source folder. Every agent
then reads the same files, and one update reaches all of them. Symlinked skill
folders are supported by the documented loaders below.

**Copy.** Put the whole folder into the skills directory. This works everywhere
and needs no link support. You install each update by hand.

Windows, in PowerShell. No administrator rights are necessary:

```powershell
$src = 'C:\path\to\windows-health-audit'
$dst = "$env:USERPROFILE\.agents\skills\windows-health-audit"
New-Item -ItemType Junction -Path $dst -Target $src
(Get-Item $dst -Force).LinkType      # must print Junction
```

macOS and Linux:

```bash
ln -s /path/to/windows-health-audit ~/.agents/skills/windows-health-audit
```

Two traps. On Windows, `ln -s` in git-bash copies a folder instead of linking
it. The `cmd /c mklink /J` form also fails from that shell. Use PowerShell and
check `LinkType` before you rely on the link. An empty `LinkType` means you have
a copy.

## Step 2: find your agent's skills directory

There is no single path. Use the documented location for your agent.

| Agent | User scope | Project scope |
|---|---|---|
| Codex CLI and Codex in the ChatGPT desktop app | `~/.agents/skills/` | `.agents/skills/`, scanned from the working directory up to the repository root |
| ChatGPT desktop app, Codex CLI, Codex IDE extension (standalone skills) | the skill list in the app, or `~/.agents/skills/` | same as above |
| ChatGPT on web and mobile | not a local folder: skills arrive inside a **plugin** | none |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| Hermes Agent | `$HERMES_HOME/skills/` on Windows `%LOCALAPPDATA%\hermes\skills\` | none |
| Other agents | the directory named in that agent's documentation | the directory named in that documentation |

Three ways to confirm the directory, cheapest first:

1. Read the agent's own documentation or settings. Search for "skills".
2. Ask the agent: "Which directory do you load skills from, and list the skills
   you have." The answer also confirms the install.
3. Look for an existing skills folder. If a directory already holds other
   skills, that is the directory to use.

Do not guess between two candidates. A skill folder in a path the loader does
not read is invisible. Some loaders also accept a second, older path; a
duplicate there can appear as a second entry with the same name.

If this repository is registered as a plugin marketplace in your agent, install
the plugin from the marketplace instead of copying the folder.

## Step 3: how each agent invokes it

- **Codex CLI and IDE extension:** `/skills` lists skills. Type `$` to mention
  one, for example `$windows-health-audit`.
- **ChatGPT desktop app:** open **Skills** in the sidebar, or type `@` to select
  one.
- **Claude Code:** type `/windows-health-audit:windows-health-audit`, or place
  the skill so its name has no prefix.
- **Any agent:** name the skill in your request: "Use windows-health-audit on
  this PC for the last seven days."

Most agents also choose a skill from its `description` without an explicit
mention. Keep the description as it is; it names the trigger conditions.

## Step 4: agents with no skills directory

Some agents read one instruction file and no skills folder. Put the body of
`SKILL.md` in that file. Keep the skill folder beside it and name the folder
path in the text, so the relative links still work.

- `AGENTS.md` for Codex and many other agents.
- `CLAUDE.md` for a Claude Code project.
- `.cursor/rules` for Cursor.
- The system prompt or custom-instruction field for a hosted or chat-only agent.

## Step 5: confirm the install

1. Start a new session. An open session keeps the skill list that it loaded.
   Codex detects new skills automatically; restart it if the name is absent.
2. Ask the agent to list its skills. The name must appear.
3. Ask for one read-only stage: "Use windows-health-audit on this PC for the
   last seven days. Show the inventory only."

A skill that does not appear is not installed. Check the folder name, the link
target, the loader path, and any enable step in the agent's settings.

## Optional: appearance in the ChatGPT desktop app

Add `agents/openai.yaml` to the skill folder to set a display name, short
description, icon, brand color or default prompt in the app. The same file can
set `policy.allow_implicit_invocation: false` to require explicit invocation.
These fields are optional. The skill works without them.

## Before the first use

Read `scripts/Get-HealthSnapshot.ps1` and `scripts/Get-IncidentTimeline.ps1`.
Both are read-only. Each prints to the console.

Confirm which computer the agent's terminal controls. It may not be the
affected PC. When the agent has no terminal on that PC, run the scripts in a
local PowerShell window and review the output before you paste it into chat. An
agent terminal may forward its output to the provider.

```powershell
.\scripts\Get-HealthSnapshot.ps1
.\scripts\Get-IncidentTimeline.ps1 -End (Get-Date).Date.AddDays(-1).AddHours(15).AddMinutes(10) -Minutes 20
```

The second command checks yesterday from 2:50 to 3:10 PM in the PC's local time.
The scripts need Windows PowerShell 5.1 or later and built-in Windows components.
Run them as your usual account. If script execution is restricted, use the
manual field guide, Event Viewer and System Information.

## Update and remove

To update a copy, save local edits first and replace the folder. To update a
link, update the source folder. Nothing else changes.

To remove, delete the folder or the link from the skills directory. Keep the
source folder when you used a link.

[Codex and ChatGPT skill documentation](https://developers.openai.com/codex/skills/) · [Claude Code skill locations](https://code.claude.com/docs/en/skills) · [Agent skills specification](https://agentskills.io/specification)
