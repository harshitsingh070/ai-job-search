# wellfound-cli

Search Wellfound's public role pages from the terminal. Zero runtime dependencies —
requires only `bun`.

```bash
bun run src/cli.ts search -q "java developer" --limit 10 --format table
bun run src/cli.ts detail "https://wellfound.com/jobs/4824894-software-engineer" --format plain
```

- `search` maps `--query` to `https://wellfound.com/role/r/<role-slug>`; `--location` and
  `--jobage` are client-side filters over that page.
- `detail` needs the URL (or `<id>-<slug>`) from search output; Wellfound has no page for
  a numeric id alone.

Personal use only — Wellfound's ToS prohibits automated access. Keep volume low.

See `../SKILL.md` for flags and `../url-reference.md` for parsing anchors.
