import { BASE, htmlFetch, parseJobDetail, writeError } from "../helpers.js"

export interface DetailOpts {
  id: string
  format: "json" | "plain"
}

/**
 * Wellfound addresses a posting by "<id>-<slug>"; the numeric id alone 404s.
 * Accept the full URL from search output or the bare "<id>-<slug>" path.
 */
export function normalizePath(input: string): { id: string; path: string } | null {
  const trimmed = input.trim()

  if (/^https?:\/\//i.test(trimmed)) {
    let parsed: URL
    try {
      parsed = new URL(trimmed)
    } catch {
      return null
    }
    if (!/(^|\.)wellfound\.com$/i.test(parsed.hostname)) return null
    const m = parsed.pathname.match(/^\/jobs\/(\d+)-([a-z0-9-]+)\/?$/i)
    return m ? { id: m[1], path: `/jobs/${m[1]}-${m[2]}` } : null
  }

  const m = trimmed.match(/^(\d+)-([a-z0-9-]+)$/i)
  return m ? { id: m[1], path: `/jobs/${m[1]}-${m[2]}` } : null
}

export async function runDetail(opts: DetailOpts): Promise<number> {
  const parsed = normalizePath(opts.id)
  if (!parsed) {
    writeError(
      `Could not parse a Wellfound job from "${opts.id}". Pass the full URL from search output (Wellfound requires the id-slug path; a numeric id alone has no page).`,
      "BAD_ID",
    )
    return 1
  }
  try {
    const html = await htmlFetch(`${BASE}${parsed.path}`)
    if (!html) {
      writeError("Job not found", "NOT_FOUND")
      return 1
    }
    const job = parseJobDetail(html, parsed.id)
    const canonicalUrl = `${BASE}${parsed.path}`

    if (opts.format === "plain") {
      const lines = [
        job.title,
        `${job.company || "—"} · ${job.location || "—"}`,
        job.employmentType ? `Employment: ${job.employmentType}` : "",
        job.date ? `Posted: ${job.date}` : "",
        "",
        job.description || "(no description)",
        "",
        `URL: ${canonicalUrl}`,
      ].filter((l) => l !== "")
      process.stdout.write(lines.join("\n") + "\n")
    } else {
      process.stdout.write(JSON.stringify({ ...job, url: canonicalUrl }, null, 2) + "\n")
    }
    return 0
  } catch (e) {
    writeError(e instanceof Error ? e.message : String(e), "DETAIL_FAILED")
    return 1
  }
}
