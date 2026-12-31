# Issue tracker: Local Markdown (outside the repository)

Keep private issues, specs, and retrospective notes as local Markdown files **outside the repository** under

`~/.codex/plans/obsidian-prism/.scratch/` (expand `~` via `os.homedir()`; on macOS this is `/Users/<user>/.codex/plans/obsidian-prism/.scratch/`)

This location enforces `AGENTS.md` Red Line ④ ("本机私有规划与复盘档案独立存放于仓库外") and keeps private drafts out of `git` and out of `test/gates/repo-hygiene.test.mjs` root-file checks. Keep these private drafts out of the working tree and off GitHub.

## Conventions

- One feature per directory: `<scratch-root>/<feature-slug>/` where `<scratch-root>` is `~/.codex/plans/obsidian-prism/.scratch`
- The spec is `<scratch-root>/<feature-slug>/spec.md`
- Implementation issues are one file per ticket at `<scratch-root>/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`, never a single combined tickets file
- Triage state is recorded as a `Status:` line near the top of each issue file (see `triage-labels.md` for the role strings)
- Blocking dependencies are recorded as a `Blocked by: NN, NN` line near the top of the issue file (omit or leave empty when none)
- Comments and conversation history append to the bottom of the file under a `## Comments` heading

## When a skill says "publish to the issue tracker"

Create the directories and Markdown file(s) under `~/.codex/plans/obsidian-prism/.scratch/<feature-slug>/`. This local workflow does not publish to GitHub.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path (or resolve `<NN>-*` under `~/.codex/plans/obsidian-prism/.scratch/<feature-slug>/issues/` when given a number and feature context).

## Repo governance cross-reference

- For public contributions, follow [the contribution guide](../../.github/CONTRIBUTING.md) for public bug reports and the required Issue or RFC before starting a new feature affecting more than three files or adding a new channel. A private draft does not reserve a channel. Only submit a separate public report with explicit user approval.
- Files in `<scratch-root>` are local working documents. Repo-level architecture invariants belong in `docs/adr/` and `docs/ROADMAP.md` (only after human approval for new ADR slots per `docs/adr/README.md`).
- `AGENTS.md` Red Line ① still applies to code work: features touching `>3` files must align with `docs/ROADMAP.md` channel numbering and `src/channels/registry.cjs` / `src/config/schema.cjs` / `config.example.json` before implementation.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket, all under `~/.codex/plans/obsidian-prism/.scratch/<effort>/`.

- **Map**: `<scratch-root>/<effort>/map.md` (the Notes / Decisions-so-far / Fog body).
- **Child ticket**: `<scratch-root>/<effort>/issues/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`); a `Status:` line records `claimed`/`resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `resolved`.
- **Frontier**: scan `<scratch-root>/<effort>/issues/` for files that are open, unblocked, and unclaimed; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then add a context pointer (gist + path) under the `## Decisions so far` heading in `map.md`.
