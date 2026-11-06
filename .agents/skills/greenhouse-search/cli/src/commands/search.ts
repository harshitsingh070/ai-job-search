import {
  API_BASE,
  getJson,
  isoDate,
  loadCompanies,
  matchesQuery,
  sleep,
  withinAge,
  writeError,
  type JobCard,
} from "../helpers.js"

export interface SearchOpts {
  query: string
  company?: string
  location?: string
  jobage: number
  page: number
  limit?: number
  format: "json" | "table" | "plain"
}

const PAGE_SIZE = 20

interface GreenhouseJob {
  id?: number
  title?: string
  absolute_url?: string
  company_name?: string
  first_published?: string
  updated_at?: string
  application_deadline?: string | null
  location?: { name?: string }
}

function renderTable(cards: JobCard[]): string {
  if (cards.length === 0) return "No results."
  const rows = cards.map((c) => {
    const title = (c.title || "").slice(0, 40).padEnd(40)
    const company = (c.company || "—").slice(0, 22).padEnd(22)
    const loc = (c.location || "—").slice(0, 26).padEnd(26)
    const date = c.date || "—"
    return `${title} ${company} ${loc} ${date}  ${c.id}`
  })
  const header = "TITLE".padEnd(40) + " " + "COMPANY".padEnd(22) + " " + "LOCATION".padEnd(26) + " DATE"
  return [header, "-".repeat(header.length), ...rows].join("\n")
}

export async function runSearch(opts: SearchOpts): Promise<number> {
  try {
    const all = loadCompanies()
    if (all.length === 0) {
      writeError("companies.json has no companies to search", "NO_COMPANIES")
      return 1
    }
    const wanted = opts.company
      ? all.filter((c) => c.token.toLowerCase() === opts.company!.toLowerCase())
      : all
    if (wanted.length === 0) {
      writeError(
        `unknown company "${opts.company}"; known tokens: ${all.map((c) => c.token).join(", ")}`,
        "UNKNOWN_COMPANY",
      )
      return 1
    }

    const cards: JobCard[] = []
    const failures: { board: string; error: string }[] = []

    for (const company of wanted) {
      try {
        const doc = (await getJson(
          `${API_BASE}/${encodeURIComponent(company.token)}/jobs`,
        )) as { jobs?: GreenhouseJob[] } | null
        if (doc === null) {
          failures.push({ board: company.token, error: "board not found (404)" })
          continue
        }
        for (const job of doc.jobs ?? []) {
          const title = (job.title ?? "").trim()
          if (!title || !matchesQuery(title, opts.query)) continue
          const date = isoDate(job.first_published) ?? isoDate(job.updated_at)
          if (!withinAge(date, opts.jobage)) continue
          const location = job.location?.name?.trim() || null
          if (opts.location && !(location ?? "").toLowerCase().includes(opts.location.toLowerCase())) {
            continue
          }
          if (!job.id) continue
          cards.push({
            id: `${company.token}:${job.id}`,
            title,
            company: job.company_name?.trim() || company.name,
            location,
            date,
            url: job.absolute_url ?? `https://boards.greenhouse.io/${company.token}/jobs/${job.id}`,
            deadline: isoDate(job.application_deadline),
            board: company.token,
          })
        }
      } catch (error) {
        failures.push({
          board: company.token,
          error: error instanceof Error ? error.message : String(error),
        })
      }
      await sleep(150)
    }

    cards.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
    const start = (opts.page - 1) * PAGE_SIZE
    let pageCards = cards.slice(start, start + PAGE_SIZE)
    if (opts.limit !== undefined && opts.limit >= 0) pageCards = pageCards.slice(0, opts.limit)

    if (opts.format === "table") {
      process.stdout.write(renderTable(pageCards) + "\n")
    } else if (opts.format === "plain") {
      process.stdout.write(
        pageCards
          .map(
            (c) =>
              `${c.title}\n  ${c.company ?? "—"} · ${c.location ?? "—"} · ${c.date ?? "—"}\n  id: ${c.id}\n  ${c.url}`,
          )
          .join("\n\n") + "\n",
      )
    } else {
      process.stdout.write(
        JSON.stringify(
          {
            meta: {
              count: pageCards.length,
              page: opts.page,
              matched: cards.length,
              boards: wanted.length,
              failures,
            },
            results: pageCards,
          },
          null,
          2,
        ) + "\n",
      )
    }
    return 0
  } catch (error) {
    writeError(error instanceof Error ? error.message : String(error), "SEARCH_FAILED")
    return 1
  }
}
