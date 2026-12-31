# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

Layout: **single-context** (one Antigravity desktop plugin bounded context). No `GLOSSARY-MAP.md` is used.

## Before exploring, read these

- **`docs/GLOSSARY.md`** (when it exists): this repo's root-file allowlist gate (`test/gates/repo-hygiene.test.mjs`) forbids adding new root files, so `GLOSSARY.md` lives at `docs/GLOSSARY.md` instead of the repository root.
- **`docs/adr/`**: read ADRs that touch the area you're about to work in. The index is `docs/adr/README.md`. Existing ADRs are named `ADR-NNN-<slug>.md` (`ADR-001` … `ADR-014`).

If `docs/GLOSSARY.md` does not exist yet, **proceed silently**. Don't flag its absence; don't suggest creating it upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates `docs/GLOSSARY.md` lazily when the first term is resolved.

When creating a new ADR via `/domain-modeling`, follow this repo's local rules instead of the default `0001-<slug>.md` skeleton:

1. Use the next free `ADR-NNN-<slug>.md` number in `docs/adr/` (15–25 lines concise card, matching existing cards).
2. Update the index table in `docs/adr/README.md`.
3. Check `test/gates/repo-hygiene.test.mjs` `ADR_FILES` list: per `AGENTS.md` Red Line ⑤ and `docs/adr/README.md`, do not edit `test/gates/*` lists without explicit maintainer approval and an ADR. Also verify `npm run test:gates` stays 29/29 green.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `docs/GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR (or `AGENTS.md` / `.github/ARCHITECTURE.md`), surface it explicitly rather than silently overriding:

> _Contradicts ADR-00N (…), but worth reopening because…_
