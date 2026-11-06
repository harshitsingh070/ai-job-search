#!/usr/bin/env bun
// Self-contained CLI for searching job listings on Wellfound's public role pages.
// Zero runtime dependencies; runs anywhere `bun` is available.
//
// Personal use only: automated access is against Wellfound's Terms of Service,
// so keep volume low and never use it commercially or for bulk collection.

import { runSearch, type SearchOpts } from "./commands/search.js"
import { runDetail, type DetailOpts } from "./commands/detail.js"

interface Flags {
  _: string[]
  [k: string]: string | boolean | string[]
}

function parseFlags(argv: string[]): Flags {
  const flags: Flags = { _: [] }
  const alias: Record<string, string> = { q: "query", n: "limit" }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith("--") || a.startsWith("-")) {
      const key = alias[a.replace(/^-+/, "")] ?? a.replace(/^-+/, "")
      const next = argv[i + 1]
      if (next === undefined || next.startsWith("-")) {
        flags[key] = true
      } else {
        flags[key] = next
        i++
      }
    } else {
      ;(flags._ as string[]).push(a)
    }
  }
  return flags
}

const HELP = `wellfound-cli — search startup jobs on Wellfound

USAGE
  bun run src/cli.ts search --query "<role>" [flags]
  bun run src/cli.ts detail <url|id-slug> [--format json|plain]

SEARCH FLAGS
  --query, -q <text>   Role to search. REQUIRED. Mapped to Wellfound's
                       /role/r/<kebab-case-role> page, e.g. "java developer".
  --location <text>    Keep only cards whose location contains this text
                       (client-side; Wellfound role pages have no location param).
  --jobage <days>      Keep postings from the last N days (client-side, parsed
                       from Wellfound's "6 days ago" labels).
  --page <n>           1-indexed page (about 30-36 results/page). Default 1.
  --limit, -n <n>      Cap results emitted (client-side).
  --format <fmt>       json (default) | table | plain.

EXAMPLES
  bun run src/cli.ts search -q "java developer" -n 10 --format table
  bun run src/cli.ts search -q "software engineer" --location "Remote" --format table
  bun run src/cli.ts search -q "full stack developer" --jobage 14 --format table
  bun run src/cli.ts detail "https://wellfound.com/jobs/4824894-software-engineer" --format plain

Personal use only — Wellfound's ToS prohibits automated access; keep volume low.
`

const KNOWN_FLAGS: Record<string, Set<string>> = {
  search: new Set(["query", "location", "jobage", "page", "limit", "format", "help", "h"]),
  detail: new Set(["format", "help", "h"]),
}

async function main(): Promise<number> {
  const argv = process.argv.slice(2)
  const flags = parseFlags(argv)
  const cmd = (flags._ as string[])[0]

  if (!cmd || flags.help || flags.h) {
    process.stdout.write(HELP)
    return cmd ? 0 : 1
  }

  const knownFlags = KNOWN_FLAGS[cmd]
  if (knownFlags) {
    for (const key of Object.keys(flags)) {
      if (key === "_" || knownFlags.has(key)) continue
      process.stderr.write(
        JSON.stringify({
          error: `unknown flag --${key} for '${cmd}' - flags are never silently ignored; see --help`,
          code: "UNKNOWN_FLAG",
        }) + "\n",
      )
      return 1
    }
  }

  if (cmd === "search") {
    if (typeof flags.query !== "string" || !flags.query.trim()) {
      process.stderr.write(
        JSON.stringify({ error: "--query/-q is required (a role name, e.g. \"java developer\")", code: "NO_QUERY" }) + "\n",
      )
      return 1
    }
    if (flags.location !== undefined && (typeof flags.location !== "string" || !flags.location.trim())) {
      process.stderr.write(JSON.stringify({ error: "--location requires a non-empty value", code: "BAD_ARG" }) + "\n")
      return 1
    }
    const fmt = flags.format !== undefined ? String(flags.format) : "json"
    if (!["json", "table", "plain"].includes(fmt)) {
      process.stderr.write(JSON.stringify({ error: `--format must be one of json|table|plain, got "${fmt}"`, code: "BAD_ARG" }) + "\n")
      return 1
    }
    const intFlag = (name: string, raw: string | boolean | string[]): number | null => {
      const val = typeof raw === "string" ? Number(raw.trim()) : NaN
      if (!Number.isInteger(val) || val < (name === "limit" ? 0 : 1)) {
        process.stderr.write(
          JSON.stringify({ error: `--${name} must be a whole number >= ${name === "limit" ? 0 : 1}, got "${raw}"`, code: "BAD_ARG" }) + "\n",
        )
        return null
      }
      return val
    }
    for (const name of ["jobage", "page", "limit"]) {
      if (flags[name] !== undefined) {
        const v = intFlag(name, flags[name])
        if (v === null) return 1
        flags[name] = String(v)
      }
    }
    const opts: SearchOpts = {
      query: flags.query as string,
      location: typeof flags.location === "string" ? flags.location : undefined,
      jobage: flags.jobage !== undefined ? parseInt(flags.jobage as string, 10) : undefined,
      page: flags.page !== undefined ? parseInt(flags.page as string, 10) : 1,
      limit: flags.limit !== undefined ? parseInt(flags.limit as string, 10) : undefined,
      format: fmt as SearchOpts["format"],
    }
    return runSearch(opts)
  }

  if (cmd === "detail") {
    const id = (flags._ as string[])[1]
    if (!id) {
      process.stderr.write(JSON.stringify({ error: "detail requires a <url|id-slug>", code: "NO_ID" }) + "\n")
      return 1
    }
    const fmt = flags.format !== undefined ? String(flags.format) : "json"
    if (!["json", "plain"].includes(fmt)) {
      process.stderr.write(JSON.stringify({ error: `--format must be one of json|plain, got "${fmt}"`, code: "BAD_ARG" }) + "\n")
      return 1
    }
    const opts: DetailOpts = { id, format: fmt as DetailOpts["format"] }
    return runDetail(opts)
  }

  process.stderr.write(JSON.stringify({ error: `Unknown command "${cmd}"`, code: "BAD_CMD" }) + "\n")
  return 1
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    process.stderr.write(
      JSON.stringify({ error: e instanceof Error ? e.message : String(e), code: "INTERNAL_ERROR" }) + "\n",
    )
    process.exit(1)
  })
