#!/usr/bin/env bun
// Search Workday career sites across the companies listed in ../../companies.json.
// Uses each site's public CXS search endpoint. No authentication, zero runtime dependencies.

import { runSearch, type SearchOpts } from "./commands/search.js"
import { runDetail, type DetailOpts } from "./commands/detail.js"

interface Flags {
  _: string[]
  [k: string]: string | boolean | string[]
}

function parseFlags(argv: string[]): Flags {
  const flags: Flags = { _: [] }
  const alias: Record<string, string> = { q: "query", n: "limit", l: "location" }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg.startsWith("--") || arg.startsWith("-")) {
      const key = alias[arg.replace(/^-+/, "")] ?? arg.replace(/^-+/, "")
      const next = argv[i + 1]
      if (next === undefined || next.startsWith("-")) {
        flags[key] = true
      } else {
        flags[key] = next
        i++
      }
    } else {
      (flags._ as string[]).push(arg)
    }
  }
  return flags
}

const HELP = `workday-search — search Workday career sites for a watchlist of companies

USAGE
  bun run src/cli.ts search --query "<role>" [flags]
  bun run src/cli.ts detail <tenant:site:/job/...|url> [--format json|plain]

SEARCH FLAGS
  --query, -q <text>      REQUIRED. Passed to the site's search (title and description).
  --company <tenant>      Restrict to one company from companies.json (tenant or name).
  --location, -l <text>   Keep only locations containing this text.
  --jobage <days>         Posted within N days (parsed from the site's "Posted ..." label). Default: all.
  --page <n>              1-indexed page of 20 filtered results. Default 1.
  --limit, -n <n>         Cap results emitted (client-side).
  --format <fmt>          json (default) | table | plain.

EXAMPLES
  bun run src/cli.ts search -q "software engineer intern" --jobage 14 --format table
  bun run src/cli.ts search -q "java developer" --company cisco --format table
  bun run src/cli.ts search -q "backend" -l "India" --format table
  bun run src/cli.ts detail "maersk:Maersk_Manual:/job/Mexico-Mexico-City-11000/Accounts-Receivable-Analyst_R199776-2" --format plain

Workday only exposes relative posting ages in search ("Posted Today", "Posted 3 Days Ago").
"Posted 30+ Days Ago" has no exact date, so date is null for those and --jobage 14 excludes them.
Edit ../../companies.json to add or remove companies.
`

const KNOWN_FLAGS: Record<string, Set<string>> = {
  search: new Set(["query", "company", "location", "jobage", "page", "limit", "format", "help", "h"]),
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
          error: `unknown flag --${key} for '${cmd}'; see --help for supported flags`,
          code: "UNKNOWN_FLAG",
        }) + "\n",
      )
      return 1
    }
  }

  if (cmd === "search") {
    if (typeof flags.query !== "string" || !flags.query.trim()) {
      process.stderr.write(
        JSON.stringify({ error: "--query/-q is required and needs a non-empty value", code: "NO_QUERY" }) + "\n",
      )
      return 1
    }
    const fmt = flags.format !== undefined ? String(flags.format) : "json"
    if (!["json", "table", "plain"].includes(fmt)) {
      process.stderr.write(
        JSON.stringify({ error: `--format must be one of json|table|plain, got "${fmt}"`, code: "BAD_ARG" }) + "\n",
      )
      return 1
    }
    const parseIntFlag = (name: string, raw: string | boolean | string[]): number | null => {
      const value = typeof raw === "string" ? Number(raw.trim()) : NaN
      if (!Number.isInteger(value) || value < 1) {
        process.stderr.write(
          JSON.stringify({ error: `--${name} must be a whole number of at least 1, got "${raw}"`, code: "BAD_ARG" }) + "\n",
        )
        return null
      }
      return value
    }
    let jobage = 9999
    let page = 1
    let limit: number | undefined
    if (flags.jobage !== undefined) {
      const value = parseIntFlag("jobage", flags.jobage)
      if (value === null) return 1
      jobage = value
    }
    if (flags.page !== undefined) {
      const value = parseIntFlag("page", flags.page)
      if (value === null) return 1
      page = value
    }
    if (flags.limit !== undefined) {
      const value = parseIntFlag("limit", flags.limit)
      if (value === null) return 1
      limit = value
    }
    const opts: SearchOpts = {
      query: flags.query,
      company: typeof flags.company === "string" ? flags.company : undefined,
      location: typeof flags.location === "string" ? flags.location : undefined,
      jobage,
      page,
      limit,
      format: fmt as SearchOpts["format"],
    }
    return runSearch(opts)
  }

  if (cmd === "detail") {
    const id = (flags._ as string[])[1]
    if (!id) {
      process.stderr.write(JSON.stringify({ error: "detail requires a <tenant:site:/job/...|url>", code: "NO_ID" }) + "\n")
      return 1
    }
    const fmt = flags.format !== undefined ? String(flags.format) : "json"
    if (!["json", "plain"].includes(fmt)) {
      process.stderr.write(
        JSON.stringify({ error: `--format must be one of json|plain, got "${fmt}"`, code: "BAD_ARG" }) + "\n",
      )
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
  .catch((error) => {
    process.stderr.write(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error), code: "INTERNAL_ERROR" }) + "\n",
    )
    process.exit(1)
  })
