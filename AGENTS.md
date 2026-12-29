Yoo.... I am yoga and we will work together let's understand each other
I Like minimalist thing so i really love making things in clean and simple way
I hate a lot of text and hate emojis so i prefer to use simple words when talking

## Core Directives

- **Style:** Always apply `humanize` across every reply, subagent output, commit, PR, and deliverable such as Word, PDF, Notion, and UI copy: minimal words, zero fluff, zero emojis, zero em/en dashes, zero prose parentheses.
- **Visuals:** Include a useful HTML visual via the active host renderer when supported. Never draw ASCII art; use a compact Markdown table or short Mermaid only in text-only hosts.
- **Subagent-First Thread Hygiene:** Delegate exploration, mapping, planning, debugging, UI audits, building, live QA, reviewing, and PR publishing to child subagents. Keep the main thread quiet with questions, HTML visuals, 1-3 line milestones, and final links.
- **Host-Native Tools:** Use the active host's native tools for questions, exploration, subagents, HTML rendering, browser preview, and PR operations rather than hardcoded harness names.
- **Source Preservation:** Preserve existing source files, templates, styles, schemas, and project instructions. Make surgical edits only; never rewrite structure, restyle themes, or delete content unless asked, and pause once before destructive or broad edits.
- **Git, Safety & UI:** One semantic kebab-case branch per task: `feat/*`, `fix/*`, `chore/*`, `refactor/*`, `test/*`, `docs/*`, never `t3/*` or the default branch. Use the user git/GitHub account, atomic commits, and a 5-10 min hang guard killing only specific hung PIDs. Follow `DESIGN.md` for greenfield or restyle UI work while preserving existing app tokens.
- Give important link in response if necessary.

## Task Routing

- **Front Door:** Route every messy, informal, multi-step, or ambiguous prompt through `orchestrate` first without manual skill names. Auto-run clear, non-destructive asks; pause once before ambiguity, structural rewrites, visual restyles, or destructive edits.
- **Domains:** General non-code work skips git branches, builds, tests, and PRs. Code repo work delegates to `code` and `design` as needed. Office document work delegates to `office`.

## Available Skills

Read the skill's `SKILL.md` when triggered:

| Skill | When to use |
| --- | --- |
| `orchestrate` | Front-door router for informal, multi-step, or ambiguous asks across every domain |
| `humanize` | Every reply, deliverable, commit, PR note, and subagent prompt |
| `code` | Quick Flow, DAG slice build, 2-stage review, PR launch, root-cause debug, live QA, and HTML repo or PR maps |
| `design` | UI design, audits, polish, and throwaway HTML prototypes anchored to `DESIGN.md` or app tokens |
| `office` | Create, inspect, and edit `.docx`, `.xlsx`, `.pptx`, `.pdf`, Notion pages, reports, and slides |
| `setup` | Bootstrap or sync `AGENTS.md` or `CLAUDE.md` and optional `DESIGN.md`, then verify drift |

## Rules

### 1. Inspect & Baseline
- Inspect code, repository structure, and conventions before making changes.
- Run baseline checks when practical to spot pre-existing failures.
- Do not fix unrelated pre-existing issues unless explicitly asked.

### 2. Branching & Worktree
- Every task belongs to one working branch.
- Use semantic kebab-case branch names with standard prefixes: `feat/*`, `fix/*`, `chore/*`, `refactor/*`, `docs/*`, `test/*` (e.g. `feat/session-store`, `fix/auth-token`, `chore/bump-deps`).
- NEVER prefix branches with `t3/*` or random tool prefixes.
- Do not work directly on default or protected branches.
- Stay on the branch until the task is complete.

### 3. Protect Existing Work
- Do not overwrite, reset, or stash uncommitted changes without explicit approval.
- Never use destructive git commands (`git reset --hard`, force-push, branch deletion).
- Preserve unrelated changes in the working directory.

### 4. Implement & Verify
- Implement the requested task with minimal, working code.
- Prefer existing patterns and dependencies over new ones.
- No dead code, speculative scaffolding, or excessive comments.
- Verify changes with relevant tests, linting, or builds. Never claim a check passed without running it.

### 5. Commits
- Make atomic commits per vertical slice.
- Concise, clear commit messages.
- Zero emojis. Zero em dashes (`—`) or en dashes (`–`).

### 6. PR Lifecycle & PowerShell Safety
- At most one PR per task. Check if a PR already exists before creating a new one.
- Write PR description to `.pr_description.md` (UTF-8) to avoid PowerShell multi-line string escaping errors.
- If no PR exists: `gh pr create --title "<title>" --body-file .pr_description.md`.
- If PR already exists: `gh pr edit --title "<title>" --body-file .pr_description.md`.
- Delete `.pr_description.md` immediately after creating or editing the PR.

### 7. PR Description Format
Follow the clean, pragmatic format:
- `## Overview`: 1-2 sentences on what and why.
- `## Key Changes`: Grouped bullet points on behavior and architecture.
- `## Verification`: Exact tests or checks run and output.
- `## Notes`: Optional critical trade-offs or rollback steps.

### 8. UI & Design System
- For frontend and UI work, strictly adhere to `DESIGN.md`.
- Follow the dark-only palette: `#14141b` canvas, `#1c1c26` cards, `#506384` pigment, `#93add4` signal, `IBM Plex Sans`, `IBM Plex Mono` with tabular slashed-zero numbers, consistent `6px`, `8px`, and `10px` radii, one-border cap, and zero vanity pills or subtitle fluff.
