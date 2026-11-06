import {
  API_BASE,
  getJson,
  htmlToText,
  isoDate,
  resolveBoardId,
  writeError,
  type JobDetail,
} from "../helpers.js"

export interface DetailOpts {
  id: string
  format: "json" | "plain"
}

interface GreenhouseDetail {
  id?: number
  title?: string
  company_name?: string
  absolute_url?: string
  first_published?: string
  updated_at?: string
  application_deadline?: string | null
  requisition_id?: string | null
  content?: string
  location?: { name?: string }
}

export async function runDetail(opts: DetailOpts): Promise<number> {
  try {
    const resolved = resolveBoardId(opts.id)
    if (!resolved) {
      writeError(
        "detail needs a board-scoped id (e.g. groww:4970739101) or a Greenhouse job URL containing /<board>/jobs/<id>",
        "BAD_ID",
      )
      return 1
    }
    const doc = (await getJson(
      `${API_BASE}/${encodeURIComponent(resolved.token)}/jobs/${encodeURIComponent(resolved.jobId)}`,
    )) as GreenhouseDetail | null
    if (doc === null) {
      writeError(`no such posting on board "${resolved.token}"`, "NOT_FOUND")
      return 1
    }
    const description = htmlToText(doc.content)
    const detail: JobDetail = {
      id: `${resolved.token}:${doc.id ?? resolved.jobId}`,
      title: doc.title?.trim() || "(untitled)",
      company: doc.company_name?.trim() || null,
      location: doc.location?.name?.trim() || null,
      date: isoDate(doc.first_published) ?? isoDate(doc.updated_at),
      url: doc.absolute_url ?? `https://boards.greenhouse.io/${resolved.token}/jobs/${resolved.jobId}`,
      deadline: isoDate(doc.application_deadline),
      board: resolved.token,
      description,
      isActive: description ? true : null,
      requisitionId: doc.requisition_id ?? null,
    }

    if (opts.format === "plain") {
      process.stdout.write(
        `${detail.title}\n${detail.company ?? "—"} · ${detail.location ?? "—"} · ${detail.date ?? "—"}\n${detail.url}\n\n${detail.description ?? "(no description)"}\n`,
      )
    } else {
      process.stdout.write(JSON.stringify(detail, null, 2) + "\n")
    }
    return 0
  } catch (error) {
    writeError(error instanceof Error ? error.message : String(error), "DETAIL_FAILED")
    return 1
  }
}
