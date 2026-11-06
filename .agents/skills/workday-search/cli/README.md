# workday-search CLI

Zero-dependency CLI for searching Workday career sites listed in `../../companies.json`.

```bash
bun install
bun run start search -q "software engineer intern" --jobage 14 --format table
bun run start detail "maersk:Maersk_Manual:/job/Mexico-Mexico-City-11000/Accounts-Receivable-Analyst_R199776-2" --format plain
bun run typecheck
bun run test
LIVE_SMOKE=1 bun run test   # adds the live search call (skipped by default; CI runs offline only)
```

Commands and flags: see `../SKILL.md` and the endpoints in `../url-reference.md`.
Dev dependencies are TypeScript and `@types/bun` only; runtime uses `fetch` plus regex
and entity decoding.
