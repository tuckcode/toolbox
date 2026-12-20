# Portability

The skill requires only a host that can load Markdown instructions and optionally execute Python 3.10+ scripts. The core uses the standard library. A host without shell access can still use the workflow and schemas with normalized records supplied by its own tools.

Host adapters should expose a normalized record stream and report source health. Keep authentication in the host's approved credential mechanism. Do not place secrets in prompts, fixtures, reports, or the synthesis ledger.

Codex, Claude Code, Continue, Cursor, Gemini CLI, and similar hosts differ in skill discovery, tool names, and write authorization. Use natural-language invocation and document host-specific installation separately. Do not claim a host was tested unless it was exercised.
