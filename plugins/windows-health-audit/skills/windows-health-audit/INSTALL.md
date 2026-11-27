# Install the Windows health audit skill

1. Extract the ZIP to a temporary folder. Open the `windows-health-audit` folder that directly contains `SKILL.md`. Review the two scripts under `scripts` before use.
2. Copy that entire folder into the skills directory for your agent. Create the parent directory if needed. If an existing copy contains local edits, save those edits before replacing it.

| Agent | Personal skills directory on Windows | One-project alternative |
|---|---|---|
| Claude Code | `%USERPROFILE%\.claude\skills\` | `.claude/skills/` in the project |
| Codex | `%USERPROFILE%\.agents\skills\` | `.agents/skills/` in the project |
| Other compatible agents | Use the agent's documented skills directory or ZIP importer | Preserve the skill folder and its relative paths |

3. Start a new agent session. In Claude Code type `/windows-health-audit`. In Codex select `$windows-health-audit`. For any agent, try “Use windows-health-audit to investigate yesterday's freeze around 3 PM on this PC. Start with local checks.”
4. Confirm the agent has a terminal on the affected Windows PC. For a remote or chat-only agent, open Windows PowerShell on that PC, change to the extracted skill folder, and run the relevant command yourself. Review the results before pasting excerpts into chat.

```powershell
.\scripts\Get-HealthSnapshot.ps1
.\scripts\Get-IncidentTimeline.ps1 -End (Get-Date).Date.AddDays(-1).AddHours(15).AddMinutes(10) -Minutes 20
```

The second command checks yesterday from 2:50 to 3:10 PM in the PC's local time. The scripts use Windows PowerShell 5.1 or later and built-in Windows components. Run as your usual account. If script execution is restricted, follow the manual field guide or use Event Viewer and System Information. Each script prints to the console. An AI terminal may forward that output to its provider, so use a separate local PowerShell window for private review.

For removal, remove the copied skill folder from the chosen skills directory. [Claude Code skill locations](https://code.claude.com/docs/en/skills) · [Codex skill locations](https://developers.openai.com/codex/skills/)
