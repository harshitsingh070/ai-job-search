import {
  jobUrl,
  loadCompanies,
  parsePostedOn,
  requestJson,
  sleep,
  withinAge,
  writeError,
  type Company,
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
const PER_COMPANY = 20

interface WorkdayPosting {
  title?: string
  externalPath?: string
  locationsText?: string
  postedOn?: string
  bulletFields?: string[]
}

function cxsUrl(company: Company): string {
  return `https://${company.tenant}.${company.wd}.myworkdayjobs.com/wday/cxs/${company.tenant}/${company.site}/jobs`
}

function renderTable(cards: JobCard[]): string {
  if (cards.length === 0) return "No results."
  const rows = cards.map((c) => {
    const title = (c.title || "").slice(0, 40).padEnd(40)
    const company = (c.company || "—").slice(0, 18).padEnd(18)
    const loc = (c.location || "—").slice(0, 28).padEnd(28)
    const date = c.date || "—"
    return `${title} ${company} ${loc} ${date}  ${c.id}`
  })
  const header = "TITLE".padEnd(40) + " " + "COMPANY".padEnd(18) + " " + "LOCATION".padEnd(28) + " DATE"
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
      ? all.filter(
          (c) =>
            c.tenant.toLowerCase() === opts.company!.toLowerCase() ||
            c.name.toLowerCase() === opts.company!.toLowerCase(),
        )
      : all
    if (wanted.length === 0) {
      writeError(
        `unknown company "${opts.company}"; known tenants: ${all.map((c) => c.tenant).join(", ")}`,
        "UNKNOWN_COMPANY",
      )
      return 1
    }

    const cards: JobCard[] = []
    const failures: { board: string; error: string }[] = []

    for (const company of wanted) {
      try {
        const doc = (await requestJson(company, cxsUrl(company), {
          appliedFacets: {},
          limit: PER_COMPANY,
          offset: 0,
          searchText: opts.query,
        })) as { jobPostings?: WorkdayPosting[] } | null
        if (doc === null) {
          failures.push({ board: company.name, error: "site not found (404)" })
          continue
        }
        for (const job of doc.jobPostings ?? []) {
          const title = (job.title ?? "").trim()
          if (!title || !job.externalPath) continue
          const location = job.locationsText?.trim() || null
          if (opts.location && !(location ?? "").toLowerCase().includes(opts.location.toLowerCase())) {
            continue
          }
          const posted = parsePostedOn(job.postedOn)
          if (!withinAge(posted, opts.jobage)) continue
          cards.push({
            id: `${company.tenant}:${company.site}:${job.externalPath}`,
            title,
            company: company.name,
            location,
            date: posted.date,
            url: jobUrl(company, job.externalPath),
            deadline: null,
            tenant: company.tenant,
          })
        }
      } catch (error) {
        failures.push({
          board: company.name,
          error: error instanceof Error ? error.message : String(error),
        })
      }
      await sleep(200)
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
              `${c.title}\n  ${c.company} · ${c.location ?? "—"} · ${c.date ?? "—"}\n  id: ${c.id}\n  ${c.url}`,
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
