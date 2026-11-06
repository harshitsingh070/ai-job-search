# google-careers-cli

Search Google's own openings on Google Careers. Zero runtime dependencies — requires
only `bun`.

```bash
bun run src/cli.ts search -q "software engineer" -l "India" --format table
bun run src/cli.ts detail 112892793986130630 --format plain
```

- `search` hits the public results page with `q`, `location`, `page` (20 per page).
- `detail` fetches one posting and extracts "Minimum qualifications" → job description.
- No posting dates are exposed, so `date` is `null` and there is no `--jobage` flag.

Personal use only — Google's robots.txt disallows these paths. One lookup at a time.

See `../SKILL.md` for flags and `../url-reference.md` for parsing anchors.
